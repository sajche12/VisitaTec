import { z } from 'zod';

export const createCoordinatorSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(150),
  email: z.string().trim().toLowerCase().email('Invalid email address').max(255),
  password: z.string().min(8, 'Password must be at least 8 characters long').max(200),
});

export type CreateCoordinatorInput = z.infer<typeof createCoordinatorSchema>;

export const setUserActiveSchema = z.object({
  isActive: z.boolean(),
});

export type SetUserActiveInput = z.infer<typeof setUserActiveSchema>;
