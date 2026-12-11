import { useTranslation } from "react-i18next";

interface PacketFlowButtonProps {
  active: boolean;
  onToggle: () => void;
}

// Floating play/stop control for the live packet-flow animation. Off by default; keeps an accent
// border either way so it reads as a control, not decoration. Bottom-center, clear of the corner
// map controls. Labelled "Live Map" to distinguish it from the header's LIVE websocket badge.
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
      className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 min-h-11 md:min-h-9 px-3 py-1.5 rounded-sm border shadow-sm text-xs font-medium transition-colors cursor-pointer ${
        active
          ? "bg-primary/15 border-primary text-text-bright"
          : "bg-bg-raised border-primary-dim text-text-normal hover:text-text-bright hover:border-primary"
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
