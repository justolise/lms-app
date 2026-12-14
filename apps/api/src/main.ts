import { config } from 'dotenv';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import express from 'express';
import { AppModule } from './app.module.js';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import {
  compileOriginAllowlist,
  isCsrfOriginValid,
  isOriginAllowed,
  parseAllowedOrigins,
} from './common/security/origin-policy.js';

if (process.env.NODE_ENV !== 'production') {
  config({
    path: '../../.env',
    override: false,
  });
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Trust proxy for reverse proxies (Next.js rewrites, nginx, Cloudflare)
  app.set('trust proxy', 1);

  // Security headers via Helmet
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
          fontSrc: ["'self'"],
          objectSrc: ["'none'"],
          mediaSrc: ["'self'"],
          frameSrc: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      dnsPrefetchControl: { allow: false },
      frameguard: { action: 'deny' },
      hidePoweredBy: true,
      hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true,
      },
      ieNoOpen: true,
      noSniff: true,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      xssFilter: true,
    }),
  );

  // Body parser size limits to prevent Denial-of-Service attacks
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ limit: '1mb', extended: true }));

  // Versioned API prefix (/api/v1/*) with backwards-compatible /api/* aliasing
  app.use((req: express.Request, _res: express.Response, next: express.NextFunction) => {
    if (req.url === '/api/v1' || req.url.startsWith('/api/v1/')) {
      req.url = `/api${req.url.slice('/api/v1'.length)}`;
    }
    next();
  });

  // Prevent browser & proxy caching of sensitive API responses (patron data, tokens, loan status)
  app.use((_req: express.Request, res: express.Response, next: express.NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  // CORS and CSRF Origin policy dynamically resolved from environment (.env)
  const allowedOrigins = parseAllowedOrigins(
    process.env.CORS_ALLOWED_ORIGINS,
    process.env.FRONTEND_URL,
  );
  const originAllowlist = compileOriginAllowlist(allowedOrigins);

  app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (
      !isCsrfOriginValid(
        req.method,
        req.headers.cookie,
        req.headers.origin,
        req.headers.referer,
        originAllowlist,
      )
    ) {
      res.status(403).json({
        statusCode: 403,
        message: 'Cross-site request origin not permitted',
      });
      return;
    }
    next();
  });

  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin) {
        return callback(null, true);
      }
      if (isOriginAllowed(origin, originAllowlist)) {
        return callback(null, true);
      }
      return callback(
        new Error(`CORS origin '${origin}' not permitted by server configuration`),
        false,
      );
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'X-Correlation-ID'],
    exposedHeaders: ['Retry-After', 'X-Correlation-ID'],
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );


  // Global exception filter for secure error handling and logging
  app.useGlobalFilters(new HttpExceptionFilter());

  app.enableShutdownHooks();

  await app.listen(process.env.PORT ?? 3000);
}

bootstrap().catch((error: unknown) => {
  console.error('Application failed to start:', error);
  process.exit(1);
});
