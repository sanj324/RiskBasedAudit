import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_PREFIX: z.string().trim().min(1).default("/api/v1"),
  APP_NAME: z.string().trim().min(1).default("RBI Audit Nexus Pro Backend"),
  APP_VERSION: z.string().trim().min(1).default("1.0.0"),
  WEB_ORIGIN: z.string().trim().min(1).default("http://localhost:5173"),
  WEB_ORIGINS: z.string().trim().optional(),
  WEB_ORIGIN_REGEX: z.string().trim().optional(),
  DATABASE_URL: z.string().trim().url(),
  JWT_ACCESS_SECRET: z.string().trim().min(32),
  JWT_REFRESH_SECRET: z.string().trim().min(32),
  JWT_ACCESS_EXPIRES_IN: z.string().trim().min(1).default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().trim().min(1).default("7d"),
  FILE_STORAGE_DRIVER: z.enum(["local", "object"]).default("local"),
  FILE_STORAGE_LOCAL_ROOT: z.string().trim().min(1).default("./storage/evidence"),
  FILE_MAX_SIZE_MB: z.coerce.number().positive().default(10),
  FILE_ACCEPTED_MIME_TYPES: z
    .string()
    .trim()
    .default(
      "application/pdf,image/png,image/jpeg,image/jpg,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ),
  FILE_RETENTION_DAYS_DEFAULT: z.coerce.number().int().positive().default(2555),
  SWAGGER_ENABLED: z
    .string()
    .trim()
    .transform((value) => value.toLowerCase() === "true")
    .default("true"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info")
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const issues = parsedEnv.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");

  throw new Error(`Environment validation failed: ${issues}`);
}

export const env = parsedEnv.data;
