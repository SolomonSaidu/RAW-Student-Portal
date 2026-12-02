import bcrypt from "bcryptjs";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { env } from "../../src/config/env";
import prisma from "../../src/lib/prisma";

const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);
const describeDb = hasTestDatabase ? describe : describe.skip;

const ADMIN_NAME = "TestAdmin";
const ADMIN_PASSWORD = "admin-password-123";
const STUDENT_PASSWORD = "student-password-123";

const app = createApp();

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

async function registerStudent(email = "student@example.com") {
  return request(app)
    .post("/api/v1/students/register")
    .send({ email, password: STUDENT_PASSWORD });
}

async function loginStudent(email = "student@example.com") {
  const res = await request(app)
    .post("/api/v1/students/login")
    .send({ email, password: STUDENT_PASSWORD });
  return res.body.token as string;
}

async function loginAdmin() {
  const res = await request(app)
    .post("/api/v1/admin/login")
    .send({ name: ADMIN_NAME, password: ADMIN_PASSWORD });
  return res.body.token as string;
}

async function createCourse(
  token: string,
  body: Record<string, unknown> = {},
) {
  return request(app)
    .post("/api/v1/admin/courses")
    .set(bearer(token))
    .send({ courseCode: "CHM101", courseName: "General Chemistry", ...body });
}

describeDb("API integration", () => {
  let adminPasswordHash: string;

  beforeAll(async () => {
    adminPasswordHash = await bcrypt.hash(ADMIN_PASSWORD, 4);
  });

  beforeEach(async () => {
    await prisma.courseRegistration.deleteMany();
    await prisma.student.deleteMany();
    await prisma.course.deleteMany();
    await prisma.admin.deleteMany();
    await prisma.admin.create({
      data: { name: ADMIN_NAME, passwordHash: adminPasswordHash },
    });
  });

  afterAll(async () => {
    await prisma.courseRegistration.deleteMany();
    await prisma.student.deleteMany();
    await prisma.course.deleteMany();
    await prisma.admin.deleteMany();
    await prisma.$disconnect();
  });

  describe("health", () => {
    it("reports liveness", async () => {
      const res = await request(app).get("/api/v1/health");
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
    });

    it("reports readiness with the database up", async () => {
      const res = await request(app).get("/api/v1/ready");
      expect(res.status).toBe(200);
    });
  });

  describe("student registration and login", () => {
    it("registers a student without exposing secrets", async () => {
      const res = await registerStudent();

      expect(res.status).toBe(201);
      expect(res.body.data.email).toBe("student@example.com");
      expect(res.body.data.role).toBe("STUDENT");
      expect(res.body.data.matricNumber).toMatch(
        new RegExp(`^${env.MATRIC_PREFIX}\\d{6}$`),
      );
      expect(res.body.data.passwordHash).toBeUndefined();
    });

    it("normalizes the email address", async () => {
      const res = await request(app)
        .post("/api/v1/students/register")
        .send({ email: "  MixedCase@Example.COM ", password: STUDENT_PASSWORD });

      expect(res.status).toBe(201);
      expect(res.body.data.email).toBe("mixedcase@example.com");
    });

    it("rejects a duplicate email", async () => {
      await registerStudent();
      const res = await registerStudent();

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("CONFLICT");
    });

    it("ignores mass-assignment attempts", async () => {
      const res = await request(app)
        .post("/api/v1/students/register")
        .send({
          email: "mass@example.com",
          password: STUDENT_PASSWORD,
          role: "ADMIN",
          matricNumber: "HACKED",
        });

      expect(res.status).toBe(201);
      expect(res.body.data.role).toBe("STUDENT");
      expect(res.body.data.matricNumber).not.toBe("HACKED");
    });

    it("rejects invalid registration input", async () => {
      const res = await request(app)
        .post("/api/v1/students/register")
        .send({ email: "bad", password: "short" });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("logs in with valid credentials", async () => {
      await registerStudent();
      const token = await loginStudent();
      expect(typeof token).toBe("string");
      expect(token.length).toBeGreaterThan(0);
    });

    it("returns a generic error for bad credentials", async () => {
      await registerStudent();

      const wrongPassword = await request(app)
        .post("/api/v1/students/login")
        .send({ email: "student@example.com", password: "wrong-password" });
      expect(wrongPassword.status).toBe(401);

      const unknownUser = await request(app)
        .post("/api/v1/students/login")
        .send({ email: "nobody@example.com", password: STUDENT_PASSWORD });
      expect(unknownUser.status).toBe(401);

      expect(wrongPassword.body.error.message).toBe(
        unknownUser.body.error.message,
      );
    });
  });

  describe("authorization", () => {
    it("rejects requests without a token", async () => {
      const res = await request(app).get("/api/v1/admin/students");
      expect(res.status).toBe(401);
    });

    it("rejects an invalid token", async () => {
      const res = await request(app)
        .get("/api/v1/admin/students")
        .set(bearer("not-a-real-token"));
      expect(res.status).toBe(401);
    });

    it("forbids a student from admin endpoints", async () => {
      await registerStudent();
      const token = await loginStudent();

      const res = await request(app)
        .get("/api/v1/admin/students")
        .set(bearer(token));

      expect(res.status).toBe(403);
    });
  });

  describe("admin student listing", () => {
    it("paginates and hides password hashes", async () => {
      await registerStudent("a@example.com");
      await registerStudent("b@example.com");
      await registerStudent("c@example.com");
      const token = await loginAdmin();

      const res = await request(app)
        .get("/api/v1/admin/students?page=1&limit=2")
        .set(bearer(token));

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.meta).toMatchObject({ page: 1, limit: 2, total: 3, totalPages: 2 });
      expect(res.body.data[0].passwordHash).toBeUndefined();
    });

    it("rejects an invalid page size", async () => {
      const token = await loginAdmin();
      const res = await request(app)
        .get("/api/v1/admin/students?limit=1000")
        .set(bearer(token));
      expect(res.status).toBe(400);
    });
  });

  describe("course management", () => {
    it("creates a course with defaults", async () => {
      const token = await loginAdmin();
      const res = await createCourse(token, { courseCode: "chm101" });

      expect(res.status).toBe(201);
      expect(res.body.data.courseCode).toBe("CHM101");
      expect(res.body.data.isActive).toBe(true);
      expect(res.body.data.isElective).toBe(false);
    });

    it("rejects a duplicate course code", async () => {
      const token = await loginAdmin();
      await createCourse(token);
      const res = await createCourse(token);

      expect(res.status).toBe(409);
    });

    it("rejects invalid course input", async () => {
      const token = await loginAdmin();
      const res = await request(app)
        .post("/api/v1/admin/courses")
        .set(bearer(token))
        .send({ courseCode: "CHM101" });

      expect(res.status).toBe(400);
    });

    it("lists only active courses publicly", async () => {
      const token = await loginAdmin();
      const active = await createCourse(token, { courseCode: "ACT101" });
      const inactive = await createCourse(token, {
        courseCode: "INA101",
        isActive: false,
      });

      const res = await request(app).get("/api/v1/courses");
      const ids = res.body.data.map((course: { id: string }) => course.id);

      expect(ids).toContain(active.body.data.id);
      expect(ids).not.toContain(inactive.body.data.id);
    });

    it("activates and deactivates a course", async () => {
      const token = await loginAdmin();
      const course = await createCourse(token);

      const deactivate = await request(app)
        .patch(`/api/v1/admin/courses/${course.body.data.id}/status`)
        .set(bearer(token))
        .send({ isActive: false });

      expect(deactivate.status).toBe(200);
      expect(deactivate.body.data.isActive).toBe(false);
    });
  });

  describe("student profile", () => {
    it("returns the authenticated student's own profile", async () => {
      await registerStudent();
      const token = await loginStudent();

      const res = await request(app)
        .get("/api/v1/students/me")
        .set(bearer(token));

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe("student@example.com");
      expect(res.body.data.passwordHash).toBeUndefined();
    });

    it("requires authentication", async () => {
      const res = await request(app).get("/api/v1/students/me");
      expect(res.status).toBe(401);
    });
  });

  describe("course registration", () => {
    async function setupStudentAndCourses() {
      await registerStudent();
      const studentToken = await loginStudent();
      const adminToken = await loginAdmin();

      const active = await createCourse(adminToken, { courseCode: "ACT101" });
      const inactive = await createCourse(adminToken, {
        courseCode: "INA101",
        isActive: false,
      });

      return {
        studentToken,
        activeId: active.body.data.id as string,
        inactiveId: inactive.body.data.id as string,
      };
    }

    it("registers an active course and lists it", async () => {
      const { studentToken, activeId } = await setupStudentAndCourses();

      const register = await request(app)
        .post("/api/v1/students/me/courses")
        .set(bearer(studentToken))
        .send({ courseIds: [activeId] });
      expect(register.status).toBe(201);

      const list = await request(app)
        .get("/api/v1/students/me/courses")
        .set(bearer(studentToken));
      expect(list.status).toBe(200);
      expect(list.body.meta.total).toBe(1);
      expect(list.body.data[0].course.id).toBe(activeId);
    });

    it("prevents duplicate registration", async () => {
      const { studentToken, activeId } = await setupStudentAndCourses();

      await request(app)
        .post("/api/v1/students/me/courses")
        .set(bearer(studentToken))
        .send({ courseIds: [activeId] });

      const second = await request(app)
        .post("/api/v1/students/me/courses")
        .set(bearer(studentToken))
        .send({ courseIds: [activeId] });

      expect(second.status).toBe(409);
    });

    it("rejects inactive courses", async () => {
      const { studentToken, inactiveId } = await setupStudentAndCourses();

      const res = await request(app)
        .post("/api/v1/students/me/courses")
        .set(bearer(studentToken))
        .send({ courseIds: [inactiveId] });

      expect(res.status).toBe(400);
    });

    it("rejects unknown courses", async () => {
      const { studentToken } = await setupStudentAndCourses();

      const res = await request(app)
        .post("/api/v1/students/me/courses")
        .set(bearer(studentToken))
        .send({ courseIds: ["11111111-1111-4111-8111-111111111111"] });

      expect(res.status).toBe(400);
    });

    it("rolls back the whole batch when one course is invalid", async () => {
      const { studentToken, activeId } = await setupStudentAndCourses();

      const res = await request(app)
        .post("/api/v1/students/me/courses")
        .set(bearer(studentToken))
        .send({ courseIds: [activeId, "11111111-1111-4111-8111-111111111111"] });
      expect(res.status).toBe(400);

      const list = await request(app)
        .get("/api/v1/students/me/courses")
        .set(bearer(studentToken));
      expect(list.body.meta.total).toBe(0);
    });

    it("rejects an oversized batch", async () => {
      const { studentToken, activeId } = await setupStudentAndCourses();
      const courseIds = Array.from({ length: 21 }, () => activeId);

      const res = await request(app)
        .post("/api/v1/students/me/courses")
        .set(bearer(studentToken))
        .send({ courseIds });

      expect(res.status).toBe(400);
    });

    it("removes a registration and returns 404 when missing", async () => {
      const { studentToken, activeId } = await setupStudentAndCourses();

      await request(app)
        .post("/api/v1/students/me/courses")
        .set(bearer(studentToken))
        .send({ courseIds: [activeId] });

      const remove = await request(app)
        .delete(`/api/v1/students/me/courses/${activeId}`)
        .set(bearer(studentToken));
      expect(remove.status).toBe(200);

      const again = await request(app)
        .delete(`/api/v1/students/me/courses/${activeId}`)
        .set(bearer(studentToken));
      expect(again.status).toBe(404);
    });
  });
});
