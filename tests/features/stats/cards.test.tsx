import { expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Card, StatCard } from "../../../src/features/stats/cards";

it("keeps the header on one line unless a caller asks for the right slot to wrap", () => {
  const view = render(<Card title="Plain" right={<button type="button">Act</button>}>body</Card>);
  const header = screen.getByRole("button", { name: "Act" }).parentElement!;
  expect(header).not.toHaveClass("flex-wrap");
  view.unmount();
  render(<Card title="Wrapping" wrap right={<button type="button">Act</button>}>body</Card>);
  expect(screen.getByRole("button", { name: "Act" }).parentElement).toHaveClass("flex-wrap");
});

it("keeps a compact tile's value small and its chart at the foot so stretched tiles stay uniform", () => {
  const { container } = render(<StatCard label="Mean RSSI" value="-77.2 dBm" accent="red" spark={[1, 2]} compact />);
  const tile = container.firstElementChild!;
  expect(tile).toHaveClass("flex", "flex-col", "border-t");
  expect(tile).not.toHaveClass("bg-bg-surface");
  expect(tile).not.toHaveClass("rounded-lg");
  expect(screen.getByText("-77.2 dBm")).toHaveClass("text-xl");
  expect(screen.getByText("-77.2 dBm")).not.toHaveClass("sm:text-2xl");
  expect(container.querySelector("[data-sparkline]")!.parentElement).toHaveClass("mt-auto");
});

it("marks the peak hour on a sparkline when asked", () => {
  const { container } = render(<StatCard label="Busiest" value="9" accent="red" spark={[1, 9, null, 4]} markPeak />);
  const dot = container.querySelector('circle[data-ts-key^="spark-peak:"]')!;
  expect(dot.getAttribute("cx")).toBe("40");
});

it("draws a presence strip with one bar per run of reporting hours", () => {
  const { container } = render(<StatCard label="Active hours" value="3/5" accent="red" presence={[true, true, false, true, false]} />);
  const bars = [...container.querySelectorAll('g[data-ts-key="presence"] rect')];
  expect(bars.map((b) => [b.getAttribute("x"), b.getAttribute("width")])).toEqual([["0", "48"], ["72", "24"]]);
});


it("draws isolated samples and dashed gap connectors without filling missing readings", () => {
  const { container } = render(<StatCard label="History" value="0" accent="red" spark={[0, null, 2]} interpolateGaps />);
  expect(container.querySelectorAll('circle[data-ts-key^="spark-samples:"]')).toHaveLength(2);
  expect(container.querySelectorAll('polyline[data-ts-key^="spark-gaps:"]')).toHaveLength(1);
  expect(container.querySelector('polyline[data-ts-key^="spark-gaps:"]')).toHaveAttribute("stroke-dasharray", "3 3");
});

it("makes a sparkline with data a named button, and nothing else", () => {
  const open = vi.fn();
  const view = render(<StatCard label="Noise" value="-110" accent="red" spark={[1, null, 2]} onSparkClick={open} sparkLabel="Open graph: Noise" />);
  const button = screen.getByRole("button", { name: "Open graph: Noise" });
  expect(button.querySelector("svg")).not.toBeNull();
  expect(button.parentElement).toHaveClass("mt-auto");
  fireEvent.click(button);
  expect(open).toHaveBeenCalledOnce();
  view.unmount();
  for (const props of [{ spark: [null, null] }, { spark: [] }, {}, { presence: [true, false] }, { spark: [1, 2], visual: <span>mix</span> }]) {
    const other = render(<StatCard label="Noise" value="-110" accent="red" onSparkClick={open} sparkLabel="Open graph: Noise" {...props} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    other.unmount();
  }
  render(<StatCard label="Noise" value="-110" accent="red" spark={[1, 2]} />);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

it("keeps analytics sections flat and reserves boxes for independently arranged modules", () => {
  const { rerender, container } = render(<Card title="Traffic">data</Card>);
  expect(container.firstElementChild).toHaveClass("border-t");
  expect(container.firstElementChild).not.toHaveClass("rounded-lg");
  rerender(<Card boxed title="Traffic">data</Card>);
  expect(container.firstElementChild).toHaveClass("rounded-lg", "border");
});
it("does not reserve chart space for a metric without a series", () => {
  const { container } = render(<StatCard label="Count" value="8" accent="red" />);
  expect(container.querySelector("svg")).toBeNull();
  expect(container.firstElementChild?.lastElementChild).toBeEmptyDOMElement();
});
