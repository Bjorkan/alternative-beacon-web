// Filter fields use a readable label above the value; no floating micro-label on a border.
export const fieldButtonClass = (open: boolean) =>
  `grid min-h-14 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b px-1 py-2 text-left cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
    open ? "border-primary" : "border-border"
  }`;

export const FIELD_LABEL_CLASS = "col-span-2 text-xs font-medium text-text-normal";
export const FIELD_VALUE_CLASS = "min-w-0 break-words text-base text-text-bright";

// Keep 16px on phones to avoid iOS focus zoom.
export const FIELD_INPUT_CLASS =
  "min-h-11 w-full rounded-sm border border-border bg-bg-surface px-3 text-base text-text-bright placeholder:text-text-muted focus:border-primary";
