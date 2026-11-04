"use client";

import { use, useMemo, useState } from "react";
import {
    ArrowLeftRight,
    CheckCircle2,
    History,
    Loader2,
    RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDataset } from "@/hooks/use-datasets";
import { useDatasetVersions } from "@/hooks/use-dataset-versions";
import { RestoreVersionDialog } from "@/components/datasets/restore-version-dialog";
import { VersionDiffDialog } from "@/components/datasets/version-diff-dialog";
import { formatNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { DatasetVersion } from "@/lib/api/dataset-versions";

interface PageProps {
    params: Promise<{ datasetId: string }>;
}

const formatDate = (iso: string): string => {
    try {
        return new Date(iso).toLocaleDateString("fr-FR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return iso;
    }
};

export default function DatasetVersionsPage({ params }: PageProps) {
    const { datasetId } = use(params);
    const { data: versions = [], isLoading, isError } = useDatasetVersions(datasetId);
    const { data: dataset } = useDataset(datasetId);

    const [diffOpen, setDiffOpen] = useState(false);
    const [restoreTarget, setRestoreTarget] = useState<DatasetVersion | null>(null);

    const current = useMemo(
        () => versions.find((v) => v.isCurrent) ?? versions[0],
        [versions]
    );

    if (isLoading) {
        return (
            <div className="flex w-full flex-1 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (isError) {
        return (
            <div className="flex w-full flex-1 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5">
                <p className="text-sm font-medium text-destructive">
                    Impossible de charger les versions
                </p>
            </div>
        );
    }

    return (
        <div className="flex w-full flex-1 flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-3">
                <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-hff-blue" />
                    <div>
                        <h2 className="text-sm font-semibold text-foreground">
                            Historique des versions
                        </h2>
                        <p className="text-[10px] text-muted-foreground">
                            {versions.length} version{versions.length > 1 ? "s" : ""}
                            {current && ` · courante : v${current.versionNumber}`}
                        </p>
                    </div>
                </div>

                {versions.length > 1 && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDiffOpen(true)}
                        className="h-8 gap-1.5 rounded-lg text-xs"
                    >
                        <ArrowLeftRight className="h-3.5 w-3.5" />
                        Comparer
                    </Button>
                )}
            </div>

            <div className="hff-scrollbar flex-1 overflow-auto">
                <table className="w-full table-fixed">
                    <colgroup>
                        <col className="w-[80px]" />
                        <col />
                        <col className="w-[160px]" />
                        <col className="w-[100px]" />
                        <col className="w-[100px]" />
                        <col className="w-[100px]" />
                        <col className="w-[140px]" />
                    </colgroup>
                    <thead className="sticky top-0 z-10">
                        <tr className="border-b border-border/60 bg-muted/60 backdrop-blur-md">
                            <th className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Version
                            </th>
                            <th className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Label
                            </th>
                            <th className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Date
                            </th>
                            <th className="px-3 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Lignes
                            </th>
                            <th className="px-3 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Colonnes
                            </th>
                            <th className="px-3 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Qualité
                            </th>
                            <th className="px-3 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {versions.map((version) => (
                            <tr
                                key={version.versionId}
                                className={cn(
                                    "border-b border-border/40 transition-colors last:border-0 hover:bg-muted/30",
                                    version.isCurrent && "bg-hff-blue/[0.03]"
                                )}
                            >
                                <td className="px-3 py-2.5">
                                    <span
                                        className={cn(
                                            "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset",
                                            version.isCurrent
                                                ? "bg-success/10 text-success ring-success/20"
                                                : "bg-muted text-muted-foreground ring-border/50"
                                        )}
                                    >
                                        {version.isCurrent && (
                                            <CheckCircle2 className="h-3 w-3" />
                                        )}
                                        v{version.versionNumber}
                                    </span>
                                </td>
                                <td className="px-3 py-2.5">
                                    <span className="truncate text-xs font-medium text-foreground">
                                        {version.label ?? "Sans label"}
                                    </span>
                                </td>
                                <td className="px-3 py-2.5">
                                    <span className="text-[11px] text-muted-foreground">
                                        {formatDate(version.createdAt)}
                                    </span>
                                </td>
                                <td className="px-3 py-2.5 text-right">
                                    <span className="text-xs font-semibold tabular-nums text-foreground">
                                        {formatNumber(version.rowCount)}
                                    </span>
                                </td>
                                <td className="px-3 py-2.5 text-right">
                                    <span className="text-xs font-semibold tabular-nums text-foreground">
                                        {formatNumber(version.columnCount)}
                                    </span>
                                </td>
                                <td className="px-3 py-2.5 text-right">
                                    {version.qualityScore != null ? (
                                        <span className="text-xs font-semibold tabular-nums text-foreground">
                                            {version.qualityScore.toFixed(1)}%
                                        </span>
                                    ) : (
                                        <span className="text-xs text-muted-foreground">—</span>
                                    )}
                                </td>
                                <td className="px-3 py-2.5 text-right">
                                    {!version.isCurrent && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setRestoreTarget(version)}
                                            className="h-7 gap-1 rounded-md px-2 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
                                        >
                                            <RotateCcw className="h-3 w-3" />
                                            Restaurer
                                        </Button>
                                    )}
                                    {version.isCurrent && (
                                        <span className="text-[10px] font-semibold uppercase tracking-wider text-success">
                                            Courante
                                        </span>
                                    )}
                                </td>
                            </tr>
                        ))}

                        {versions.length === 0 && (
                            <tr>
                                <td
                                    colSpan={7}
                                    className="px-5 py-12 text-center"
                                >
                                    <History className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
                                    <p className="text-sm font-medium text-foreground">
                                        Aucune version enregistrée
                                    </p>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Les versions apparaissent après le premier nettoyage.
                                    </p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-4 border-t border-border/60 px-5 py-3">
                <div className="text-[11px] text-muted-foreground">
                    {dataset?.datasetName ?? "Dataset"} · historique immuable, aucun
                    fichier source n&apos;est modifié
                </div>
                <div className="text-[11px] text-muted-foreground">
                    {versions.length} version{versions.length > 1 ? "s" : ""}
                </div>
            </div>

            <RestoreVersionDialog
                datasetId={datasetId}
                version={restoreTarget}
                onOpenChange={(open) => !open && setRestoreTarget(null)}
            />

            <VersionDiffDialog
                datasetId={datasetId}
                versions={versions}
                open={diffOpen}
                onOpenChange={setDiffOpen}
            />
        </div>
    );
}