import { z } from "zod";

export const registerCoursesSchema = z.object({
  courseIds: z
    .array(z.string().uuid("Invalid course id"))
    .min(1, "At least one course is required")
    .max(20, "At most 20 courses can be registered per request"),
});

export const registrationCourseParamSchema = z.object({
  courseId: z.string().uuid("Invalid course id"),
});

export type RegisterCoursesInput = z.infer<typeof registerCoursesSchema>;
export type RegistrationCourseParam = z.infer<typeof registrationCourseParamSchema>;
