const PG_ERRORS = {
  "22P02": [400, "Invalid id format"],
  "23505": [409, "Already exists"],
  "23514": [400, "Value not allowed"],
};
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = err.statusCode || 500;
  const pg = PG_ERRORS[err.code];
  if (pg) {
    const [pgStatus, message] = pg;
    console.error(
      err.code,
      err.message,
      err.constraint ?? "",
      err.detail ?? "",
    );
    return res.status(pgStatus).json({ error: message });
  }
  if (status === 500) console.error(err);
  res
    .status(status)
    .json({ error: status === 500 ? "Internal Server Error" : err.message });
}
