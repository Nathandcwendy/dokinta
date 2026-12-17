/**
 * Centralized Express error-handling middleware (ADR-015).
 * Translates domain AppErrors, Zod validation failures, and MySQL constraint errors into
 * uniform `{ error: { code, message, details? } }` responses without leaking stack traces or SQL.
 */
import { type NextFunction, type Request, type Response } from 'express';
import { ZodError } from 'zod';
import { AppError, type ErrorDetail } from '../errors/AppError.js';

interface MysqlLikeError {
  code?: string;
  errno?: number;
  sqlMessage?: string;
  cause?: MysqlLikeError;
}

/**
 * Extracts a MySQL error code either directly on the error or nested under `error.cause` (Drizzle).
 */
function getMysqlError(error: unknown): MysqlLikeError | null {
  if (!error || typeof error !== 'object') {
    return null;
  }
  const err = error as MysqlLikeError;
  if (typeof err.code === 'string' && err.code.startsWith('ER_')) {
    return err;
  }
  if (err.cause && typeof err.cause.code === 'string' && err.cause.code.startsWith('ER_')) {
    return err.cause;
  }
  return null;
}

/**
 * Maps known MySQL integrity errors (unique key, foreign key restrict) to clean client responses.
 */
function mapMysqlError(mysqlError: MysqlLikeError): AppError | null {
  if (mysqlError.code === 'ER_DUP_ENTRY') {
    const sqlMsg = mysqlError.sqlMessage ?? '';
    if (sqlMsg.includes('uq_appointments_active_slot')) {
      return new AppError(
        409,
        'SLOT_ALREADY_BOOKED',
        'This consultation slot has already been booked.',
      );
    }
    if (sqlMsg.includes('uq_users_email')) {
      return new AppError(409, 'EMAIL_ALREADY_EXISTS', 'An account with this email already exists.');
    }
    if (sqlMsg.includes('uq_provider_license')) {
      return new AppError(
        409,
        'LICENSE_ALREADY_EXISTS',
        'A doctor profile with this medical license number already exists.',
      );
    }
    if (sqlMsg.includes('uq_slot_provider_start_end')) {
      return new AppError(
        409,
        'SLOT_OVERLAP',
        'An availability slot already exists for this exact time window.',
      );
    }
    if (sqlMsg.includes('uq_specialties_name') || sqlMsg.includes('uq_specialties_slug')) {
      return new AppError(
        409,
        'SPECIALTY_ALREADY_EXISTS',
        'A specialty with this name already exists.',
      );
    }
    return new AppError(409, 'DUPLICATE_RECORD', 'A conflicting record already exists.');
  }

  if (mysqlError.code === 'ER_ROW_IS_REFERENCED_2') {
    return new AppError(
      409,
      'RESOURCE_IN_USE',
      'This resource cannot be deleted because it is referenced by existing records.',
    );
  }

  return null;
}

/**
 * Terminal Express error middleware attached after all application routes.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details && err.details.length > 0 ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    const details: ErrorDetail[] = err.issues.map((issue) => ({
      field: issue.path.join('.') || undefined,
      message: issue.message,
    }));
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed.',
        details,
      },
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Request body contains malformed JSON.',
      },
    });
    return;
  }

  const mysqlError = getMysqlError(err);
  if (mysqlError) {
    const mapped = mapMysqlError(mysqlError);
    if (mapped) {
      res.status(mapped.statusCode).json({
        error: {
          code: mapped.code,
          message: mapped.message,
        },
      });
      return;
    }
  }

  // Log unexpected internal failures with structured request context (never request body or secrets).
  const errMessage = err instanceof Error ? err.message : 'Unknown error';
  console.error(
    JSON.stringify({
      level: 'error',
      event: 'unhandled_error',
      method: req.method,
      path: req.originalUrl,
      code: 'INTERNAL_SERVER_ERROR',
      message: errMessage,
    }),
  );

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred. Please try again later.',
    },
  });
}
