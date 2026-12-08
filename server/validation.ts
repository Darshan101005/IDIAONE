import { z } from 'zod';
export const ageGroups = ['8-17', '18-25', '26-40', '41+'] as const;
const text = (min: number, max: number) => z.string().trim().min(min).max(max);
export const email = text(3, 254)
  .pipe(z.email())
  .transform((v) => v.toLowerCase());
const mobile = z
  .string()
  .trim()
  .regex(/^\+?[1-9]\d{7,14}$/, 'Enter 8–15 digits, optionally starting with +.');
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid record ID.');
export const registerSchema = z
  .object({
    name: text(2, 80),
    email,
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(72)
      .refine((v) => Buffer.byteLength(v, 'utf8') <= 72, 'Password must be at most 72 bytes.'),
  })
  .strict();
export const createAdminSchema = z
  .object({
    name: text(2, 80),
    email,
    password: z
      .string()
      .min(8)
      .max(72)
      .refine((v) => Buffer.byteLength(v, 'utf8') <= 72, 'Password must be at most 72 bytes.'),
  })
  .strict();
export const loginSchema = z.object({ email, password: z.string().min(1).max(72) }).strict();
export const nominationSchema = z
  .object({
    awardId: objectId,
    nominateFor: z.enum(['self', 'someone']),
    nomineeName: text(2, 100),
    ageGroup: z.enum(ageGroups),
    email,
    mobile,
    socialUrl: z
      .url()
      .max(500)
      .refine((v) => {
        const u = new URL(v);
        return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password;
      }, 'Use an HTTP or HTTPS profile URL.'),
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
