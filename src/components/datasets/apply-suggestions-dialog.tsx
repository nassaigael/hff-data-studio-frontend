"use client";

import { useMemo } from "react";
import {
    AlertTriangle,
    CheckCircle2,
    Loader2,
    Wand2,
} from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { ColumnProfile, Suggestion } from "@/lib/api/profiling";

interface ApplySuggestionsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    columnProfiles: ColumnProfile[];
    selectedKeys: Set<string>;
    isPending: boolean;
    onConfirm: () => void;
}

const RULE_LABELS: Record<string, string> = {
    TRIM: "Espaces",
    NULL_IMPUTATION: "Imputation",
    TYPE_CONVERSION: "Conversion",
    REGEX_CLEANING: "Regex",
};

export function ApplySuggestionsDialog({
    open,
    onOpenChange,
    columnProfiles,
    selectedKeys,
    isPending,
    onConfirm,
}: ApplySuggestionsDialogProps) {
    const selected = useMemo(() => {
        const items: Array<{
            columnName: string;
            suggestion: Suggestion;
            key: string;
        }> = [];
        columnProfiles.forEach((profile) => {
            profile.suggestions.forEach((s, idx) => {
                const key = `${profile.column_name}::${idx}`;
                if (selectedKeys.has(key)) {
                    items.push({ columnName: profile.column_name, suggestion: s, key });
                }
            });
        });
        return items;
    }, [columnProfiles, selectedKeys]);

    const totalAffected = useMemo(
        () => selected.reduce((acc, s) => acc + s.suggestion.affected_rows, 0),
        [selected]
    );

    const byRuleType = useMemo(() => {
        const map = new Map<string, number>();
        selected.forEach((s) => {
            map.set(s.suggestion.rule_type, (map.get(s.suggestion.rule_type) ?? 0) + 1);
        });
        return Array.from(map.entries());
    }, [selected]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Wand2 className="h-5 w-5 text-hff-yellow" />
                        Appliquer {selected.length} suggestion{selected.length > 1 ? "s" : ""} ?
                    </DialogTitle>
                    <DialogDescription>
                        Les règles sélectionnées seront créées puis exécutées immédiatement sur le
                        dataset. Cette action modifie le fichier source.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-3 py-2">
                    <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/50 bg-muted/20 p-3">
                        <div className="flex flex-col">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Règles
                            </span>
                            <span className="text-lg font-bold text-foreground">{selected.length}</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Lignes affectées
                            </span>
                            <span className="text-lg font-bold text-hff-blue">
                                ≈ {totalAffected}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Répartition
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                            {byRuleType.map(([type, count]) => (
                                <span
                                    key={type}
                                    className="inline-flex items-center gap-1 rounded-md bg-hff-blue/10 px-2 py-0.5 text-[10px] font-semibold text-hff-blue ring-1 ring-inset ring-hff-blue/20"
                                >
                                    {count} × {RULE_LABELS[type] ?? type}
                                </span>
                            ))}
                        </div>
                    </div>

                    <div className="max-h-[200px] overflow-y-auto rounded-xl border border-border/40 bg-muted/10 p-2">
                        {selected.map(({ columnName, suggestion, key }) => (
                            <div
                                key={key}
                                className="flex items-center justify-between gap-2 border-b border-border/30 py-1.5 text-[11px] last:border-0"
                            >
                                <div className="flex min-w-0 items-center gap-1.5">
                                    <CheckCircle2 className="h-3 w-3 shrink-0 text-success" />
                                    <span className="truncate font-medium text-foreground">
                                        {columnName}
                                    </span>
                                    <span className="rounded bg-muted/60 px-1 py-0.5 text-[9px] font-medium text-muted-foreground">
                                        {RULE_LABELS[suggestion.rule_type] ?? suggestion.rule_type}
                                    </span>
                                </div>
                                <span className="shrink-0 text-[10px] text-muted-foreground">
                                    {suggestion.affected_rows} lignes
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-700 ring-1 ring-inset ring-amber-500/20">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                            Le fichier source sera écrasé. Conservez une copie si vous n&apos;avez pas
                            encore de version de sauvegarde.
                        </span>
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={isPending}
                    >
                        Annuler
                    </Button>
                    <Button
                        onClick={onConfirm}
                        disabled={isPending || selected.length === 0}
                        className="gap-2 bg-hff-yellow text-hff-navy hover:bg-hff-yellow/90"
                    >
                        {isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Wand2 className="h-4 w-4" />
                        )}
                        Appliquer et nettoyer
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}