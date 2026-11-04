"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { datasetKeys } from "@/hooks/use-datasets";
import { profilingKeys } from "@/hooks/use-profiling";
import type { ColumnProfile, Suggestion } from "@/lib/api/profiling";

export interface ApplySuggestionsPayload {
    datasetId: string;
    columnProfiles: ColumnProfile[];
    selectedKeys: Set<string>;
}

interface ColumnResponse {
    columnId: string;
    originalName: string;
}

interface CleaningResult {
    status: string;
    affectedRows?: number;
    successCount?: number;
    failureCount?: number;
    error?: string;
}

const buildRuleParameters = (suggestion: Suggestion): string => {
    if (suggestion.rule_type === "TRIM") return "{}";
    if (suggestion.rule_type === "NULL_IMPUTATION") {
        return JSON.stringify({
            method: suggestion.parameters?.method ?? "CONSTANT",
            defaultValue: suggestion.parameters?.defaultValue ?? "0",
        });
    }
    if (suggestion.rule_type === "TYPE_CONVERSION") {
        return JSON.stringify({
            targetType: suggestion.parameters?.targetType ?? "STRING",
        });
    }
    if (suggestion.rule_type === "REGEX_CLEANING") {
        return JSON.stringify({
            pattern: suggestion.parameters?.pattern ?? "",
            replacement: suggestion.parameters?.replacement ?? "",
        });
    }
    return JSON.stringify(suggestion.parameters ?? {});
};

export function useApplySuggestions() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({
            datasetId,
            columnProfiles,
            selectedKeys,
        }: ApplySuggestionsPayload) => {
            const selected: Array<{ columnName: string; suggestion: Suggestion }> = [];
            columnProfiles.forEach((profile) => {
                profile.suggestions.forEach((s, idx) => {
                    const key = `${profile.column_name}::${idx}`;
                    if (selectedKeys.has(key)) {
                        selected.push({ columnName: profile.column_name, suggestion: s });
                    }
                });
            });

            if (selected.length === 0) {
                throw new Error("Aucune suggestion sélectionnée");
            }

            const columnsResponse = await apiClient.get<ColumnResponse[]>(
                `/datasets/${datasetId}/columns`
            );
            const columnMap = new Map(
                columnsResponse.data.map((c) => [c.originalName, c.columnId])
            );

            const rulesToCreate = selected
                .map((item, order) => {
                    const columnId = columnMap.get(item.columnName);
                    if (!columnId) return null;
                    return {
                        columnId,
                        ruleType: item.suggestion.rule_type,
                        parametersJson: buildRuleParameters(item.suggestion),
                        executionOrder: order,
                        isActive: true,
                    };
                })
                .filter(Boolean) as Array<{
                    columnId: string;
                    ruleType: string;
                    parametersJson: string;
                    executionOrder: number;
                    isActive: boolean;
                }>;

            const createdRules = await Promise.all(
                rulesToCreate.map(async ({ columnId, ...body }) => {
                    const response = await apiClient.post(`/columns/${columnId}/rules`, body);
                    return response.data;
                })
            );

            const cleanResponse = await apiClient.post<CleaningResult>(
                `/datasets/${datasetId}/cleaning/execute`
            );

            return {
                rulesCreated: createdRules.length,
                cleaning: cleanResponse.data,
            };
        },
        onSuccess: (result, variables) => {
            queryClient.invalidateQueries({ queryKey: datasetKeys.detail(variables.datasetId) });
            queryClient.invalidateQueries({ queryKey: datasetKeys.lists() });
            queryClient.invalidateQueries({ queryKey: datasetKeys.columns(variables.datasetId) });
            queryClient.invalidateQueries({ queryKey: ["dataset-rows", variables.datasetId] });
            queryClient.invalidateQueries({ queryKey: ["stats"] });
            queryClient.invalidateQueries({
                queryKey: profilingKeys.detail(variables.datasetId),
            });

            const affected = result.cleaning?.affectedRows ?? 0;
            if (
                result.cleaning?.status === "COMPLETED" ||
                result.cleaning?.status === "PARTIAL_SUCCESS"
            ) {
                toast.success("Suggestions appliquées", {
                    description: `${result.rulesCreated} règle(s) créée(s), ${affected} ligne(s) modifiée(s)`,
                });
            } else {
                toast.error("Nettoyage partiel", {
                    description: result.cleaning?.error ?? "Vérifiez les logs backend",
                });
            }
        },
        onError: (error) => {
            const apiError = ApiError.from(error);
            toast.error(apiError.title, { description: apiError.description });
        },
    });
}