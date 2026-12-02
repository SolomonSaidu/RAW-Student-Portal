import bcrypt from "bcryptjs";
import crypto from "crypto";
import { env } from "../../config/env";
import { Prisma } from "../../generated/prisma/client.js";
import { signToken } from "../../lib/jwt";
import prisma from "../../lib/prisma";
import { ConflictError, UnauthorizedError } from "../../utils/errors";
import { studentPublicSelect } from "../students/student.service";
import type { AdminLoginInput, StudentLoginInput, StudentRegisterInput } from "./auth.schema";

const SALT_ROUNDS = 12;
const MAX_MATRIC_ATTEMPTS = 5;

function isUniqueViolation(error: unknown): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
  );
}

function conflictTarget(error: Prisma.PrismaClientKnownRequestError): string {
  const target = error.meta?.target;
  if (Array.isArray(target)) return target.join(",");
  return String(target ?? "");
}

async function generateMatricNumber(): Promise<string> {
  for (let attempt = 0; attempt < MAX_MATRIC_ATTEMPTS; attempt += 1) {
    const digits = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
    const candidate = `${env.MATRIC_PREFIX}${digits}`;
    const existing = await prisma.student.findUnique({
      where: { matricNumber: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
  }

  throw new ConflictError("Could not allocate a unique matriculation number, please retry");
}

export async function registerStudent(input: StudentRegisterInput) {
  const existing = await prisma.student.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError("Email already registered");
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  for (let attempt = 0; attempt < MAX_MATRIC_ATTEMPTS; attempt += 1) {
    const matricNumber = await generateMatricNumber();

    try {
      return await prisma.student.create({
        data: { email: input.email, passwordHash, matricNumber },
        select: studentPublicSelect,
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        if (conflictTarget(error).includes("email")) {
          throw new ConflictError("Email already registered");
        }
        continue;
      }
      throw error;
    }
  }

  throw new ConflictError("Could not allocate a unique matriculation number, please retry");
}

export async function loginStudent(input: StudentLoginInput) {
  const student = await prisma.student.findUnique({
    where: { email: input.email },
    select: { ...studentPublicSelect, passwordHash: true },
  });

  if (!student) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const passwordMatches = await bcrypt.compare(input.password, student.passwordHash);
  if (!passwordMatches) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const { passwordHash: _passwordHash, ...publicStudent } = student;
  const token = signToken({
    sub: publicStudent.id,
    role: publicStudent.role,
    email: publicStudent.email,
  });

  return { student: publicStudent, token };
}

export async function loginAdmin(input: AdminLoginInput) {
  const admin = await prisma.admin.findUnique({ where: { name: input.name } });

  if (!admin) {
    throw new UnauthorizedError("Invalid credentials");
  }

  const passwordMatches = await bcrypt.compare(input.password, admin.passwordHash);
  if (!passwordMatches) {
    throw new UnauthorizedError("Invalid credentials");
  }

  const token = signToken({ sub: admin.id, role: admin.role, name: admin.name });

  return {
    admin: { id: admin.id, name: admin.name, role: admin.role, createdAt: admin.createdAt },
    token,
  };
}
