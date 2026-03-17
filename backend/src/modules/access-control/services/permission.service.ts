import type { PrismaClient } from "@prisma/client";

type UserAuthorizationProfile = {
  userId: string;
  roleCodes: string[];
  permissionKeys: string[];
  branchIds: string[];
};

export class PermissionService {
  constructor(private readonly prisma: PrismaClient) {}

  async getUserAuthorizationProfile(userId: string): Promise<UserAuthorizationProfile> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        userRoles: {
          select: {
            role: {
              select: {
                code: true,
                rolePermissions: {
                  select: {
                    permission: {
                      select: {
                        permissionKey: true
                      }
                    }
                  }
                }
              }
            }
          }
        },
        branchAccesses: {
          where: {
            OR: [{ effectiveTo: null }, { effectiveTo: { gte: new Date() } }]
          },
          select: {
            branchId: true
          }
        }
      }
    });

    if (!user) {
      throw new Error(`User not found for authorization profile: ${userId}`);
    }

    const roleCodes = user.userRoles.map((entry) => entry.role.code);
    const permissionKeys = Array.from(
      new Set(
        user.userRoles.flatMap((entry) =>
          entry.role.rolePermissions.map((permissionEntry) => permissionEntry.permission.permissionKey)
        )
      )
    );
    const branchIds = Array.from(new Set(user.branchAccesses.map((entry) => entry.branchId)));

    return {
      userId: user.id,
      roleCodes,
      permissionKeys,
      branchIds
    };
  }

  async userHasPermissions(userId: string, requiredPermissions: string[]): Promise<boolean> {
    const profile = await this.getUserAuthorizationProfile(userId);

    return requiredPermissions.every((permission) => profile.permissionKeys.includes(permission));
  }
}
