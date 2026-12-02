import { describe, expect, it } from "vitest";
import { studentRegisterSchema } from "../../src/modules/auth/auth.schema";
import { createCourseSchema, updateCourseSchema } from "../../src/modules/courses/course.schema";
import { registerCoursesSchema } from "../../src/modules/registrations/registration.schema";

const UUID = "11111111-1111-4111-8111-111111111111";

describe("student registration schema", () => {
  it("normalizes email by trimming and lowercasing", () => {
    const parsed = studentRegisterSchema.parse({
      email: "  Student@Example.COM ",
      password: "password123",
    });

    expect(parsed.email).toBe("student@example.com");
  });

  it("rejects a short password", () => {
    const result = studentRegisterSchema.safeParse({
      email: "a@b.com",
      password: "short",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = studentRegisterSchema.safeParse({
      email: "not-an-email",
      password: "password123",
    });

    expect(result.success).toBe(false);
  });
});

describe("course schema", () => {
  it("uppercases the course code and applies defaults", () => {
    const parsed = createCourseSchema.parse({
      courseCode: " chm101 ",
      courseName: " General Chemistry ",
    });

    expect(parsed).toEqual({
      courseCode: "CHM101",
      courseName: "General Chemistry",
      isActive: true,
      isElective: false,
    });
  });

  it("rejects an empty update payload", () => {
    const result = updateCourseSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it("accepts a partial update", () => {
    const result = updateCourseSchema.safeParse({ courseName: "Renamed" });
    expect(result.success).toBe(true);
  });
});

describe("registration schema", () => {
  it("accepts an array of course ids", () => {
    const result = registerCoursesSchema.safeParse({ courseIds: [UUID] });
    expect(result.success).toBe(true);
  });

  it("rejects non-uuid course ids", () => {
    const result = registerCoursesSchema.safeParse({ courseIds: ["abc"] });
    expect(result.success).toBe(false);
  });

  it("rejects an empty registration batch", () => {
    const result = registerCoursesSchema.safeParse({ courseIds: [] });
    expect(result.success).toBe(false);
  });

  it("rejects a batch above the limit", () => {
    const courseIds = Array.from({ length: 21 }, () => UUID);
    const result = registerCoursesSchema.safeParse({ courseIds });
    expect(result.success).toBe(false);
  });
});
