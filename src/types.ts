export type User = {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  nominationCount: number;
  avatarUrl?: string;
  phone?: string;
  city?: string;
  state?: string;
  creatorHandle?: string;
  socialUrl?: string;
  bio?: string;
  twoFactorEnabled?: boolean;
  createdAt?: string;
};

export type AdminUserItem = User & {
  _id: string;
  isSelf: boolean;
};

export type SessionItem = {
  id: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  expiresAt: string;
  current: boolean;
};

export type Award = {
  _id: string;
  title: string;
  slug: string;
  description: string;
  eligibility: string;
  discipline: string;
  ageGroups: string[];
  active: boolean;
  createdAt: string;
};

export type Nomination = {
  _id: string;
  nominationId: string;
  award: string;
  awardTitle: string;
  nominateFor: 'self' | 'someone';
  nomineeName: string;
  creatorHandle?: string;
  gender?: string;
  ageGroup: string;
  mobile: string;
  whatsappAvailable?: boolean;
  alternateMobile?: string;
  email: string;
  state?: string;
  city?: string;
  primaryPlatform?: string;
  socialUrl: string;
  additionalLinks?: {
    instagram?: string;
    youtube?: string;
    linkedin?: string;
    x?: string;
    portfolio?: string;
  };
  photoUrl?: string;
  introVideoUrl?: string;
  bio: string;
  guardian?: {
    name: string;
    relationship: string;
    email: string;
    mobile: string;
    consent: boolean;
  };
  status: 'Pending' | 'Accepted' | 'Rejected';
  remarks: string;
  revision: number;
  reviewedAt?: string;
  createdAt: string;
  user?: { _id: string; name: string; email: string; avatarUrl?: string };
};

export type PageData<T> = {
  items: T[];
  pagination: { page: number; limit: number; total: number; pages: number };
};

export type AuditActivity = {
  _id: string;
  action: string;
  createdAt: string;
  actor?: { name: string; email: string };
  after?: Record<string, unknown>;
};

export type Stats = {
  users: number;
  admins: number;
  awards: number;
  total: number;
  pending: number;
  accepted: number;
  rejected: number;
  recent: Nomination[];
  activities?: AuditActivity[];
};
