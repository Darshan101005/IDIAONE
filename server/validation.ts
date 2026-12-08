import { z } from 'zod';

export const ageGroups = ['8-17', '18-25', '26-40', '41+'] as const;
export const platforms = [
  'Instagram',
  'YouTube',
  'X (Twitter)',
  'LinkedIn',
  'Facebook',
  'Blog / Website',
  'Other',
] as const;

const text = (min: number, max: number) => z.string().trim().min(min).max(max);

export const email = text(3, 254)
  .pipe(z.email())
  .transform((v) => v.toLowerCase());

const mobile = z
  .string()
  .trim()
  .regex(/^\+?[1-9]\d{7,14}$/, 'Enter 8–15 digits, optionally starting with +.');

const optionalMobile = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || /^\+?[1-9]\d{7,14}$/.test(v),
    'Enter 8–15 digits, optionally starting with +.',
  );

const httpUrl = z
  .url()
  .max(500)
  .refine((v) => {
    const u = new URL(v);
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password;
  }, 'Use a valid HTTP or HTTPS URL.');

const optionalHttpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => {
    if (!v) return true;
    try {
      const u = new URL(v);
      return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password;
    } catch {
      return false;
    }
  }, 'Use a valid HTTP or HTTPS URL.');

const passwordField = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(72)
  .refine((v) => Buffer.byteLength(v, 'utf8') <= 72, 'Password must be at most 72 bytes.');

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid record ID.');

export const registerSchema = z
  .object({
    name: text(2, 80),
    email,
    password: passwordField,
  })
  .strict();

export const createAdminSchema = z
  .object({
    name: text(2, 80),
    email,
    password: passwordField,
  })
  .strict();

export const updateAdminSchema = z
  .object({
    name: text(2, 80).optional(),
    email: email.optional(),
    password: passwordField.optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Provide at least one field to update.');

export const loginSchema = z.object({ email, password: z.string().min(1).max(72) }).strict();

export const twoFactorLoginSchema = z
  .object({
    challengeToken: z.string().min(10).max(2048),
    code: z.string().trim().min(6).max(16),
  })
  .strict();

export const twoFactorCodeSchema = z
  .object({
    code: z.string().trim().min(6).max(16),
  })
  .strict();

export const twoFactorDisableSchema = z
  .object({
    password: z.string().min(1).max(72),
    code: z.string().trim().min(6).max(16),
  })
  .strict();

export const profileUpdateSchema = z
  .object({
    name: text(2, 80),
    phone: optionalMobile.default(''),
    state: z.string().trim().max(80).default(''),
    city: z.string().trim().max(80).default(''),
    creatorHandle: z.string().trim().max(80).default(''),
    socialUrl: optionalHttpUrl.default(''),
    bio: z.string().trim().max(600).default(''),
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(72),
    newPassword: passwordField,
  })
  .strict();

export const nominationSchema = z
  .object({
    awardId: objectId,
    nominateFor: z.enum(['self', 'someone']),
    nomineeName: text(2, 100),
    creatorHandle: z.string().trim().max(80).optional().default(''),
    gender: z.enum(['', 'Male', 'Female', 'Other', 'Prefer not to say']).optional().default(''),
    ageGroup: z.enum(ageGroups),
    email,
    mobile,
    whatsappAvailable: z.boolean().optional().default(true),
    alternateMobile: optionalMobile.optional().default(''),
    state: z.string().trim().max(80).optional().default(''),
    city: z.string().trim().max(80).optional().default(''),
    primaryPlatform: z.enum(platforms).optional().default('Instagram'),
    socialUrl: httpUrl,
    additionalLinks: z
      .object({
        instagram: optionalHttpUrl.optional(),
        youtube: optionalHttpUrl.optional(),
        linkedin: optionalHttpUrl.optional(),
        x: optionalHttpUrl.optional(),
        portfolio: optionalHttpUrl.optional(),
      })
      .strict()
      .optional(),
    photoUrl: optionalHttpUrl.optional().default(''),
    photoPublicId: z.string().trim().max(200).optional().default(''),
    introVideoUrl: optionalHttpUrl.optional().default(''),
    bio: text(30, 2000),
    guardian: z
      .object({
        name: text(2, 100),
        relationship: text(2, 50),
        email,
        mobile,
        consent: z.literal(true),
      })
      .strict()
      .optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.ageGroup === '8-17' && !v.guardian)
      ctx.addIssue({
        code: 'custom',
        path: ['guardian'],
        message: 'Parent or legal guardian information and consent are required.',
      });
    if (v.ageGroup !== '8-17' && v.guardian)
      ctx.addIssue({
        code: 'custom',
        path: ['guardian'],
        message: 'Guardian information is only collected for minors.',
      });
  });

export const awardSchema = z
  .object({
    title: text(4, 100),
    description: text(20, 1000),
    eligibility: text(10, 1000),
    discipline: z.enum(['Digital', 'Lifestyle', 'Arts', 'Impact', 'Junior']),
    ageGroups: z
      .array(z.enum(ageGroups))
      .min(1)
      .max(4)
      .refine((v) => new Set(v).size === v.length),
    active: z.boolean().default(true),
  })
  .strict();

export const statusSchema = z
  .object({
    status: z.enum(['Pending', 'Accepted', 'Rejected']),
    remarks: text(0, 1000),
    revision: z.number().int().nonnegative(),
  })
  .strict();

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  search: text(0, 100).default(''),
});

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
