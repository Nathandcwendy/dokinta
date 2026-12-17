/**
 * Bearer JWT authentication and role-based access control (RBAC) middleware (ADR-016).
 * Verifies the live user record on each authenticated request so Admin account suspensions take immediate effect.
 */
import { type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import { type UserRole } from '../config/constants.js';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError.js';
import { userRepository } from '../repositories/user.repository.js';
import { verifyAccessToken } from '../utils/jwt.js';

/**
 * Extracts and verifies the `Authorization: Bearer <token>` header and loads the active user.
 */
export const authenticate: RequestHandler = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or malformed Authorization header.', 'UNAUTHORIZED');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedError('Authentication token is required.', 'UNAUTHORIZED');
    }

    const payload = verifyAccessToken(token);
    const user = await userRepository.findById(payload.sub);

    if (!user) {
      throw new UnauthorizedError('Account no longer exists.', 'UNAUTHORIZED');
    }
    if (!user.isActive) {
      throw new ForbiddenError(
        'Your account has been deactivated. Please contact support.',
        'ACCOUNT_INACTIVE',
      );
    }

    req.user = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      isActive: user.isActive,
    };

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Restricts an authenticated route to users holding one of the permitted roles.
 */
export function requireRole(...allowedRoles: UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required.', 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new ForbiddenError(
          `This action requires one of the following roles: ${allowedRoles.join(', ')}.`,
          'INSUFFICIENT_ROLE',
        ),
      );
      return;
    }

    next();
  };
}
