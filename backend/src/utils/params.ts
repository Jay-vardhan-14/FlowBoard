import { Request } from 'express';

/**
 * Type-safe param extraction from Express request.
 * Express types params as `string | string[]` but with standard
 * route definitions (no regex), params are always strings.
 * Zod validation middleware further guarantees these are valid.
 */
export function param(req: Request, key: string): string {
  const val = req.params[key];
  if (typeof val !== 'string') {
    throw new Error(`Expected string param "${key}", got ${typeof val}`);
  }
  return val;
}
