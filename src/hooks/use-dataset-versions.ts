"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
    datasetVersionsApi,
    type DatasetVersion,
    type VersionDiff,
} from "@/lib/api/dataset-versions";
import { ApiError } from "@/lib/api/errors";
import { datasetKeys } from "@/hooks/use-datasets";
import { profilingKeys } from "@/hooks/use-profiling";

export const datasetVersionKeys = {
    all: ["dataset-versions"] as const,
    detail: (datasetId: string) =>
        [...datasetVersionKeys.all, datasetId] as const,
    diff: (datasetId: string, from: number, to: number) =>
        [...datasetVersionKeys.all, datasetId, "diff", from, to] as const,
};

export function useDatasetVersions(datasetId: string) {
    return useQuery<DatasetVersion[]>({
        queryKey: datasetVersionKeys.detail(datasetId),
        queryFn: () => datasetVersionsApi.list(datasetId),
        enabled: !!datasetId,
        staleTime: 30_000,
        retry: 1,
    });
}

export function useCurrentVersion(datasetId: string) {
    const { data, ...rest } = useDatasetVersions(datasetId);
    const current = data?.find((v) => v.isCurrent) ?? data?.[0];
    return { current, versions: data ?? [], ...rest };
}

export function useRestoreVersion(datasetId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (versionId: string) =>
            datasetVersionsApi.restore(datasetId, versionId),
        onSuccess: (restored) => {
            queryClient.invalidateQueries({
                queryKey: datasetVersionKeys.detail(datasetId),
            });
            queryClient.invalidateQueries({ queryKey: datasetKeys.detail(datasetId) });
            queryClient.invalidateQueries({ queryKey: datasetKeys.lists() });
            queryClient.invalidateQueries({
                queryKey: datasetKeys.columns(datasetId),
            });
            queryClient.invalidateQueries({ queryKey: ["dataset-rows", datasetId] });
            queryClient.invalidateQueries({
                queryKey: profilingKeys.detail(datasetId),
            });
            queryClient.invalidateQueries({ queryKey: ["stats"] });

            toast.success(`Version restaurée (v${restored.versionNumber})`, {
                description: `Copie créée depuis l'historique — ${restored.rowCount} lignes, ${restored.columnCount} colonnes`,
            });
        },
        onError: (error) => {
            const apiError = ApiError.from(error);
            toast.error(apiError.title, { description: apiError.description });
        },
    });
}

export function useVersionDiff(
    datasetId: string,
    from: number | null,
    to: number | null
) {
    return useQuery<VersionDiff>({
        queryKey: datasetVersionKeys.diff(datasetId, from ?? 0, to ?? 0),
        queryFn: () => datasetVersionsApi.diff(datasetId, from!, to!),
        enabled: !!datasetId && from != null && to != null,
        staleTime: 60_000,
        retry: 1,
    });
}