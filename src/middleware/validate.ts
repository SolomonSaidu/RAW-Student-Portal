import type { RequestHandler } from "express";
import type { ZodType } from "zod";

type ValidationSource = "body" | "params";

export const validate = (schema: ZodType, source: ValidationSource = "body"): RequestHandler => {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      return next(result.error);
    }

    if (source === "body") {
      req.body = result.data;
    } else {
      req.params = result.data as typeof req.params;
    }

    return next();
  };
};
