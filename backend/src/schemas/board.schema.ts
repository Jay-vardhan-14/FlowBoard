import { z } from 'zod';

export const createBoardSchema = z.object({
  name: z
    .string()
    .min(1, 'Board name is required')
    .max(100, 'Board name must be 100 characters or fewer'),
  description: z.string().max(5000).optional().nullable(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex color (e.g. #FF5733)')
    .optional()
    .nullable(),
});

export const updateBoardSchema = z.object({
  name: z
    .string()
    .min(1, 'Board name is required')
    .max(100, 'Board name must be 100 characters or fewer')
    .optional(),
  description: z.string().max(5000).optional().nullable(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex color')
    .optional()
    .nullable(),
});

export const updateColumnsSchema = z.object({
  columns: z.array(
    z.object({
      id: z.string().uuid().optional(), // omit for new columns
      name: z.string().min(1).max(50),
      position: z.number().int().min(0),
    })
  ),
});

export const boardIdParamSchema = z.object({
  id: z.string().uuid('Invalid board ID'),
});

export const boardInWorkspaceParamSchema = z.object({
  wid: z.string().uuid('Invalid workspace ID'),
});

export type CreateBoardInput = z.infer<typeof createBoardSchema>;
export type UpdateBoardInput = z.infer<typeof updateBoardSchema>;
export type UpdateColumnsInput = z.infer<typeof updateColumnsSchema>;
