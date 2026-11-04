"use client";

import { use, useMemo } from "react";
import {
    Activity,
    BarChart3,
    Download,
    Loader2,
    MessageSquare,
    Tag as TagIcon,
    Users,
} from "lucide-react";
import {
    useDatasetAnalysesHistory,
    useDatasetExportsHistory,
    useDatasetUsageSummary,
} from "@/hooks/use-dataset-usage";
import { cn } from "@/lib/utils/cn";

interface PageProps {
    params: Promise<{ datasetId: string }>;
}

const formatDate = (iso: string | null): string => {
    if (!iso) return "—";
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

const formatRelative = (iso: string | null): string => {
    if (!iso) return "—";
    try {
        const diff = Date.now() - new Date(iso).getTime();
        const minutes = Math.floor(diff / 60_000);
        if (minutes < 1) return "à l'instant";
        if (minutes < 60) return `il y a ${minutes} min`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `il y a ${hours} h`;
        const days = Math.floor(hours / 24);
        return `il y a ${days} j`;
    } catch {
        return "—";
    }
};

const STATUS_STYLES: Record<string, string> = {
    SUCCESS: "bg-success/10 text-success ring-success/20",
    COMPLETED: "bg-success/10 text-success ring-success/20",
    FAILURE: "bg-destructive/10 text-destructive ring-destructive/20",
    FAILED: "bg-destructive/10 text-destructive ring-destructive/20",
    RUNNING: "bg-hff-blue/10 text-hff-blue ring-hff-blue/20",
    PENDING: "bg-amber-500/10 text-amber-600 ring-amber-500/20",
};

export default function DatasetUsagePage({ params }: PageProps) {
    const { datasetId } = use(params);

    const { data: summary, isLoading: loadingSummary } = useDatasetUsageSummary(datasetId);
    const { data: analyses = [], isLoading: loadingAnalyses } = useDatasetAnalysesHistory(datasetId);
    const { data: exports = [], isLoading: loadingExports } = useDatasetExportsHistory(datasetId);

    const activities = useMemo(() => {
        type Activity = {
            type: "analysis" | "export";
            id: string;
            date: string;
            label: string;
            sublabel: string;
            user: string;
            status?: string;
        };
        const items: Activity[] = [];

        analyses.forEach((a) => {
            items.push({
                type: "analysis",
                id: a.executionId,
                date: a.executedAt,
                label: a.analysisName,
                sublabel: a.analysisCategory ?? "Analyse",
                user: a.userName,
                status: a.status,
            });
        });

        exports.forEach((e) => {
            items.push({
                type: "export",
                id: e.exportId,
                date: e.createdAt,
                label: `Export ${e.format}`,
                sublabel: "Fichier téléchargeable",
                user: e.userName,
            });
        });

        return items
            .filter((i) => i.date)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 10);
    }, [analyses, exports]);

    if (loadingSummary && loadingAnalyses && loadingExports) {
        return (
            <div className="flex w-full flex-1 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    const isEmpty =
        (summary?.analysesCount ?? 0) === 0 &&
        (summary?.exportsCount ?? 0) === 0 &&
        (summary?.commentsCount ?? 0) === 0;

    return (
        <div className="hff-scrollbar flex w-full flex-1 flex-col gap-4 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard
                    icon={BarChart3}
                    label="Analyses exécutées"
                    value={summary?.analysesCount ?? 0}
                    color="text-hff-blue"
                />
                <StatCard
                    icon={Download}
                    label="Exports générés"
                    value={summary?.exportsCount ?? 0}
                    color="text-success"
                />
                <StatCard
                    icon={Users}
                    label="Utilisateurs"
                    value={summary?.uniqueUsersCount ?? 0}
                    color="text-purple-500"
                />
                <StatCard
                    icon={Activity}
                    label="Dernière activité"
                    value={formatRelative(summary?.lastActivityAt ?? null)}
                    isText
                    color="text-amber-600"
                />
            </div>

            {isEmpty ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border/60 bg-card p-12 text-center shadow-sm">
                    <Activity className="h-10 w-10 text-muted-foreground/40" />
                    <div>
                        <p className="text-sm font-semibold text-foreground">
                            Aucune activité enregistrée
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Les analyses et exports apparaîtront ici au fur et à mesure.
                        </p>
                    </div>
                </div>
            ) : (
                <>
                    <div className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
                        <div className="flex items-center justify-between border-b border-border/50 px-5 py-3">
                            <div className="flex items-center gap-2">
                                <Activity className="h-4 w-4 text-hff-blue" />
                                <h3 className="text-sm font-semibold text-foreground">
                                    Dernières activités
                                </h3>
                            </div>
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                {activities.length} événement{activities.length > 1 ? "s" : ""}
                            </span>
                        </div>
                        <div className="flex flex-col">
                            {activities.length === 0 ? (
                                <p className="px-5 py-8 text-center text-xs text-muted-foreground">
                                    Aucune activité récente
                                </p>
                            ) : (
                                activities.map((activity) => (
                                    <div
                                        key={`${activity.type}-${activity.id}`}
                                        className="flex items-center gap-3 border-b border-border/40 px-5 py-3 last:border-0"
                                    >
                                        <div
                                            className={cn(
                                                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                                                activity.type === "analysis"
                                                    ? "bg-hff-blue/10 text-hff-blue"
                                                    : "bg-success/10 text-success"
                                            )}
                                        >
                                            {activity.type === "analysis" ? (
                                                <BarChart3 className="h-4 w-4" />
                                            ) : (
                                                <Download className="h-4 w-4" />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2">
                                                <span className="truncate text-xs font-semibold text-foreground">
                                                    {activity.label}
                                                </span>
                                                {activity.status && (
                                                    <span
                                                        className={cn(
                                                            "shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ring-1 ring-inset",
                                                            STATUS_STYLES[activity.status] ??
                                                            "bg-muted text-muted-foreground ring-border"
                                                        )}
                                                    >
                                                        {activity.status}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="truncate text-[11px] text-muted-foreground">
                                                {activity.sublabel} · par {activity.user}
                                            </p>
                                        </div>
                                        <span className="shrink-0 text-[10px] font-medium text-muted-foreground">
                                            {formatRelative(activity.date)}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
                        <div className="flex items-center justify-between border-b border-border/50 px-5 py-3">
                            <div className="flex items-center gap-2">
                                <BarChart3 className="h-4 w-4 text-hff-blue" />
                                <h3 className="text-sm font-semibold text-foreground">
                                    Analyses exécutées
                                </h3>
                            </div>
                            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                                {analyses.length}
                            </span>
                        </div>
                        {loadingAnalyses ? (
                            <div className="flex h-32 items-center justify-center">
                                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                            </div>
                        ) : analyses.length === 0 ? (
                            <p className="px-5 py-8 text-center text-xs text-muted-foreground">
                                Aucune analyse exécutée
                            </p>
                        ) : (
                            <table className="w-full table-fixed">
                                <thead>
                                    <tr className="border-b border-border/40 bg-muted/40">
                                        <th className="px-4 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Analyse
                                        </th>
                                        <th className="w-[140px] px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Utilisateur
                                        </th>
                                        <th className="w-[140px] px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Date
                                        </th>
                                        <th className="w-[100px] px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Durée
                                        </th>
                                        <th className="w-[100px] px-3 py-2 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Statut
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {analyses.map((a) => (
                                        <tr
                                            key={a.executionId}
                                            className="border-b border-border/40 last:border-0 hover:bg-muted/20"
                                        >
                                            <td className="px-4 py-2.5">
                                                <p className="truncate text-xs font-semibold text-foreground">
                                                    {a.analysisName}
                                                </p>
                                                {a.analysisCategory && (
                                                    <p className="truncate text-[10px] text-muted-foreground">
                                                        {a.analysisCategory}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-3 py-2.5">
                                                <p className="truncate text-[11px] text-foreground">
                                                    {a.userName}
                                                </p>
                                            </td>
                                            <td className="px-3 py-2.5">
                                                <p className="text-[11px] text-muted-foreground">
                                                    {formatDate(a.executedAt)}
                                                </p>
                                            </td>
                                            <td className="px-3 py-2.5 text-right">
                                                <span className="text-[11px] font-semibold tabular-nums text-foreground">
                                                    {a.durationMs != null ? `${a.durationMs} ms` : "—"}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2.5 text-center">
                                                <span
                                                    className={cn(
                                                        "inline-flex items-center rounded-md px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ring-1 ring-inset",
                                                        STATUS_STYLES[a.status] ??
                                                        "bg-muted text-muted-foreground ring-border"
                                                    )}
                                                >
                                                    {a.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
                        <div className="flex items-center justify-between border-b border-border/50 px-5 py-3">
                            <div className="flex items-center gap-2">
                                <Download className="h-4 w-4 text-success" />
                                <h3 className="text-sm font-semibold text-foreground">
                                    Exports générés
                                </h3>
                            </div>
                            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                                {exports.length}
                            </span>
                        </div>
                        {loadingExports ? (
                            <div className="flex h-32 items-center justify-center">
                                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                            </div>
                        ) : exports.length === 0 ? (
                            <p className="px-5 py-8 text-center text-xs text-muted-foreground">
                                Aucun export généré
                            </p>
                        ) : (
                            <table className="w-full table-fixed">
                                <thead>
                                    <tr className="border-b border-border/40 bg-muted/40">
                                        <th className="w-[120px] px-4 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Format
                                        </th>
                                        <th className="w-[140px] px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Utilisateur
                                        </th>
                                        <th className="w-[160px] px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Date
                                        </th>
                                        <th className="w-[100px] px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Taille
                                        </th>
                                        <th className="w-[80px] px-3 py-2" />
                                    </tr>
                                </thead>
                                <tbody>
                                    {exports.map((e) => (
                                        <tr
                                            key={e.exportId}
                                            className="border-b border-border/40 last:border-0 hover:bg-muted/20"
                                        >
                                            <td className="px-4 py-2.5">
                                                <span className="inline-flex items-center rounded-md bg-success/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-success ring-1 ring-inset ring-success/20">
                                                    {e.format}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2.5">
                                                <p className="truncate text-[11px] text-foreground">{e.userName}</p>
                                            </td>
                                            <td className="px-3 py-2.5">
                                                <p className="text-[11px] text-muted-foreground">
                                                    {formatDate(e.createdAt)}
                                                </p>
                                            </td>
                                            <td className="px-3 py-2.5 text-right">
                                                <span className="text-[11px] font-semibold tabular-nums text-foreground">
                                                    {e.sizeBytes != null
                                                        ? e.sizeBytes < 1024
                                                            ? `${e.sizeBytes} B`
                                                            : e.sizeBytes < 1_048_576
                                                                ? `${(e.sizeBytes / 1024).toFixed(1)} KB`
                                                                : `${(e.sizeBytes / 1_048_576).toFixed(1)} MB`
                                                        : "—"}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2.5 text-right">
                                                <a
                                                    href={e.downloadUrl}
                                                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold text-hff-blue transition-colors hover:bg-hff-blue/10"
                                                >
                                                    <Download className="h-3 w-3" />
                                                    Télécharger
                                                </a>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {summary && summary.tags.length > 0 && (
                        <div className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-card p-5 shadow-sm">
                            <div className="flex items-center gap-2">
                                <TagIcon className="h-4 w-4 text-purple-500" />
                                <h3 className="text-sm font-semibold text-foreground">
                                    Tags associés
                                </h3>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {summary.tags.map((tag) => (
                                    <span
                                        key={tag}
                                        className="inline-flex items-center rounded-full bg-purple-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-purple-600 ring-1 ring-inset ring-purple-500/20"
                                    >
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {summary && summary.commentsCount > 0 && (
                        <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
                                <MessageSquare className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-foreground">
                                    {summary.commentsCount} commentaire
                                    {summary.commentsCount > 1 ? "s" : ""}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    Consultables depuis la page du dataset
                                </p>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

function StatCard({
    icon: Icon,
    label,
    value,
    color,
    isText = false,
}: {
    icon: typeof Activity;
    label: string;
    value: number | string;
    color: string;
    isText?: boolean;
}) {
    return (
        <div className="flex items-start gap-3 rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
            <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted", color)}>
                <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {label}
                </p>
                <p className={cn("truncate text-lg font-bold tabular-nums", color)}>
                    {isText ? value : typeof value === "number" ? value.toLocaleString("fr-FR") : value}
                </p>
            </div>
        </div>
    );
}