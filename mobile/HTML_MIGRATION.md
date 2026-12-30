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

## Status (2026-12-27)

HTML-backed UI components now present:
- Login and signup form (HtmlAuthScreen.js) connected to existing Appwrite auth callbacks.
- Profile setup form (HtmlProfileSetupScreen.js) connected to existing profile save and avatar picker callbacks.
- Wallet overview (HtmlWalletOverview.js) while exchange, history, and transaction operations remain native/server-backed.
- Family rank cards (HtmlFamilyRanksCards.js) connected to existing rank navigation.
- Family tier tag artwork (HtmlFamilyTierTag.js) rendered in WebView HTML/SVG, preserving existing family tier colors and Roman numerals.
- Family creation form (HtmlFamilyCreateScreen.js) rendered in HTML/CSS and bridged to the existing native image picker, Appwrite media upload, and family creation API.
- Family settings form (HtmlFamilySettingsScreen.js) rendered in HTML/CSS and bridged to the existing native image picker, Appwrite media upload, and family update API.
- Family member directory and search (HtmlFamilyMembersList.js) rendered in HTML/CSS; role changes and member removal continue through the existing native API handlers.
- Family joining appeals and exit history (HtmlFamilyActivityScreen.js) rendered in HTML/CSS; approve/reject actions remain connected to the existing API.
- Family level navigation, EXP progress and privilege cards (HtmlFamilyLevelPanel.js) rendered in HTML/CSS; the existing Family Space banner artwork and family tier tag artwork are preserved.
- CP Space summary header, live countdown, CP points and section tabs (HtmlCPSummary.js) rendered in HTML/CSS and bridged to the existing CP rules and section state.
- SVIP membership page (HtmlSVIPScreen.js) now renders the seven level selector, original SVIP logo/medal artwork, animated hero emblem, title/medal previews, points display and SVIP rules table in HTML/CSS. The points remain sourced from the existing profile data; the original native SVIP component is retained as a rollback fallback.
- Coin Seller transfer page (HtmlCoinSellerPanel.js) now renders the access state, receiver/amount form, balance and transfer status in HTML/CSS. The native host retains seller authorization checks, confirmation dialogs, request-id idempotency, and the existing server transfer endpoint.
- CP contacts search, partner selection, ring category/gallery, ring shop, bind confirmation and purchase controls (HtmlCPManagementScreen.js) rendered in HTML/CSS and bridged to existing relationship, contact, ring and purchase API handlers. CP partner display and incoming/outgoing invitation cards (HtmlCPRelationshipPanel.js) now render in HTML/CSS with accept/decline bridged to existing request handlers. Public CP certificate and public CP ring gallery (HtmlCPPublicScreen.js) now render in HTML/CSS while reusing the existing level certificate artwork and relationship data. CP level selector, locked-level states, original level badge artwork, and reward gallery (HtmlCPLevelPanel.js) now render in HTML/CSS with level selection bridged to the existing state. Public profile header, identity and EXP details, follower counts, bio, game/ring level cards, Profile/Moment tabs, relationship banner, and profile sections (HtmlPublicProfileScreen.js) now render in HTML/CSS; CP certificate loading and native profile navigation remain bridged. Existing CP heart, medals, certificates, animations and server-authoritative transaction logic remain intact.
- Me home dashboard (HtmlMeHomeScreen.js) renders the profile summary, follower/visitor stats, wallet, VIP/SVIP, Coin Seller entry, family shortcut and account tools in HTML/CSS; existing native navigation and wallet handlers remain connected.
- Message inbox list (HtmlMessageInbox.js) renders system/official/Moment notification entries, family group preview, recent conversations, unread counts and loading/empty states in HTML/CSS; opening details, family chat, conversations and profiles remains bridged to existing native handlers.
- Moment Follow/Trending feeds (`HtmlMomentFeed.js`) and topic discovery/topic feeds (`HtmlMomentTopics.js`) render in HTML/CSS; follow, membership, post, share, media preview, comment, like and gift actions remain bridged to existing native/API handlers.
- Personal Data editor (HtmlPersonalDataScreen.js) now renders the background/DP selection controls, nickname, gender, birthday, country, language and signature form in HTML/CSS; photo picking, Appwrite uploads and the profile update API remain native and server-backed.
- Settings page (HtmlSettingsScreen.js) now renders account, broadcast display, mic medal display, privacy, blacklist, language, appeals, version, agreements, cache and logout controls in HTML/CSS; state changes, native dialogs and sign-out remain bridged to existing handlers.
- Friend request and friend search pages (HtmlFriendCenter.js) now render request cards, accept/decline controls, user search, results and add-friend actions in HTML/CSS; existing search and friend-request APIs and public-profile navigation remain bridged.
- Direct one-to-one conversation (HtmlDirectChat.js) now renders the conversation header, dated message bubbles and composer in HTML/CSS; message loading, send transactions, read state and profile navigation continue through the existing native data layer.
- Family group conversation (HtmlFamilyChat.js) now renders the family header, member identity, message bubbles and composer in HTML/CSS; group message loading and sending remain connected to the existing family API.
- Notification detail pages (HtmlNotificationDetails.js) now render system, official and Moment notification cards in HTML/CSS; mark-as-read mutations and actor profile navigation remain connected to the existing handlers.
- Moment topic discovery and topic feeds (HtmlMomentTopics.js) now render category filters, topic cards, join controls, Hot/New feed tabs, post content/media and like/comment actions in HTML/CSS; all topic membership and post actions remain bridged to the existing handlers.
- Room activity date and time selection (HtmlActivityPicker.js) now render as HTML picker sheets; the existing native date/time state and activity publishing callback remain authoritative.
- Moment creation composer (HtmlMomentComposer.js) now renders the text editor, topic chips, photo preview, photo picker trigger and publish control in HTML/CSS; native media permission, Appwrite uploads and the existing post transaction remain authoritative.

Still not a full HTML application:
- The main application shell, most screen layouts, and the main content routing are still React Native. The five-item bottom navigation is now HTML-backed (`HtmlBottomNavigation.js`) and sends tab changes through the WebView bridge.
- Message navigation (Message / Friend tabs, detail back, clear-unread and add-friend actions) is HTML-backed (`HtmlMessageNavigation.js`).
- Moment navigation (Follow / Trending / Topic) is HTML-backed (`HtmlMomentNavigation.js`).
- Room section navigation and search (Mine / Popular / Discover / Events) are HTML-backed (`HtmlRoomNavigation.js`) and bridged to existing room handlers.
- Room list filters for Mine (Recent / Join / Follow) and Popular (Hot / New) are HTML-backed (`HtmlRoomListTabs.js`) and retain the existing room loading handlers.
- Room interior identity header (DP, room name/family tag, ID, level, room actions and live-user preview) is HTML-backed (`HtmlRoomHeader.js`); all actions bridge to the existing native room handlers.
- Room chat message and gift-activity feed (`HtmlRoomChatFeed.js`) is rendered in HTML/CSS inside the room; message and gift data continue to come from the existing native data layer.
- Interactive microphone seat rows (`HtmlMicSeatRow.js`) render avatars, occupied/empty states, muted/closed indicators, game overlays and reaction animation in HTML/CSS; seat actions still call the existing native handlers.
- Room bottom action bar (`HtmlRoomBottomControls.js`) renders the message entry shortcut, mic mute, emoji reactions, speaker, room-message options, tools and gift shortcut in HTML/CSS. Each action bridges to the existing native state/API behavior, and the bar retains the original platform-specific height.
- Family page header (`HtmlFamilyHeader.js`) now renders the title, back, refresh, settings and create-family actions in HTML/CSS; the original family navigation and management callbacks remain connected.
- CP Introduction modal (`HtmlCPIntroModal.js`) now renders its complete scrollable guidance and close action in HTML/CSS inside the existing modal presentation.
- Wallet detail and Coins/Diamonds navigation headers (`HtmlWalletHeader.js`) now render in HTML/CSS; back, currency switching and history actions retain the existing wallet state transitions.
- Games wallet/profile balance header is HTML-backed (`HtmlGameWalletHeader.js`); wallet navigation and balance source remain native/server-backed.
- Family home, family discovery, public detail, member directory, family activity/history, weekly Rich/Honour/Charm rankings, level/privilege views, and family-space banner presentation are HTML-backed. The native host remains responsible for data loading, API actions, navigation, and composing the views.
- CP Space home background, summary, relationship panel, level/privilege reward gallery, ring gallery, management views, intro modal and public certificate/ring views are HTML-backed. The native host remains responsible for WebView composition, scrolling/stacking, data lifecycle, timers, API actions, and asset selection; Android parity testing remains part of release acceptance.
- Room discovery, room lists, country directories, room cards, room creation, room settings, room level/rewards/music, and room-interior presentation panels are HTML-backed. Live voice, microphone/audio routing, media selection, permissions, room state, and seat lifecycle remain native-backed by design.
- The main Games catalogue and public game-lobby browser are HTML-backed (`HtmlGamesScreen.js`). All 10 Greedy game panels now have HTML-backed visual interfaces; native controllers retain server-authoritative rounds, bets, wallet settlement, polling, timers and navigation. Android gameplay/artwork parity checks remain part of release acceptance.
- Royal Fruit Crown (`RoyalFruitCrownPanel.js`) now renders its game board, live countdown, fruit bets, stake controls, wallet shortcut, rules, personal history, top winners and round-result overlay in HTML/CSS (`HtmlFruitCrownGame.js`). Betting, wallet changes, history loading and server-synchronized round state remain connected to the existing native/API logic.
- Billionaire 9 (`Billionaire9Panel.js`) now renders its three-reel symbol board, balance and win summaries, 27-payline and spin-cost stats, line-bet controls, AUTO/SPIN actions and game menu trigger in HTML/CSS (`HtmlBillionaire9Game.js`). The original symbol PNGs and server-authoritative spin, wallet, auto-spin and info-page handlers are retained.
- Lucky 777 (`Lucky777Panel.js`) now renders its original game background, three-reel symbol board, live top-three session winners, active-player count, wallet balance, bet controls, AUTO/SPIN, mute, rules, history and winning-line highlights in HTML/CSS (`HtmlLucky777Game.js`). Original symbol/background artwork and the existing secure spin API, wallet settlement, polling and auto-spin logic remain native and connected.
- Lucky Elephant (`LuckyElephantPanel.js`) now renders its betting wheel, eight food cabins, multipliers, accepted bet totals, drawing highlight, elephant timer, special-result artwork, wallet/today-win summary, stake selector and recent winning symbols in HTML/CSS (`HtmlLuckyElephantWheel.js`). Existing round polling, server-accepted bet requests, wallet settlement, countdown and result/history/ranking logic remain connected.
- The application shell and main tab content routing remain React Native by design. Bottom navigation, Room navigation, Message navigation, Moment navigation, and the Games catalogue are HTML-backed; the root host continues to own route switching, authentication/session lifecycle, Android back/keyboard behavior, and native capabilities.
- Existing native APIs remain necessary for microphone/audio, media selection, notifications, and platform integration.
- HTML migration is complete for the screen/panel groups listed in this document. Release acceptance still requires a successful Android release build and on-device interaction tests before any native fallback is retired.

Do not describe the migration as complete until all remaining screens are converted, API/bridge behavior is verified, and a release APK has passed device testing.

- Family home and discovery pages: migrated the family overview, announcement, member shortcut, level progress, rank shortcuts, room list, searchable family directory, join requests, and permission-request entry to `HtmlFamilyHomeScreen`; existing API, navigation, create/settings, member, rank and level handlers remain native-backed.

- Family public detail and weekly Rich/Honour/Charm leaderboard: moved the family detail view and rank podium/list to HTML WebViews; join, back, refresh, and rank-tab actions continue through existing native handlers and API calls.

- Android build compatibility: exclude the unused `@expo/dom-webview` native module from SDK 54 autolinking and keep secure `tar@8.1.10` with the Expo CLI tar-stream compatibility patch; the app continues using `react-native-webview` for its HTML panels.

- Room Level panel: `HtmlRoomLevelScreen.js` renders the level progression sheet, badge, EXP bar, benefits and rules in HTML/CSS; live room-level loading, realtime updates and level navigation remain in the native controller.
- Special ID Apply Center (`UniqueIdScreen.js`) now uses `HtmlUniqueIdScreen.js` for its responsive HTML/CSS interface, including recharge/level summary, level and category selectors, digit/letter tabs, catalogue cards, selected-ID application state, and rules view. Historical recharge loading, eligibility checks, and application submission remain in the existing native controller and secure API. Android keyboard, catalogue filtering, and application-flow parity still require device testing.
- Room Music player, playlist, local-device music selection, upload queue, stream status, playback controls, volume, shuffle and repeat now render through `HtmlRoomMusicPanel.js`; Expo Audio, Media Library permissions, file picking, media uploads and room stream synchronization remain in the native controller.
- Room Coins and Room Rewards screens now render through `HtmlRoomRewards.js`; room coin claims, candidate registration/quit, refresh and server-side reward calculations remain connected to the existing API controller.
- Official event preview (`HtmlOfficialEventFront.js`) now renders its poster, event title, and navigation actions in HTML/CSS; opening the full event and returning to the originating screen remain bridged to the native event controller.
- Official event detail (`HtmlOfficialEventDetail.js`) now renders the event banner, gift cards, countdown, Rank/Tasks tabs, leaderboard layout, contribution panel, milestone cards, and Rewards & Rules dialogs in HTML/CSS. Back navigation and section selection remain bridged to the native event state; existing event data and countdown remain native-sourced.
- Founder Control Center now uses `HtmlFounderControlCenter.js` for the asset studio, VIP price editor, Prop Store catalogue, gift catalogue, official event editor and live settings form. Appwrite media/document picking, upload/publish operations, validation, and the existing Founder APIs remain in the native controller.

- Country and Region selector now renders through `HtmlCountryRegionScreen.js`; searchable country catalogue and hot-country shortcuts are HTML/CSS, with selection and back navigation bridged to the existing room-country loader.

- Room Discover dashboard (`HtmlRoomDiscovery.js`) now renders Big Wins, Hot Games, rank shortcut, country recommendations, and community activity cards in HTML/CSS. Game launch, country room loading, activity detail, rank navigation and subscription actions remain bridged to existing native handlers.
- Country room directory now reuses the existing HTML-backed room cards (`renderRoomCard`) for room identity, lock status, family label, active users, room entry/password flow and owner settings; the legacy native card layout was removed from this list.

- Room creation form (`renderCreateRoom`) now renders through `HtmlCreateRoomScreen.js`; picture picking and upload, password validation, Appwrite media upload, room creation API, room list refresh and navigation remain native-backed. Form values are passed directly into the native create request to avoid stale React state.

- Room Settings screen now uses `HtmlRoomSettingsScreen.js` for owner/admin settings, room identity fields, access controls entry, member/admin/kick-list navigation, room rewards shortcuts, all room game permissions, visitor approval toggles and save. Native APIs, image upload, moderation subpages, password dialog and permission update actions remain native-backed.

- `renderRoomSettings()` now uses `HtmlRoomSettingsScreen.js` for the room settings interface. Native password updates, image selection/upload, member/admin/kick-list management, game-permission API writes, visitor approval state and room settings save remain connected through callbacks.


## Final migration boundary (2026-12-27)

The remaining React Native code is the application host, not an unfinished visual-screen migration: root navigation and routing, authentication/session lifecycle, keyboard and Android back handling, voice/audio and microphone lifecycle, native media/document pickers, permissions, notifications, overlays, and the controllers that call Appwrite, Cloudflare Workers, and Neon. HTML WebViews provide the migrated visual interfaces and send user actions to those existing handlers. Do not replace the host or move wallet, gift, EXP, family progression, game outcomes, or authorization rules into browser code.

## Room and CP presentation boundary

- Room interior presentation is split into HTML-backed header, mic-seat rows, chat feed, right rail, bottom controls, and mic-control popup; native room/audio/YouTube state and callbacks remain the controller layer.
- The room ambient lighting/background is now rendered in `HtmlRoomAmbientBackground.js` using CSS gradients and light lines. The room theme preview remains a native image overlay so its existing preview/end-preview behavior is unchanged.
- CP Space's summary/tabs, relationship panel, level/privilege panel, ring gallery, bind prompt, management views, and public certificate views are HTML-backed components. `CPSpaceScreen.js` retains the React Native host containers only to compose separate WebViews, preserve scrolling/stacking, and route native API actions, timers, relationship requests, and asset selection.
- The application root in `App.js` remains the native navigation and capability host. Its route switching, authentication/session lifecycle, keyboard handling, native media/audio, permissions, and overlays cannot safely be replaced by a standalone HTML document without reimplementing the native bridge. HTML-backed screen components are mounted by that host; this is an intentional boundary, not an unfinished visual panel.

- Family Rankings completion: the Rich, Honour and Charm shortcut cards are now square 1:1 cards. Weekly ranking APIs return every current family member (including zero-activity members) in descending weekly-total order; only members with positive totals enter the top-three podium. Rich counts completed Coin Seller recharges only; Honour and Charm count weekly Gold Coins sent and received from gifts. The week boundary remains Monday 12:00 AM Asia/Kolkata. The leaderboard displays only each member's avatar, name and weekly Gold Coin total.


## Room discovery screens

- Hot Rooms and New Rooms now use `HtmlRoomBrowsePage.js` for the page header, back/refresh actions, loading state and empty state. Existing HTML-backed room cards and the native room-entry/password/settings callbacks are retained; sorting remains by active users for Hot Rooms and creation date for New Rooms.

- Country Rooms now also uses `HtmlRoomBrowsePage.js` for the header, back action and loading/empty states. Country filtering, public-before-private ordering, active-user sorting and existing room entry/password callbacks are unchanged.


## Activity poster tools

- Activity Poster Options, Upload My Own Poster, and Official TALKZY Posters now use `HtmlActivityPosterTools.js` for their HTML/CSS layouts. Gallery access remains bridged to the native image picker, selected poster preview updates from the native URI, and the Use This Poster validation remains in the native controller. The official template gallery continues to show its existing empty state until approved poster templates are supplied.

- Me-section detail placeholder pages now use `HtmlMeDetailScreen.js` for the header, information card, empty state and Achievement medal count; the existing native Me navigation and back action remain connected.

- Me Level (Wealth, Charm and Activity) now renders through `HtmlLevelScreen.js`. Current level/EXP values and Activity progression thresholds remain calculated in the native controller and passed into the HTML view; tab changes and back navigation are bridged. The Activity reward catalogue and existing level-range/entry-effect visuals are retained in HTML/SVG.


## Game-panel HTML completion pass (2026-12-27)

- Three Patti's complete live game presentation now renders in `HtmlThreePattiGame.js`: table, A/B/C seats, card reveal and winner highlights, timer, betting controls, wallet/chips, history, rules and winner dialog. `ThreePattiPanel.js` remains the native controller for polling, timers, reveal sequencing, request idempotency, server-confirmed bets, wallet state and navigation.
- Jungle Kingdom's wheel, animal cabins, live countdown and accepted-bet labels now render in `HtmlJungleKingdomWheel.js`. Rules, personal history, and daily top-winner views now render in `HtmlJungleKingdomInfo.js`. The existing HTML controls remain in place. `JungleKingdomPanel.js` retains the round polling, timer, bet requests, result state, native audio and Android modal/background host.
- Ruby Jackpot's animated wheel now renders in `HtmlRubyJackpotWheel.js`; its rotation is driven by the existing native animation value so the server-selected result and final wheel orientation stay synchronized. Rules, game records and top-30 winner views now render in `HtmlRubyJackpotInfo.js`. The already HTML-backed title, controls and winner overlay remain. `RubyJackpotPanel.js` retains the secure round/bet APIs, wallet handling, spin timing and native modal host.
- Divine Jackpot and Rocket Rush already render their full game boards and controls in HTML documents inside WebViews; their native controllers continue to own API requests, wallet settlement and server-authoritative outcomes. No duplicate replacement was added.
- CP Space's visible summary, relationship panel, level/privilege reward gallery, ring gallery, management and public views are already HTML-backed. The native `CPSpaceScreen.js` host remains for composition, API state, timers, relationship actions and asset selection. Unused legacy animation helper strings are not production UI routes and were not substituted for the active level/privilege view.
- These changes do not convert the native application shell, voice/audio lifecycle, microphone controls, native permissions, media pickers or platform routing. Those remain native by design.
- Release acceptance is still pending: build the updated branch, inspect the screens on Android, and test the live bet/history/wallet flows. Do not treat HTML rendering alone as proof of gameplay or release readiness.

## User-directed hybrid restoration (2026-12-28)

The production app intentionally remains a hybrid. Do not convert the user's designed HTML screens back to React Native, and do not convert the restored native host screens to HTML.

HTML-backed interfaces to preserve:
- Me home and its HTML detail screens, including Coin Seller and SVIP.
- Family home/discovery, create/settings, public detail, members, activity/history, weekly rankings, level/privileges, and Family Space presentation.
- CP Space and its HTML summary, relationship, level, ring and public views.
- All 10 Greedy game interfaces: Billionaire 9, Divine Jackpot, Fruit Crown, Jungle Kingdom, Lucky 777, Lucky Elephant, Royal 77, Ruby Jackpot, Three Patti, and Rocket Rush.
- Room discovery/interior presentation and the HTML room creation, settings, level, music, Room Coins and Room Rewards panels.
- Special ID Apply Center and Founder Control Center.

Native React Native interfaces and host responsibilities to preserve:
- Login/signup, profile setup, and public profile.
- Wallet screens and transaction/history handling.
- Main Message inbox/navigation and Moments feed/navigation. The Moment composer and room direct-chat panel may remain their existing HTML components.
- Root route switching, bottom navigation, room navigation, Android back/keyboard behavior, microphone/voice/audio lifecycle, native pickers, permissions, notifications and uploads.
- All authorization, balances, gifts, EXP, family progression, game rounds/bets/settlement and other server-owned rules remain in the native controller/API layer and Cloudflare Workers/Neon backend. Appwrite remains the identity/media service. Do not reintroduce Supabase or R2.

The Family page now mounts its HTML home/discovery, rank, level, members, activity, public-detail, create and settings components while retaining the existing family API and native image-picker/upload handlers.

The HTML-backed game panels and room panels are restored from their last approved HTML/controller implementations; the native controllers continue to own server-authoritative actions and device capabilities.

Build and Android-device acceptance are still required. Do not mark the restoration release-ready until the latest APK build and migration validation pass and the affected screens are exercised on Android.


## User-directed room interior native restoration (2026-12-31)

The room interior has been restored to the requested hybrid boundary. The active Room Settings screen now mounts `NativeRoomSettingsScreen.js`; Room Coins and Room Rewards now render natively in `RoomRewards.js`; and the Room Level progression panel now renders natively in `RoomLevelPanel.js`. Their existing API calls, server-owned balances/reward eligibility, room EXP loading, level refresh and callbacks remain in the native controller. Room Information/member/activity details are already rendered by the native React Native modal in `App.js`.

Keep the room identity/top header (`HtmlRoomHeader.js`), bottom controls (`HtmlRoomBottomControls.js`), and actual popup/composer UI components HTML-backed as directed. The active room mic-seat rows, chat feed, right-side vertical rail and ambient background remain native React Native. The previous HTML room settings, rewards and level components are retained as unused rollback sources only; they are no longer mounted by the active room routes. Android build and device interaction verification remain required before release readiness.
