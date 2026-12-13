export function errorHandler(err, req, res, next) {
  const status = err.statusCode || 500;
  if (status === 500) console.log(err);
  res
    .status(status)
    .json({ error: status === 500 ? "Internal Server Error" : err.message });
}
