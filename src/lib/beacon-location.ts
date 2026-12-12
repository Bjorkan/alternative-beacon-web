// Route identity belongs in the path. Query parameters carry only optional view state.
const ANALYZER_PATH = /^\/packets\/([0-9a-f]{1,64})\/analyze\/?$/i;

export function readBeaconParams(location: { pathname: string; search: string }): URLSearchParams {
  const params = new URLSearchParams(location.search);
  const match = ANALYZER_PATH.exec(location.pathname);
  if (match && (!params.has("tab") || params.get("tab") === "Packets")) {
    params.set("tab", "Packets");
    params.set("hash", match[1]!.toLowerCase());
    params.set("analyze", "1");
  }
  return params;
}

export function beaconLocation(params: URLSearchParams, currentPath = "/"): { pathname: string; search: string } {
  const next = new URLSearchParams(params);
  const hash = next.get("hash");
  let pathname = ANALYZER_PATH.test(currentPath) ? "/" : currentPath;
  if ((!next.has("tab") || next.get("tab") === "Packets") && next.get("analyze") === "1" && hash && /^[0-9a-f]{1,64}$/i.test(hash)) {
    pathname = `/packets/${hash.toLowerCase()}/analyze`;
    next.delete("tab");
    next.delete("hash");
    next.delete("analyze");
  }
  const query = next.toString();
  return { pathname, search: query ? `?${query}` : "" };
}
