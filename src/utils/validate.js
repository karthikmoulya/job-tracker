import { AppError } from "../errors/AppError.js";

export function validate(schema, input) {
  const r = schema.safeParse(input);
  if (!r.success)
    throw new AppError(`${issue.path.join(".")}: ${issue.message}`, 400);
  return r.data;
}
