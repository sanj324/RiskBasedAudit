import {
  useMutation,
  useQuery,
  type UseMutationOptions,
  type UseQueryOptions
} from "@tanstack/react-query";

export function useApiQuery<TQueryFnData, TError = Error, TData = TQueryFnData>(
  options: UseQueryOptions<TQueryFnData, TError, TData>
) {
  return useQuery(options);
}

export function useApiMutation<TData, TError = Error, TVariables = void>(
  options: UseMutationOptions<TData, TError, TVariables>
) {
  return useMutation(options);
}
