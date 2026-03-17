type PaginationInput = {
  page?: unknown;
  pageSize?: unknown;
};

export type PaginationResult = {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
};

export function getPagination(input: PaginationInput): PaginationResult {
  const parsedPage = Number(input.page ?? 1);
  const parsedPageSize = Number(input.pageSize ?? 20);

  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? Math.floor(parsedPage) : 1;
  const pageSize =
    Number.isFinite(parsedPageSize) && parsedPageSize > 0
      ? Math.min(Math.floor(parsedPageSize), 100)
      : 20;

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize
  };
}

