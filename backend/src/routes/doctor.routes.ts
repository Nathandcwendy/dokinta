/**
 * Express router for `/api/v1/doctors` public discovery and `/api/v1/doctors/me/*` doctor management.
 * Static `/me/*` routes are registered before `/:id` so Express never parses `"me"` as a numeric ID.
 */
import { Router } from 'express';
import { doctorController } from '../controllers/doctor.controller.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { idParamSchema } from '../validators/common.validator.js';
import {
  searchDoctorsQuerySchema,
  upsertDoctorProfileSchema,
} from '../validators/doctor.validator.js';
import {
  createServiceSchema,
  updateServiceSchema,
} from '../validators/service.validator.js';
import {
  bulkCreateSlotsSchema,
  createSlotSchema,
  listSlotsQuerySchema,
  updateSlotSchema,
} from '../validators/slot.validator.js';

export const doctorRouter = Router();

/* --- Doctor Self-Management Routes (/doctors/me/*) --- */

doctorRouter.get(
  '/me/profile',
  authenticate,
  requireRole('doctor'),
  asyncHandler(doctorController.getOwnProfile),
);

doctorRouter.put(
  '/me/profile',
  authenticate,
  requireRole('doctor'),
  validateRequest({ body: upsertDoctorProfileSchema }),
  asyncHandler(doctorController.upsertOwnProfile),
);

doctorRouter.get(
  '/me/dashboard',
  authenticate,
  requireRole('doctor'),
  asyncHandler(doctorController.getOwnDashboard),
);

doctorRouter.get(
  '/me/services',
  authenticate,
  requireRole('doctor'),
  asyncHandler(doctorController.listOwnServices),
);

doctorRouter.post(
  '/me/services',
  authenticate,
  requireRole('doctor'),
  validateRequest({ body: createServiceSchema }),
  asyncHandler(doctorController.createOwnService),
);

doctorRouter.patch(
  '/me/services/:id',
  authenticate,
  requireRole('doctor'),
  validateRequest({ params: idParamSchema, body: updateServiceSchema }),
  asyncHandler(doctorController.updateOwnService),
);

doctorRouter.delete(
  '/me/services/:id',
  authenticate,
  requireRole('doctor'),
  validateRequest({ params: idParamSchema }),
  asyncHandler(doctorController.deleteOwnService),
);

doctorRouter.get(
  '/me/slots',
  authenticate,
  requireRole('doctor'),
  validateRequest({ query: listSlotsQuerySchema }),
  asyncHandler(doctorController.listOwnSlots),
);

doctorRouter.post(
  '/me/slots',
  authenticate,
  requireRole('doctor'),
  validateRequest({ body: createSlotSchema }),
  asyncHandler(doctorController.createOwnSlot),
);

doctorRouter.post(
  '/me/slots/bulk',
  authenticate,
  requireRole('doctor'),
  validateRequest({ body: bulkCreateSlotsSchema }),
  asyncHandler(doctorController.bulkCreateOwnSlots),
);

doctorRouter.patch(
  '/me/slots/:id',
  authenticate,
  requireRole('doctor'),
  validateRequest({ params: idParamSchema, body: updateSlotSchema }),
  asyncHandler(doctorController.updateOwnSlot),
);

doctorRouter.delete(
  '/me/slots/:id',
  authenticate,
  requireRole('doctor'),
  validateRequest({ params: idParamSchema }),
  asyncHandler(doctorController.deleteOwnSlot),
);

/* --- Public Doctor Discovery Routes --- */

doctorRouter.get(
  '/',
  validateRequest({ query: searchDoctorsQuerySchema }),
  asyncHandler(doctorController.searchPublic),
);

doctorRouter.get(
  '/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(doctorController.getPublicById),
);

doctorRouter.get(
  '/:id/slots',
  validateRequest({ params: idParamSchema, query: listSlotsQuerySchema }),
  asyncHandler(doctorController.getPublicSlots),
);
