import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../../lib/prisma";
import { NotFoundError } from "../../utils/errors";
import {
  buildPaginationMeta,
  getPagination,
  type PaginationQuery,
} from "../../utils/pagination";

export const studentPublicSelect = {
  id: true,
  email: true,
  matricNumber: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.StudentSelect;

export type PublicStudent = Prisma.StudentGetPayload<{
  select: typeof studentPublicSelect;
}>;

export async function listStudents(query: PaginationQuery) {
  const pagination = getPagination(query);

  const [students, total] = await prisma.$transaction([
    prisma.student.findMany({
      select: studentPublicSelect,
      orderBy: { createdAt: "desc" },
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.student.count(),
  ]);

  return { data: students, meta: buildPaginationMeta(pagination, total) };
}

export async function getStudentById(id: string): Promise<PublicStudent> {
  const student = await prisma.student.findUnique({
    where: { id },
    select: studentPublicSelect,
  });

  if (!student) {
    throw new NotFoundError("Student not found");
  }

  return student;
}
