import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";
import { env } from "../../src/config/env";
import { signToken, verifyToken } from "../../src/lib/jwt";

describe("jwt", () => {
  it("round-trips a valid payload", () => {
    const token = signToken({ sub: "student-1", role: "STUDENT", email: "a@b.com" });
    const payload = verifyToken(token);

    expect(payload).toMatchObject({
      sub: "student-1",
      role: "STUDENT",
      email: "a@b.com",
    });
  });

  it("rejects a tampered token", () => {
    const token = signToken({ sub: "student-1", role: "STUDENT" });
    const tampered = `${token.slice(0, -2)}xx`;

    expect(() => verifyToken(tampered)).toThrow();
  });

  it("rejects a token with an unknown role", () => {
    const token = jwt.sign({ sub: "user-1", role: "SUPERUSER" }, env.JWT_SECRET, {
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    });

    expect(() => verifyToken(token)).toThrow();
  });
});
