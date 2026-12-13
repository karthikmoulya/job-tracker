export function logger(req, res, next) {
  const start = Date.now();
  res.on("finish", () => {
    console.log(`${req.method} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
}
