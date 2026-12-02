import { describe, expect, it } from "vitest";
import {
  buildPaginationMeta,
  getPagination,
  paginationQuerySchema,
} from "../../src/utils/pagination";

describe("pagination", () => {
  it("applies default page and limit", () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
  });

  it("coerces string query values to numbers", () => {
    const query = paginationQuerySchema.parse({ page: "2", limit: "10" });
    expect(query).toEqual({ page: 2, limit: 10 });
  });

  it("rejects a page below 1", () => {
    expect(() => paginationQuerySchema.parse({ page: "0" })).toThrow();
  });

  it("rejects a limit above 100", () => {
    expect(() => paginationQuerySchema.parse({ limit: "101" })).toThrow();
  });

  it("computes skip and take", () => {
    expect(getPagination({ page: 3, limit: 10 })).toEqual({
      page: 3,
      limit: 10,
      skip: 20,
      take: 10,
    });
  });

  it("builds pagination metadata", () => {
    const meta = buildPaginationMeta(getPagination({ page: 1, limit: 10 }), 25);
    expect(meta).toEqual({ page: 1, limit: 10, total: 25, totalPages: 3 });
  });
});
