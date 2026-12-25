import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { useSession } from '../stores/session.js';
import { RequestError } from './server-gateway.js';

const onError = (error: Error) => {
  if (error instanceof RequestError && error.status === 401) useSession.getState().close();
};

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => count < 2 && error instanceof RequestError && (error.status === 0 || error.status >= 500),
    },
  },
});
