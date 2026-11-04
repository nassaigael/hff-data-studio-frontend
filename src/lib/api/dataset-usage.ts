import { apiClient } from "./client";

export interface DatasetUsageSummary {
    analysesCount: number;
    exportsCount: number;
    uniqueUsersCount: number;
    commentsCount: number;
    lastActivityAt: string | null;
    tags: string[];
}

export interface DatasetAnalysisHistory {
    executionId: string;
    analysisName: string;
    analysisCategory: string | null;
    status: string;
    executedAt: string;
    durationMs: number | null;
    userName: string;
    userEmail: string;
}

export interface DatasetExportHistory {
    exportId: string;
    format: string;
    createdAt: string;
    sizeBytes: number | null;
    userName: string;
    userEmail: string;
    downloadUrl: string;
}

export const datasetUsageApi = {
    async getSummary(datasetId: string): Promise<DatasetUsageSummary> {
        const response = await apiClient.get<DatasetUsageSummary>(
            `/datasets/${datasetId}/usage/summary`
        );
        return response.data;
    },

    async getAnalyses(datasetId: string): Promise<DatasetAnalysisHistory[]> {
        const response = await apiClient.get<DatasetAnalysisHistory[]>(
            `/datasets/${datasetId}/usage/analyses`
        );
        return response.data;
    },

    async getExports(datasetId: string): Promise<DatasetExportHistory[]> {
        const response = await apiClient.get<DatasetExportHistory[]>(
            `/datasets/${datasetId}/usage/exports`
        );
        return response.data;
    },
};