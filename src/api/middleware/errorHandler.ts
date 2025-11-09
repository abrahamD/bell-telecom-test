import { Request, Response, NextFunction } from 'express';
import {
  CartNotFoundError,
  InvalidItemError,
  ItemNotFoundError,
  ContextExpiredError,
} from '../../domain/errors.js';

interface ErrorResponse {
  error: {
    code: string;
    message: string;
    statusCode: number;
  };
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('Error:', err);

  let statusCode = 500;
  let errorCode = 'INTERNAL_SERVER_ERROR';
  let message = 'An unexpected error occurred';

  if (err instanceof CartNotFoundError) {
    statusCode = 404;
    errorCode = 'CART_NOT_FOUND';
    message = err.message;
  } else if (err instanceof ItemNotFoundError) {
    statusCode = 404;
    errorCode = 'ITEM_NOT_FOUND';
    message = err.message;
  } else if (err instanceof InvalidItemError) {
    statusCode = 400;
    errorCode = 'INVALID_ITEM';
    message = err.message;
  } else if (err instanceof ContextExpiredError) {
    // This should rarely happen as CartService handles context expiry
    statusCode = 500;
    errorCode = 'CONTEXT_EXPIRED';
    message = 'Cart session expired. Please try again.';
  } else if (err.message) {
    message = err.message;
  }

  const errorResponse: ErrorResponse = {
    error: {
      code: errorCode,
      message,
      statusCode,
    },
  };

  res.status(statusCode).json(errorResponse);
}
