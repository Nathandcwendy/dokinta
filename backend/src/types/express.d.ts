/**
 * Express Request type augmentations for authenticated user context and Zod-validated payloads.
 */
import { type UserRole } from '../config/constants.js';

export interface AuthenticatedUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      validated?: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
      };
    }
  }
}

export {};
