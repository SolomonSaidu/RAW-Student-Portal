import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { paginationQuerySchema } from "../../utils/pagination";
import {
  courseIdParamSchema,
  createCourseSchema,
  updateCourseSchema,
  updateCourseStatusSchema,
  type CreateCourseInput,
  type UpdateCourseInput,
} from "./course.schema";
import {
  createCourse,
  listCourses,
  setCourseStatus,
  updateCourse,
} from "./course.service";

export const listPublicCoursesHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const query = paginationQuerySchema.parse(req.query);
    const result = await listCourses(query, true);
    res.status(200).json({ status: "success", data: result.data, meta: result.meta });
  },
);

export const listAdminCoursesHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const query = paginationQuerySchema.parse(req.query);
    const result = await listCourses(query, false);
    res.status(200).json({ status: "success", data: result.data, meta: result.meta });
  },
);

export const createCourseHandler = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as CreateCourseInput;
  const course = await createCourse(input);
  res.status(201).json({ status: "success", data: course });
});

export const updateCourseHandler = asyncHandler(async (req: Request, res: Response) => {
  const { id } = courseIdParamSchema.parse(req.params);
  const input = req.body as UpdateCourseInput;
  const course = await updateCourse(id, input);
  res.status(200).json({ status: "success", data: course });
});

export const updateCourseStatusHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = courseIdParamSchema.parse(req.params);
    const { isActive } = updateCourseStatusSchema.parse(req.body);
    const course = await setCourseStatus(id, isActive);
    res.status(200).json({ status: "success", data: course });
  },
);
