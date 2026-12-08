import { createHash, randomUUID } from 'node:crypto';
import type { Request, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { AuthSession, RateBucket, User } from './models.js';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export type Identity = { id: string; role: string; sessionId: string };

declare global {
  namespace Express {
    interface Request {
      identity?: Identity;
      requestId: string;
    }
  }
}

export const publicUser = (user: any) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
  nominationCount: user.nominationCount ?? 0,
  avatarUrl: user.avatarUrl ?? '',
  phone: user.phone ?? '',
  city: user.city ?? '',
  state: user.state ?? '',
  creatorHandle: user.creatorHandle ?? '',
  socialUrl: user.socialUrl ?? '',
  bio: user.bio ?? '',
  twoFactorEnabled: Boolean(user.twoFactorEnabled),
  createdAt: user.createdAt,
});

export async function issueSession(user: any, res: any, req?: Request) {
  const sessionId = randomUUID();
  await AuthSession.create({
    _id: sessionId,
    user: user._id,
    userAgent: req?.get('user-agent')?.slice(0, 240) ?? '',
    ip: req?.ip ?? '',
    expiresAt: new Date(Date.now() + 7 * 24 * 3600_000),
  });
  const token = jwt.sign({}, config.JWT_SECRET, {
    algorithm: 'HS256',
    subject: String(user._id),
    jwtid: sessionId,
    expiresIn: '7d',
    issuer: 'idiaone',
    audience: 'ocai',
  });
  res.cookie('ocai_session', token, {
    httpOnly: true,
    secure: config.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 3600_000,
    path: '/',
  });
}

export function issueTwoFactorChallenge(userId: string): string {
  return jwt.sign({ purpose: '2fa' }, config.JWT_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    jwtid: randomUUID(),
    expiresIn: '5m',
    issuer: 'idiaone',
    audience: 'ocai-2fa',
  });
}

export function verifyTwoFactorChallenge(token: string): string {
  try {
    const claims = jwt.verify(token, config.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'idiaone',
      audience: 'ocai-2fa',
    }) as jwt.JwtPayload;
    if (claims.purpose !== '2fa' || !claims.sub) {
      throw new Error('Invalid challenge');
    }
    return claims.sub;
  } catch {
    throw new ApiError(
      401,
      'CHALLENGE_EXPIRED',
      'Verification window expired. Please sign in again.',
    );
  }
}

export const authenticate: RequestHandler = async (req, _res, next) => {
  const token = req.cookies.ocai_session;
  if (!token) throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in to continue.');
  let claims: jwt.JwtPayload;
  try {
    claims = jwt.verify(token, config.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'idiaone',
      audience: 'ocai',
    }) as jwt.JwtPayload;
  } catch {
    throw new ApiError(401, 'SESSION_EXPIRED', 'Your session expired. Please sign in again.');
  }
  const session = await AuthSession.findOne({
    _id: claims.jti,
    user: claims.sub,
    expiresAt: { $gt: new Date() },
  })
    .lean()
    .maxTimeMS(5000);
  if (!session)
    throw new ApiError(401, 'SESSION_EXPIRED', 'Your session expired. Please sign in again.');
  const user = await User.findById(claims.sub).select('role').lean().maxTimeMS(5000);
  if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in again.');
  req.identity = { id: String(user._id), role: user.role!, sessionId: claims.jti! };
  next();
};

export const adminOnly: RequestHandler = (req, _res, next) => {
  if (req.identity?.role !== 'admin')
    throw new ApiError(403, 'FORBIDDEN', 'Administrator access is required.');
  next();
};

export const userOnly: RequestHandler = (req, _res, next) => {
  if (req.identity?.role !== 'user')
    throw new ApiError(
      403,
      'CREATOR_ONLY',
      'Administrator accounts cannot submit award nominations. Sign in with a creator account.',
    );
  next();
};

export const sameOrigin: RequestHandler = (req, _res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  const allowed = new Set<string>([config.APP_ORIGIN]);
  if (process.env.VERCEL_URL) allowed.add(`https://${process.env.VERCEL_URL}`);
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL)
    allowed.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  if (!origin || !allowed.has(origin))
    throw new ApiError(403, 'ORIGIN_REJECTED', 'The request origin is not allowed.');
  next();
};

export function rateLimit(scope: string, limit: number, windowMs: number): RequestHandler {
  return async (req, res, next) => {
    const now = Date.now(),
      window = Math.floor(now / windowMs);
    const key = createHash('sha256')
      .update(`${scope}:${req.identity?.id ?? req.ip}:${window}`)
      .digest('hex');
    let bucket;
    try {
      bucket = await RateBucket.findOneAndUpdate(
        { _id: key },
        { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * windowMs) } },
        { upsert: true, new: true },
      )
        .lean()
        .maxTimeMS(3000);
    } catch (e: any) {
      if (e.code !== 11000) throw e;
      bucket = await RateBucket.findOneAndUpdate(
        { _id: key },
        { $inc: { count: 1 } },
        { new: true },
      )
        .lean()
        .maxTimeMS(3000);
    }
    if (!bucket || bucket.count! > limit) {
      res.set('Retry-After', String(Math.ceil(((window + 1) * windowMs - now) / 1000)));
      throw new ApiError(429, 'RATE_LIMITED', 'Too many requests. Please try again shortly.');
    }
    next();
  };
}
