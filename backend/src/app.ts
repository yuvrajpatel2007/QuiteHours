import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { aiRouter } from './routes/ai.js';
import { favouritesRouter } from './routes/favourites.js';
import { notificationsRouter } from './routes/notifications.js';
import { placesRouter } from './routes/places.js';
import { profileRouter } from './routes/profile.js';
import { quietnessRouter } from './routes/quietness.js';
import { statusRouter } from './routes/status.js';

export function createApp() {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  const generalLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  });

  const expensiveApiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please wait a moment before searching again.',
    },
  });

  app.use('/api', generalLimiter);
  app.use('/api', statusRouter);
  app.use('/api/places', expensiveApiLimiter, placesRouter);
  app.use('/api/ai', expensiveApiLimiter, aiRouter);
  app.use('/api/quietness', quietnessRouter);
  app.use('/api/favourites', favouritesRouter);
  app.use('/api/profile', profileRouter);
  app.use('/api/notifications', notificationsRouter);

  app.use(errorHandler);
  return app;
}
