/**
 * Express router for `/api/v1/appointments` booking, listing, status management, and cancellation.
 */
import { Router } from 'express';
import { appointmentController } from '../controllers/appointment.controller.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  cancelAppointmentSchema,
  createAppointmentSchema,
  listAppointmentsQuerySchema,
  updateAppointmentStatusSchema,
} from '../validators/appointment.validator.js';
import { idParamSchema } from '../validators/common.validator.js';

export const appointmentRouter = Router();

appointmentRouter.use(authenticate);

appointmentRouter.post(
  '/',
  requireRole('patient'),
  validateRequest({ body: createAppointmentSchema }),
  asyncHandler(appointmentController.book),
);

appointmentRouter.get(
  '/',
  validateRequest({ query: listAppointmentsQuerySchema }),
  asyncHandler(appointmentController.list),
);

appointmentRouter.get(
  '/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(appointmentController.getById),
);

appointmentRouter.patch(
  '/:id/status',
  requireRole('doctor'),
  validateRequest({ params: idParamSchema, body: updateAppointmentStatusSchema }),
  asyncHandler(appointmentController.updateStatus),
);

appointmentRouter.patch(
  '/:id/cancel',
  validateRequest({ params: idParamSchema, body: cancelAppointmentSchema }),
  asyncHandler(appointmentController.cancel),
);
