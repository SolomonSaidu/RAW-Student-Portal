import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { loginAdmin, loginStudent, registerStudent } from "./auth.service";
import type { AdminLoginInput, StudentLoginInput, StudentRegisterInput } from "./auth.schema";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const student = await registerStudent(req.body as StudentRegisterInput);
  res.status(201).json({ status: "success", data: student });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginStudent(req.body as StudentLoginInput);
  res.status(200).json({
    status: "success",
    message: "Login successful",
    data: result.student,
    token: result.token,
  });
});

export const adminLogin = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginAdmin(req.body as AdminLoginInput);
  res.status(200).json({
    status: "success",
    message: "Login successful",
    data: result.admin,
    token: result.token,
  });
});
