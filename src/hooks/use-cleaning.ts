"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { datasetKeys } from "@/hooks/use-datasets";
import { profilingKeys } from "@/hooks/use-profiling";
import { datasetVersionKeys } from "@/hooks/use-dataset-versions";

export type CleaningRuleType =
    | "TRIM"
    | "NULL_IMPUTATION"
    | "TYPE_CONVERSION"
    | "REGEX_CLEANING";

export interface CreateCleaningRulePayload {
    columnId: string;
    ruleType: CleaningRuleType;
    parametersJson: string;
    executionOrder?: number;
    isActive?: boolean;
}

export interface CleaningRule {
    ruleId: string;
    columnId: string;
    columnName?: string;
    ruleType: CleaningRuleType;
    parametersJson: string;
    executionOrder: number;
    isActive: boolean;
    createdAt?: string;
}

interface CleaningResult {
    status: string;
    affectedRows?: number;
    successCount?: number;
    failureCount?: number;
    versionNumber?: number;
    versionId?: string;
    snapshotPath?: string;
    error?: string;
}

export const cleaningRuleKeys = {
    all: ["cleaning-rules"] as const,
    byDataset: (datasetId: string) =>
        [...cleaningRuleKeys.all, datasetId] as const,
};

export function useCleaningRules(datasetId: string) {
    return useQuery<CleaningRule[]>({
        queryKey: cleaningRuleKeys.byDataset(datasetId),
        queryFn: async () => {
            const response = await apiClient.get<CleaningRule[]>(
                `/cleaning/datasets/${datasetId}/rules`
            );
            return response.data;
        },
        enabled: !!datasetId,
        staleTime: 30_000,
    });
}

export function useCreateCleaningRule() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (payload: CreateCleaningRulePayload) => {
            const { columnId, ...body } = payload;
            const response = await apiClient.post(`/columns/${columnId}/rules`, body);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: cleaningRuleKeys.all });
            queryClient.invalidateQueries({ queryKey: profilingKeys.all });
        },
    });
}

export function useDeleteCleaningRule(datasetId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (ruleId: string) => apiClient.delete(`/cleaning/rules/${ruleId}`),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: cleaningRuleKeys.byDataset(datasetId),
            });
            queryClient.invalidateQueries({
                queryKey: profilingKeys.detail(datasetId),
            });
            toast.success("Règle supprimée");
        },
        onError: (error) => {
            const apiError = ApiError.from(error);
            toast.error(apiError.title, { description: apiError.description });
        },
    });
}

export function useToggleCleaningRule(datasetId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ ruleId, active }: { ruleId: string; active: boolean }) =>
            apiClient.patch(`/cleaning/rules/${ruleId}/toggle`, null, {
                params: { active },
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: cleaningRuleKeys.byDataset(datasetId),
            });
        },
        onError: (error) => {
            const apiError = ApiError.from(error);
            toast.error(apiError.title, { description: apiError.description });
        },
    });
}

export function useCleanDataset(datasetId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async () => {
            const response = await apiClient.post<CleaningResult>(
                `/datasets/${datasetId}/cleaning/execute`
            );
            return response.data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: datasetKeys.detail(datasetId) });
            queryClient.invalidateQueries({ queryKey: datasetKeys.lists() });
            queryClient.invalidateQueries({ queryKey: datasetKeys.columns(datasetId) });
            queryClient.invalidateQueries({ queryKey: ["dataset-rows", datasetId] });
            queryClient.invalidateQueries({ queryKey: ["stats"] });
            queryClient.invalidateQueries({ queryKey: profilingKeys.detail(datasetId) });
            queryClient.invalidateQueries({
                queryKey: datasetVersionKeys.detail(datasetId),
            });
            queryClient.invalidateQueries({
                queryKey: cleaningRuleKeys.byDataset(datasetId),
            });

            if (data.status === "COMPLETED" || data.status === "PARTIAL_SUCCESS") {
                const versionSuffix =
                    data.versionNumber !== undefined ? ` (v${data.versionNumber})` : "";
                toast.success("Nettoyage terminé", {
                    description: `${data.affectedRows ?? 0} ligne(s) modifiée(s)${versionSuffix}`,
                });
            } else {
                toast.error("Le nettoyage a échoué", {
                    description: data.error ?? "Erreur inconnue",
                });
            }
        },
        onError: (error) => {
            const apiError = ApiError.from(error);
            toast.error(apiError.title, { description: apiError.description });
        },
    });
}