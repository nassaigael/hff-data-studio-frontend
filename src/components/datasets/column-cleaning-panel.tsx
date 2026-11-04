"use client";

import { useEffect, useState } from "react";
import {
    AlertTriangle,
    CheckCircle2,
    Download,
    Info,
    Mail,
    Star,
    Wand2,
    X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ColumnType, DatasetColumnResponse } from "@/types/dataset";
import type { ColumnProfile } from "@/lib/api/profiling";
import { cn } from "@/lib/utils/cn";

const TYPE_LABELS: Record<ColumnType, string> = {
    STRING: "Texte",
    INTEGER: "Entier",
    FLOAT: "Décimal",
    DATE: "Date",
    BOOLEAN: "Booléen",
};

interface ColumnCleaningPanelProps {
    column: DatasetColumnResponse | null;
    profile: ColumnProfile | null;
    onClose: () => void;
}

export function ColumnCleaningPanel({
    column,
    profile,
    onClose,
}: ColumnCleaningPanelProps) {
    const [visible, setVisible] = useState(false);
    const [activeTab, setActiveTab] = useState<"details" | "problems" | "recommendations">("details");

    useEffect(() => {
        if (column) {
            const id = requestAnimationFrame(() => setVisible(true));
            return () => cancelAnimationFrame(id);
        }
        setVisible(false);
    }, [column]);

    useEffect(() => {
        if (!column) return;
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape") handleClose();
        };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [column]);

    const handleClose = () => {
        setVisible(false);
        setTimeout(onClose, 200);
    };

    if (!column) return null;

    const healthScore = profile?.health_score ?? 100;
    const suggestions = profile?.suggestions ?? [];
    const exceptions = profile?.exceptions ?? [];
    const topValues = profile?.top_values ?? [];

    const anomaliesCount = exceptions.length + suggestions.filter(s => s.severity === "CRITICAL").length;
    const completeness = 100 - column.nullPercentage;
    const validity = Math.max(0, 100 - (exceptions.length * 15) - (suggestions.filter(s => s.rule_type === "TYPE_CONVERSION").length * 20));
    const uniqueness = column.uniquePercentage;

    const getScoreColor = (score: number) => {
        if (score >= 90) return "text-success stroke-success";
        if (score >= 70) return "text-amber-500 stroke-amber-500";
        return "text-destructive stroke-destructive";
    };

    return (
        <>
            <div
                onClick={handleClose}
                className={cn(
                    "fixed inset-0 z-30 bg-foreground/20 backdrop-blur-[2px] transition-opacity duration-200",
                    visible ? "opacity-100" : "pointer-events-none opacity-0"
                )}
                aria-hidden="true"
            />

            <aside
                className={cn(
                    "fixed inset-y-0 right-0 z-40 flex w-full max-w-120 flex-col border-l border-border/60 bg-background shadow-2xl transition-transform duration-200 ease-out",
                    visible ? "translate-x-0" : "translate-x-full"
                )}
                role="dialog"
                aria-label={`Détails de la colonne ${column.originalName}`}
            >
                <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-5 py-4">
                    <div className="flex items-center gap-2 text-foreground">
                        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-hff-blue/10 text-hff-blue">
                            <Info className="h-4 w-4" />
                        </div>
                        <h2 className="text-sm font-bold">Détails de la colonne</h2>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleClose}
                        className="h-8 w-8 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>

                <div className="hff-scrollbar flex flex-1 flex-col overflow-y-auto p-5">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-hff-blue/10 text-hff-blue">
                                <Mail className="h-6 w-6" />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-foreground">{column.originalName}</h3>
                                <p className="text-xs text-muted-foreground">
                                    {TYPE_LABELS[column.detectedType] ?? column.detectedType}
                                </p>
                            </div>
                        </div>
                        {healthScore < 70 ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-600">
                                <AlertTriangle className="h-3.5 w-3.5" /> À Risque
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Saine
                            </span>
                        )}
                    </div>

                    <div className="mt-6 flex flex-col items-stretch gap-4 rounded-xl border border-border/50 bg-card p-4 shadow-sm sm:flex-row sm:items-center">
                        <div className="relative flex items-center justify-center">
                            <svg className="h-24 w-24 -rotate-90 transform" viewBox="0 0 100 100">
                                <circle
                                    className="stroke-muted/30"
                                    strokeWidth="8"
                                    fill="transparent"
                                    r="40"
                                    cx="50"
                                    cy="50"
                                />
                                <circle
                                    className={cn("transition-all duration-1000 ease-out", getScoreColor(healthScore))}
                                    strokeWidth="8"
                                    strokeDasharray={251.2}
                                    strokeDashoffset={251.2 - (251.2 * healthScore) / 100}
                                    strokeLinecap="round"
                                    fill="transparent"
                                    r="40"
                                    cx="50"
                                    cy="50"
                                />
                            </svg>
                            <div className="absolute flex flex-col items-center justify-center">
                                <span className="text-xl font-bold text-foreground">{healthScore.toFixed(0)}%</span>
                            </div>
                        </div>

                        <div className="flex flex-1 flex-col gap-2.5">
                            <div className="flex items-center justify-between text-xs">
                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <CheckCircle2 className="h-4 w-4 text-success" /> Complétude
                                </span>
                                <span className="font-bold text-foreground">{completeness.toFixed(0)}%</span>
                            </div>
                            <div className="flex items-center justify-between text-xs">
                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <Info className="h-4 w-4 text-hff-blue" /> Validité
                                </span>
                                <span className="font-bold text-foreground">{validity.toFixed(0)}%</span>
                            </div>
                            <div className="flex items-center justify-between text-xs">
                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <Star className="h-4 w-4 text-purple-500" /> Unicité
                                </span>
                                <span className="font-bold text-foreground">{uniqueness.toFixed(0)}%</span>
                            </div>
                            <div className="flex items-center justify-between text-xs">
                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <AlertTriangle className="h-4 w-4 text-destructive" /> Anomalies
                                </span>
                                <span className="font-bold text-foreground">{anomaliesCount}</span>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 flex border-b border-border/60">
                        <button
                            onClick={() => setActiveTab("details")}
                            className={cn(
                                "px-4 py-2 text-xs font-semibold transition-colors border-b-2",
                                activeTab === "details" ? "border-hff-blue text-hff-blue" : "border-transparent text-muted-foreground hover:text-foreground"
                            )}
                        >
                            Détails
                        </button>
                        <button
                            onClick={() => setActiveTab("problems")}
                            className={cn(
                                "px-4 py-2 text-xs font-semibold transition-colors border-b-2",
                                activeTab === "problems" ? "border-hff-blue text-hff-blue" : "border-transparent text-muted-foreground hover:text-foreground"
                            )}
                        >
                            Problèmes
                        </button>
                        <button
                            onClick={() => setActiveTab("recommendations")}
                            className={cn(
                                "px-4 py-2 text-xs font-semibold transition-colors border-b-2",
                                activeTab === "recommendations" ? "border-hff-blue text-hff-blue" : "border-transparent text-muted-foreground hover:text-foreground"
                            )}
                        >
                            Recommandations
                        </button>
                    </div>

                    <div className="mt-4 flex flex-col gap-6">
                        {activeTab === "details" && (
                            <>
                                <div className="flex flex-col gap-3">
                                    <h4 className="text-sm font-bold text-foreground">Informations générales</h4>
                                    <div className="flex items-center justify-between border-b border-border/40 pb-2 text-xs">
                                        <span className="text-muted-foreground">Type de données</span>
                                        <span className="font-semibold text-foreground">{TYPE_LABELS[column.detectedType] ?? column.detectedType}</span>
                                    </div>
                                    <div className="flex items-center justify-between border-b border-border/40 pb-2 text-xs">
                                        <span className="text-muted-foreground">Nombre de valeurs uniques</span>
                                        <span className="font-semibold text-foreground">{column.uniqueCount}</span>
                                    </div>
                                    <div className="flex items-center justify-between border-b border-border/40 pb-2 text-xs">
                                        <span className="text-muted-foreground">Valeurs nulles</span>
                                        <span className="font-semibold text-foreground">{column.nullCount} ({column.nullPercentage.toFixed(0)}%)</span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-muted-foreground">Valeurs distinctes</span>
                                        <span className="font-semibold text-foreground">{column.uniqueCount} ({column.uniquePercentage.toFixed(0)}%)</span>
                                    </div>
                                </div>

                                <div className="flex flex-col gap-3">
                                    <h4 className="text-sm font-bold text-foreground">Valeurs les plus fréquentes</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {topValues.length === 0 ? (
                                            <span className="text-xs text-muted-foreground">Aucune donnée disponible</span>
                                        ) : (
                                            topValues.map((val, idx) => (
                                                <span key={idx} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[11px] text-foreground">
                                                    <span className="font-semibold">{val.value}</span>
                                                    <span className="text-muted-foreground">{val.percentage.toFixed(0)}%</span>
                                                </span>
                                            ))
                                        )}
                                    </div>
                                    {topValues.length > 3 && (
                                        <button className="flex w-fit items-center gap-1 text-xs font-semibold text-hff-blue hover:underline">
                                            Voir plus &rarr;
                                        </button>
                                    )}
                                </div>

                                {anomaliesCount > 0 && (
                                    <div className="flex flex-col gap-3">
                                        <h4 className="text-sm font-bold text-foreground">Anomalies détectées</h4>
                                        <div className="flex flex-col gap-2 rounded-lg bg-amber-500/5 p-3 ring-1 ring-inset ring-amber-500/20">
                                            <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
                                                <AlertTriangle className="h-4 w-4" />
                                                {anomaliesCount} enregistrements problématiques
                                            </div>
                                            <div className="flex flex-col gap-1.5 pl-6">
                                                {exceptions.map((ex, i) => (
                                                    <div key={i} className="flex items-center justify-between text-[11px] text-amber-800/80">
                                                        <span className="flex items-center gap-1.5">
                                                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                                            {ex.message}
                                                        </span>
                                                        <span className="font-medium">{ex.row_indices.length || 0}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="flex flex-col gap-3">
                                    <h4 className="text-sm font-bold text-foreground">Actions rapides</h4>
                                    <div className="flex items-center gap-2">
                                        <Button className="flex-1 gap-2 rounded-lg bg-hff-blue text-xs text-white hover:bg-hff-blue/90">
                                            <Wand2 className="h-4 w-4" />
                                            Corriger les données
                                        </Button>
                                        <Button variant="outline" className="flex-1 gap-2 rounded-lg text-xs">
                                            <Download className="h-4 w-4" />
                                            Télécharger le rapport
                                        </Button>
                                    </div>
                                </div>
                            </>
                        )}

                        {activeTab === "problems" && (
                            <div className="flex flex-col gap-3">
                                <h4 className="text-sm font-bold text-foreground">Problèmes détectés</h4>
                                {exceptions.length === 0 ? (
                                    <p className="text-xs text-muted-foreground">Aucun problème détecté sur cette colonne.</p>
                                ) : (
                                    exceptions.map((ex, i) => (
                                        <div key={i} className="flex flex-col gap-1 border-b border-border/40 pb-3">
                                            <span className="text-xs font-semibold text-amber-600">{ex.message}</span>
                                            <span className="text-[11px] text-muted-foreground">
                                                Lignes concernées : {ex.row_indices.length}
                                            </span>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}

                        {activeTab === "recommendations" && (
                            <div className="flex flex-col gap-3">
                                <h4 className="text-sm font-bold text-foreground">Recommandations</h4>
                                {suggestions.length === 0 ? (
                                    <p className="text-xs text-muted-foreground">Aucune recommandation pour cette colonne.</p>
                                ) : (
                                    suggestions.map((s, i) => (
                                        <div key={i} className="flex flex-col gap-1.5 border-b border-border/40 pb-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-semibold text-hff-blue">{s.rule_type}</span>
                                                <span className="text-[10px] font-bold text-muted-foreground">{Math.round(s.confidence * 100)}%</span>
                                            </div>
                                            <p className="text-[11px] text-muted-foreground">{s.reason}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </aside>
        </>
    );
}