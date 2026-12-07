import { Fragment, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import type { Pagination } from "../api/types";
import { EmptyState, ErrorBox, Spinner } from "./ui";

/** Reads list controls (limit/offset/descending + arbitrary filters) from the URL. */
export function useListControls(defaultLimit = 25) {
    const [searchParams, setSearchParams] = useSearchParams();
    const limit = Math.max(
        1,
        parseInt(searchParams.get("limit") ?? "", 10) || defaultLimit,
    );
    const offset = Math.max(
        0,
        parseInt(searchParams.get("offset") ?? "", 10) || 0,
    );
    const descending = searchParams.get("desc") === "1";

    /** Merges new params into the URL; pass null/'' to remove a key. Resets offset unless provided. */
    const update = (next: Record<string, string | number | boolean | null>) => {
        const params = new URLSearchParams(searchParams);
        if (!("offset" in next)) params.delete("offset");
        for (const [key, value] of Object.entries(next)) {
            if (value === null || value === "" || value === false)
                params.delete(key);
            else if (value === true) params.set(key, "1");
            else params.set(key, String(value));
        }
        setSearchParams(params, { replace: true });
    };

    return { searchParams, limit, offset, descending, update };
}

export function Pager({
    pagination,
    limit,
    offset,
    onChange,
}: {
    pagination?: Pagination;
    limit: number;
    offset: number;
    onChange: (next: { limit?: number; offset?: number }) => void;
}) {
    const total = pagination?.totalCount ?? 0;
    // The node clamps an oversized `limit` (e.g. hand-edited in the URL) and
    // reports the value it used, so page with that rather than the request's.
    const pageSize = pagination?.limit || limit;
    const from = total === 0 ? 0 : offset + 1;
    const to = Math.min(offset + pageSize, total);

    const controlClass =
        "rounded-md border border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200";

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-sm text-neutral-600 dark:text-neutral-300">
            <span>
                {from.toLocaleString()}–{to.toLocaleString()} of{" "}
                {total.toLocaleString()}
            </span>
            <div className="flex items-center gap-2">
                <select
                    value={limit}
                    onChange={(e) =>
                        onChange({ limit: Number(e.target.value), offset: 0 })
                    }
                    className={`${controlClass} px-2 py-1 text-sm`}
                >
                    {[10, 25, 50, 100].map((n) => (
                        <option key={n} value={n}>
                            {n} / page
                        </option>
                    ))}
                </select>
                <button
                    type="button"
                    disabled={offset === 0}
                    onClick={() =>
                        onChange({ offset: Math.max(0, offset - pageSize) })
                    }
                    className={`${controlClass} px-3 py-1 disabled:opacity-40 enabled:hover:bg-neutral-50 dark:enabled:hover:bg-neutral-800 enabled:cursor-pointer`}
                >
                    ← Prev
                </button>
                <button
                    type="button"
                    disabled={offset + pageSize >= total}
                    onClick={() => onChange({ offset: offset + pageSize })}
                    className={`${controlClass} px-3 py-1 disabled:opacity-40 enabled:hover:bg-neutral-50 dark:enabled:hover:bg-neutral-800 enabled:cursor-pointer`}
                >
                    Next →
                </button>
            </div>
        </div>
    );
}

export function SortToggle({
    descending,
    onChange,
}: {
    descending: boolean;
    onChange: (desc: boolean) => void;
}) {
    return (
        <button
            type="button"
            onClick={() => onChange(!descending)}
            className="rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-600 hover:bg-neutral-50 cursor-pointer dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
            title="Toggle sort order"
        >
            {descending ? "↓ Descending" : "↑ Ascending"}
        </button>
    );
}

interface Column<T> {
    /** Column title; also the column's render key, so it must be unique per table. */
    header: string;
    cell: (row: T) => ReactNode;
    align?: "left" | "right";
    /** Absorb the table's leftover width and clip overflow with an ellipsis. */
    truncate?: boolean;
}

export function DataTable<T>({
    columns,
    rows,
    rowKey,
    rowLink,
    expand,
    isLoading,
    error,
    empty,
}: {
    columns: Column<T>[];
    rows?: T[];
    rowKey: (row: T) => string;
    rowLink?: (row: T) => string;
    /**
     * Rows that unfold: returns a render function for the content shown under
     * the row while it is expanded, or null for a row that does not unfold.
     * Called on every render to decide whether a row gets a toggle, so it must
     * be cheap; the render function only runs for an expanded row.
     */
    expand?: (row: T) => (() => ReactNode) | null;
    isLoading?: boolean;
    error?: unknown;
    empty?: string;
}) {
    const navigate = useNavigate();
    const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());

    if (error) return <ErrorBox error={error} />;
    if (isLoading && !rows) return <Spinner />;
    if (!rows || rows.length === 0) return <EmptyState label={empty} />;

    return (
        <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
                <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500 dark:border-neutral-700 dark:bg-neutral-800/50 dark:text-neutral-400">
                        {expand && <th className="w-0" />}
                        {columns.map((col) => (
                            <th
                                key={col.header}
                                className={`whitespace-nowrap px-3 py-2 font-semibold ${col.align === "right" ? "text-right" : ""}`}
                            >
                                {col.header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => {
                        const key = rowKey(row);
                        const unfold = expand?.(row) ?? null;
                        const isOpen = unfold !== null && expanded.has(key);
                        return (
                            <Fragment key={key}>
                                <tr
                                    onClick={
                                        rowLink
                                            ? () => navigate(rowLink(row))
                                            : undefined
                                    }
                                    className={`border-b border-neutral-100 dark:border-neutral-800 ${
                                        rowLink
                                            ? "cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
                                            : ""
                                    }`}
                                >
                                    {expand && (
                                        <td className="w-0 py-2 pl-3 align-middle">
                                            {unfold && (
                                                <button
                                                    type="button"
                                                    aria-expanded={isOpen}
                                                    aria-label={
                                                        isOpen
                                                            ? "Collapse"
                                                            : "Expand"
                                                    }
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setExpanded((prev) => {
                                                            const next =
                                                                new Set(prev);
                                                            if (next.has(key))
                                                                next.delete(
                                                                    key,
                                                                );
                                                            else next.add(key);
                                                            return next;
                                                        });
                                                    }}
                                                    className="cursor-pointer rounded px-1 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-700 dark:hover:text-neutral-100"
                                                >
                                                    {isOpen ? "▾" : "▸"}
                                                </button>
                                            )}
                                        </td>
                                    )}
                                    {columns.map((col) => (
                                        <td
                                            key={col.header}
                                            className={`whitespace-nowrap px-3 py-2 align-middle ${
                                                col.align === "right"
                                                    ? "text-right"
                                                    : ""
                                            }${col.truncate ? " w-full max-w-0" : ""}`}
                                        >
                                            {col.truncate ? (
                                                <div className="truncate">
                                                    {col.cell(row)}
                                                </div>
                                            ) : (
                                                col.cell(row)
                                            )}
                                        </td>
                                    ))}
                                </tr>
                                {isOpen && unfold && (
                                    <tr className="border-b border-neutral-100 bg-neutral-50/70 dark:border-neutral-800 dark:bg-neutral-950/40">
                                        <td
                                            colSpan={columns.length + 1}
                                            className="max-w-0 py-2 pr-3 pl-8"
                                        >
                                            {unfold()}
                                        </td>
                                    </tr>
                                )}
                            </Fragment>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

/** Labeled filter wrapper for list pages. */
export function Filter({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) {
    return (
        // biome-ignore lint/a11y/noLabelWithoutControl: the control is passed as children and rendered inside the label
        <label className="flex items-center gap-1.5 text-sm text-neutral-600 dark:text-neutral-300">
            <span>{label}</span>
            {children}
        </label>
    );
}

export const filterInputClass =
    "rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-sm font-mono placeholder:font-sans focus:outline-2 focus:outline-accent dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500";
