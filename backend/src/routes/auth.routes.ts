/**
 * Express router for `/api/v1/auth` authentication and current-user endpoints.
 */
import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { loginSchema, registerSchema, updateMeSchema } from '../validators/auth.validator.js';

export const authRouter = Router();

authRouter.post(
  '/register',
  authRateLimiter,
  validateRequest({ body: registerSchema }),
  asyncHandler(authController.register),
);

authRouter.post(
  '/login',
  authRateLimiter,
  validateRequest({ body: loginSchema }),
  asyncHandler(authController.login),
);

authRouter.get('/me', authenticate, asyncHandler(authController.getMe));

authRouter.patch(
  '/me',
  authenticate,
  validateRequest({ body: updateMeSchema }),
  asyncHandler(authController.updateMe),
);
