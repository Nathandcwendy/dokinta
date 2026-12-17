/**
 * HTTP controllers for `/api/v1/auth` routes.
 */
import { type Request, type Response } from 'express';
import { authService } from '../services/auth.service.js';
import {
  type LoginInput,
  type RegisterInput,
  type UpdateMeInput,
} from '../validators/auth.validator.js';

export const authController = {
  /** POST /api/v1/auth/register */
  async register(req: Request, res: Response): Promise<void> {
    const input = req.validated!.body as RegisterInput;
    const result = await authService.register(input);
    res.status(201).json({ data: result });
  },

  /** POST /api/v1/auth/login */
  async login(req: Request, res: Response): Promise<void> {
    const input = req.validated!.body as LoginInput;
    const result = await authService.login(input);
    res.status(200).json({ data: result });
  },

  /** GET /api/v1/auth/me */
  async getMe(req: Request, res: Response): Promise<void> {
    const result = await authService.getCurrentUser(req.user!.id);
    res.status(200).json({ data: result });
  },

  /** PATCH /api/v1/auth/me */
  async updateMe(req: Request, res: Response): Promise<void> {
    const input = req.validated!.body as UpdateMeInput;
    const result = await authService.updateCurrentUser(req.user!.id, input);
    res.status(200).json({ data: result });
  },
};
