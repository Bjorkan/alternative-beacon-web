// One track list shared by the sticky header and every row, so columns stay aligned. Keep every
// track font- and content-independent: the header and the rows are separate grids, so a `ch` track
// resolves against each one's own font size (9px vs 11px) and an `auto` track against its own text
// ("HASH" vs "4AE77F09") — either silently drifts the two apart.
// Endpoints take minmax(0,1fr) so they absorb every bit of squeeze and truncate, rather than
// pushing IATA and Age off the edge on a narrow viewport.
export const GRID_TEMPLATE = "1rem 5rem 5.5rem 6rem 2.5rem 2.5rem 3rem minmax(0,1fr) 3rem 4.5rem";
