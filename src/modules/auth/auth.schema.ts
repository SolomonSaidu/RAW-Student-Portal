import { z } from "zod";

const emailField = z
  .string()
  .trim()
  .email("Please provide a valid email address")
  .transform((value) => value.toLowerCase());

export const studentRegisterSchema = z.object({
  email: emailField,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters"),
});

export const studentLoginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Password is required").max(72),
});

export const adminLoginSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  password: z.string().min(1, "Password is required").max(72),
});

export type StudentRegisterInput = z.infer<typeof studentRegisterSchema>;
export type StudentLoginInput = z.infer<typeof studentLoginSchema>;
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
