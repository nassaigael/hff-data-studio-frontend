"use client";

import { useMemo, useState } from "react";
import {
    ArrowRight,
    CheckCircle2,
    Loader2,
    Minus,
    Plus,
    XCircle,
} from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useVersionDiff } from "@/hooks/use-dataset-versions";
import { formatNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { DatasetVersion } from "@/lib/api/dataset-versions";

interface VersionDiffDialogProps {
    datasetId: string;
    versions: DatasetVersion[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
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

const formatTimeDelta = (from: string, to: string): string => {
    try {
        const diffMs = new Date(to).getTime() - new Date(from).getTime();
        if (diffMs === 0) return "—";
        const seconds = Math.floor(diffMs / 1000);
        if (seconds < 60) return `+${seconds}s`;
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `+${minutes} min`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `+${hours} h`;
        return `+${Math.floor(hours / 24)} j`;
    } catch {
        return "—";
    }
};

const DeltaValue = ({
    value,
    suffix = "",
    goodWhenPositive = true,
}: {
    value: number;
    suffix?: string;
    goodWhenPositive?: boolean;
}) => {
    if (value === 0) {
        return (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <Minus className="h-3 w-3" /> 0{suffix}
            </span>
        );
    }
    const positive = value > 0;
    const isGood = goodWhenPositive ? positive : !positive;
    const Icon = positive ? Plus : Minus;
    return (
        <span
            className={cn(
                "inline-flex items-center gap-0.5 text-xs font-bold tabular-nums",
                isGood ? "text-success" : "text-destructive"
            )}
        >
            <Icon className="h-3 w-3" />
            {Math.abs(value)}
            {suffix}
        </span>
    );
};

const BoolBadge = ({
    value,
    trueLabel = "Oui",
    falseLabel = "Non",
    goodWhenTrue = true,
}: {
    value: boolean;
    trueLabel?: string;
    falseLabel?: string;
    goodWhenTrue?: boolean;
}) => {
    const isGood = value === goodWhenTrue;
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ring-inset",
                isGood
                    ? "bg-success/10 text-success ring-success/20"
                    : "bg-amber-500/10 text-amber-600 ring-amber-500/20"
            )}
        >
            {value ? (
                <CheckCircle2 className="h-3 w-3" />
            ) : (
                <XCircle className="h-3 w-3" />
            )}
            {value ? trueLabel : falseLabel}
        </span>
    );
};

export function VersionDiffDialog({
    datasetId,
    versions,
    open,
    onOpenChange,
}: VersionDiffDialogProps) {
    const sorted = useMemo(
        () => [...versions].sort((a, b) => a.versionNumber - b.versionNumber),
        [versions]
    );

    const initialFrom = sorted[0]?.versionNumber ?? 1;
    const initialTo = sorted[sorted.length - 1]?.versionNumber ?? initialFrom;

    const [from, setFrom] = useState<number>(initialFrom);
    const [to, setTo] = useState<number>(initialTo);

    const { data: diff, isLoading, isError } = useVersionDiff(
        datasetId,
        from !== to ? from : null,
        from !== to ? to : null
    );

    const fromVersion = useMemo(
        () => sorted.find((v) => v.versionNumber === from),
        [sorted, from]
    );
    const toVersion = useMemo(
        () => sorted.find((v) => v.versionNumber === to),
        [sorted, to]
    );

    const sameVersion = from === to;

    const qualityComparable =
        fromVersion?.qualityScore != null && toVersion?.qualityScore != null;

    const newLocal = "w-25";
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Comparer deux versions</DialogTitle>
                    <DialogDescription>
                        Détail complet des métriques entre les deux versions sélectionnées.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-muted/20 p-3">
                    <div className="flex flex-1 flex-col gap-1">
                        <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Depuis
                        </label>
                        <select
                            value={from}
                            onChange={(e) => setFrom(Number(e.target.value))}
                            className="h-9 rounded-lg border border-border/60 bg-background px-2 text-xs font-medium outline-none focus:border-hff-navy"
                        >
                            {sorted.map((v) => (
                                <option key={v.versionId} value={v.versionNumber}>
                                    v{v.versionNumber} — {v.label ?? "Sans label"}
                                </option>
                            ))}
                        </select>
                    </div>

                    <ArrowRight className="mt-5 h-4 w-4 shrink-0 text-muted-foreground" />

                    <div className="flex flex-1 flex-col gap-1">
                        <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Vers
                        </label>
                        <select
                            value={to}
                            onChange={(e) => setTo(Number(e.target.value))}
                            className="h-9 rounded-lg border border-border/60 bg-background px-2 text-xs font-medium outline-none focus:border-hff-navy"
                        >
                            {sorted.map((v) => (
                                <option key={v.versionId} value={v.versionNumber}>
                                    v{v.versionNumber} — {v.label ?? "Sans label"}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {sameVersion && (
                    <div className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-700 ring-1 ring-inset ring-amber-500/20">
                        Sélectionnez deux versions différentes pour voir les écarts.
                    </div>
                )}

                {isLoading && (
                    <div className="flex h-32 items-center justify-center">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                )}

                {isError && (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                        Impossible de charger la comparaison.
                    </div>
                )}

                {diff && !sameVersion && fromVersion && toVersion && (
                    <div className="flex max-h-125 flex-col gap-4 overflow-y-auto">
                        <div className="overflow-hidden rounded-xl border border-border/50">
                            <table className="w-full table-fixed">
                                <colgroup>
                                    <col className="w-40" />
                                    <col />
                                    <col />
                                    <col className={newLocal} />
                                </colgroup>
                                <thead>
                                    <tr className="border-b border-border/60 bg-muted/60">
                                        <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Métrique
                                        </th>
                                        <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            v{fromVersion.versionNumber}
                                        </th>
                                        <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            v{toVersion.versionNumber}
                                        </th>
                                        <th className="px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Écart
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="border-b border-border/40">
                                        <td className="px-3 py-2 text-xs font-medium text-muted-foreground">
                                            Label
                                        </td>
                                        <td className="px-3 py-2 text-xs text-foreground">
                                            {fromVersion.label ?? "Sans label"}
                                        </td>
                                        <td className="px-3 py-2 text-xs text-foreground">
                                            {toVersion.label ?? "Sans label"}
                                        </td>
                                        <td className="px-3 py-2 text-right text-[11px] text-muted-foreground">
                                            —
                                        </td>
                                    </tr>

                                    <tr className="border-b border-border/40">
                                        <td className="px-3 py-2 text-xs font-medium text-muted-foreground">
                                            Créée le
                                        </td>
                                        <td className="px-3 py-2 text-xs text-foreground">
                                            {formatDate(fromVersion.createdAt)}
                                        </td>
                                        <td className="px-3 py-2 text-xs text-foreground">
                                            {formatDate(toVersion.createdAt)}
                                        </td>
                                        <td className="px-3 py-2 text-right text-[11px] text-muted-foreground tabular-nums">
                                            {formatTimeDelta(fromVersion.createdAt, toVersion.createdAt)}
                                        </td>
                                    </tr>

                                    <tr className="border-b border-border/40">
                                        <td className="px-3 py-2 text-xs font-medium text-muted-foreground">
                                            Lignes
                                        </td>
                                        <td className="px-3 py-2 text-xs font-semibold tabular-nums text-foreground">
                                            {formatNumber(fromVersion.rowCount)}
                                        </td>
                                        <td className="px-3 py-2 text-xs font-semibold tabular-nums text-foreground">
                                            {formatNumber(toVersion.rowCount)}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <DeltaValue value={diff.rowCountDelta} goodWhenPositive={false} />
                                        </td>
                                    </tr>

                                    <tr className="border-b border-border/40">
                                        <td className="px-3 py-2 text-xs font-medium text-muted-foreground">
                                            Colonnes
                                        </td>
                                        <td className="px-3 py-2 text-xs font-semibold tabular-nums text-foreground">
                                            {formatNumber(fromVersion.columnCount)}
                                        </td>
                                        <td className="px-3 py-2 text-xs font-semibold tabular-nums text-foreground">
                                            {formatNumber(toVersion.columnCount)}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <DeltaValue value={diff.columnCountDelta} />
                                        </td>
                                    </tr>

                                    <tr className="border-b border-border/40">
                                        <td className="px-3 py-2 text-xs font-medium text-muted-foreground">
                                            Score qualité
                                        </td>
                                        <td className="px-3 py-2 text-xs font-semibold tabular-nums text-foreground">
                                            {fromVersion.qualityScore != null
                                                ? `${fromVersion.qualityScore.toFixed(1)}%`
                                                : "—"}
                                        </td>
                                        <td className="px-3 py-2 text-xs font-semibold tabular-nums text-foreground">
                                            {toVersion.qualityScore != null
                                                ? `${toVersion.qualityScore.toFixed(1)}%`
                                                : "—"}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            {qualityComparable ? (
                                                <DeltaValue
                                                    value={Math.round(diff.qualityScoreDelta * 10) / 10}
                                                    suffix="%"
                                                    goodWhenPositive={true}
                                                />
                                            ) : (
                                                <span className="text-xs font-semibold text-muted-foreground">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                    </tr>

                                    <tr className="border-b border-border/40">
                                        <td className="px-3 py-2 text-xs font-medium text-muted-foreground">
                                            Version courante
                                        </td>
                                        <td className="px-3 py-2">
                                            <BoolBadge
                                                value={fromVersion.isCurrent}
                                                trueLabel="Oui"
                                                falseLabel="Non"
                                                goodWhenTrue={true}
                                            />
                                        </td>
                                        <td className="px-3 py-2">
                                            <BoolBadge
                                                value={toVersion.isCurrent}
                                                trueLabel="Oui"
                                                falseLabel="Non"
                                                goodWhenTrue={true}
                                            />
                                        </td>
                                        <td className="px-3 py-2 text-right text-[11px] text-muted-foreground">
                                            —
                                        </td>
                                    </tr>

                                    <tr>
                                        <td className="px-3 py-2 text-xs font-medium text-muted-foreground">
                                            Date de création
                                        </td>
                                        <td className="px-3 py-2 text-[10px] text-muted-foreground">
                                            {new Date(fromVersion.createdAt).toISOString().slice(0, 19).replace("T", " ")}
                                        </td>
                                        <td className="px-3 py-2 text-[10px] text-muted-foreground">
                                            {new Date(toVersion.createdAt).toISOString().slice(0, 19).replace("T", " ")}
                                        </td>
                                        <td className="px-3 py-2 text-right text-[11px] text-muted-foreground">
                                            —
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="flex flex-col gap-2 rounded-xl border border-border/50 bg-muted/20 p-3">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    Structure
                                </span>
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-foreground">Schéma modifié</span>
                                    <BoolBadge
                                        value={diff.schemaChanged}
                                        trueLabel="Oui"
                                        falseLabel="Non"
                                        goodWhenTrue={false}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-foreground">Données modifiées</span>
                                    <BoolBadge
                                        value={diff.dataChanged}
                                        trueLabel="Oui"
                                        falseLabel="Non"
                                        goodWhenTrue={false}
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-2 rounded-xl border border-border/50 bg-muted/20 p-3">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    Colonnes
                                </span>
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-foreground">Ajoutées</span>
                                    <span className="text-xs font-bold tabular-nums text-success">
                                        {diff.addedColumns.length}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-foreground">Supprimées</span>
                                    <span className="text-xs font-bold tabular-nums text-destructive">
                                        {diff.removedColumns.length}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {diff.addedColumns.length > 0 && (
                            <div className="flex flex-col gap-1.5 rounded-xl border border-success/30 bg-success/5 p-3">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-success">
                                    Colonnes ajoutées
                                </span>
                                <div className="flex flex-wrap gap-1">
                                    {diff.addedColumns.map((col) => (
                                        <span
                                            key={col}
                                            className="rounded-md bg-success/10 px-1.5 py-0.5 text-[10px] font-semibold text-success ring-1 ring-inset ring-success/20"
                                        >
                                            + {col}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {diff.removedColumns.length > 0 && (
                            <div className="flex flex-col gap-1.5 rounded-xl border border-destructive/30 bg-destructive/5 p-3">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-destructive">
                                    Colonnes supprimées
                                </span>
                                <div className="flex flex-wrap gap-1">
                                    {diff.removedColumns.map((col) => (
                                        <span
                                            key={col}
                                            className="rounded-md bg-destructive/10 px-1.5 py-0.5 text-[10px] font-semibold text-destructive ring-1 ring-inset ring-destructive/20"
                                        >
                                            − {col}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}