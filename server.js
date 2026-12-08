import express from "express";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const distDir = join(__dirname, "dist");
const port = Number(process.env.PORT || 4001);
const app = express();

app.disable("x-powered-by");

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Strict-Transport-Security", "max-age=15552000");
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data:",
      "connect-src 'self'",
    ].join("; "),
  );
  next();
});

app.get("/health", (_req, res) => {
  const ready = existsSync(join(distDir, "index.html"));
  if (!ready) {
    res.status(503).json({
      status: "unhealthy",
      error: "static build missing",
      timestamp: new Date().toISOString(),
    });
    return;
  }
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

app.use((req, res, next) => {
  if (req.method !== "POST") return next();
  req.resume();
  res.setHeader("Cache-Control", "no-store");
  const requested = req.path || "/";
  const safe = /^\/[A-Za-z0-9._\-/]*$/.test(requested) ? requested : "/";
  res.redirect(303, safe);
});

app.use(
  express.static(distDir, {
    index: "index.html",
    extensions: ["html"],
    setHeaders(res, filePath) {
      if (filePath.endsWith(".html")) {
        res.setHeader("Cache-Control", "no-cache");
      } else if (/\.(?:webp|svg|png|jpg|jpeg|woff2?)$/i.test(filePath)) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      }
    },
  }),
);

app.use((_req, res) => {
  res.status(404).sendFile(join(distDir, "404.html"));
});

app.use((err, _req, res, _next) => {
  console.error(err instanceof Error ? err.message : "Request failed");
  if (res.headersSent) return;
  res.status(500).type("text/plain").send("Something went wrong.");
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Lauren Wooten portfolio listening on ${port}`);
});
