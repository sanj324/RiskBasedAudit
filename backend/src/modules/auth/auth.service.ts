import type { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";

import { env } from "../../config/env";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/appError";
import type { ForgotPasswordDto, LoginDto, RefreshDto, ResetPasswordDto } from "./auth.validation";

type TokenPayload = {
  sub: string;
  email: string;
  roles: string[];
  permissions: string[];
  branchIds: string[];
};

type AuthUserRecord = Prisma.UserGetPayload<{
  include: {
    userRoles: {
      include: {
        role: {
          include: {
            rolePermissions: {
              include: {
                permission: true;
              };
            };
          };
        };
      };
    };
    branchAccesses: {
      include: {
        branch: {
          select: {
            id: true;
          };
        };
      };
    };
  };
}>;

export class AuthService {
  async login(payload: LoginDto) {
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username: payload.username }, { email: payload.username }]
      },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: true
                  }
                }
              }
            }
          }
        },
        branchAccesses: {
          include: {
            branch: {
              select: {
                id: true
              }
            }
          }
        }
      }
    });

    if (!user || !user.isActive || user.status !== "ACTIVE") {
      throw new AppError("Invalid username or password", StatusCodes.UNAUTHORIZED, "AUTH_INVALID_CREDENTIALS");
    }

    const passwordMatches = await bcrypt.compare(payload.password, user.passwordHash);

    if (!passwordMatches) {
      throw new AppError("Invalid username or password", StatusCodes.UNAUTHORIZED, "AUTH_INVALID_CREDENTIALS");
    }

    return this.buildAuthResponse(user);
  }

  async refresh(payload: RefreshDto) {
    let decoded: jwt.JwtPayload | string;

    try {
      decoded = jwt.verify(payload.refreshToken, env.JWT_REFRESH_SECRET);
    } catch {
      throw new AppError("Invalid or expired refresh token", StatusCodes.UNAUTHORIZED, "AUTH_REFRESH_INVALID");
    }

    if (typeof decoded === "string" || !decoded.sub) {
      throw new AppError("Invalid or expired refresh token", StatusCodes.UNAUTHORIZED, "AUTH_REFRESH_INVALID");
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: true
                  }
                }
              }
            }
          }
        },
        branchAccesses: {
          include: {
            branch: {
              select: {
                id: true
              }
            }
          }
        }
      }
    });

    if (!user || !user.isActive || user.status !== "ACTIVE") {
      throw new AppError("User account is inactive", StatusCodes.UNAUTHORIZED, "AUTH_USER_INACTIVE");
    }

    return this.buildAuthResponse(user);
  }

  async getCurrentUser(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: true
                  }
                }
              }
            }
          }
        },
        branchAccesses: {
          include: {
            branch: {
              select: {
                id: true
              }
            }
          }
        }
      }
    });

    if (!user) {
      throw new AppError("User not found", StatusCodes.NOT_FOUND, "AUTH_USER_NOT_FOUND");
    }

    return this.mapUser(user);
  }

  async getSessions(userId: string) {
    const events = await prisma.auditLog.findMany({
      where: {
        userId,
        module: "auth",
        action: {
          in: ["auth.login", "auth.logout"]
        }
      },
      orderBy: {
        timestamp: "desc"
      },
      take: 20
    });

    return events.map((event) => ({
      id: event.id,
      loginAt: event.timestamp.toISOString(),
      logoutAt: event.action === "auth.logout" ? event.timestamp.toISOString() : null,
      ipAddress: event.ipAddress,
      userAgent: event.userAgent,
      authResult: event.success ? "SUCCESS" : "FAILURE"
    }));
  }

  async requestPasswordReset(payload: ForgotPasswordDto) {
    const user = await prisma.user.findUnique({
      where: {
        email: payload.email
      }
    });

    if (!user || !user.isActive || user.status !== "ACTIVE") {
      return {
        accepted: true
      };
    }

    jwt.sign(
      {
        sub: user.id,
        purpose: "password-reset"
      },
      env.JWT_REFRESH_SECRET,
      {
        expiresIn: "15m"
      }
    );

    return {
      accepted: true
    };
  }

  async resetPassword(payload: ResetPasswordDto) {
    let decoded: jwt.JwtPayload | string;

    try {
      decoded = jwt.verify(payload.token, env.JWT_REFRESH_SECRET);
    } catch {
      throw new AppError("Invalid or expired password reset token", StatusCodes.UNAUTHORIZED, "AUTH_RESET_INVALID");
    }

    if (
      typeof decoded === "string" ||
      !decoded.sub ||
      decoded.purpose !== "password-reset"
    ) {
      throw new AppError("Invalid or expired password reset token", StatusCodes.UNAUTHORIZED, "AUTH_RESET_INVALID");
    }

    const passwordHash = await bcrypt.hash(payload.password, 12);

    await prisma.user.update({
      where: {
        id: decoded.sub
      },
      data: {
        passwordHash,
        passwordChangedAt: new Date()
      }
    });

    return {
      success: true
    };
  }

  private buildAuthResponse(user: AuthUserRecord) {
    const mappedUser = this.mapUser(user);
    const tokenPayload: TokenPayload = {
      sub: mappedUser.id,
      email: mappedUser.email,
      roles: mappedUser.roles,
      permissions: mappedUser.permissions,
      branchIds: mappedUser.branchIds
    };

    const accessToken = jwt.sign(tokenPayload, env.JWT_ACCESS_SECRET, {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN
    });
    const refreshToken = jwt.sign({ sub: mappedUser.id }, env.JWT_REFRESH_SECRET, {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN
    });

    return {
      accessToken,
      refreshToken,
      user: mappedUser
    };
  }

  private mapUser(user: AuthUserRecord) {
    const roles = Array.from(new Set(user.userRoles.map((item) => item.role.code)));
    const permissions = Array.from(
      new Set(
        user.userRoles.flatMap((item) =>
          item.role.rolePermissions.map((permissionLink) => permissionLink.permission.permissionKey)
        )
      )
    );
    const now = new Date();
    const branchIds = Array.from(
      new Set(
        user.branchAccesses
          .filter(
            (access) =>
              access.effectiveFrom <= now && (!access.effectiveTo || access.effectiveTo >= now)
          )
          .map((access) => access.branchId)
      )
    );

    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      roles,
      permissions,
      branchIds
    };
  }
}

export const authService = new AuthService();
