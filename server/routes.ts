import { Router } from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { User, Award, Nomination, Audit, AuthSession } from './models.js';
import {
  ApiError,
  authenticate,
  adminOnly,
  userOnly,
  issueSession,
  issueTwoFactorChallenge,
  verifyTwoFactorChallenge,
  publicUser,
  rateLimit,
} from './security.js';
import {
  registerSchema,
  createAdminSchema,
  updateAdminSchema,
  loginSchema,
  twoFactorLoginSchema,
  twoFactorCodeSchema,
  twoFactorDisableSchema,
  profileUpdateSchema,
  changePasswordSchema,
  nominationSchema,
  awardSchema,
  statusSchema,
  paginationSchema,
  objectId,
  escapeRegex,
} from './validation.js';
import {
  buildTotpQr,
  decryptSecret,
  encryptSecret,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  verifyTotpCode,
} from './totp.js';
import { deleteCloudinaryAsset, uploadImageBuffer } from './cloudinary.js';
import { responseCache } from './cache.js';

export const api = Router();
const ok = (res: any, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });
const authThrottle = rateLimit('auth', 20, 15 * 60_000);
const dummyHashPromise = bcrypt.hash(randomUUID(), 12);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (['image/png', 'image/jpeg', 'image/webp'].includes(file.mimetype)) cb(null, true);
    else
      cb(
        new ApiError(400, 'INVALID_FILE', 'Only PNG, JPG, or WEBP images up to 5 MB are allowed.'),
      );
  },
});

function verifyUserTwoFactor(
  user: any,
  code: string,
): { valid: boolean; usedRecoveryIndex: number } {
  if (user.twoFactorSecretEnc) {
    const secret = decryptSecret(user.twoFactorSecretEnc);
    if (verifyTotpCode(secret, code)) return { valid: true, usedRecoveryIndex: -1 };
  }
  const hashed = hashRecoveryCode(code);
  const idx = (user.twoFactorRecoveryHashes ?? []).indexOf(hashed);
  if (idx >= 0) return { valid: true, usedRecoveryIndex: idx };
  return { valid: false, usedRecoveryIndex: -1 };
}

api.post('/auth/register', authThrottle, async (req, res) => {
  const input = registerSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({ name: input.name, email: input.email, passwordHash });
  await issueSession(user, res, req);
  ok(res, { user: publicUser(user) }, 201);
});

api.post('/auth/login', authThrottle, async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await User.findOne({ email: input.email }).select('+passwordHash').maxTimeMS(5000);
  const matches = await bcrypt.compare(
    input.password,
    user?.passwordHash ?? (await dummyHashPromise),
  );
  if (!user || !matches)
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  if (user.twoFactorEnabled) {
    const challengeToken = issueTwoFactorChallenge(String(user._id));
    return ok(res, { requiresTwoFactor: true, challengeToken, email: user.email });
  }
  await issueSession(user, res, req);
  ok(res, { user: publicUser(user) });
});

api.post('/auth/login/2fa', authThrottle, async (req, res) => {
  const input = twoFactorLoginSchema.parse(req.body);
  const userId = verifyTwoFactorChallenge(input.challengeToken);
  const user = await User.findById(userId)
    .select('+twoFactorSecretEnc +twoFactorRecoveryHashes')
    .maxTimeMS(5000);
  if (!user || !user.twoFactorEnabled) {
    throw new ApiError(401, 'INVALID_CHALLENGE', 'Two-factor verification could not be completed.');
  }
  const check = verifyUserTwoFactor(user, input.code);
  if (!check.valid) {
    throw new ApiError(401, 'INVALID_2FA_CODE', 'Invalid authenticator or recovery code.');
  }
  if (check.usedRecoveryIndex >= 0) {
    const nextHashes = [...(user.twoFactorRecoveryHashes ?? [])];
    nextHashes.splice(check.usedRecoveryIndex, 1);
    user.twoFactorRecoveryHashes = nextHashes;
    await user.save();
  }
  await issueSession(user, res, req);
  ok(res, { user: publicUser(user), usedRecoveryCode: check.usedRecoveryIndex >= 0 });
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

api.get('/auth/sessions', authenticate, async (req, res) => {
  const sessions = await AuthSession.find({
    user: req.identity!.id,
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: -1 })
    .lean()
    .maxTimeMS(5000);
  ok(res, {
    sessions: sessions.map((s) => ({
      id: s._id,
      userAgent: s.userAgent || 'Browser session',
      ip: s.ip || 'Current network',
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      current: s._id === req.identity!.sessionId,
    })),
  });
});

api.delete('/auth/sessions', authenticate, async (req, res) => {
  const result = await AuthSession.deleteMany({
    user: req.identity!.id,
    _id: { $ne: req.identity!.sessionId },
  });
  ok(res, { revoked: result.deletedCount });
});

api.patch('/profile', authenticate, async (req, res) => {
  const input = profileUpdateSchema.parse(req.body);
  const user = await User.findByIdAndUpdate(
    req.identity!.id,
    { $set: input },
    { new: true, runValidators: true, maxTimeMS: 5000 },
  );
  if (!user) throw new ApiError(404, 'NOT_FOUND', 'Account not found.');
  ok(res, { user: publicUser(user) });
});

api.post('/profile/avatar', authenticate, upload.single('file'), async (req, res) => {
  if (!req.file) throw new ApiError(400, 'MISSING_FILE', 'Please select an image file to upload.');
  const existing = await User.findById(req.identity!.id).select('+avatarPublicId');
  if (!existing) throw new ApiError(404, 'NOT_FOUND', 'Account not found.');
  const uploaded = await uploadImageBuffer(req.file.buffer, 'avatars', `user-${req.identity!.id}`);
  const oldPublicId = existing.avatarPublicId;
  existing.avatarUrl = uploaded.url;
  existing.avatarPublicId = uploaded.publicId;
  await existing.save();
  if (oldPublicId) await deleteCloudinaryAsset(oldPublicId);
  ok(res, { user: publicUser(existing) });
});

api.delete('/profile/avatar', authenticate, async (req, res) => {
  const existing = await User.findById(req.identity!.id).select('+avatarPublicId');
  if (!existing) throw new ApiError(404, 'NOT_FOUND', 'Account not found.');
  const oldPublicId = existing.avatarPublicId;
  existing.avatarUrl = '';
  existing.avatarPublicId = '';
  await existing.save();
  if (oldPublicId) await deleteCloudinaryAsset(oldPublicId);
  ok(res, { user: publicUser(existing) });
});

api.post('/profile/password', authenticate, async (req, res) => {
  const input = changePasswordSchema.parse(req.body);
  const user = await User.findById(req.identity!.id).select('+passwordHash');
  if (!user) throw new ApiError(404, 'NOT_FOUND', 'Account not found.');
  const matches = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!matches) throw new ApiError(400, 'INVALID_PASSWORD', 'Current password is incorrect.');
  user.passwordHash = await bcrypt.hash(input.newPassword, 12);
  await user.save();
  await AuthSession.deleteMany({ user: user._id, _id: { $ne: req.identity!.sessionId } });
  ok(res, { message: 'Password updated and other sessions signed out.' });
});

api.post('/profile/2fa/setup', authenticate, async (req, res) => {
  const user = await User.findById(req.identity!.id);
  if (!user) throw new ApiError(404, 'NOT_FOUND', 'Account not found.');
  const secret = generateTotpSecret();
  user.twoFactorPendingEnc = encryptSecret(secret);
  await user.save();
  const qr = await buildTotpQr(user.email, secret);
  ok(res, { qrDataUrl: qr.qrDataUrl, manualKey: secret, issuer: qr.issuer });
});

api.post('/profile/2fa/verify', authenticate, async (req, res) => {
  const input = twoFactorCodeSchema.parse(req.body);
  const user = await User.findById(req.identity!.id).select('+twoFactorPendingEnc');
  if (!user || !user.twoFactorPendingEnc) {
    throw new ApiError(400, 'NO_PENDING_2FA', 'Start 2FA setup first before verifying a code.');
  }
  const secret = decryptSecret(user.twoFactorPendingEnc);
  if (!verifyTotpCode(secret, input.code)) {
    throw new ApiError(
      400,
      'INVALID_2FA_CODE',
      'The 6-digit code did not match. Please try again.',
    );
  }
  const recovery = generateRecoveryCodes();
  user.twoFactorEnabled = true;
  user.twoFactorSecretEnc = user.twoFactorPendingEnc;
  user.twoFactorPendingEnc = '';
  user.twoFactorRecoveryHashes = recovery.hashes;
  await user.save();
  ok(res, { user: publicUser(user), recoveryCodes: recovery.plain });
});

api.post('/profile/2fa/disable', authenticate, async (req, res) => {
  const input = twoFactorDisableSchema.parse(req.body);
  const user = await User.findById(req.identity!.id).select(
    '+passwordHash +twoFactorSecretEnc +twoFactorRecoveryHashes',
  );
  if (!user || !user.twoFactorEnabled) {
    throw new ApiError(400, 'NOT_ENABLED', 'Two-factor authentication is not active.');
  }
  const pwOk = await bcrypt.compare(input.password, user.passwordHash);
  if (!pwOk) throw new ApiError(400, 'INVALID_PASSWORD', 'Current password is incorrect.');
  const check = verifyUserTwoFactor(user, input.code);
  if (!check.valid) {
    throw new ApiError(400, 'INVALID_2FA_CODE', 'Invalid authenticator or recovery code.');
  }
  user.twoFactorEnabled = false;
  user.twoFactorSecretEnc = '';
  user.twoFactorPendingEnc = '';
  user.twoFactorRecoveryHashes = [];
  await user.save();
  ok(res, { user: publicUser(user) });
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
  if (populate) query = query.populate(populate, 'name email avatarUrl');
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
  const discipline = req.query.discipline
    ? z.enum(['Digital', 'Lifestyle', 'Arts', 'Impact', 'Junior']).parse(req.query.discipline)
    : '';
  if (discipline) filter.discipline = discipline;

  const useCache = process.env.NODE_ENV !== 'test';
  const cacheKey = `awards:list:${p.page}:${p.limit}:${discipline}:${p.search.toLowerCase()}`;
  res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
  res.set('Vary', 'Accept-Encoding');

  if (useCache) {
    const hit = responseCache.get(cacheKey);
    if (hit) {
      res.set('X-Cache', 'HIT');
      return ok(res, hit);
    }
  }
  const data = await list(Award, filter, p, undefined, '-reservationRevision');
  if (useCache) {
    responseCache.set(cacheKey, data, 60_000);
    res.set('X-Cache', 'MISS');
  }
  ok(res, data);
});

api.get('/awards/:id', async (req, res) => {
  const id = objectId.parse(req.params.id);
  const useCache = process.env.NODE_ENV !== 'test';
  const cacheKey = `awards:item:${id}`;
  res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
  res.set('Vary', 'Accept-Encoding');

  if (useCache) {
    const hit = responseCache.get(cacheKey);
    if (hit) {
      res.set('X-Cache', 'HIT');
      return ok(res, hit);
    }
  }
  const award = await Award.findOne({ _id: id, active: true })
    .select('-reservationRevision')
    .lean()
    .maxTimeMS(5000);
  if (!award) throw new ApiError(404, 'NOT_FOUND', 'Award category is unavailable.');
  const payload = { award };
  if (useCache) {
    responseCache.set(cacheKey, payload, 60_000);
    res.set('X-Cache', 'MISS');
  }
  ok(res, payload);
});

api.post(
  '/nominations/upload-photo',
  authenticate,
  userOnly,
  rateLimit('upload', 20, 60_000),
  upload.single('file'),
  async (req, res) => {
    if (!req.file) throw new ApiError(400, 'MISSING_FILE', 'Please choose a nominee photo.');
    const uploaded = await uploadImageBuffer(
      req.file.buffer,
      'nominations',
      `nominee-${req.identity!.id}`,
    );
    ok(res, uploaded, 201);
  },
);

api.post(
  '/nominations',
  authenticate,
  userOnly,
  rateLimit('nominate', 20, 60_000),
  async (req, res) => {
    const input = nominationSchema.parse(req.body),
      userId = req.identity!.id;
    const nominationId = `OCAI-2026-${randomUUID().toUpperCase()}`;
    let result: any;
    await mongoose.connection.transaction(
      async (session) => {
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
      {
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
        maxCommitTimeMS: 5000,
      },
    );
    ok(res, { nomination: result }, 201);
  },
);

api.get('/nominations/me', authenticate, userOnly, async (req, res) => {
  const p = paging(req.query),
    filter: any = { user: req.identity!.id };
  if (req.query.status)
    filter.status = z.enum(['Pending', 'Accepted', 'Rejected']).parse(req.query.status);
  ok(res, await list(Nomination, filter, p));
});

api.use('/admin', authenticate, adminOnly);

api.get('/admin/dashboard', async (_req, res) => {
  const [users, admins, groups, recent, awards, activities] = await Promise.all([
    User.countDocuments({ role: 'user' }).maxTimeMS(5000),
    User.countDocuments({ role: 'admin' }).maxTimeMS(5000),
    Nomination.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]).option({
      maxTimeMS: 5000,
    }),
    Nomination.find()
      .sort({ createdAt: -1, _id: -1 })
      .limit(6)
      .select('nominationId nomineeName creatorHandle awardTitle status photoUrl createdAt')
      .lean()
      .maxTimeMS(5000),
    Award.countDocuments({ active: true }).maxTimeMS(5000),
    Audit.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('actor', 'name email')
      .lean()
      .maxTimeMS(5000),
  ]);
  const counts: Record<string, number> = { Pending: 0, Accepted: 0, Rejected: 0 };
  for (const group of groups) counts[group._id] = group.count;
  ok(res, {
    users,
    admins,
    awards,
    total: Object.values(counts).reduce((a, b) => a + b, 0),
    pending: counts.Pending,
    accepted: counts.Accepted,
    rejected: counts.Rejected,
    recent,
    activities,
  });
});

function csvCell(value: unknown): string {
  const s = String(value ?? '').replace(/\r?\n/g, ' ');
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

api.get('/admin/nominations/export', async (req, res) => {
  const filter: any = {};
  if (req.query.status)
    filter.status = z.enum(['Pending', 'Accepted', 'Rejected']).parse(req.query.status);
  if (req.query.awardId) filter.award = objectId.parse(req.query.awardId);
  if (req.query.search) {
    const search = String(req.query.search).trim().slice(0, 100);
    if (search)
      filter.$or = ['nominationId', 'nomineeName', 'creatorHandle', 'email', 'awardTitle'].map(
        (key) => ({
          [key]: { $regex: escapeRegex(search), $options: 'i' },
        }),
      );
  }
  const items = await Nomination.find(filter)
    .sort({ createdAt: -1 })
    .limit(2000)
    .lean()
    .maxTimeMS(8000);
  const headers = [
    'Nomination ID',
    'Award Category',
    'Nominee Name',
    'Creator Handle',
    'Age Group',
    'Email',
    'Mobile',
    'State',
    'City',
    'Platform',
    'Social URL',
    'Status',
    'Remarks',
    'Submitted At',
  ];
  const rows = [
    headers.map(csvCell).join(','),
    ...items.map((n) =>
      [
        n.nominationId,
        n.awardTitle,
        n.nomineeName,
        n.creatorHandle,
        n.ageGroup,
        n.email,
        n.mobile,
        n.state,
        n.city,
        n.primaryPlatform,
        n.socialUrl,
        n.status,
        n.remarks,
        n.createdAt ? new Date(n.createdAt).toISOString() : '',
      ]
        .map(csvCell)
        .join(','),
    ),
  ];
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="ocai-2026-nominations.csv"');
  res.send(rows.join('\r\n'));
});

api.get('/admin/nominations', async (req, res) => {
  const p = paging(req.query),
    filter: any = {};
  if (p.search)
    filter.$or = ['nominationId', 'nomineeName', 'creatorHandle', 'email', 'awardTitle'].map(
      (key) => ({
        [key]: { $regex: escapeRegex(p.search), $options: 'i' },
      }),
    );
  if (req.query.status)
    filter.status = z.enum(['Pending', 'Accepted', 'Rejected']).parse(req.query.status);
  if (req.query.awardId) filter.award = objectId.parse(req.query.awardId);
  if (req.query.userId) filter.user = objectId.parse(req.query.userId);
  ok(res, await list(Nomination, filter, p, 'user'));
});

api.get('/admin/nominations/:id', async (req, res) => {
  const nomination = await Nomination.findById(objectId.parse(req.params.id))
    .populate('user', 'name email avatarUrl')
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
  responseCache.invalidatePrefix('awards:');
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
  responseCache.invalidatePrefix('awards:');
  ok(res, { award });
});

api.get('/admin/users', async (req, res) => {
  const p = paging(req.query),
    filter: any = { role: 'user' };
  if (p.search)
    filter.$or = ['name', 'email', 'creatorHandle'].map((key) => ({
      [key]: { $regex: escapeRegex(p.search), $options: 'i' },
    }));
  ok(
    res,
    await list(
      User,
      filter,
      p,
      undefined,
      'name email role nominationCount avatarUrl creatorHandle city state twoFactorEnabled createdAt',
    ),
  );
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

api.get('/admin/admins', async (req, res) => {
  const p = paging(req.query),
    filter: any = { role: 'admin' };
  if (p.search)
    filter.$or = ['name', 'email'].map((key) => ({
      [key]: { $regex: escapeRegex(p.search), $options: 'i' },
    }));
  const result = await list(
    User,
    filter,
    p,
    undefined,
    'name email role avatarUrl twoFactorEnabled createdAt',
  );
  ok(res, {
    items: result.items.map((u: any) => ({
      ...publicUser(u),
      _id: String(u._id),
      isSelf: String(u._id) === req.identity!.id,
    })),
    pagination: result.pagination,
  });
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
    target: admin._id,
    before: null,
    after: { name: admin.name, email: admin.email, role: 'admin' },
  });
  ok(res, { user: publicUser(admin) }, 201);
});

api.patch('/admin/admins/:id', async (req, res) => {
  const id = objectId.parse(req.params.id);
  const input = updateAdminSchema.parse(req.body);
  const target = await User.findOne({ _id: id, role: 'admin' });
  if (!target) throw new ApiError(404, 'NOT_FOUND', 'Administrator not found.');
  const before = { name: target.name, email: target.email };
  if (input.name) target.name = input.name;
  if (input.email) target.email = input.email;
  if (input.password) {
    target.passwordHash = await bcrypt.hash(input.password, 12);
    // Revoke target's sessions if another admin resets their password
    if (id !== req.identity!.id) {
      await AuthSession.deleteMany({ user: target._id });
    }
  }
  await target.save();
  await Audit.create({
    actor: req.identity!.id,
    action: 'admin.update',
    target: target._id,
    before,
    after: {
      name: target.name,
      email: target.email,
      passwordChanged: Boolean(input.password),
    },
  });
  ok(res, { user: publicUser(target) });
});

api.delete('/admin/admins/:id', async (req, res) => {
  const id = objectId.parse(req.params.id);
  if (id === req.identity!.id) {
    throw new ApiError(
      400,
      'SELF_DELETE_FORBIDDEN',
      'You cannot delete the administrator account you are currently signed in with.',
    );
  }
  const target = await User.findOne({ _id: id, role: 'admin' }).select('+avatarPublicId');
  if (!target) throw new ApiError(404, 'NOT_FOUND', 'Administrator not found.');
  await AuthSession.deleteMany({ user: target._id });
  if (target.avatarPublicId) await deleteCloudinaryAsset(target.avatarPublicId);
  await User.deleteOne({ _id: target._id });
  await Audit.create({
    actor: req.identity!.id,
    action: 'admin.delete',
    target: target._id,
    before: { name: target.name, email: target.email },
    after: null,
  });
  ok(res, { deleted: true, id });
});
