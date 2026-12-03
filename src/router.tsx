import {createRouter} from "@tanstack/react-router";
import {routeTree}    from "./routeTree.gen";
import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {PageLoading} from "./components/LoadingState";

export function getRouter() {
  const queryClient = new QueryClient({
    defaultOptions: {queries: {staleTime: 10_000}},
  });
  return createRouter({
    routeTree,
    context           : {queryClient},
    scrollRestoration : true,
    defaultPendingComponent: PageLoading,
    defaultPendingMinMs: 0,
    Wrap              : ({children}) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
