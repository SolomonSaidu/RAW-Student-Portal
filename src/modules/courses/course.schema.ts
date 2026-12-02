import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination";

const courseCodeSchema = z
  .string()
  .trim()
  .min(1, "Course code is required")
  .max(20, "Course code must be at most 20 characters")
  .transform((value) => value.toUpperCase());

const courseNameSchema = z
  .string()
  .trim()
  .min(1, "Course name is required")
  .max(200, "Course name must be at most 200 characters");

export const createCourseSchema = z.object({
  courseCode: courseCodeSchema,
  courseName: courseNameSchema,
  isActive: z.boolean().optional().default(true),
  isElective: z.boolean().optional().default(false),
});

export const updateCourseSchema = z
  .object({
    courseCode: courseCodeSchema.optional(),
    courseName: courseNameSchema.optional(),
    isActive: z.boolean().optional(),
    isElective: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const updateCourseStatusSchema = z.object({
  isActive: z.boolean(),
});

export const courseIdParamSchema = z.object({
  id: z.string().uuid("Invalid course id"),
});

export const listCoursesQuerySchema = paginationQuerySchema;

export type CreateCourseInput = z.infer<typeof createCourseSchema>;
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
export type CourseIdParam = z.infer<typeof courseIdParamSchema>;
