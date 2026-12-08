export type User = {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  nominationCount: number;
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
export type Guardian = {
  name: string;
  relationship: string;
  email: string;
  mobile: string;
  consent: boolean;
};
export type Nomination = {
  _id: string;
  nominationId: string;
  award: string;
  awardTitle: string;
  nominateFor: string;
  nomineeName: string;
  ageGroup: string;
  mobile: string;
  email: string;
  socialUrl: string;
  bio: string;
  guardian?: Guardian;
  status: 'Pending' | 'Accepted' | 'Rejected';
  remarks: string;
  revision: number;
  createdAt: string;
  user: string | { _id: string; name: string; email: string };
};
export type PageData<T> = {
  items: T[];
  pagination: { page: number; limit: number; total: number; pages: number };
};
export type Stats = {
  users: number;
  awards: number;
  total: number;
  pending: number;
  accepted: number;
  rejected: number;
  recent: Nomination[];
};
