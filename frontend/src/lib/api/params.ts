export type QueryParamValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | Array<string | number | boolean>;

export function buildQueryParams(params?: Record<string, QueryParamValue>) {
  if (!params) {
    return undefined;
  }

  return Object.entries(params).reduce<Record<string, QueryParamValue>>((acc, [key, value]) => {
    if (value === undefined || value === null || value === "") {
      return acc;
    }

    if (Array.isArray(value) && value.length === 0) {
      return acc;
    }

    acc[key] = value;
    return acc;
  }, {});
}
