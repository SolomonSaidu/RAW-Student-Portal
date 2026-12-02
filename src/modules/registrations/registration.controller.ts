import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { paginationQuerySchema } from "../../utils/pagination";
import { registrationCourseParamSchema, type RegisterCoursesInput } from "./registration.schema";
import { listStudentCourses, registerCourses, unregisterCourse } from "./registration.service";

export const listMyCoursesHandler = asyncHandler(async (req: Request, res: Response) => {
  const query = paginationQuerySchema.parse(req.query);
  const result = await listStudentCourses(req.user!.sub, query);
  res.status(200).json({ status: "success", data: result.data, meta: result.meta });
});

export const registerCoursesHandler = asyncHandler(async (req: Request, res: Response) => {
  const { courseIds } = req.body as RegisterCoursesInput;
  const registrations = await registerCourses(req.user!.sub, courseIds);
  res.status(201).json({ status: "success", data: registrations });
});

export const unregisterCourseHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { courseId } = registrationCourseParamSchema.parse(req.params);
    await unregisterCourse(req.user!.sub, courseId);
    res.status(200).json({ status: "success", message: "Course registration removed" });
  },
);
