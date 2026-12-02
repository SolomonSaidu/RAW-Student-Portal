import { Prisma } from "../../generated/prisma/client.js";
import prisma from "../../lib/prisma";
import { BadRequestError, ConflictError, NotFoundError } from "../../utils/errors";
import {
  buildPaginationMeta,
  getPagination,
  type PaginationQuery,
} from "../../utils/pagination";
import { coursePublicSelect } from "../courses/course.service";

function serializeRegistration(registration: {
  id: string;
  registeredAt: Date;
  course: Prisma.CourseGetPayload<{ select: typeof coursePublicSelect }>;
}) {
  return {
    registrationId: registration.id,
    registeredAt: registration.registeredAt,
    course: registration.course,
  };
}

export async function listStudentCourses(studentId: string, query: PaginationQuery) {
  const pagination = getPagination(query);
  const where = { studentId };

  const [registrations, total] = await prisma.$transaction([
    prisma.courseRegistration.findMany({
      where,
      include: { course: { select: coursePublicSelect } },
      orderBy: { registeredAt: "desc" },
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.courseRegistration.count({ where }),
  ]);

  return {
    data: registrations.map(serializeRegistration),
    meta: buildPaginationMeta(pagination, total),
  };
}

export async function registerCourses(studentId: string, courseIds: string[]) {
  const uniqueIds = [...new Set(courseIds)];

  if (uniqueIds.length !== courseIds.length) {
    throw new BadRequestError("Duplicate course ids in request");
  }

  const courses = await prisma.course.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true, isActive: true },
  });

  if (courses.length !== uniqueIds.length) {
    const found = new Set(courses.map((course) => course.id));
    const missingCourseIds = uniqueIds.filter((id) => !found.has(id));
    throw new BadRequestError("One or more courses do not exist", { missingCourseIds });
  }

  const inactiveCourseIds = courses
    .filter((course) => !course.isActive)
    .map((course) => course.id);

  if (inactiveCourseIds.length > 0) {
    throw new BadRequestError("One or more courses are inactive", { inactiveCourseIds });
  }

  const existing = await prisma.courseRegistration.findMany({
    where: { studentId, courseId: { in: uniqueIds } },
    select: { courseId: true },
  });

  if (existing.length > 0) {
    throw new ConflictError("Already registered for one or more courses", {
      courseIds: existing.map((registration) => registration.courseId),
    });
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.courseRegistration.createMany({
        data: uniqueIds.map((courseId) => ({ studentId, courseId })),
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        throw new ConflictError("Already registered for one or more courses");
      }
      if (error.code === "P2003") {
        throw new BadRequestError("One or more courses do not exist");
      }
    }
    throw error;
  }

  const registrations = await prisma.courseRegistration.findMany({
    where: { studentId, courseId: { in: uniqueIds } },
    include: { course: { select: coursePublicSelect } },
    orderBy: { registeredAt: "desc" },
  });

  return registrations.map(serializeRegistration);
}

export async function unregisterCourse(studentId: string, courseId: string) {
  const result = await prisma.courseRegistration.deleteMany({
    where: { studentId, courseId },
  });

  if (result.count === 0) {
    throw new NotFoundError("Registration not found");
  }
}
