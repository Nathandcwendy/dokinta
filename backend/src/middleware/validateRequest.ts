/**
 * Reusable Zod request validation middleware (ADR-005).
 * Parses `body`, `query`, and/or `params` against schemas and stores typed values on `req.validated`.
 */
import { type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import { type ZodTypeAny } from 'zod';

interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

/**
 * Validates incoming request segments and forwards Zod errors to centralized `errorHandler`.
 */
export function validateRequest(schemas: ValidationSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      req.validated = req.validated ?? {};
      if (schemas.params) {
        req.validated.params = schemas.params.parse(req.params);
      }
      if (schemas.query) {
        req.validated.query = schemas.query.parse(req.query);
      }
      if (schemas.body) {
        req.validated.body = schemas.body.parse(req.body);
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}
