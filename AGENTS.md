<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Stream panel architecture
- Keep overlay presentation and private controls in separate route trees; the OBS route must never render administration controls.
- Keep profiles and overlay rows owner-only; public OBS links use an exact-UUID read-only presentation RPC with an explicit field allowlist, never a table-wide public read.
- Refresh public OBS presentation through the scoped RPC while its tab is open; owner controls keep owner-authorized row-change subscriptions.
- Read public Twitch chat anonymously over IRC WebSocket; never issue PRIVMSG or automate chat publishing.
- Keep parsing, normalization and participation rules in the stream model module so concrete behavior can be unit tested.
- Receive authorized Twitch EventSub over WebSocket in the owner's open panel and relay allowlisted presentation events through owner-scoped writes and an exact-overlay recent-events RPC; OBS must never receive connector credentials.
- Store per-user Twitch connection handles encrypted server-side and exchange OAuth codes only in authenticated server handlers; keep consent in a same-origin-validated popup.
- Keep outward reaction effects outside the compact panel and use a separate transparent OBS canvas margin so animations do not increase panel dimensions.
- Monthly highlights accumulate only in the owner's open panel (owner-scoped row per overlay and month); OBS reads the six allowlisted cards through an exact-overlay RPC.
