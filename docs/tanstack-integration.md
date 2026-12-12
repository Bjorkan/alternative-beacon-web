# TanStack data integration

TanStack Query owns the REST cache and request lifecycle. Shared key and query-option factories in `src/lib` keep packet detail, map, node detail and server-info readers/writers on the same cache entries.

- The affected packet, node, telemetry and scope requests forward the query AbortSignal to the transport.
- Infinite lists do not launch another page while a fetch is active or paused; concurrent next-page calls join the active operation rather than cancel it; placeholder pages cannot drive a new cursor chain.
- Repeated cursor detection stops a broken server from looping indefinitely. Opaque page cursors take precedence over the legacy cursor.
- Packet gap recovery is a separate short-lived query, deduplicated by region and server filter. It never invalidates an entire loaded history just to fetch its head.
- Server-info consumers use stable Query selectors for features, units and Atlas limits.
- Mobile and desktop virtual packet rows have distinct measurement keys.
- Existing cursor formats, query key compatibility, server rate-limit policy and session isolation remain intact.

The high-frequency RAF-batched WebSocket packet buffer deliberately stays outside the REST cache: inserting every live event into infinite cursor pages would invalidate paging semantics and increase render churn. Secrets remain outside the mutation cache. No new dependencies are needed.

Validation: run npm run build, npm run lint and npm test. The Edge workflow checks the PR but publishes only from dev.
