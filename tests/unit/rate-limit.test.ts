import type { NextFunction, Request, Response } from "express";
import { describe, expect, it } from "vitest";
import { rateLimit } from "../../src/middleware/rate-limit";

function makeReq(ip: string): Request {
  return { ip } as unknown as Request;
}

function makeRes() {
  return {
    statusCode: 200,
    headers: {} as Record<string, string>,
    setHeader(key: string, value: string) {
      this.headers[key] = value;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: unknown) {
      this.body = body;
      return this;
    },
    body: undefined as unknown,
  };
}

describe("rateLimit middleware", () => {
  it("allows requests up to the max", () => {
    const limiter = rateLimit({ windowMs: 60_000, max: 2 });
    const req = makeReq("1.1.1.1");
    let passed = 0;
    const next = (() => {
      passed += 1;
    }) as NextFunction;

    limiter(req, makeRes() as unknown as Response, next);
    limiter(req, makeRes() as unknown as Response, next);

    expect(passed).toBe(2);
  });

  it("rejects requests above the max with 429", () => {
    const limiter = rateLimit({ windowMs: 60_000, max: 1 });
    const req = makeReq("2.2.2.2");
    const res = makeRes();
    const next = (() => {}) as NextFunction;

    limiter(req, res as unknown as Response, next);
    limiter(req, res as unknown as Response, next);

    expect(res.statusCode).toBe(429);
    expect(res.headers["Retry-After"]).toBeDefined();
  });

  it("tracks limits per client ip", () => {
    const limiter = rateLimit({ windowMs: 60_000, max: 1 });
    const next = (() => {}) as NextFunction;

    limiter(makeReq("3.3.3.3"), makeRes() as unknown as Response, next);

    const res = makeRes();
    limiter(makeReq("4.4.4.4"), res as unknown as Response, next);

    expect(res.statusCode).toBe(200);
  });
});
