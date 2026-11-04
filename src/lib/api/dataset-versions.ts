import { apiClient } from "./client";

export interface DatasetVersion {
    versionId: string;
    datasetId: string;
    versionNumber: number;
    label: string | null;
    rowCount: number;
    columnCount: number;
    qualityScore: number | null;
    isCurrent: boolean;
    createdAt: string;
}

export interface VersionDiff {
    datasetId: string;
    fromVersion: number;
    toVersion: number;
    rowCountDelta: number;
    columnCountDelta: number;
    qualityScoreDelta: number;
    addedColumns: string[];
    removedColumns: string[];
    schemaChanged: boolean;
    dataChanged: boolean;
}

export const datasetVersionsApi = {
    async list(datasetId: string): Promise<DatasetVersion[]> {
        const response = await apiClient.get<DatasetVersion[]>(
            `/datasets/${datasetId}/versions`
        );
        return response.data;
    },

    async restore(datasetId: string, versionId: string): Promise<DatasetVersion> {
        const response = await apiClient.post<DatasetVersion>(
            `/datasets/${datasetId}/versions/${versionId}/restore`
        );
        return response.data;
    },

    async diff(
        datasetId: string,
        from: number,
        to: number
    ): Promise<VersionDiff> {
        const response = await apiClient.get<VersionDiff>(
            `/datasets/${datasetId}/versions/diff`,
            { params: { from, to } }
        );
        return response.data;
    },
};