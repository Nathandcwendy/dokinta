/**
 * JWT signing and verification utilities for Bearer token authentication (ADR-016).
 */
import jwt, { type SignOptions } from 'jsonwebtoken';
import { type UserRole } from '../config/constants.js';
import { env } from '../config/env.js';
import { UnauthorizedError } from '../errors/AppError.js';

export interface AccessTokenPayload {
  sub: number;
  role: UserRole;
  email: string;
}

interface RawJwtPayload extends jwt.JwtPayload {
  sub?: string;
  role?: UserRole;
  email?: string;
}

/**
 * Signs a short/medium-lived Bearer JWT containing minimal identity claims.
 */
export function signAccessToken(payload: AccessTokenPayload): string {
  const options: SignOptions = {
    subject: String(payload.sub),
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign({ role: payload.role, email: payload.email }, env.JWT_SECRET, options);
}

/**
 * Verifies a Bearer JWT signature and expiration, returning typed identity claims.
 * @throws {UnauthorizedError} When the token is missing, malformed, or expired.
 */
export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as RawJwtPayload;
    const sub = Number(decoded.sub);
    if (!Number.isInteger(sub) || sub <= 0 || !decoded.role || !decoded.email) {
      throw new UnauthorizedError('Invalid authentication token payload.', 'INVALID_TOKEN');
    }
    return {
      sub,
      role: decoded.role,
      email: decoded.email,
    };
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    if (error instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError('Authentication token has expired.', 'TOKEN_EXPIRED');
    }
    throw new UnauthorizedError('Invalid authentication token.', 'INVALID_TOKEN');
  }
}
