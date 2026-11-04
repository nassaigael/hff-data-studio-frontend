"use client";

import { AlertTriangle, Loader2, RotateCcw } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useRestoreVersion } from "@/hooks/use-dataset-versions";
import { formatNumber } from "@/lib/utils/format";
import type { DatasetVersion } from "@/lib/api/dataset-versions";

interface RestoreVersionDialogProps {
    datasetId: string;
    version: DatasetVersion | null;
    onOpenChange: (open: boolean) => void;
}

export function RestoreVersionDialog({
    datasetId,
    version,
    onOpenChange,
}: RestoreVersionDialogProps) {
    const restoreMutation = useRestoreVersion(datasetId);

    const handleConfirm = () => {
        if (!version) return;
        restoreMutation.mutate(version.versionId, {
            onSuccess: () => onOpenChange(false),
        });
    };

    return (
        <Dialog open={!!version} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <RotateCcw className="h-5 w-5 text-hff-yellow" />
                        Restaurer la version v{version?.versionNumber} ?
                    </DialogTitle>
                    <DialogDescription>
                        Une nouvelle version sera créée à partir de la v
                        {version?.versionNumber}. La version courante est conservée dans
                        l&apos;historique.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-2 rounded-xl border border-border/50 bg-muted/20 p-3">
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Label</span>
                        <span className="font-semibold text-foreground">
                            {version?.label ?? "Sans label"}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Lignes</span>
                        <span className="font-semibold text-foreground">
                            {formatNumber(version?.rowCount ?? 0)}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Colonnes</span>
                        <span className="font-semibold text-foreground">
                            {formatNumber(version?.columnCount ?? 0)}
                        </span>
                    </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-700 ring-1 ring-inset ring-amber-500/20">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                        Les règles de nettoyage existantes ne sont pas supprimées. La
                        restauration ne modifie pas les données, elle crée un nouveau
                        snapshot.
                    </span>
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={restoreMutation.isPending}
                    >
                        Annuler
                    </Button>
                    <Button
                        onClick={handleConfirm}
                        disabled={restoreMutation.isPending}
                        className="gap-2 bg-hff-yellow text-hff-navy hover:bg-hff-yellow/90"
                    >
                        {restoreMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <RotateCcw className="h-4 w-4" />
                        )}
                        Restaurer
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}