"use client";

import { useState } from "react";
import { ChevronDown, History, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    useDatasetVersions,
    useRestoreVersion,
} from "@/hooks/use-dataset-versions";
import { cn } from "@/lib/utils/cn";

interface VersionSelectorProps {
    datasetId: string;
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

export function VersionSelector({ datasetId }: VersionSelectorProps) {
    const { data: versions = [], isLoading } = useDatasetVersions(datasetId);
    const restoreMutation = useRestoreVersion(datasetId);
    const [open, setOpen] = useState(false);

    const current = versions.find((v) => v.isCurrent);
    const currentVersion = current ?? versions[0];

    if (isLoading) {
        return (
            <div className="flex h-9 items-center gap-2 rounded-xl border border-border/50 bg-background/50 px-3 text-xs">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                <span className="text-muted-foreground">Chargement…</span>
            </div>
        );
    }

    if (!currentVersion) {
        return null;
    }

    const handleRestore = (versionId: string) => {
        setOpen(false);
        restoreMutation.mutate(versionId);
    };

    return (
        <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    className="h-9 gap-2 rounded-xl bg-background/50 text-xs"
                    disabled={restoreMutation.isPending}
                >
                    {restoreMutation.isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                        <History className="h-3.5 w-3.5" />
                    )}
                    <span className="font-bold">v{currentVersion.versionNumber}</span>
                    {currentVersion.label && (
                        <span className="truncate max-w-[120px] text-muted-foreground">
                            {currentVersion.label}
                        </span>
                    )}
                    <ChevronDown className="h-3 w-3 text-muted-foreground" />
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuLabel className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <span>Historique des versions</span>
                    <span className="rounded-full bg-muted px-1.5 py-0.5 text-foreground">
                        {versions.length}
                    </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />

                <div className="max-h-[320px] overflow-y-auto">
                    {versions.map((version) => {
                        const isCurrent = version.isCurrent;
                        return (
                            <DropdownMenuItem
                                key={version.versionId}
                                className={cn(
                                    "flex cursor-pointer flex-col items-start gap-1 py-2.5",
                                    isCurrent && "bg-hff-blue/[0.04]"
                                )}
                                onSelect={(e) => {
                                    if (!isCurrent) {
                                        e.preventDefault();
                                        handleRestore(version.versionId);
                                    }
                                }}
                            >
                                <div className="flex w-full items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={cn(
                                                "rounded-md px-1.5 py-0.5 text-[10px] font-bold ring-1 ring-inset",
                                                isCurrent
                                                    ? "bg-success/10 text-success ring-success/20"
                                                    : "bg-muted text-muted-foreground ring-border/50"
                                            )}
                                        >
                                            v{version.versionNumber}
                                        </span>
                                        <span className="text-xs font-semibold text-foreground">
                                            {version.label ?? "Sans label"}
                                        </span>
                                    </div>
                                    {!isCurrent && (
                                        <RotateCcw className="h-3 w-3 shrink-0 text-muted-foreground" />
                                    )}
                                </div>
                                <div className="flex w-full items-center justify-between text-[10px] text-muted-foreground">
                                    <span>
                                        {version.rowCount} lignes · {version.columnCount} cols
                                    </span>
                                    <span>{formatDate(version.createdAt)}</span>
                                </div>
                            </DropdownMenuItem>
                        );
                    })}
                </div>

                <DropdownMenuSeparator />
                <div className="px-2 py-1.5 text-[10px] text-muted-foreground">
                    Cliquer sur une version pour la restaurer
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}