import { useTranslation } from "react-i18next";
import { VARIANT_CLASSES } from "../../components/badge-utils";
import { Tooltip } from "../../components/Tooltip";
import { accuracyText } from "./accuracyText";

// A gas sensor's calibration status, 0 to 3, with what it means on hover or tap. `compact` is the
// figure alone, for a tile's corner; its tip then says the status in words first.
export function AccuracyChip({ accuracy, compact = false }: { accuracy: number; compact?: boolean }) {
  const { t } = useTranslation();
  const size = compact ? "text-[11px] tabular-nums" : "text-xs";
  const status = accuracyText(t, accuracy);
  const help = t("nodeDetail.telemetry.accuracyHelp");
  return (
    <Tooltip wrap focusable label={compact ? <><span className="block font-semibold">{status}</span><span className="mt-1.5 block">{help}</span></> : help}>
      <span data-accuracy={accuracy} className={`inline-flex cursor-help items-center whitespace-nowrap font-medium ${size} ${VARIANT_CLASSES[accuracy >= 3 ? "live" : "stale"]}`}>
        {compact ? `${Math.min(accuracy, 3)}/3` : status}
      </span>
    </Tooltip>
  );
}
