import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { paginationQuerySchema } from "../../utils/pagination";
import { studentIdParamSchema } from "./student.schema";
import { getStudentById, listStudents } from "./student.service";

export const listStudentsHandler = asyncHandler(async (req: Request, res: Response) => {
  const query = paginationQuerySchema.parse(req.query);
  const result = await listStudents(query);
  res.status(200).json({ status: "success", data: result.data, meta: result.meta });
});

export const getStudentHandler = asyncHandler(async (req: Request, res: Response) => {
  const { id } = studentIdParamSchema.parse(req.params);
  const student = await getStudentById(id);
  res.status(200).json({ status: "success", data: student });
});

export const getMeHandler = asyncHandler(async (req: Request, res: Response) => {
  const student = await getStudentById(req.user!.sub);
  res.status(200).json({ status: "success", data: student });
});
