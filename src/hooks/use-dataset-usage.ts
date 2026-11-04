"use client";

import { useQuery } from "@tanstack/react-query";
import {
    datasetUsageApi,
    type DatasetAnalysisHistory,
    type DatasetExportHistory,
    type DatasetUsageSummary,
} from "@/lib/api/dataset-usage";

export const datasetUsageKeys = {
    all: ["dataset-usage"] as const,
    summary: (datasetId: string) => [...datasetUsageKeys.all, "summary", datasetId] as const,
    analyses: (datasetId: string) => [...datasetUsageKeys.all, "analyses", datasetId] as const,
    exports: (datasetId: string) => [...datasetUsageKeys.all, "exports", datasetId] as const,
};

export function useDatasetUsageSummary(datasetId: string) {
    return useQuery<DatasetUsageSummary>({
        queryKey: datasetUsageKeys.summary(datasetId),
        queryFn: () => datasetUsageApi.getSummary(datasetId),
        enabled: !!datasetId,
        staleTime: 60_000,
    });
}

export function useDatasetAnalysesHistory(datasetId: string) {
    return useQuery<DatasetAnalysisHistory[]>({
        queryKey: datasetUsageKeys.analyses(datasetId),
        queryFn: () => datasetUsageApi.getAnalyses(datasetId),
        enabled: !!datasetId,
        staleTime: 60_000,
    });
}

export function useDatasetExportsHistory(datasetId: string) {
    return useQuery<DatasetExportHistory[]>({
        queryKey: datasetUsageKeys.exports(datasetId),
        queryFn: () => datasetUsageApi.getExports(datasetId),
        enabled: !!datasetId,
        staleTime: 60_000,
    });
}