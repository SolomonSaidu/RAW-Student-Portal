import { z } from "zod";

export const studentIdParamSchema = z.object({
  id: z.string().uuid("Invalid student id"),
});

export type StudentIdParam = z.infer<typeof studentIdParamSchema>;
