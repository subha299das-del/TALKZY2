# TALKZY HTML migration

## Strategy
Migrate the app to an HTML/CSS/JavaScript interface hosted inside the existing Expo Android shell. Keep native Android modules for audio/voice, media and permission APIs, deep links, notifications, and other device-only capabilities. Preserve Appwrite authentication/storage, the Cloudflare Workers API, and Neon as the authoritative backend.

## Safety rules
- The existing React Native app remains the production entry point until replacement screens pass parity and device testing.
- Do not simulate authentication, wallet balances, gifts, game outcomes, or server-owned progression in browser code.
- Never duplicate coin, diamond, EXP, family, or game business rules in the client.
- Reuse existing API endpoints and data contracts; do not introduce Supabase or R2.
- Keep a rollback path to the existing native screen until each HTML screen is verified.

## Current foundation
- `web/index.html`: responsive mobile HTML shell with navigation and placeholder destinations.
- A minimal bridge contract is defined:
  - Web to native: `{type: "TALKZY_NAVIGATE", screen: "..." }` through the WebView message channel.
  - Native to web: `{type: "NAVIGATE", screen: "..." }` and `{type: "HOST_STATUS", label: "..." }` through the injected host message.
- This foundation is intentionally not wired into the live app yet.

## Migration order
1. Add a tested native WebView host and bridge without changing the current app startup.
2. Migrate low-risk read-only screens first: profile display, family read-only views, message list.
3. Migrate forms and account flows with Appwrite session continuity and deep-link callbacks.
4. Migrate rooms with native audio/microphone integration; retain native audio session lifecycle.
5. Migrate games and wallet only after server-authoritative transaction and anti-duplicate behavior are verified.
6. Enable HTML screens behind a feature flag, test on Android devices, then switch the production route screen by screen.

## Acceptance checks per screen
- Existing user/session is preserved.
- API requests use the configured Cloudflare Workers base URL.
- Loading, empty, error, offline, and retry states work.
- Android back button, keyboard, safe areas, and screen rotation/orientation behave correctly.
- No duplicate transaction or client-authoritative balance update is possible.
- Existing native route remains available until parity is confirmed.

## Status
Foundation added only. No production screen has been replaced yet. APK/build and device validation are still required before enabling the migration.
