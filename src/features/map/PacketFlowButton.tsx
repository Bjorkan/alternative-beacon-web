import { useTranslation } from "react-i18next";

interface PacketFlowButtonProps {
  active: boolean;
  onToggle: () => void;
}

// Compact play/stop action in the map toolbar. Accent only while active.
export function PacketFlowButton({ active, onToggle }: PacketFlowButtonProps) {
  const { t } = useTranslation();
  const label = active ? t("map.stopFlow") : t("map.playFlow");
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={`flex items-center gap-1.5 min-h-11 md:min-h-9 px-2.5 text-xs font-medium cursor-pointer ${
        active
          ? "bg-primary/10 text-primary"
          : "text-text-normal hover:bg-bg-raised hover:text-text-bright"
      }`}
    >
      {active ? (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden>
          <rect x="2" y="2" width="6" height="6" rx="0.5" />
        </svg>
      ) : (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden>
          <path d="M2 1.5v7l6-3.5z" />
        </svg>
      )}
      {t("map.liveMap")}
    </button>
  );
}
