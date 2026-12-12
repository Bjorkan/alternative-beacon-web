import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useClickOutside } from "../hooks/useClickOutside";
import { fieldButtonClass, FIELD_LABEL_CLASS, FIELD_VALUE_CLASS } from "./sheet-field";
import { FieldChevron } from "./FieldChevron";
import { SheetOptionList } from "./SheetOptionList";
import { navigateOptions } from "./option-navigation";

interface Option {
  value: string;
  label: string;
}

interface MultiSelectDropdownProps {
  label: string;
  options: Option[];
  selected: string[];
  onChange: (selected: string[]) => void;
  searchable?: boolean;
  align?: "left" | "right";
  fullWidth?: boolean; // stretch + inline panel for the mobile filter sheet
}

// checkbox dropdown with optional search filter

export function MultiSelectDropdown({ label, options, selected, onChange, searchable, align = "left", fullWidth = false }: MultiSelectDropdownProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const showSearch = searchable ?? options.length > 6;

  const closeDropdown = useCallback(() => {
    inputRef.current?.blur(); // drops the on-screen keyboard
    setFilter("");
    setOpen(false);
  }, []);
  useClickOutside(ref, open, closeDropdown);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      e.stopPropagation(); // the filter sheet listens on window; only the dropdown should close
      e.preventDefault();
      closeDropdown();
      triggerRef.current?.focus();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, closeDropdown]);

  useEffect(() => {
    // desktop only; the sheet's list never autofocuses (that raises the on-screen keyboard)
    if (open && showSearch && !fullWidth) {
      inputRef.current?.focus();
    }
    if (open && fullWidth) ref.current?.scrollIntoView?.({ block: "nearest" });
  }, [open, showSearch, fullWidth]);

  const filtered = useMemo(() => {
    if (!filter) return options;
    const q = filter.toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, filter]);

  const count = selected.length;

  return (
    <div ref={ref} className={`relative ${fullWidth ? "w-full" : ""}`}>
      <button
        ref={triggerRef}
        type="button"
        className={fullWidth ? fieldButtonClass(open) : `flex min-h-11 md:min-h-8 items-center gap-1.5 text-xs px-2.5 py-1 rounded-sm border cursor-pointer transition-colors ${
          count > 0
            ? "border-primary text-text-normal"
            : "border-border bg-bg-surface text-text-muted hover:border-text-dim hover:text-text-normal"
        }`}
        onClick={() => {
          if (open) closeDropdown();
          else setOpen(true);
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {fullWidth ? (
          <>
            <span className={FIELD_LABEL_CLASS}>{label}</span>
            <span className={FIELD_VALUE_CLASS}>
              {count === 0 ? t("common.all") : options.filter((o) => selected.includes(o.value)).map((o) => o.label).join(", ")}
            </span>
            <FieldChevron open={open} />
          </>
        ) : (
          <>
            {label}
            {count > 0 && <span className="font-semibold tabular-nums text-primary">{count}</span>}
            <span aria-hidden className="text-text-muted text-xs">▾</span>
          </>
        )}
      </button>

      {open && fullWidth && (
        <SheetOptionList
          mode="multi"
          label={label}
          options={options}
          isSelected={(v) => selected.includes(v)}
          onPick={(v) => onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v])}
          header={
            <div className="mb-1 flex items-center gap-1 border-b border-border-subtle px-2">
              <button type="button" className={`min-h-11 px-2 text-base transition-colors ${count === options.length ? "text-primary" : "text-text-muted"}`} onClick={() => onChange(options.map((o) => o.value))}>
                {t("common.all")}
              </button>
              <span className="text-border text-[11px]">·</span>
              <button type="button" className={`min-h-11 px-2 text-base transition-colors ${count === 0 ? "text-primary" : "text-text-muted"}`} onClick={() => onChange([])}>
                {t("common.none")}
              </button>
            </div>
          }
        />
      )}

      {open && !fullWidth && (
        <div className={`absolute top-full mt-1 w-52 ${align === "right" ? "right-0" : "left-0"} max-w-[calc(100vw-1.5rem)] bg-bg-raised border border-border rounded-sm shadow-md z-50 py-1`}>
          {showSearch && (
            <div className="px-2 pb-1">
              <input
                ref={inputRef}
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                aria-label={t("common.filterPlaceholder")}
                placeholder={t("common.filterPlaceholder")}
                className="w-full min-h-8 text-xs bg-bg-surface border border-border rounded-sm px-2 py-1 text-text-bright placeholder:text-text-muted"
              />
            </div>
          )}

          <div className="flex items-center gap-1 px-2 py-1 border-b border-border-subtle mb-1">
            <button
              type="button"
              className={`min-h-8 px-2 text-xs transition-colors ${
                count === options.length ? "text-primary" : "text-text-muted hover:text-text-normal"
              }`}
              onClick={() => onChange(options.map((o) => o.value))}
            >
              {t("common.all")}
            </button>
            <span className="text-border text-[11px]">·</span>
            <button
              type="button"
              className={`min-h-8 px-2 text-xs transition-colors ${
                count === 0 ? "text-primary" : "text-text-muted hover:text-text-normal"
              }`}
              onClick={() => onChange([])}
            >
              {t("common.none")}
            </button>
          </div>

          <div className="max-h-64 overflow-y-auto" role="listbox" aria-label={label} aria-multiselectable="true" onKeyDown={navigateOptions}>
            {filtered.map((opt) => {
              const isSelected = selected.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`w-full min-h-8 flex items-center gap-2 px-3 py-1.5 text-left text-xs break-words transition-colors ${
                    isSelected
                      ? "text-text-bright bg-primary/10"
                      : "text-text-muted hover:text-text-normal hover:bg-text-normal/3"
                  }`}
                  onClick={() => {
                    if (isSelected) {
                      onChange(selected.filter((v) => v !== opt.value));
                    } else {
                      onChange([...selected, opt.value]);
                    }
                  }}
                >
                  <span aria-hidden className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 ${
                    isSelected
                      ? "border-primary bg-primary/20"
                      : "border-border"
                  }`}>
                    {isSelected && (
                      <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                        <path d="M1.5 4L3 5.5L6.5 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" className="text-primary" />
                      </svg>
                    )}
                  </span>
                  {opt.label}
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="px-3 py-2 text-xs text-text-muted">{t("common.noMatches")}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
