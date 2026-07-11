import { z } from 'zod';

export const createTaskSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(255, 'Title must be 255 characters or fewer'),
  description: z.string().max(10000).optional().nullable(),
  priority: z.enum(['none', 'low', 'medium', 'high', 'urgent']).default('none'),
  columnId: z.string().uuid('Invalid column ID'),
  assigneeId: z.string().uuid('Invalid assignee ID').optional().nullable(),
  dueDate: z.string().datetime().optional().nullable(),
  labelIds: z.array(z.string().uuid()).optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(10000).optional().nullable(),
  priority: z.enum(['none', 'low', 'medium', 'high', 'urgent']).optional(),
  assigneeId: z.string().uuid().optional().nullable(),
  dueDate: z.string().datetime().optional().nullable(),
});

export const moveTaskSchema = z.object({
  columnId: z.string().uuid('Invalid column ID'),
  position: z.number().int().min(0, 'Position must be non-negative'),
});

export const taskFilterSchema = z.object({
  assigneeId: z.string().uuid().optional(),
  priority: z.enum(['none', 'low', 'medium', 'high', 'urgent']).optional(),
  labelId: z.string().uuid().optional(),
  search: z.string().max(200).optional(),
});

export const createCommentSchema = z.object({
  content: z.string().min(1, 'Comment cannot be empty').max(5000),
});

export const taskIdParamSchema = z.object({
  id: z.string().uuid('Invalid task ID'),
});

export const taskInBoardParamSchema = z.object({
  bid: z.string().uuid('Invalid board ID'),
});

export const commentParamSchema = z.object({
  id: z.string().uuid('Invalid comment ID'),
});

export const taskLabelSchema = z.object({
  labelId: z.string().uuid('Invalid label ID'),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;
export type TaskFilterInput = z.infer<typeof taskFilterSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
