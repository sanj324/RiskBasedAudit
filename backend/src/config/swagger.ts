import type { Express } from "express";
import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";

import { env } from "./env";

const swaggerDefinition = {
  openapi: "3.0.3",
  info: {
    title: env.APP_NAME,
    version: env.APP_VERSION,
    description: "API documentation for RBI Audit Nexus Pro backend foundation"
  },
  servers: [
    {
      url: `http://localhost:${env.PORT}${env.API_PREFIX}`,
      description: "Local development server"
    }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT"
      }
    }
  },
  security: [{ bearerAuth: [] }]
};

const swaggerSpec = swaggerJsdoc({
  definition: swaggerDefinition,
  apis: ["src/routes/*.ts", "src/**/*.ts"]
});

export function registerSwagger(app: Express): void {
  if (!env.SWAGGER_ENABLED) {
    return;
  }

  app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get("/docs.json", (_req, res) => {
    res.status(200).json(swaggerSpec);
  });
}

