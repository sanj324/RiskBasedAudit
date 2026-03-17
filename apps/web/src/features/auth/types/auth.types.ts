export type AuthUser = {
  id: string;
  fullName: string;
  email?: string;
  roles: string[];
  permissions: string[];
  branchIds: string[];
};
