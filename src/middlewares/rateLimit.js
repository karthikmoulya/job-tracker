export function rateLimit({ limit, windowMs }) {
  const hits = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const ip = req.ip;

    let entry = hits.get(ip);

    if (!entry || now - entry.windowStart >= windowMs) {
      hits.set(req.ip, { count: 1, windowStart: now });
      return next();
    }
    entry.count++;

    if (entry.count > limit) {
      const retryAfter = Math.ceil((entry.windowStart + windowMs - now) / 1000);
      res.set("Retry-After", String(retryAfter));
      return res.status(429).json({ error: "Too many requests", retryAfter });
    }

    next();
  };
}
