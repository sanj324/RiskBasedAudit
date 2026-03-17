import { createServer } from "node:http";

import { env } from "./config/env";
import { prisma } from "./lib/prisma";
import { logger } from "./lib/logger";
import { createApp } from "./app";

async function bootstrap(): Promise<void> {
  const app = createApp();
  const server = createServer(app);

  await prisma.$connect();

  server.listen(env.PORT, () => {
    logger.info(
      {
        appName: env.APP_NAME,
        port: env.PORT,
        environment: env.NODE_ENV
      },
      "Backend server started"
    );
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Shutdown signal received");

    server.close(async () => {
      await prisma.$disconnect();
      logger.info("HTTP server closed");
      process.exit(0);
    });
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

void bootstrap().catch(async (error) => {
  logger.error({ err: error }, "Failed to bootstrap backend");
  await prisma.$disconnect();
  process.exit(1);
});
