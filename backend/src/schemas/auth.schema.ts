import { z } from 'zod';

export const registerStudentSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(150),
  email: z.string().trim().toLowerCase().email('Invalid email address').max(255),
  universityId: z.string().trim().min(1, 'University ID is required').max(20),
  password: z.string().min(8, 'Password must be at least 8 characters long').max(200),
});

export type RegisterStudentInput = z.infer<typeof registerStudentSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address').max(255),
  password: z.string().min(1, 'Password is required').max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;
