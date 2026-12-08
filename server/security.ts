import { createHash, randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { config } from './config';
import { AuthSession, RateBucket, User } from './models';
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
  nominationCount: user.nominationCount,
});
export async function issueSession(user: any, res: any) {
  const sessionId = randomUUID();
  await AuthSession.create({
    _id: sessionId,
    user: user._id,
    expiresAt: new Date(Date.now() + 3600_000),
  });
  const token = jwt.sign({}, config.JWT_SECRET, {
    algorithm: 'HS256',
    subject: String(user._id),
    jwtid: sessionId,
    expiresIn: '1h',
    issuer: 'idiaone',
    audience: 'ocai',
  });
  res.cookie('ocai_session', token, {
    httpOnly: true,
    secure: config.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 3600_000,
    path: '/',
  });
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
export const sameOrigin: RequestHandler = (req, _res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('origin') !== config.APP_ORIGIN)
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
