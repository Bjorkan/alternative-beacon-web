import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import { MapSettingsPanel } from "../../../src/features/map/MapSettingsPanel";
import { PacketFlowButton } from "../../../src/features/map/PacketFlowButton";
import i18n from "../../../src/i18n";

beforeEach(() => localStorage.setItem("beacon-map-settings-open", "true"));

function mount() {
  render(<>
    <MapSettingsPanel styleId="dark" onStyleChange={() => {}} typeFilter="" onTypeChange={() => {}}
      clustered onClusteredChange={() => {}} neighborLines="selected" onNeighborLinesChange={() => {}}
      borders onBordersChange={() => {}} terrain={false} onTerrainChange={() => {}} buildShareParams={() => ({})} />
    <PacketFlowButton active={false} onToggle={() => {}} />
  </>);
}

describe("map settings", () => {
  it("starts collapsed without a saved preference and exposes settings on demand", async () => {
    await i18n.changeLanguage("en");
    localStorage.removeItem("beacon-map-settings-open");
    mount();
    const trigger = screen.getByRole("button", { name: "Map Settings" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("combobox")).toBeVisible();
    expect(localStorage.getItem("beacon-map-settings-open")).toBe("true");
  });

  it("renders in English", () => {
    mount();
    expect(screen.getByText("Map Settings")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Repeater" })).toBeInTheDocument();
    expect(screen.getByText("fainter = heard longer ago")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play live map packet flow" })).toHaveTextContent("Live Map");
  });

  it("renders in French", async () => {
    await i18n.changeLanguage("fr");
    mount();
    expect(screen.getByText("Paramètres de la carte")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Répéteur" })).toBeInTheDocument();
    expect(screen.getByText("Contour de zone")).toBeInTheDocument();
    expect(screen.getByText("Relief")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lancer le flux de paquets en direct sur la carte" })).toHaveTextContent("Carte en direct");
  });

  it("shows clustering off and disabled with a note while Live Map is on", async () => {
    await i18n.changeLanguage("en");
    const onClusteredChange = vi.fn();
    render(
      <MapSettingsPanel styleId="dark" onStyleChange={() => {}} typeFilter="" onTypeChange={() => {}}
        clustered onClusteredChange={onClusteredChange} neighborLines="selected" onNeighborLinesChange={() => {}}
        borders onBordersChange={() => {}} terrain={false} onTerrainChange={() => {}} buildShareParams={() => ({})} liveMap />,
    );
    const off = screen.getByRole("checkbox", { name: "Clustering" });
    expect(off).not.toBeChecked();
    expect(off).toBeDisabled();
    expect(screen.getByText("Off while Live Map is on")).toBeInTheDocument();
    fireEvent.click(off);
    expect(onClusteredChange).not.toHaveBeenCalled();
  });

  it("disables all-node neighbour lines with a note while Live Map is on", async () => {
    await i18n.changeLanguage("en");
    const onNeighborLinesChange = vi.fn();
    render(
      <MapSettingsPanel styleId="dark" onStyleChange={() => {}} typeFilter="" onTypeChange={() => {}}
        clustered onClusteredChange={() => {}} neighborLines="on" onNeighborLinesChange={onNeighborLinesChange}
        borders onBordersChange={() => {}} terrain={false} onTerrainChange={() => {}} buildShareParams={() => ({})} liveMap />,
    );
    const group = screen.getByRole("group", { name: "Neighbor lines" });
    const on = within(group).getByRole("button", { name: "On" });
    expect(on).toBeDisabled();
    expect(within(group).getByRole("button", { name: "Selected" })).toHaveAttribute("aria-pressed", "true");
    expect(within(group).getByRole("button", { name: "Off" })).toBeEnabled();
    expect(screen.getByText("All lines are off while Live Map is on")).toBeInTheDocument();
    fireEvent.click(on);
    expect(onNeighborLinesChange).not.toHaveBeenCalled();
    fireEvent.click(within(group).getByRole("button", { name: "Off" }));
    expect(onNeighborLinesChange).toHaveBeenCalledWith("off");
  });

  it("shows terrain off and reports a switch to on", async () => {
    await i18n.changeLanguage("en");
    const onTerrainChange = vi.fn();
    render(
      <MapSettingsPanel styleId="dark" onStyleChange={() => {}} typeFilter="" onTypeChange={() => {}}
        clustered onClusteredChange={() => {}} neighborLines="selected" onNeighborLinesChange={() => {}}
        borders={false} onBordersChange={() => {}} terrain={false} onTerrainChange={onTerrainChange} buildShareParams={() => ({})} />,
    );
    const checkbox = screen.getByRole("checkbox", { name: "3D terrain and hillshade" });
    expect(checkbox).not.toBeChecked();
    fireEvent.click(checkbox);
    expect(onTerrainChange).toHaveBeenCalledWith(true);
  });
});

describe("telemetry row", () => {
  const base = { styleId: "dark", onStyleChange: () => {}, typeFilter: "", onTypeChange: () => {}, clustered: true, onClusteredChange: () => {}, neighborLines: "selected" as const, onNeighborLinesChange: () => {}, borders: false, onBordersChange: () => {}, terrain: false, onTerrainChange: () => {}, buildShareParams: () => ({}) };

  it("is absent without onTelemetryChange", async () => {
    await i18n.changeLanguage("en");
    render(<MapSettingsPanel {...base} />);
    expect(screen.queryByRole("checkbox", { name: "Show battery and temperature on the map" })).toBeNull();
  });

  it("shows and reports On when onTelemetryChange is passed", async () => {
    await i18n.changeLanguage("en");
    const onTelemetryChange = vi.fn();
    render(<MapSettingsPanel {...base} telemetry={false} onTelemetryChange={onTelemetryChange} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Show battery and temperature on the map" }));
    expect(onTelemetryChange).toHaveBeenCalledWith(true);
  });
});

describe("pollers only toggle", () => {
  it("reports On and reflects the current state", async () => {
    await i18n.changeLanguage("en");
    const onPollersOnlyChange = vi.fn();
    render(
      <MapSettingsPanel styleId="dark" onStyleChange={() => {}} typeFilter="" onTypeChange={() => {}}
        clustered onClusteredChange={() => {}} neighborLines="selected" onNeighborLinesChange={() => {}}
        borders={false} onBordersChange={() => {}} terrain={false} onTerrainChange={() => {}} buildShareParams={() => ({})}
        pollersOnly={false} onPollersOnlyChange={onPollersOnlyChange} />,
    );
    const checkbox = screen.getByRole("checkbox", { name: "Pollers only" });
    expect(checkbox).not.toBeChecked();
    fireEvent.click(checkbox);
    expect(onPollersOnlyChange).toHaveBeenCalledWith(true);
  });
});
