import jwt from "jsonwebtoken";
import { env } from "../config/env";

export type AuthRole = "STUDENT" | "ADMIN";

export interface AuthPayload {
  sub: string;
  role: AuthRole;
  email?: string;
  name?: string;
}

export const TOKEN_ISSUER = env.JWT_ISSUER;
export const TOKEN_AUDIENCE = env.JWT_AUDIENCE;

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
  });
}

export function verifyToken(token: string): AuthPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
  });

  if (typeof decoded === "string" || !decoded.sub) {
    throw new Error("Invalid token payload");
  }

  const role = (decoded as jwt.JwtPayload).role;
  if (role !== "STUDENT" && role !== "ADMIN") {
    throw new Error("Invalid token role");
  }

  return {
    sub: String(decoded.sub),
    role,
    email: (decoded as jwt.JwtPayload).email as string | undefined,
    name: (decoded as jwt.JwtPayload).name as string | undefined,
  };
}
