interface EmptyStateProps {
  title: string;
  subtitle?: string;
}

export function EmptyState({ title, subtitle }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 flex-1 h-full min-h-[8rem] px-4 py-6 text-center">
      <div className="flex flex-col gap-1">
        <span className="text-text-normal text-sm font-medium">{title}</span>
        {subtitle && <span className="text-text-muted text-xs">{subtitle}</span>}
      </div>
    </div>
  );
}
