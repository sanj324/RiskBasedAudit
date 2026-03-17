import type { PrismaClient } from "@prisma/client";

type CreateRoleInput = {
  code: string;
  name: string;
  description?: string;
  permissionIds?: string[];
  isSystem?: boolean;
};

type UpdateRoleInput = Partial<CreateRoleInput>;

export class RoleService {
  constructor(private readonly prisma: PrismaClient) {}

  async getRoles() {
    return this.prisma.role.findMany({
      orderBy: { name: "asc" },
      include: {
        rolePermissions: {
          include: {
            permission: true
          }
        }
      }
    });
  }

  async createRole(input: CreateRoleInput) {
    return this.prisma.role.create({
      data: {
        code: input.code,
        name: input.name,
        description: input.description,
        isSystem: input.isSystem ?? false,
        isActive: true,
        rolePermissions: input.permissionIds?.length
          ? {
              create: input.permissionIds.map((permissionId) => ({
                permissionId,
                grantedAt: new Date()
              }))
            }
          : undefined
      },
      include: {
        rolePermissions: {
          include: {
            permission: true
          }
        }
      }
    });
  }

  async updateRole(roleId: string, input: UpdateRoleInput) {
    return this.prisma.$transaction(async (tx) => {
      if (input.permissionIds) {
        await tx.rolePermission.deleteMany({
          where: { roleId }
        });

        if (input.permissionIds.length > 0) {
          await tx.rolePermission.createMany({
            data: input.permissionIds.map((permissionId) => ({
              roleId,
              permissionId,
              grantedAt: new Date()
            }))
          });
        }
      }

      return tx.role.update({
        where: { id: roleId },
        data: {
          code: input.code,
          name: input.name,
          description: input.description,
          isSystem: input.isSystem
        },
        include: {
          rolePermissions: {
            include: {
              permission: true
            }
          }
        }
      });
    });
  }
}
