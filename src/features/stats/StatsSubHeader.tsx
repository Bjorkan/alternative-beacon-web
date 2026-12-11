import { Segmented } from "./Segmented";
import { useTranslation } from "react-i18next";
import { SelectDropdown } from "../../components/SelectDropdown";
import { useIsMobile } from "../../hooks/useMediaQuery";
import type { StatsRange, StatsTab } from "./types";

const TAB_OPTIONS: StatsTab[] = ["mesh", "traffic", "signal", "paths", "scopes", "talkers", "clockdrift", "compare", "graph"];

const RANGES: StatsRange[] = ["24h", "7d", "30d"];

interface Props {
  tab: StatsTab;
  onTabChange: (tab: StatsTab) => void;
  range: StatsRange;
  onRangeChange: (range: StatsRange) => void;
  infoSlot?: (element: HTMLElement | null) => void;
}

export function StatsSubHeader({ tab, onTabChange, range, onRangeChange, infoSlot }: Props) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const tabOptions = TAB_OPTIONS.map((value) => ({ value, label: t(`stats.tabs.${value}`) }));
  const rangeOptions = RANGES.map((value) => ({ value, label: t(`stats.ranges.${value}`) }));
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-surface px-4 py-2.5">
      <div className="flex min-w-0 max-w-full items-center gap-2">
      {/* Keep section names in a compact dropdown on phones. */}
      {isMobile ? (
        <SelectDropdown
          label={t("stats.mobileSection")}
          hideAll
          sheetOnMobile
          align="left"
          options={tabOptions}
          value={tab}
          onChange={(v) => onTabChange(v as StatsTab)}
        />
      ) : (
        <div className="min-w-0 max-w-full overflow-x-auto">
          <Segmented
            options={tabOptions}
            value={tab}
            onChange={(v) => onTabChange(v as StatsTab)}
            ariaLabel={t("stats.section")}
            size="md"
          />
        </div>
      )}
      <span ref={infoSlot} data-section-info className="flex shrink-0 empty:hidden" />
      </div>
      {/* Comparison has explicit dates; graph and clock drift have no rolling window. */}
      {tab !== "graph" && tab !== "clockdrift" && tab !== "compare" && (
        <Segmented
          className="shrink-0"
          options={rangeOptions}
          value={range}
          onChange={(v) => onRangeChange(v as StatsRange)}
          ariaLabel={t("stats.timeRange")}
        />
      )}
    </div>
  );
}
