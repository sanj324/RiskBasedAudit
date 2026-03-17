import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { authController } from "./auth.controller";

const authRouter = Router();

authRouter.post("/login", authController.login);
authRouter.post("/refresh", authController.refresh);
authRouter.post("/forgot-password", authController.forgotPassword);
authRouter.post("/reset-password", authController.resetPassword);
authRouter.post("/logout", authMiddleware, authController.logout);
authRouter.get("/me", authMiddleware, authController.me);
authRouter.get("/sessions", authMiddleware, authController.sessions);

export default authRouter;
