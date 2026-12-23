import "dotenv/config";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import viraliqRoutes from "./server/routes/viraliqRoutes.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

async function startServer(): Promise<void> {
  const app = express();
  const httpServer = http.createServer(app);

  app.use(
    cors({
      origin: process.env.APP_URL || true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    }),
  );
  app.use(express.json({ limit: "2mb" }));

  app.use("/api", viraliqRoutes);

  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({
      error: "API endpoint not found.",
      code: "NOT_FOUND",
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          server: httpServer,
        },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && "body" in err) {
      res.status(400).json({
        error: "Invalid JSON payload.",
        code: "INVALID_JSON",
      });
      return;
    }
    res.status(500).json({
      error: "An unexpected server error occurred.",
      code: "INTERNAL_ERROR",
    });
  });

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`VIRALIQ server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start VIRALIQ server:", err);
  process.exit(1);
});
