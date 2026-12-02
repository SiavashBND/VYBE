import type { ReactNode } from 'react';

/** Minimal responsive table for admin resources. */
export function AdminTable<T extends { id: string }>({
  rows,
  cols,
  empty = 'چیزی نیست',
}: {
  rows: T[] | undefined;
  cols: Array<[string, (r: T) => ReactNode]>;
  empty?: string;
}) {
  if (!rows) return <p className="text-text-muted">در حال بارگذاری…</p>;
  if (!rows.length) return <p className="rounded-card bg-surface p-4 text-text-muted">{empty}</p>;
  return (
    <div className="overflow-x-auto rounded-card bg-surface">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-start text-text-muted">
            {cols.map(([h]) => (
              <th key={h} className="p-3 text-start font-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-border last:border-0">
              {cols.map(([h, render]) => (
                <td key={h} className="p-3 align-middle">
                  {render(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
