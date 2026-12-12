import { useCallback } from "react";
import { beaconLocation, readBeaconParams } from "../lib/beacon-location";
import { useTranslation } from "react-i18next";
import { VARIANT_CLASSES, COPY_STATE_VARIANT } from "./badge-utils";
import { useCopyToClipboard } from "../hooks/useCopyToClipboard";

// Copies a shareable deep link to the current page with the given query params set (built fresh from
// the address bar at click time, so region/other params are preserved). Flips to "Copied" for 1.5s.
// `params` may be a static map or a thunk evaluated on click — the thunk form can read live state
// (e.g. the map camera) and use a null value to delete a key that's now at its default.
export function CopyLinkButton({
  params,
  label,
  copiedLabel,
  ariaLabel,
  preserveParams,
}: {
  params: Record<string, string> | (() => Record<string, string | null>);
  label?: string;
  copiedLabel?: string;
  ariaLabel?: string;
  preserveParams?: readonly string[];
}) {
  const { t } = useTranslation();
  const { state, copy } = useCopyToClipboard();
  const idleLabel = label ?? t("common.copyLink");

  const handleCopy = useCallback(() => {
    const url = new URL(window.location.href);
    const search = readBeaconParams(url);
    if (preserveParams) for (const key of [...search.keys()]) if (!preserveParams.includes(key)) search.delete(key);
    const resolved = typeof params === "function" ? params() : params;
    for (const [key, value] of Object.entries(resolved)) {
      if (value === null) search.delete(key);
      else search.set(key, value);
    }
    const location = beaconLocation(search, url.pathname);
    url.pathname = location.pathname;
    url.search = location.search;
    copy(url.toString());
  }, [params, preserveParams, copy]);

  return (
    <button
      type="button"
      className={`inline-flex min-h-9 sm:min-h-7 items-center text-xs font-medium px-2 py-1 rounded-sm border border-border cursor-pointer hover:bg-bg-raised transition-colors ${VARIANT_CLASSES[COPY_STATE_VARIANT[state]]}`}
      onClick={handleCopy}
      aria-label={ariaLabel ?? idleLabel}
    >
      {state === "copied" ? copiedLabel ?? t("common.copied") : state === "failed" ? t("common.copyFailed") : idleLabel}
    </button>
  );
}
