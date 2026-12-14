import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { useState, type ReactNode } from "react";

const fastDomains = ["sales", "cash", "inventory", "products", "customers", "purchases"];
const standardDomains = ["dashboard", "reports", "users", "catalog-master", "barcodes"];

function configureOperationalQueries(client: QueryClient) {
  for (const [domains, interval] of [
    [fastDomains, 15_000],
    [standardDomains, 30_000],
  ] as const) {
    for (const domain of domains) {
      client.setQueryDefaults([domain], {
        staleTime: interval,
        refetchInterval: interval,
        refetchIntervalInBackground: false,
        refetchOnMount: "always",
        refetchOnWindowFocus: "always",
      });
    }
  }
  // Barcode availability is a one-off validation of the current input.
  client.setQueryDefaults(["products", "barcode-availability"], {
    refetchInterval: false,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });
  client.setQueryDefaults(["users", "permissions"], {
    staleTime: Infinity,
    refetchInterval: false,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
}

export const QueryProvider = ({ children }: { children: ReactNode }) => {
  const [client] = useState(() => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 5 * 60_000,
          gcTime: 30 * 60_000,
          refetchOnWindowFocus: false,
          refetchOnReconnect: true,
          retry: 0,
        },
      },
    });
    configureOperationalQueries(queryClient);
    return queryClient;
  });
  const [persister] = useState(() =>
    createSyncStoragePersister({ storage: window.localStorage, key: "districorp.query-cache" }),
  );

  return (
    <PersistQueryClientProvider
      client={client}
      persistOptions={{
        persister,
        maxAge: 30 * 60_000,
        dehydrateOptions: {
          shouldDehydrateQuery: (query) =>
            ["products", "inventory", "purchases", "sales", "customers", "dashboard"].includes(
              String(query.queryKey[0]),
            ),
        },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
};
