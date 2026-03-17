import { QueryCache, QueryClient, MutationCache } from "@tanstack/react-query";

import { normalizeApiError } from "@/lib/axios";

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => normalizeApiError(error)
  }),
  mutationCache: new MutationCache({
    onError: (error) => normalizeApiError(error)
  }),
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 60_000,
      refetchOnWindowFocus: false
    },
    mutations: {
      retry: 0
    }
  }
});
