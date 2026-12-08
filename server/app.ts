import express from 'express';
import compression from 'compression';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import pino from 'pino';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { ZodError } from 'zod';
import { config } from './config.js';
import { api } from './routes.js';
import { ApiError, sameOrigin, rateLimit } from './security.js';

export const logger = pino({
  level: config.NODE_ENV === 'test' ? 'silent' : 'info',
  redact: [
    'password',
    'passwordHash',
    'cookie',
    'authorization',
    'MONGODB_URI',
    'CLOUDINARY_API_SECRET',
  ],
});

export const app = express();
app.disable('x-powered-by');
app.set('query parser', 'simple');
app.set('trust proxy', config.TRUST_PROXY_HOPS);

app.use(compression({ threshold: 1024 }));
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: config.NODE_ENV === 'production' ? [] : null,
      },
    },
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    crossOriginResourcePolicy: { policy: 'same-origin' },
    crossOriginEmbedderPolicy: false,
    permittedCrossDomainPolicies: { permittedPolicies: 'none' },
    hsts:
      config.NODE_ENV === 'production'
        ? { maxAge: 31_536_000, includeSubDomains: true, preload: true }
        : false,
  }),
);
app.use((_req, res, next) => {
  res.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  );
  next();
});

app.use((req, res, next) => {
  req.requestId = randomUUID();
  res.set('X-Request-Id', req.requestId);
  const start = Date.now();
  res.on('finish', () =>
    logger.info(
      {
        requestId: req.requestId,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Date.now() - start,
      },
      'request',
    ),
  );
  next();
});

app.get('/api/health', (_req, res) =>
  res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({
    success: mongoose.connection.readyState === 1,
    data: { status: mongoose.connection.readyState === 1 ? 'ready' : 'unavailable' },
  }),
);

app.use(
  '/api',
  (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  },
  sameOrigin,
  express.json({ limit: '32kb' }),
  cookieParser(),
  rateLimit('api', 300, 60_000),
  api,
);

app.use('/api', (_req, _res) => {
  throw new ApiError(404, 'NOT_FOUND', 'API route not found.');
});

if (existsSync(resolve('dist/index.html'))) {
  app.use(
    '/assets',
    express.static(resolve('dist/assets'), {
      maxAge: '1y',
      immutable: true,
      etag: true,
    }),
  );
  app.use(
    '/fonts',
    express.static(resolve('dist/fonts'), {
      maxAge: '1y',
      immutable: true,
      etag: true,
    }),
  );
  app.use(express.static(resolve('dist'), { maxAge: '1h', index: false, etag: true }));
  app.get('/{*path}', (_req, res) => {
    res.set('Cache-Control', 'no-cache').sendFile(resolve('dist/index.html'));
  });
}

app.use((error: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  let status = 500,
    code = 'INTERNAL_ERROR',
    message = 'Something went wrong. Please try again.',
    details: unknown;
  if (error instanceof ApiError) {
    status = error.status;
    code = error.code;
    message = error.message;
  } else if (error instanceof ZodError) {
    status = 400;
    code = 'VALIDATION_ERROR';
    message = 'Please check the submitted fields.';
    details = error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  } else if (error.code === 11000) {
    status = 409;
    code = 'DUPLICATE_RECORD';
    message = 'A record with these details already exists.';
  } else if (error.type === 'entity.parse.failed') {
    status = 400;
    code = 'INVALID_JSON';
    message = 'Request body must be valid JSON.';
  } else if (error.name === 'MulterError') {
    status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    code = error.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'UPLOAD_ERROR';
    message =
      error.code === 'LIMIT_FILE_SIZE'
        ? 'Image must be 5 MB or smaller.'
        : 'Unable to process uploaded file.';
  } else if (error.type === 'entity.too.large') {
    status = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Request body is too large.';
  } else if (
    error.name === 'MongoServerSelectionError' ||
    error.name === 'MongoNetworkError' ||
    error.name === 'MongoWaitQueueTimeoutError' ||
    error.code === 50
  ) {
    status = 503;
    code = 'SERVICE_BUSY';
    message = 'Service is temporarily busy. Please retry shortly.';
    res.set('Retry-After', '3');
  }
  if (status >= 500)
    logger.error(
      { requestId: req.requestId, errorName: error.name, errorCode: error.code },
      'request failed',
    );
  res.status(status).json({
    success: false,
    error: { code, message, ...(details ? { details } : {}), requestId: req.requestId },
  });
});
