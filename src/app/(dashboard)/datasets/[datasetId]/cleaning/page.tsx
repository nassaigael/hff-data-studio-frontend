"use client";

import { use, useState } from "react";
import { Lightbulb, Wand2 } from "lucide-react";
import { CleaningHero } from "@/components/datasets/cleaning-hero";
import { ProfilingSuggestionsPanel } from "@/components/datasets/profiling-suggestions-panel";
import { ActiveCleaningRulesPanel } from "@/components/datasets/active-cleaning-rules-panel";
import { CleaningDialog } from "@/components/datasets/cleaning-dialog";
import { cn } from "@/lib/utils/cn";

interface PageProps {
    params: Promise<{ datasetId: string }>;
}

type CleaningMode = "suggestions" | "automatic";

const MODES: Array<{
    value: CleaningMode;
    label: string;
    icon: typeof Lightbulb;
}> = [
        { value: "suggestions", label: "Suggestions", icon: Lightbulb },
        { value: "automatic", label: "Automatique", icon: Wand2 },
    ];

export default function DatasetCleaningPage({ params }: PageProps) {
    const { datasetId } = use(params);
    const [manualDialogOpen, setManualDialogOpen] = useState(false);
    const [mode, setMode] = useState<CleaningMode>("suggestions");

    return (
        <div className="hff-scrollbar flex w-full flex-1 flex-col gap-4 overflow-y-auto pr-1">
            <div className="flex w-full items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 rounded-xl border border-border/60 bg-muted/30 p-1">
                    {MODES.map(({ value, label, icon: Icon }) => {
                        const isActive = mode === value;
                        return (
                            <button
                                key={value}
                                type="button"
                                onClick={() => setMode(value)}
                                className={cn(
                                    "inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all",
                                    isActive
                                        ? "bg-card text-foreground shadow-sm ring-1 ring-inset ring-border/60"
                                        : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                <Icon className="h-3.5 w-3.5" />
                                {label}
                            </button>
                        );
                    })}
                </div>

                <p className="text-[11px] text-muted-foreground">
                    {mode === "suggestions"
                        ? "Acceptez les suggestions détectées par le moteur de qualité"
                        : "Gérez les règles de nettoyage et lancez l'exécution"}
                </p>
            </div>

            {mode === "suggestions" ? (
                <ProfilingSuggestionsPanel datasetId={datasetId} />
            ) : (
                <>
                    <CleaningHero
                        datasetId={datasetId}
                        onOpenManualDialog={() => setManualDialogOpen(true)}
                    />
                    <ActiveCleaningRulesPanel datasetId={datasetId} />
                </>
            )}

            <CleaningDialog
                datasetId={datasetId}
                open={manualDialogOpen}
                onOpenChange={setManualDialogOpen}
            />
        </div>
    );
}