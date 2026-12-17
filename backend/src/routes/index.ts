/**
 * Root `/api/v1` router mounting health checks and all domain feature routers.
 */
import { Router } from 'express';
import { checkDatabaseConnection } from '../db/client.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { adminRouter } from './admin.routes.js';
import { appointmentRouter } from './appointment.routes.js';
import { authRouter } from './auth.routes.js';
import { doctorRouter } from './doctor.routes.js';
import { serviceRouter } from './service.routes.js';
import { specialtyRouter } from './specialty.routes.js';

export const apiV1Router = Router();

apiV1Router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    let database: 'up' | 'down' = 'up';
    try {
      await checkDatabaseConnection();
    } catch {
      database = 'down';
    }

    const statusCode = database === 'up' ? 200 : 503;
    res.status(statusCode).json({
      data: {
        status: database === 'up' ? 'ok' : 'degraded',
        service: 'dokinta-api',
        database,
        timestamp: new Date().toISOString(),
      },
    });
  }),
);

apiV1Router.use('/auth', authRouter);
apiV1Router.use('/specialties', specialtyRouter);
apiV1Router.use('/doctors', doctorRouter);
apiV1Router.use('/services', serviceRouter);
apiV1Router.use('/appointments', appointmentRouter);
apiV1Router.use('/admin', adminRouter);
