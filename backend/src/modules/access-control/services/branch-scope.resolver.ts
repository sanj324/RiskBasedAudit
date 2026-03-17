import type { PrismaClient } from "@prisma/client";

type ResolveBranchScopeInput = {
  userId: string;
  requestedBranchId?: string | null;
  includeAllBranchesPermission?: boolean;
};

type BranchScopeResult = {
  allowedBranchIds: string[];
  requestedBranchId: string | null;
  isAllBranchAccess: boolean;
  prismaFilter:
    | { branchId: { in: string[] } }
    | { branchId: string };
};

export class BranchScopeResolver {
  constructor(private readonly prisma: PrismaClient) {}

  async resolve(input: ResolveBranchScopeInput): Promise<BranchScopeResult> {
    const user = await this.prisma.user.findUnique({
      where: { id: input.userId },
      select: {
        branchAccesses: {
          where: {
            OR: [{ effectiveTo: null }, { effectiveTo: { gte: new Date() } }]
          },
          select: {
            branchId: true
          }
        },
        userRoles: {
          select: {
            role: {
              select: {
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
        }
      }
    });

    if (!user) {
      throw new Error(`User not found for branch scope resolution: ${input.userId}`);
    }

    const allowedBranchIds = Array.from(new Set(user.branchAccesses.map((entry) => entry.branchId)));
    const permissionKeys = user.userRoles.flatMap((entry) =>
      entry.role.rolePermissions.map((permissionEntry) => permissionEntry.permission.permissionKey)
    );

    const isAllBranchAccess =
      input.includeAllBranchesPermission !== false && permissionKeys.includes("branch.all");

    if (input.requestedBranchId) {
      return {
        allowedBranchIds,
        requestedBranchId: input.requestedBranchId,
        isAllBranchAccess,
        prismaFilter: {
          branchId: input.requestedBranchId
        }
      };
    }

    if (isAllBranchAccess) {
      return {
        allowedBranchIds,
        requestedBranchId: null,
        isAllBranchAccess,
        prismaFilter: {
          branchId: {
            in: allowedBranchIds
          }
        }
      };
    }

    return {
      allowedBranchIds,
      requestedBranchId: null,
      isAllBranchAccess,
      prismaFilter: {
        branchId: {
          in: allowedBranchIds
        }
      }
    };
  }
}
