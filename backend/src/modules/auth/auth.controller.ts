import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { successResponse } from "../../utils/apiResponse";
import { authService } from "./auth.service";
import {
  forgotPasswordSchema,
  loginSchema,
  refreshSchema,
  resetPasswordSchema
} from "./auth.validation";

class AuthController {
  login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = loginSchema.parse(req.body);
      const auth = await authService.login(payload);

      req.user = {
        id: auth.user.id,
        email: auth.user.email,
        roles: auth.user.roles,
        permissions: auth.user.permissions,
        branchIds: auth.user.branchIds
      };
      req.addAuditEvent?.({
        module: "auth",
        action: "auth.login",
        entityType: "User",
        entityId: auth.user.id,
        success: true
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Login successful",
          data: auth
        })
      );
    } catch (error) {
      next(error);
    }
  };

  refresh = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = refreshSchema.parse(req.body);
      const auth = await authService.refresh(payload);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Session refreshed successfully",
          data: auth
        })
      );
    } catch (error) {
      next(error);
    }
  };

  me = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const currentUser = await authService.getCurrentUser(req.user!.id);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Current user retrieved successfully",
          data: currentUser
        })
      );
    } catch (error) {
      next(error);
    }
  };

  sessions = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const sessions = await authService.getSessions(req.user!.id);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Sessions retrieved successfully",
          data: sessions
        })
      );
    } catch (error) {
      next(error);
    }
  };

  logout = async (req: Request, res: Response) => {
    req.addAuditEvent?.({
      module: "auth",
      action: "auth.logout",
      entityType: "User",
      entityId: req.user?.id,
      success: true
    });

    res.status(StatusCodes.OK).json(
      successResponse({
        message: "Logout successful",
        data: {
          success: true
        }
      })
    );
  };

  forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = forgotPasswordSchema.parse(req.body);
      const result = await authService.requestPasswordReset(payload);

      req.addAuditEvent?.({
        module: "auth",
        action: "auth.password.reset.requested",
        entityType: "Authentication",
        success: true,
        newValue: {
          email: payload.email
        }
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "If the account exists, password reset instructions have been initiated",
          data: result
        })
      );
    } catch (error) {
      next(error);
    }
  };

  resetPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = resetPasswordSchema.parse(req.body);
      const result = await authService.resetPassword(payload);

      req.addAuditEvent?.({
        module: "auth",
        action: "auth.password.reset.completed",
        entityType: "Authentication",
        success: true
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Password reset completed successfully",
          data: result
        })
      );
    } catch (error) {
      next(error);
    }
  };
}

export const authController = new AuthController();
