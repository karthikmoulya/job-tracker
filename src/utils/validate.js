import { AppError } from "../errors/AppError.js";

export function validate(schema, input) {
  const r = schema.safeParse(input);
  if (!r.success) throw new AppError(r.error.issues[0].message, 400);
  return r.data;
}
