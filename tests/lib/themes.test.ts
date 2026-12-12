import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { applyTheme, FALLBACK_THEMES, loadThemes, resolveThemeId } from "../../src/lib/themes";

describe("two curated themes", () => {
  it("ships only Dark and Light, with matching offline fallbacks", () => {
    expect(JSON.parse(readFileSync("public/themes.json", "utf8"))).toEqual(FALLBACK_THEMES);
    expect(FALLBACK_THEMES.map((theme) => theme.id)).toEqual(["dark", "light"]);
  });

  it("migrates existing theme preferences", () => {
    expect(resolveThemeId("meshmapper_light")).toBe("light");
    expect(resolveThemeId("light")).toBe("light");
    expect(resolveThemeId("neutral-blue")).toBe("dark");
    expect(resolveThemeId("cyberpunk")).toBe("dark");
    expect(resolveThemeId(null)).toBe("dark");
  });

  it("keeps both choices when the palette request fails", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("offline"));
    try {
      expect(await loadThemes()).toEqual(FALLBACK_THEMES);
    } finally {
      fetch.mockRestore();
    }
  });

  it("applies the native browser color scheme when switching", () => {
    const root = document.documentElement;
    const original = root.getAttribute("style");
    const icon = document.querySelector('link[rel="icon"]');
    const href = icon?.getAttribute("href");
    const type = icon?.getAttribute("type");
    try {
      applyTheme(FALLBACK_THEMES[1]!);
      expect(root.style.colorScheme).toBe("light");
      applyTheme(FALLBACK_THEMES[0]!);
      expect(root.style.colorScheme).toBe("dark");
    } finally {
      if (original === null) root.removeAttribute("style");
      else root.setAttribute("style", original);
      if (!icon) document.querySelector('link[rel="icon"]')?.remove();
      else {
        if (href === null || href === undefined) icon.removeAttribute("href");
        else icon.setAttribute("href", href);
        if (type === null || type === undefined) icon.removeAttribute("type");
        else icon.setAttribute("type", type);
      }
    }
  });
});
