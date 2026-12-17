/**
 * Express router for `/api/v1/admin` routes (restricted strictly to the `admin` role).
 */
import { Router } from 'express';
import { adminController } from '../controllers/admin.controller.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  adminListDoctorsQuerySchema,
  adminListUsersQuerySchema,
  adminUpdateDoctorVerificationSchema,
  adminUpdateUserStatusSchema,
} from '../validators/admin.validator.js';
import { idParamSchema } from '../validators/common.validator.js';

export const adminRouter = Router();

adminRouter.use(authenticate, requireRole('admin'));

adminRouter.get('/overview', asyncHandler(adminController.getOverview));

adminRouter.get(
  '/doctors',
  validateRequest({ query: adminListDoctorsQuerySchema }),
  asyncHandler(adminController.listDoctors),
);

adminRouter.patch(
  '/doctors/:id/verification',
  validateRequest({ params: idParamSchema, body: adminUpdateDoctorVerificationSchema }),
  asyncHandler(adminController.updateDoctorVerification),
);

adminRouter.get(
  '/users',
  validateRequest({ query: adminListUsersQuerySchema }),
  asyncHandler(adminController.listUsers),
);

adminRouter.patch(
  '/users/:id/status',
  validateRequest({ params: idParamSchema, body: adminUpdateUserStatusSchema }),
  asyncHandler(adminController.updateUserStatus),
);
