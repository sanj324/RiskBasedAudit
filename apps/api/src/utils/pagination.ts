export function getPagination(page = 1, pageSize = 20) {
  return { page, pageSize, skip: (page - 1) * pageSize };
}
