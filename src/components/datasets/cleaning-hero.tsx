"use client";

import { Loader2, Wand2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCleanDataset, useCleaningRules } from "@/hooks/use-cleaning";
import { useProfiling } from "@/hooks/use-profiling";

interface CleaningHeroProps {
    datasetId: string;
    onOpenManualDialog: () => void;
}

export function CleaningHero({ datasetId, onOpenManualDialog }: CleaningHeroProps) {
    const { data: rules = [] } = useCleaningRules(datasetId);
    const { data: profiles = [] } = useProfiling(datasetId);
    const cleanMutation = useCleanDataset(datasetId);

    const activeRules = rules.filter((r) => r.isActive).length;
    const totalSuggestions = profiles.reduce(
        (acc, p) => acc + p.suggestions.length,
        0
    );

    return (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/60 bg-gradient-to-r from-hff-yellow/5 via-transparent to-hff-blue/5 p-5 shadow-sm">
            <div>
                <h2 className="text-base font-bold text-foreground">
                    Nettoyage des données
                </h2>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {activeRules} règle{activeRules > 1 ? "s" : ""} active
                    {activeRules > 1 ? "s" : ""} ·{" "}
                    {totalSuggestions} suggestion{totalSuggestions > 1 ? "s" : ""} détectée
                    {totalSuggestions > 1 ? "s" : ""}
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <Button
                    variant="outline"
                    onClick={onOpenManualDialog}
                    className="h-9 gap-2 rounded-xl text-xs"
                >
                    <Wand2 className="h-4 w-4" />
                    Règles manuelles
                </Button>
                <Button
                    onClick={() => cleanMutation.mutate()}
                    disabled={activeRules === 0 || cleanMutation.isPending}
                    className="h-9 gap-2 rounded-xl bg-hff-yellow text-xs text-hff-navy shadow-sm hover:bg-hff-yellow/90"
                >
                    {cleanMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <Play className="h-4 w-4" />
                    )}
                    Lancer le nettoyage ({activeRules})
                </Button>
            </div>
        </div>
    );
}