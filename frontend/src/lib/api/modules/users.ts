import { useApiMutation, useApiQuery, getRequest, patchRequest, postRequest, putRequest, queryKeys } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

export type UserRecord = {
  id: string;
  employeeCode?: string | null;
  username: string;
  fullName: string;
  email: string;
  mobile?: string | null;
  status?: string;
  isActive?: boolean;
  roles?: string[];
  branchIds?: string[];
};

export type UserFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  roleId?: string;
  branchId?: string;
  status?: string;
};

export type CreateUserRequest = {
  employeeCode?: string;
  username: string;
  fullName: string;
  email: string;
  mobile?: string;
  roleIds?: string[];
  branchAccesses?: Array<{
    branchId: string;
    accessType: string;
    effectiveFrom: string;
    effectiveTo?: string | null;
  }>;
};

export type UpdateUserRequest = Partial<CreateUserRequest> & {
  isActive?: boolean;
};

export function getUsers(filters?: UserFilters) {
  return getRequest<UserRecord[]>("/users", filters);
}

export function getUser(userId: string) {
  return getRequest<UserRecord>(`/users/${userId}`);
}

export function createUser(payload: CreateUserRequest) {
  return postRequest<UserRecord, CreateUserRequest>("/users", payload);
}

export function updateUser(userId: string, payload: UpdateUserRequest) {
  return patchRequest<UserRecord, UpdateUserRequest>(`/users/${userId}`, payload);
}

export function updateUserStatus(userId: string, isActive: boolean) {
  return patchRequest<UserRecord, { isActive: boolean }>(`/users/${userId}/status`, { isActive });
}

export function assignUserRoles(userId: string, roleIds: string[]) {
  return putRequest<UserRecord, { roleIds: string[] }>(`/users/${userId}/roles`, { roleIds });
}

export function assignUserBranches(userId: string, branches: CreateUserRequest["branchAccesses"] = []) {
  return putRequest<UserRecord, { branches: CreateUserRequest["branchAccesses"] }>(`/users/${userId}/branches`, { branches });
}

export function useUsersQuery(filters?: UserFilters) {
  return useApiQuery({
    queryKey: queryKeys.users.all(filters),
    queryFn: async () => {
      const response = await getUsers(filters);
      return {
        items: response.data,
        meta: response.meta
      };
    }
  });
}

export function useUserQuery(userId: string) {
  return useApiQuery({
    queryKey: queryKeys.users.detail(userId),
    queryFn: async () => {
      const response = await getUser(userId);
      return response.data;
    },
    enabled: Boolean(userId)
  });
}

export function useCreateUserMutation() {
  return useApiMutation({
    mutationFn: async (payload: CreateUserRequest) => {
      const response = await createUser(payload);
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["users"] });
    }
  });
}

export function useUpdateUserMutation(userId: string) {
  return useApiMutation({
    mutationFn: async (payload: UpdateUserRequest) => {
      const response = await updateUser(userId, payload);
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(userId) });
    }
  });
}
