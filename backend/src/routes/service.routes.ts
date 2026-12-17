/**
 * Express router for `/api/v1/services` public consultation service search.
 */
import { Router } from 'express';
import { serviceController } from '../controllers/service.controller.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { searchServicesQuerySchema } from '../validators/service.validator.js';

export const serviceRouter = Router();

serviceRouter.get(
  '/',
  validateRequest({ query: searchServicesQuerySchema }),
  asyncHandler(serviceController.searchPublic),
);
