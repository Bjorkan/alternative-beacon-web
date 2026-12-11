import type { ReactNode } from "react";

// One section with a heading and one purpose, separated by a divider.
export function ProfileSection({ id, title, description, aside, danger, children }: { id: string; title: string; description?: ReactNode; aside?: ReactNode; danger?: boolean; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={`flex flex-col gap-4 border-t py-5 ${danger ? "border-danger/60" : "border-border"}`}>
      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 id={id} className="text-lg font-semibold text-text-bright">{title}</h2>
          {aside}
        </div>
        {description && <p className="text-sm text-text-muted">{description}</p>}
      </header>
      {children}
    </section>
  );
}

// Heading inside a section that holds more than one form.
export function SubHeading({ children }: { children: ReactNode }) {
  return <h3 className="text-sm font-semibold text-text-bright">{children}</h3>;
}
