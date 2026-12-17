/**
 * Async Express route wrapper that forwards rejected promises to centralized error middleware.
 */
import { type NextFunction, type Request, type RequestHandler, type Response } from 'express';

type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<void> | void;

/**
 * Wraps an async Express controller so unhandled rejections are passed to `next(err)`.
 */
export function asyncHandler(handler: AsyncRequestHandler): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
