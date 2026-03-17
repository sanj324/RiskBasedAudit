export type ApiMeta = Record<string, unknown> | null | undefined;

export type ApiListResult<T> = {
  items: T[];
  meta?: ApiMeta;
};

export type EntityId = string;

export type PaginationParams = {
  page?: number;
  pageSize?: number;
};

export type CommonFilters = PaginationParams & {
  search?: string;
  branchId?: string;
  regionId?: string;
  severity?: string;
  status?: string;
  ownerUserId?: string;
  reviewerUserId?: string;
  fromDate?: string;
  toDate?: string;
};
