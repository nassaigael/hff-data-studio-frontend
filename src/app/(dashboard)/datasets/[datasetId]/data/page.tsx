"use client";

import { use, useMemo, useState } from "react";
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    Columns3,
    Loader2,
    Maximize2,
    Minimize2,
    Pin,
    PinOff,
    Search,
    Table2,
    X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Pagination } from "@/components/projects/pagination";
import { ColumnCleaningPanel } from "@/components/datasets/column-cleaning-panel";
import {
    useDataset,
    useDatasetColumns,
    useDatasetRows,
} from "@/hooks/use-datasets";
import { useProfiling } from "@/hooks/use-profiling";
import { useUIStore } from "@/stores/ui-store";
import { cn } from "@/lib/utils/cn";
import { formatNumber } from "@/lib/utils/format";

interface PageProps {
    params: Promise<{ datasetId: string }>;
}

const INDEX_WIDTH = 48;
const COL_WIDTH = 180;
const PAGE_SIZE_OPTIONS = [25, 50, 100, 200] as const;

type SortDir = "asc" | "desc" | null;

const TYPE_STYLES: Record<string, string> = {
    STRING: "bg-sky-500/10 text-sky-600",
    INTEGER: "bg-emerald-500/10 text-emerald-600",
    FLOAT: "bg-violet-500/10 text-violet-600",
    DATE: "bg-amber-500/10 text-amber-600",
    BOOLEAN: "bg-pink-500/10 text-pink-600",
};

const compareValues = (a: unknown, b: unknown): number => {
    if (a === null || a === undefined || a === "") return 1;
    if (b === null || b === undefined || b === "") return -1;
    const an = Number(a);
    const bn = Number(b);
    if (!Number.isNaN(an) && !Number.isNaN(bn)) return an - bn;
    return String(a).localeCompare(String(b), "fr", { numeric: true });
};

export default function DatasetDataPage({ params }: PageProps) {
    const { datasetId } = use(params);
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState<number>(50);
    const [pinnedColumns, setPinnedColumns] = useState<Set<string>>(() => new Set());
    const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(() => new Set());
    const [sortColumn, setSortColumn] = useState<string>("");
    const [sortDir, setSortDir] = useState<SortDir>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedColumn, setSelectedColumn] = useState<string | null>(null);

    const isMaximized = useUIStore((state) => state.isDatasetMaximized);
    const toggleMaximized = useUIStore((state) => state.toggleDatasetMaximized);

    const { data: dataset } = useDataset(datasetId);
    const { data: columns = [] } = useDatasetColumns(datasetId);
    const { data: profiles = [] } = useProfiling(datasetId);
    const { data: rowsData, isLoading, isError } = useDatasetRows(datasetId, page, pageSize);

    const columnTypes = useMemo(
        () => new Map(columns.map((c) => [c.originalName, c.detectedType])),
        [columns]
    );

    const selectedColumnData = useMemo(
        () =>
            selectedColumn
                ? columns.find((c) => c.originalName === selectedColumn) ?? null
                : null,
        [columns, selectedColumn]
    );

    const selectedProfile = useMemo(
        () =>
            selectedColumn
                ? profiles.find((p) => p.column_name === selectedColumn) ?? null
                : null,
        [profiles, selectedColumn]
    );

    const visibleColumns = useMemo(() => {
        if (!rowsData) return [];
        return rowsData.columns.filter((c) => !hiddenColumns.has(c));
    }, [rowsData, hiddenColumns]);

    const processedRows = useMemo(() => {
        if (!rowsData) return [];

        let rows = rowsData.rows;

        if (searchTerm.trim() && visibleColumns.length > 0) {
            const term = searchTerm.trim().toLowerCase();
            rows = rows.filter((row) =>
                visibleColumns.some((col) => {
                    const value = row[col];
                    if (value === null || value === undefined) return false;
                    return String(value).toLowerCase().includes(term);
                })
            );
        }

        if (sortColumn && sortDir) {
            rows = [...rows].sort((a, b) => {
                const cmp = compareValues(a[sortColumn], b[sortColumn]);
                return sortDir === "asc" ? cmp : -cmp;
            });
        }

        return rows;
    }, [rowsData, visibleColumns, searchTerm, sortColumn, sortDir]);

    const handleSort = (col: string) => {
        if (sortColumn !== col) {
            setSortColumn(col);
            setSortDir("asc");
            return;
        }
        if (sortDir === "asc") {
            setSortDir("desc");
        } else if (sortDir === "desc") {
            setSortColumn("");
            setSortDir(null);
        } else {
            setSortDir("asc");
        }
    };

    const handlePageSizeChange = (newSize: number) => {
        setPageSize(newSize);
        setPage(0);
    };

    const togglePin = (idx: number) => {
        if (!rowsData || idx === 0) return;
        setPinnedColumns((prev) => {
            const next = new Set(prev);
            if (next.has(rowsData.columns[idx])) {
                for (let i = idx; i < rowsData.columns.length; i++) {
                    next.delete(rowsData.columns[i]);
                }
            } else {
                for (let i = 1; i <= idx; i++) {
                    next.add(rowsData.columns[i]);
                }
            }
            return next;
        });
    };

    const toggleColumnVisibility = (col: string) => {
        setHiddenColumns((prev) => {
            const next = new Set(prev);
            if (next.has(col)) next.delete(col);
            else next.add(col);
            return next;
        });
    };

    const showAllColumns = () => {
        setHiddenColumns(new Set());
    };

    const hideAllColumns = () => {
        if (!rowsData) return;
        setHiddenColumns(new Set(rowsData.columns));
    };

    const isColumnSticky = (colName: string): boolean => {
        if (!rowsData) return false;
        const idx = rowsData.columns.indexOf(colName);
        if (idx === 0) return true;
        return pinnedColumns.has(colName);
    };

    const getStickyLeft = (colName: string): number => {
        if (!rowsData) return INDEX_WIDTH;
        const idx = rowsData.columns.indexOf(colName);
        if (idx === 0) return INDEX_WIDTH;
        let left = INDEX_WIDTH;
        for (let i = 0; i < idx; i++) {
            const prev = rowsData.columns[i];
            if (i === 0 || pinnedColumns.has(prev)) {
                left += COL_WIDTH;
            }
        }
        return left;
    };

    if (isLoading) {
        return (
            <div className="flex w-full flex-1 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (isError || !rowsData) {
        return (
            <div className="flex w-full flex-1 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5">
                <p className="text-sm font-medium text-destructive">
                    Impossible de charger les données
                </p>
            </div>
        );
    }

    const hasSearch = searchTerm.trim().length > 0;
    const showColumn = (colName: string) => !hiddenColumns.has(colName);

    return (
        <>
            <div className="flex w-full flex-1 flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-3">
                    <div className="flex items-center gap-2">
                        <Table2 className="h-4 w-4 text-hff-blue" />
                        <div>
                            <h2 className="text-sm font-semibold text-foreground">
                                {dataset?.datasetName ?? "Aperçu des données"}
                            </h2>
                            <p className="text-[10px] text-muted-foreground">
                                {formatNumber(rowsData.totalRows)} lignes ·{" "}
                                {visibleColumns.length}/{rowsData.columns.length} colonnes
                                {hasSearch && ` · ${processedRows.length} résultat(s)`}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Rechercher dans les colonnes…"
                                className="h-8 w-56 rounded-lg pl-7 pr-7 text-xs"
                            />
                            {searchTerm && (
                                <button
                                    onClick={() => setSearchTerm("")}
                                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                                    aria-label="Effacer"
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            )}
                        </div>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8 gap-1.5 rounded-lg text-xs"
                                >
                                    <Columns3 className="h-3.5 w-3.5" />
                                    Colonnes
                                    <span className="rounded-full bg-muted px-1.5 py-0 text-[10px] font-bold">
                                        {visibleColumns.length}
                                    </span>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-64">
                                <DropdownMenuLabel className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    <span>Colonnes visibles</span>
                                </DropdownMenuLabel>
                                <div className="flex gap-1 px-2 pb-2">
                                    <button
                                        onClick={showAllColumns}
                                        className="flex-1 rounded border border-border/50 py-1 text-[10px] font-medium hover:bg-muted"
                                    >
                                        Tout afficher
                                    </button>
                                    <button
                                        onClick={hideAllColumns}
                                        className="flex-1 rounded border border-border/50 py-1 text-[10px] font-medium hover:bg-muted"
                                    >
                                        Tout masquer
                                    </button>
                                </div>
                                <DropdownMenuSeparator />
                                <div className="max-h-75 overflow-y-auto">
                                    {rowsData.columns.map((col) => (
                                        <DropdownMenuCheckboxItem
                                            key={col}
                                            checked={!hiddenColumns.has(col)}
                                            onCheckedChange={() => toggleColumnVisibility(col)}
                                            onSelect={(e) => e.preventDefault()}
                                        >
                                            <span className="truncate">{col}</span>
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                </div>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        <div className="flex items-center gap-1 rounded-lg border border-border/50 bg-background px-2 py-1">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Lignes
                            </span>
                            <select
                                value={pageSize}
                                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                                className="h-6 rounded border-0 bg-transparent text-xs font-semibold outline-none"
                            >
                                {PAGE_SIZE_OPTIONS.map((size) => (
                                    <option key={size} value={size}>
                                        {size}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={toggleMaximized}
                            className="h-8 w-8 rounded-lg p-0"
                            title={isMaximized ? "Réduire" : "Plein écran"}
                        >
                            {isMaximized ? (
                                <Minimize2 className="h-4 w-4" />
                            ) : (
                                <Maximize2 className="h-4 w-4" />
                            )}
                        </Button>
                    </div>
                </div>

                <div className="hff-scrollbar flex-1 overflow-auto">
                    <table className="table-fixed">
                        <colgroup>
                            <col style={{ width: INDEX_WIDTH }} />
                            {rowsData.columns.map((col) =>
                                showColumn(col) ? (
                                    <col key={col} style={{ width: COL_WIDTH }} />
                                ) : null
                            )}
                        </colgroup>
                        <thead>
                            <tr className="border-b border-border/60">
                                <th
                                    className="border-r border-border/40 bg-muted px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
                                    style={{ position: "sticky", top: 0, left: 0, zIndex: 40 }}
                                >
                                    #
                                </th>
                                {rowsData.columns.map((col, idx) => {
                                    if (!showColumn(col)) return null;
                                    const sticky = isColumnSticky(col);
                                    const type = columnTypes.get(col) ?? "STRING";
                                    const isSorted = sortColumn === col;
                                    const SortIcon = !isSorted
                                        ? ArrowUpDown
                                        : sortDir === "asc"
                                            ? ArrowUp
                                            : ArrowDown;

                                    return (
                                        <th
                                            key={col}
                                            className="border-r border-border/40 bg-muted px-2 py-1.5 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
                                            style={{
                                                position: "sticky",
                                                top: 0,
                                                ...(sticky
                                                    ? { left: getStickyLeft(col), zIndex: 30 }
                                                    : { zIndex: 20 }),
                                            }}
                                        >
                                            <div className="flex items-center justify-between gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedColumn(col)}
                                                    className="flex min-w-0 flex-1 flex-col gap-0.5 rounded px-1 py-0.5 text-left transition-colors hover:bg-muted/60"
                                                    title="Voir les détails de la colonne"
                                                >
                                                    <span className="truncate text-foreground" title={col}>
                                                        {col}
                                                    </span>
                                                    <span
                                                        className={cn(
                                                            "w-fit rounded px-1 py-0 text-[9px] font-bold",
                                                            TYPE_STYLES[type] ?? "bg-muted text-muted-foreground"
                                                        )}
                                                    >
                                                        {type}
                                                    </span>
                                                </button>
                                                <div className="flex shrink-0 items-center gap-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSort(col)}
                                                        className={cn(
                                                            "rounded p-0.5 transition-colors hover:bg-muted/60",
                                                            isSorted
                                                                ? "text-hff-blue"
                                                                : "text-muted-foreground/40 hover:text-foreground"
                                                        )}
                                                        title="Trier"
                                                    >
                                                        <SortIcon className="h-3 w-3" />
                                                    </button>
                                                    {idx > 0 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => togglePin(idx)}
                                                            className={cn(
                                                                "rounded p-0.5 transition-colors",
                                                                sticky
                                                                    ? "text-hff-blue hover:text-hff-blue/80"
                                                                    : "text-muted-foreground/40 hover:text-foreground"
                                                            )}
                                                            title={sticky ? "Détacher la colonne" : "Épingler la colonne"}
                                                        >
                                                            {sticky ? (
                                                                <PinOff className="h-3 w-3" />
                                                            ) : (
                                                                <Pin className="h-3 w-3" />
                                                            )}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </th>
                                    );
                                })}
                            </tr>
                        </thead>
                        <tbody>
                            {processedRows.map((row, idx) => (
                                <tr
                                    key={idx}
                                    className="border-b border-border/40 transition-colors last:border-0 hover:bg-muted/30"
                                >
                                    <td
                                        className="border-r border-border/40 bg-card px-3 py-2 text-[10px] font-medium tabular-nums text-muted-foreground"
                                        style={{ position: "sticky", left: 0, zIndex: 10 }}
                                    >
                                        {rowsData.pageNumber * rowsData.pageSize + idx + 1}
                                    </td>
                                    {rowsData.columns.map((col) => {
                                        if (!showColumn(col)) return null;
                                        const sticky = isColumnSticky(col);
                                        const value = row[col];
                                        const isNull =
                                            value === null || value === undefined || value === "";
                                        return (
                                            <td
                                                key={col}
                                                className="truncate border-r border-border/20 bg-card px-3 py-2 text-xs text-foreground"
                                                style={
                                                    sticky
                                                        ? { position: "sticky", left: getStickyLeft(col), zIndex: 10 }
                                                        : undefined
                                                }
                                                title={isNull ? "" : String(value)}
                                            >
                                                {isNull ? (
                                                    <span className="italic text-muted-foreground/50">—</span>
                                                ) : (
                                                    String(value)
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                            {processedRows.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={visibleColumns.length + 1}
                                        className="px-5 py-10 text-center text-sm text-muted-foreground"
                                    >
                                        {hasSearch
                                            ? `Aucun résultat pour « ${searchTerm} » dans les colonnes visibles`
                                            : "Aucune ligne dans ce jeu de données"}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="shrink-0 border-t border-border/60 px-5 py-3">
                    <Pagination
                        currentPage={rowsData.pageNumber}
                        totalPages={rowsData.totalPages}
                        totalElements={rowsData.totalRows}
                        pageSize={rowsData.pageSize}
                        onPageChange={setPage}
                        itemLabel="lignes"
                    />
                </div>
            </div>

            <ColumnCleaningPanel
                column={selectedColumnData}
                profile={selectedProfile}
                onClose={() => setSelectedColumn(null)}
            />
        </>
    );
}