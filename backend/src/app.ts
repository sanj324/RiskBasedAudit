import { randomUUID } from "node:crypto";

import compression from "compression";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import pinoHttp from "pino-http";

import { env } from "./config/env";
import { registerSwagger } from "./config/swagger";
import { logger } from "./lib/logger";
import { auditTrailMiddleware } from "./middleware/auditTrailMiddleware";
import { errorHandler } from "./middleware/errorHandler";
import { notFound } from "./middleware/notFound";
import { requestContext } from "./middleware/requestContext";
import routes from "./routes";

export function createApp() {
  const app = express();
  const allowedOrigins = [
    env.WEB_ORIGIN,
    ...(env.WEB_ORIGINS?.split(",").map((origin) => origin.trim()).filter(Boolean) ?? [])
  ];
  const allowedOriginRegex = env.WEB_ORIGIN_REGEX ? new RegExp(env.WEB_ORIGIN_REGEX) : null;

  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" }
    })
  );
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }

        const isAllowed =
          allowedOrigins.includes(origin) ||
          (allowedOriginRegex ? allowedOriginRegex.test(origin) : false);

        callback(isAllowed ? null : new Error("CORS origin not allowed"), isAllowed);
      },
      credentials: true
    })
  );
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false
    })
  );
  app.use(compression());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));
  app.use(
    pinoHttp({
      logger,
      autoLogging: true,
      genReqId: (req, res) => {
        const headerValue = req.headers["x-correlation-id"];

        if (typeof headerValue === "string" && headerValue.trim().length > 0) {
          res.setHeader("x-correlation-id", headerValue);
          return headerValue;
        }

        const generatedId = res.getHeader("x-correlation-id")?.toString() ?? randomUUID();
        res.setHeader("x-correlation-id", generatedId);
        return generatedId;
      }
    })
  );
  app.use(requestContext);
  app.use(auditTrailMiddleware);

  app.use(env.API_PREFIX, routes);

  registerSwagger(app);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
