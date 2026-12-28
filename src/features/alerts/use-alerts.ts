import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useFarmData } from '@/features/farm/farm-context';
import { buildFarmAlerts } from '@/services/farm-herd';
import { readAlertReadIds, saveAlertReadId, saveAlertReadIds } from '@/services/local-store';
import { localResource } from '@/services/resource';

const READ_IDS_QUERY_KEY = ['alert-reads'] as const;

export function useAlerts() {
  const { state, loaded } = useFarmData();
  const readIdsQuery = useQuery({
    queryKey: READ_IDS_QUERY_KEY,
    queryFn: readAlertReadIds,
  });
  const readIds = useMemo(() => readIdsQuery.data ?? [], [readIdsQuery.data]);
  const alerts = useMemo(() => buildFarmAlerts(state, readIds), [state, readIds]);
  const isLoading = !loaded || readIdsQuery.isLoading;

  return {
    data: !isLoading && !readIdsQuery.isError ? localResource(alerts) : undefined,
    isLoading,
    isError: readIdsQuery.isError,
    error: readIdsQuery.error,
    isRefetching: readIdsQuery.isRefetching,
    refetch: readIdsQuery.refetch,
  };
}

export function useUnreadAlertCount(): number {
  const query = useAlerts();
  return query.data?.data.filter((alert) => !alert.read).length ?? 0;
}

export function useMarkAlertRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => saveAlertReadId(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: READ_IDS_QUERY_KEY });
      const previous = queryClient.getQueryData<string[]>(READ_IDS_QUERY_KEY);
      queryClient.setQueryData<string[]>(READ_IDS_QUERY_KEY, (current) => {
        const list = current ?? [];
        return list.includes(id) ? list : [...list, id];
      });
      return { previous };
    },
    onError: (_error, _id, context) => {
      queryClient.setQueryData<string[]>(READ_IDS_QUERY_KEY, context?.previous ?? []);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: READ_IDS_QUERY_KEY });
    },
  });
}

export function useMarkAllAlertsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => saveAlertReadIds(ids),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: READ_IDS_QUERY_KEY });
      const previous = queryClient.getQueryData<string[]>(READ_IDS_QUERY_KEY);
      queryClient.setQueryData<string[]>(READ_IDS_QUERY_KEY, (current) =>
        Array.from(new Set([...(current ?? []), ...ids]))
      );
      return { previous };
    },
    onError: (_error, _ids, context) => {
      queryClient.setQueryData<string[]>(READ_IDS_QUERY_KEY, context?.previous ?? []);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: READ_IDS_QUERY_KEY });
    },
  });
}
