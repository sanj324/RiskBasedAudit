import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { errorResponse } from "../utils/apiResponse";

export function notFound(req: Request, res: Response): void {
  res.status(StatusCodes.NOT_FOUND).json(
    errorResponse({
      message: `Route not found: ${req.method} ${req.originalUrl}`,
      code: "ROUTE_NOT_FOUND",
      correlationId: req.context?.correlationId
    })
  );
}

