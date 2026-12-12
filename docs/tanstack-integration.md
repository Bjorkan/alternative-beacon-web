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

- Table 8.21.3 owns row models, sorting, selection and visible cells in the shared DataTable. Virtual owns the viewport; server-sorted results stay in API order.
- Form 1.33.6 owns search and authentication/profile/telemetry field values and submission. Network mutations and secret handling remain separate; passwords are not stored in Query.
- Charts 1.5.0 owns traffic visualizations and supported statistical chart rendering. Existing option builders are transitional data inputs; imperative network/zoom graphs and unsupported chart configurations still use an isolated ECharts fallback. No claim of full chart parity yet.
- Pacer 0.23.1 owns debounce timers and shared rolling request admission; the deployment-specific burst and spacing policy is retained.
- Hotkeys 0.37.0 owns Escape bindings in the shared overlays, sheets, dropdowns and search input. Native focus trapping and ordinary control keyboard semantics remain separate.

Validation: run npm run build, npm run lint and npm test. The Edge workflow checks the PR but publishes only from dev.
