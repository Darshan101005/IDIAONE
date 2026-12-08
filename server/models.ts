import mongoose, { Schema } from 'mongoose';
const options = { timestamps: true, versionKey: false } as const;
const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    nominationCount: { type: Number, default: 0, min: 0, max: 2 },
  },
  options,
);
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ createdAt: -1, _id: -1 });
userSchema.index({ role: 1, createdAt: -1, _id: -1 });
const awardSchema = new Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true },
    description: { type: String, required: true },
    eligibility: { type: String, required: true },
    discipline: { type: String, required: true },
    ageGroups: [String],
    active: { type: Boolean, default: true },
    reservationRevision: { type: Number, default: 0 },
  },
  options,
);
awardSchema.index({ slug: 1 }, { unique: true });
awardSchema.index({ active: 1, discipline: 1, createdAt: -1, _id: -1 });
const nominationSchema = new Schema(
  {
    nominationId: { type: String, required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    award: { type: Schema.Types.ObjectId, ref: 'Award', required: true },
    awardTitle: { type: String, required: true },
    nominateFor: { type: String, enum: ['self', 'someone'], required: true },
    nomineeName: { type: String, required: true },
    ageGroup: { type: String, enum: ['8-17', '18-25', '26-40', '41+'], required: true },
    mobile: { type: String, required: true },
    email: { type: String, required: true },
    socialUrl: { type: String, required: true },
    bio: { type: String, required: true },
    guardian: {
      type: new Schema(
        { name: String, relationship: String, email: String, mobile: String, consent: Boolean },
        { _id: false },
      ),
      default: undefined,
    },
    status: { type: String, enum: ['Pending', 'Accepted', 'Rejected'], default: 'Pending' },
    remarks: { type: String, default: '' },
    revision: { type: Number, default: 0 },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
  },
  options,
);
nominationSchema.index({ nominationId: 1 }, { unique: true });
nominationSchema.index({ user: 1, award: 1 }, { unique: true });
nominationSchema.index({ user: 1, createdAt: -1, _id: -1 });
nominationSchema.index({ status: 1, createdAt: -1, _id: -1 });
nominationSchema.index({ createdAt: -1, _id: -1 });
const sessionSchema = new Schema(
  {
    _id: String,
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
sessionSchema.index({ user: 1 });
const rateSchema = new Schema(
  { _id: String, count: Number, expiresAt: Date },
  { versionKey: false },
);
rateSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const auditSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: String,
    target: { type: Schema.Types.ObjectId, required: true },
    before: Schema.Types.Mixed,
    after: Schema.Types.Mixed,
  },
  { timestamps: true, versionKey: false },
);
auditSchema.index({ target: 1, createdAt: -1 });
export const User = mongoose.model('User', userSchema);
export const Award = mongoose.model('Award', awardSchema);
export const Nomination = mongoose.model('Nomination', nominationSchema);
export const AuthSession = mongoose.model('AuthSession', sessionSchema);
export const RateBucket = mongoose.model('RateBucket', rateSchema);
export const Audit = mongoose.model('Audit', auditSchema);
export async function ensureIndexes() {
  for (const model of [User, Award, Nomination, AuthSession, RateBucket, Audit])
    await model.createIndexes();
}
