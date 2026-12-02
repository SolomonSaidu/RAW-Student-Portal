import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../../lib/prisma";
import { ConflictError, NotFoundError } from "../../utils/errors";
import {
  buildPaginationMeta,
  getPagination,
  type PaginationQuery,
} from "../../utils/pagination";
import type { CreateCourseInput, UpdateCourseInput } from "./course.schema";

export const coursePublicSelect = {
  id: true,
  courseCode: true,
  courseName: true,
  isActive: true,
  isElective: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CourseSelect;

export type PublicCourse = Prisma.CourseGetPayload<{
  select: typeof coursePublicSelect;
}>;

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function isMissingRecord(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025";
}

export async function createCourse(input: CreateCourseInput): Promise<PublicCourse> {
  try {
    return await prisma.course.create({ data: input, select: coursePublicSelect });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ConflictError("Course code already exists");
    }
    throw error;
  }
}

export async function listCourses(query: PaginationQuery, activeOnly: boolean) {
  const pagination = getPagination(query);
  const where = activeOnly ? { isActive: true } : {};

  const [courses, total] = await prisma.$transaction([
    prisma.course.findMany({
      where,
      select: coursePublicSelect,
      orderBy: { courseCode: "asc" },
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.course.count({ where }),
  ]);

  return { data: courses, meta: buildPaginationMeta(pagination, total) };
}

export async function getCourseById(id: string): Promise<PublicCourse> {
  const course = await prisma.course.findUnique({
    where: { id },
    select: coursePublicSelect,
  });

  if (!course) {
    throw new NotFoundError("Course not found");
  }

  return course;
}

export async function updateCourse(
  id: string,
  input: UpdateCourseInput,
): Promise<PublicCourse> {
  try {
    return await prisma.course.update({
      where: { id },
      data: input,
      select: coursePublicSelect,
    });
  } catch (error) {
    if (isMissingRecord(error)) {
      throw new NotFoundError("Course not found");
    }
    if (isUniqueViolation(error)) {
      throw new ConflictError("Course code already exists");
    }
    throw error;
  }
}

export async function setCourseStatus(
  id: string,
  isActive: boolean,
): Promise<PublicCourse> {
  try {
    return await prisma.course.update({
      where: { id },
      data: { isActive },
      select: coursePublicSelect,
    });
  } catch (error) {
    if (isMissingRecord(error)) {
      throw new NotFoundError("Course not found");
    }
    throw error;
  }
}
