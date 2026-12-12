# TanStack data integration

TanStack Query owns the REST cache and request lifecycle. Shared key and query-option factories in `src/lib` keep packet detail, map, node detail and server-info readers/writers on the same cache entries.

- The affected packet, node, telemetry and scope requests forward the query AbortSignal to the transport.
- Infinite lists do not launch another page while a fetch is active or paused; concurrent next-page calls join the active operation rather than cancel it; placeholder pages cannot drive a new cursor chain.
- Repeated cursor detection stops a broken server from looping indefinitely. Opaque page cursors take precedence over the legacy cursor.
- Packet gap recovery is a separate short-lived query, deduplicated by region and server filter. It never invalidates an entire loaded history just to fetch its head.
- Server-info consumers use stable Query selectors for features, units and Atlas limits.
- Mobile and desktop virtual packet rows have distinct measurement keys.
- Existing cursor formats, query key compatibility, server rate-limit policy and session isolation remain intact.

The high-frequency RAF-batched WebSocket packet buffer deliberately stays outside the REST cache: inserting every live event into infinite cursor pages would invalidate paging semantics and increase render churn. Secrets remain outside the mutation cache. The WebSocket buffer is application state, not a second REST cache.

## Library ownership

- Table 8.21.3 owns row models, sorting, selection and visible cells in the shared DataTable, packet observations, observer comparisons and traffic area tables. Virtual owns the viewport; server-sorted results stay in API order.
- Form 1.33.6 owns search, observer lookup and comparison, alert editing and authentication/profile/telemetry field values and submission. Confirmation steps stay explicit UI state. Network mutations and secret handling remain separate; passwords are not stored in Query.
- Charts 1.5.0 owns traffic visualizations, KPI sparklines and reporting strips (static scene/SVG), Atlas expanded time-series with native zoom/pan, the large mesh's settled force-layout computation in the existing worker, and supported statistical chart rendering. Existing option builders are transitional data inputs; live, draggable network graphs and unsupported chart configurations still use an isolated ECharts fallback. No claim of full chart parity yet.
- Pacer 0.23.1 owns debounce timers, observer search, flash/clipboard notifications, hop popover delays and shared rolling request admission; the deployment-specific burst and spacing policy is retained.
- Hotkeys 0.37.0 owns Escape bindings in the shared overlays, sheets, dropdowns, hop popovers and search inputs. Native focus trapping and ordinary control keyboard semantics remain separate.

## Packet links

New packet analyzer links use `/packets/<hash>/analyze`, optionally followed by query parameters such as `observation` or `iata`. Existing query links still open, but are not the required public format. The existing React Router navigation is retained; links to other tabs and docked analyzers still use the previous tab-state serialization. Direct-path deployment requires the SPA history fallback.

Validation: run npm run build, npm run lint and npm test. The Edge workflow checks the PR but publishes only from dev.
