import type { ReactNode } from 'react';

/** Empty states always suggest a next action. */
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      {icon && (
        <div className="text-5xl" aria-hidden>
          {icon}
        </div>
      )}
      <h3 className="text-lg font-bold">{title}</h3>
      {body && <p className="max-w-xs text-text-muted">{body}</p>}
      <div className="mt-2">{action}</div>
    </div>
  );
}
