/**
 * Express router for `/api/v1/specialties` catalog endpoints.
 */
import { Router } from 'express';
import { specialtyController } from '../controllers/specialty.controller.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { idParamSchema } from '../validators/common.validator.js';
import {
  createSpecialtySchema,
  updateSpecialtySchema,
} from '../validators/specialty.validator.js';

export const specialtyRouter = Router();

specialtyRouter.get('/', asyncHandler(specialtyController.list));

specialtyRouter.post(
  '/',
  authenticate,
  requireRole('admin'),
  validateRequest({ body: createSpecialtySchema }),
  asyncHandler(specialtyController.create),
);

specialtyRouter.patch(
  '/:id',
  authenticate,
  requireRole('admin'),
  validateRequest({ params: idParamSchema, body: updateSpecialtySchema }),
  asyncHandler(specialtyController.update),
);

specialtyRouter.delete(
  '/:id',
  authenticate,
  requireRole('admin'),
  validateRequest({ params: idParamSchema }),
  asyncHandler(specialtyController.remove),
);
