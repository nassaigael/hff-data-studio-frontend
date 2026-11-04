"use client";

import { Loader2, Trash2, Wand2, Power } from "lucide-react";
import {
    useCleaningRules,
    useDeleteCleaningRule,
    useToggleCleaningRule,
    type CleaningRule,
} from "@/hooks/use-cleaning";
import { cn } from "@/lib/utils/cn";

interface ActiveCleaningRulesPanelProps {
    datasetId: string;
}

const RULE_LABELS: Record<string, string> = {
    TRIM: "Espaces parasites",
    NULL_IMPUTATION: "Valeurs manquantes",
    TYPE_CONVERSION: "Conversion de type",
    REGEX_CLEANING: "Regex",
};

const ruleLabel = (type: string) => RULE_LABELS[type] ?? type;

const parseParamsPreview = (paramsJson: string): string => {
    try {
        const params = JSON.parse(paramsJson);
        if (params.defaultValue !== undefined) return `→ "${params.defaultValue}"`;
        if (params.targetType !== undefined) return `→ ${params.targetType}`;
        if (params.pattern !== undefined) return `→ ${params.pattern}`;
        return "";
    } catch {
        return "";
    }
};

export function ActiveCleaningRulesPanel({
    datasetId,
}: ActiveCleaningRulesPanelProps) {
    const { data: rules = [], isLoading } = useCleaningRules(datasetId);
    const deleteMutation = useDeleteCleaningRule(datasetId);
    const toggleMutation = useToggleCleaningRule(datasetId);

    if (isLoading) {
        return (
            <div className="flex h-32 items-center justify-center rounded-2xl border border-border/60 bg-card">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (rules.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/60 bg-card p-6 text-center">
                <Wand2 className="h-8 w-8 text-muted-foreground/40" />
                <p className="text-sm font-medium text-foreground">
                    Aucune règle configurée
                </p>
                <p className="text-xs text-muted-foreground">
                    Ajoutez des règles manuelles ou acceptez les suggestions automatiques
                    ci-dessus.
                </p>
            </div>
        );
    }

    const activeCount = rules.filter((r) => r.isActive).length;

    return (
        <div className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
            <div className="flex items-center justify-between border-b border-border/50 px-5 py-3">
                <div className="flex items-center gap-2">
                    <Wand2 className="h-4 w-4 text-hff-blue" />
                    <h3 className="text-sm font-semibold text-foreground">
                        Règles de nettoyage
                    </h3>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider">
                    <span className="text-success">{activeCount} active(s)</span>
                    <span className="text-muted-foreground">·</span>
                    <span className="text-muted-foreground">
                        {rules.length} total
                    </span>
                </div>
            </div>

            <table className="w-full table-fixed">
                <colgroup>
                    <col />
                    <col className="w-[160px]" />
                    <col className="w-[180px]" />
                    <col className="w-[100px]" />
                    <col className="w-[100px]" />
                </colgroup>
                <thead>
                    <tr className="border-b border-border/40 bg-muted/40">
                        <th className="px-4 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Colonne
                        </th>
                        <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Règle
                        </th>
                        <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Paramètres
                        </th>
                        <th className="px-3 py-2 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Statut
                        </th>
                        <th className="px-2 py-2" />
                    </tr>
                </thead>
                <tbody>
                    {rules.map((rule) => (
                        <RuleRow
                            key={rule.ruleId}
                            rule={rule}
                            onDelete={() => deleteMutation.mutate(rule.ruleId)}
                            onToggle={() =>
                                toggleMutation.mutate({
                                    ruleId: rule.ruleId,
                                    active: !rule.isActive,
                                })
                            }
                            isDeleting={deleteMutation.isPending}
                            isToggling={toggleMutation.isPending}
                        />
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function RuleRow({
    rule,
    onDelete,
    onToggle,
    isDeleting,
    isToggling,
}: {
    rule: CleaningRule;
    onDelete: () => void;
    onToggle: () => void;
    isDeleting: boolean;
    isToggling: boolean;
}) {
    const preview = parseParamsPreview(rule.parametersJson);

    return (
        <tr className="border-b border-border/40 transition-colors last:border-0 hover:bg-muted/30">
            <td className="px-4 py-2.5">
                <span className="truncate text-xs font-semibold text-foreground">
                    {rule.columnName ?? rule.columnId.slice(0, 8)}
                </span>
            </td>
            <td className="px-3 py-2.5">
                <span className="inline-flex items-center rounded-md bg-hff-blue/10 px-1.5 py-0.5 text-[10px] font-bold text-hff-blue ring-1 ring-inset ring-hff-blue/20">
                    {ruleLabel(rule.ruleType)}
                </span>
            </td>
            <td className="px-3 py-2.5">
                <span className="truncate font-mono text-[10px] text-muted-foreground">
                    {preview || "—"}
                </span>
            </td>
            <td className="px-3 py-2.5 text-center">
                <button
                    onClick={onToggle}
                    disabled={isToggling}
                    className={cn(
                        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ring-inset transition-colors disabled:opacity-50",
                        rule.isActive
                            ? "bg-success/10 text-success ring-success/20 hover:bg-success/20"
                            : "bg-muted text-muted-foreground ring-border/50 hover:bg-muted/70"
                    )}
                    title={rule.isActive ? "Désactiver" : "Activer"}
                >
                    <Power className="h-3 w-3" />
                    {rule.isActive ? "Active" : "Inactive"}
                </button>
            </td>
            <td className="px-2 py-2.5 text-right">
                <button
                    onClick={onDelete}
                    disabled={isDeleting}
                    className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                    title="Supprimer la règle"
                >
                    <Trash2 className="h-3.5 w-3.5" />
                </button>
            </td>
        </tr>
    );
}