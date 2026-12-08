import { Router } from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { User, Award, Nomination, Audit, AuthSession } from './models';
import { ApiError, authenticate, adminOnly, issueSession, publicUser, rateLimit } from './security';
import {
  registerSchema,
  createAdminSchema,
  loginSchema,
  nominationSchema,
  awardSchema,
  statusSchema,
  paginationSchema,
  objectId,
  escapeRegex,
} from './validation';
export const api = Router();
const ok = (res: any, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });
const authThrottle = rateLimit('auth', 20, 15 * 60_000);
// Same cost as a real password comparison for unknown accounts.
const dummyHash = await bcrypt.hash(randomUUID(), 12);
api.post('/auth/register', authThrottle, async (req, res) => {
  const input = registerSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({ name: input.name, email: input.email, passwordHash });
  await issueSession(user, res);
  ok(res, { user: publicUser(user) }, 201);
});
api.post('/auth/login', authThrottle, async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await User.findOne({ email: input.email }).select('+passwordHash').maxTimeMS(5000);
  const matches = await bcrypt.compare(input.password, user?.passwordHash ?? dummyHash);
  if (!user || !matches)
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  await issueSession(user, res);
  ok(res, { user: publicUser(user) });
});
api.get('/auth/me', authenticate, async (req, res) =>
  ok(res, { user: publicUser(await User.findById(req.identity!.id).lean().maxTimeMS(5000)) }),
);
api.post('/auth/logout', authenticate, async (req, res) => {
  await AuthSession.deleteOne({ _id: req.identity!.sessionId });
  res.clearCookie('ocai_session', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
  ok(res, { message: 'Signed out.' });
});
function paging(query: unknown) {
  const parsed = paginationSchema.parse(query);
  return { ...parsed, skip: (parsed.page - 1) * parsed.limit };
}
async function list(
  model: any,
  filter: any,
  p: { page: number; limit: number; skip: number },
  populate?: string,
  select?: string,
) {
  let query = model
    .find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip(p.skip)
    .limit(p.limit)
    .maxTimeMS(5000)
    .lean();
  if (populate) query = query.populate(populate, 'name email');
  if (select) query = query.select(select);
  const [items, total] = await Promise.all([query, model.countDocuments(filter).maxTimeMS(5000)]);
  return {
    items,
    pagination: { page: p.page, limit: p.limit, total, pages: Math.ceil(total / p.limit) },
  };
}
api.get('/awards', async (req, res) => {
  const p = paging(req.query),
    filter: any = { active: true };
  if (p.search)
    filter.$or = [
      { title: { $regex: escapeRegex(p.search), $options: 'i' } },
      { description: { $regex: escapeRegex(p.search), $options: 'i' } },
    ];
  if (req.query.discipline)
    filter.discipline = z
      .enum(['Digital', 'Lifestyle', 'Arts', 'Impact', 'Junior'])
      .parse(req.query.discipline);
  ok(res, await list(Award, filter, p, undefined, '-reservationRevision'));
});
api.get('/awards/:id', async (req, res) => {
  const award = await Award.findOne({ _id: objectId.parse(req.params.id), active: true })
    .select('-reservationRevision')
    .lean()
    .maxTimeMS(5000);
  if (!award) throw new ApiError(404, 'NOT_FOUND', 'Award category is unavailable.');
  ok(res, { award });
});
api.post('/nominations', authenticate, rateLimit('nominate', 20, 60_000), async (req, res) => {
  const input = nominationSchema.parse(req.body),
    userId = req.identity!.id;
  const nominationId = `OCAI-2026-${randomUUID().toUpperCase()}`;
  let result: any;
  await mongoose.connection.transaction(
    async (session) => {
      // Serialize the quota check on the user document, across all API instances.
      const user = await User.findOneAndUpdate(
        { _id: userId, nominationCount: { $lt: 2 } },
        { $inc: { nominationCount: 1 } },
        { new: true, session, maxTimeMS: 5000 },
      );
      if (!user)
        throw new ApiError(
          409,
          'NOMINATION_LIMIT',
          'You can nominate in a maximum of two distinct award categories.',
        );
      const duplicate = await Nomination.exists({ user: userId, award: input.awardId }).session(
        session,
      );
      if (duplicate)
        throw new ApiError(
          409,
          'DUPLICATE_NOMINATION',
          'You have already nominated in this award category.',
        );
      // Writing the award also serializes nomination with category deactivation/eligibility edits.
      const award = await Award.findOneAndUpdate(
        { _id: input.awardId, active: true, ageGroups: input.ageGroup },
        { $inc: { reservationRevision: 1 } },
        { new: true, session, maxTimeMS: 5000 },
      );
      if (!award)
        throw new ApiError(
          422,
          'INELIGIBLE_AWARD',
          'This category is unavailable or does not accept the selected age group.',
        );
      const { awardId, ...details } = input;
      [result] = await Nomination.create(
        [{ ...details, nominationId, user: userId, award: awardId, awardTitle: award.title }],
        { session },
      );
    },
    { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' }, maxCommitTimeMS: 5000 },
  );
  ok(res, { nomination: result }, 201);
});
api.get('/nominations/me', authenticate, async (req, res) => {
  const p = paging(req.query),
    filter: any = { user: req.identity!.id };
  if (req.query.status)
    filter.status = z.enum(['Pending', 'Accepted', 'Rejected']).parse(req.query.status);
  ok(res, await list(Nomination, filter, p));
});
api.use('/admin', authenticate, adminOnly);
api.get('/admin/dashboard', async (_req, res) => {
  const [users, groups, recent, awards] = await Promise.all([
    User.countDocuments({ role: 'user' }).maxTimeMS(5000),
    Nomination.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]).option({
      maxTimeMS: 5000,
    }),
    Nomination.find()
      .sort({ createdAt: -1, _id: -1 })
      .limit(5)
      .select('nominationId nomineeName awardTitle status createdAt')
      .lean()
      .maxTimeMS(5000),
    Award.countDocuments({ active: true }).maxTimeMS(5000),
  ]);
  const counts: Record<string, number> = { Pending: 0, Accepted: 0, Rejected: 0 };
  for (const group of groups) counts[group._id] = group.count;
  ok(res, {
    users,
    awards,
    total: Object.values(counts).reduce((a, b) => a + b, 0),
    pending: counts.Pending,
    accepted: counts.Accepted,
    rejected: counts.Rejected,
    recent,
  });
});
api.get('/admin/nominations', async (req, res) => {
  const p = paging(req.query),
    filter: any = {};
  if (p.search)
    filter.$or = ['nominationId', 'nomineeName', 'email', 'awardTitle'].map((key) => ({
      [key]: { $regex: escapeRegex(p.search), $options: 'i' },
    }));
  if (req.query.status)
    filter.status = z.enum(['Pending', 'Accepted', 'Rejected']).parse(req.query.status);
  if (req.query.awardId) filter.award = objectId.parse(req.query.awardId);
  if (req.query.userId) filter.user = objectId.parse(req.query.userId);
  ok(res, await list(Nomination, filter, p, 'user'));
});
api.get('/admin/nominations/:id', async (req, res) => {
  const nomination = await Nomination.findById(objectId.parse(req.params.id))
    .populate('user', 'name email')
    .lean()
    .maxTimeMS(5000);
  if (!nomination) throw new ApiError(404, 'NOT_FOUND', 'Nomination not found.');
  ok(res, { nomination });
});
api.patch('/admin/nominations/:id/status', async (req, res) => {
  const id = objectId.parse(req.params.id),
    input = statusSchema.parse(req.body);
  let result: any;
  await mongoose.connection.transaction(
    async (session) => {
      const before = await Nomination.findById(id).session(session).lean().maxTimeMS(5000);
      if (!before) throw new ApiError(404, 'NOT_FOUND', 'Nomination not found.');
      result = await Nomination.findOneAndUpdate(
        { _id: id, revision: input.revision },
        {
          $set: {
            status: input.status,
            remarks: input.remarks,
            reviewedBy: req.identity!.id,
            reviewedAt: new Date(),
          },
          $inc: { revision: 1 },
        },
        { new: true, session, runValidators: true, maxTimeMS: 5000 },
      );
      if (!result)
        throw new ApiError(
          409,
          'STALE_REVIEW',
          'Another administrator updated this nomination. Refresh before saving.',
        );
      await Audit.create(
        [
          {
            actor: req.identity!.id,
            action: 'nomination.review',
            target: id,
            before: { status: before.status, remarks: before.remarks, revision: before.revision },
            after: { status: result.status, remarks: result.remarks, revision: result.revision },
          },
        ],
        { session },
      );
    },
    { writeConcern: { w: 'majority' }, maxCommitTimeMS: 5000 },
  );
  ok(res, { nomination: result });
});
const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
api.get('/admin/awards', async (req, res) => {
  const p = paging(req.query),
    filter: any = {};
  if (p.search) filter.title = { $regex: escapeRegex(p.search), $options: 'i' };
  if (req.query.active !== undefined)
    filter.active = z.enum(['true', 'false']).parse(req.query.active) === 'true';
  ok(res, await list(Award, filter, p, undefined, '-reservationRevision'));
});
api.post('/admin/awards', async (req, res) => {
  const input = awardSchema.parse(req.body);
  const award = await Award.create({ ...input, slug: slugify(input.title) || randomUUID() });
  ok(res, { award }, 201);
});
api.patch('/admin/awards/:id', async (req, res) => {
  const id = objectId.parse(req.params.id),
    input = awardSchema
      .partial()
      .refine((v) => Object.keys(v).length > 0, 'Provide at least one field.')
      .parse(req.body);
  const award = await Award.findByIdAndUpdate(
    id,
    { $set: { ...input, ...(input.title ? { slug: slugify(input.title) || randomUUID() } : {}) } },
    { new: true, runValidators: true, maxTimeMS: 5000 },
  );
  if (!award) throw new ApiError(404, 'NOT_FOUND', 'Award not found.');
  ok(res, { award });
});
api.get('/admin/users', async (req, res) => {
  const p = paging(req.query),
    filter: any = { role: 'user' };
  if (p.search)
    filter.$or = ['name', 'email'].map((key) => ({
      [key]: { $regex: escapeRegex(p.search), $options: 'i' },
    }));
  ok(res, await list(User, filter, p));
});
api.post('/admin/admins', async (req, res) => {
  const input = createAdminSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(input.password, 12);
  const admin = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
    role: 'admin',
  });
  await Audit.create({
    actor: req.identity!.id,
    action: 'admin.create',
    target: String(admin._id),
    before: null,
    after: { email: admin.email, role: 'admin' },
  });
  ok(res, { user: publicUser(admin) }, 201);
});
api.get('/admin/users/:id', async (req, res) => {
  const id = objectId.parse(req.params.id),
    user = await User.findById(id).lean().maxTimeMS(5000);
  if (!user) throw new ApiError(404, 'NOT_FOUND', 'User not found.');
  const nominations = await Nomination.find({ user: id })
    .sort({ createdAt: -1 })
    .limit(2)
    .lean()
    .maxTimeMS(5000);
  ok(res, { user: publicUser(user), nominations });
});
