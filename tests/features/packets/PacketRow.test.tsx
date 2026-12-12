import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PacketRow } from "../../../src/features/packets/PacketRow";
import i18n from "../../../src/i18n";
import type { PacketSummary } from "../../../src/types/api";

const pkt = (over: Partial<PacketSummary> = {}): PacketSummary => ({
  packetHash: "AA11", payloadType: 1, payloadTypeName: "ADVERT",
  routeType: 1, routeTypeName: "FLOOD",
  firstHeardAt: 1700000000, lastHeardAt: 1700000002, observationCount: 2, ...over,
});

const tokens = (el: Element) => (el.getAttribute("class") ?? "").split(/\s+/);

describe("PacketRow", () => {
  it("renders a native disclosure with a divider and its expanded state", () => {
    const { rerender } = render(<PacketRow packet={pkt()} expanded onToggle={() => {}} />);
    const row = screen.getByRole("button");
    expect(row.tagName).toBe("BUTTON");
    expect(row).toHaveAttribute("aria-expanded", "true");
    expect(tokens(row)).toContain("border-b");
    expect(tokens(row)).not.toContain("rounded-md");
    rerender(<PacketRow packet={pkt()} expanded={false} onToggle={() => {}} />);
    expect(row).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps long packet summaries available without truncating them", () => {
    render(<PacketRow packet={pkt({ summary: "A long packet summary" })} expanded={false} onToggle={() => {}} />);
    expect(screen.getByText("A long packet summary")).toHaveClass("break-words");
    expect(screen.getByText("A long packet summary")).not.toHaveClass("truncate");
  });

  it("toggles on click", () => {
    const onToggle = vi.fn();
    render(<PacketRow packet={pkt()} expanded={false} onToggle={onToggle} />);
    fireEvent.click(screen.getByText("AA11"));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});

describe("PacketRow in French", () => {
  it("translates the observer count label and unknown route", async () => {
    await i18n.changeLanguage("fr");
    render(<PacketRow packet={pkt({ routeTypeName: "" })} expanded={false} onToggle={() => {}} />);
    expect(screen.getByLabelText("Reçu par 2 observateurs")).toBeInTheDocument();
    expect(screen.getByText("Inconnu")).toBeInTheDocument();
  });
});
