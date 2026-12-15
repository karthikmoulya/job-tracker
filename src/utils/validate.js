import { AppError } from "../errors/AppError.js";

export function validate(schema, input) {
  const r = schema.safeParse(input);
  if (!r.success) {
    const issue = r.error.issues[0];
    const field = issue.path.join(".") || "body";
    throw new AppError(`${field}: ${issue.message}`, 400);
  }
  return r.data;
}
