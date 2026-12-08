import mongoose, { Schema } from 'mongoose';

const options = { timestamps: true, versionKey: false } as const;

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    nominationCount: { type: Number, default: 0, min: 0, max: 2 },
    avatarUrl: { type: String, default: '' },
    avatarPublicId: { type: String, default: '', select: false },
    phone: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    creatorHandle: { type: String, default: '' },
    socialUrl: { type: String, default: '' },
    bio: { type: String, default: '' },
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecretEnc: { type: String, default: '', select: false },
    twoFactorPendingEnc: { type: String, default: '', select: false },
    twoFactorRecoveryHashes: { type: [String], default: [], select: false },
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
awardSchema.index({ active: 1, createdAt: -1, _id: -1 });
awardSchema.index({ active: 1, discipline: 1, createdAt: -1, _id: -1 });

const nominationSchema = new Schema(
  {
    nominationId: { type: String, required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    award: { type: Schema.Types.ObjectId, ref: 'Award', required: true },
    awardTitle: { type: String, required: true },
    nominateFor: { type: String, enum: ['self', 'someone'], required: true },
    nomineeName: { type: String, required: true },
    creatorHandle: { type: String, default: '' },
    gender: {
      type: String,
      enum: ['', 'Male', 'Female', 'Other', 'Prefer not to say'],
      default: '',
    },
    ageGroup: { type: String, enum: ['8-17', '18-25', '26-40', '41+'], required: true },
    mobile: { type: String, required: true },
    whatsappAvailable: { type: Boolean, default: true },
    alternateMobile: { type: String, default: '' },
    email: { type: String, required: true },
    state: { type: String, default: '' },
    city: { type: String, default: '' },
    primaryPlatform: { type: String, default: 'Instagram' },
    socialUrl: { type: String, required: true },
    additionalLinks: {
      type: new Schema(
        {
          instagram: String,
          youtube: String,
          linkedin: String,
          x: String,
          portfolio: String,
        },
        { _id: false },
      ),
      default: undefined,
    },
    photoUrl: { type: String, default: '' },
    photoPublicId: { type: String, default: '' },
    introVideoUrl: { type: String, default: '' },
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
nominationSchema.index({ user: 1, status: 1, createdAt: -1, _id: -1 });
nominationSchema.index({ award: 1, createdAt: -1, _id: -1 });
nominationSchema.index({ status: 1, createdAt: -1, _id: -1 });
nominationSchema.index({ createdAt: -1, _id: -1 });

const sessionSchema = new Schema(
  {
    _id: String,
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    userAgent: { type: String, default: '' },
    ip: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
sessionSchema.index({ user: 1, expiresAt: 1 });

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
auditSchema.index({ createdAt: -1 });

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
