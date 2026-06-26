# Klyps — AI Video Editor

**Tagline:** Go viral, not manual.

## What this is
A CapCut-alternative web app for social media creators. Upload raw video → AI enriches it (captions, auto-edit, background removal, hook generation) → export for TikTok/Reels/Shorts.

---

## Tech Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 16 (App Router) + TypeScript |
| Styling | Tailwind CSS v4 |
| Video processing | FFmpeg.wasm (`@ffmpeg/ffmpeg@0.12`) |
| Auth | Supabase (`@supabase/ssr`) |
| AI — transcription | OpenAI Whisper (`openai@6`) |
| AI — text/edit | Claude API (`@anthropic-ai/sdk@0.100`) |
| AI — background removal | Replicate (`replicate@1.4`) |
| Payments | Stripe v22 |
| Animation | Framer Motion v12 |
| Icons | Lucide React |
| Fonts | Inter (body) |

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx                   # Landing page
│   ├── layout.tsx                 # Root layout (Inter font, globals)
│   ├── globals.css                # Tailwind + brand CSS vars
│   ├── editor/page.tsx            # Main editor (uses VideoEditor component)
│   ├── dashboard/
│   │   ├── page.tsx               # Server component (auth guard)
│   │   └── DashboardClient.tsx    # Client dashboard UI
│   ├── login/page.tsx             # Email + Google OAuth
│   ├── pricing/page.tsx           # Pricing page
│   ├── not-found.tsx              # 404 page
│   ├── robots.ts                  # SEO robots
│   ├── sitemap.ts                 # SEO sitemap
│   └── api/
│       ├── auth/callback/route.ts         # Supabase OAuth callback
│       ├── captions/route.ts              # POST → Whisper transcription
│       ├── auto-edit/route.ts             # POST → Claude highlight reel
│       ├── background-remove/route.ts     # POST → Replicate bg removal
│       ├── hook-generator/route.ts        # POST → Claude hooks + captions
│       └── stripe/
│           ├── checkout/route.ts          # POST → create checkout session
│           ├── portal/route.ts            # POST → billing portal
│           └── webhook/route.ts           # POST → Stripe webhook handler
├── components/
│   ├── AuthButton.tsx             # Sign in/out button
│   ├── ErrorBoundary.tsx          # React error boundary wrapper
│   ├── LoadingSkeleton.tsx        # Skeleton loader UI
│   ├── OnboardingModal.tsx        # First-time user onboarding
│   ├── UpgradeButton.tsx          # Stripe upgrade CTA
│   └── editor/
│       ├── VideoEditor.tsx        # Main editor shell (tabs + layout)
│       ├── VideoPlayer.tsx        # HTML5 video with filter/trim support
│       ├── VideoUpload.tsx        # Drag-and-drop video uploader
│       ├── Timeline.tsx           # Scrubber + trim handles + undo/redo
│       ├── OverlayCanvas.tsx      # Drag-to-position text/sticker overlays
│       ├── CaptionRenderer.tsx    # Renders captions on video preview
│       ├── AutoEditPanel.tsx      # AI auto-edit (Claude) sidebar panel
│       ├── BackgroundPanel.tsx    # BG removal sidebar panel
│       ├── CaptionsPanel.tsx      # Captions generate + style sidebar panel
│       ├── ExportModal.tsx        # Export options + FFmpeg progress
│       ├── FiltersPanel.tsx       # Filter presets + manual adjustments
│       ├── HookGeneratorPanel.tsx # AI hook generator (Claude) sidebar panel
│       ├── MusicPanel.tsx         # Music upload + volume sidebar panel
│       ├── ReframePanel.tsx       # Aspect ratio / platform reframe panel
│       ├── StickerPanel.tsx       # Emoji sticker overlay panel
│       └── TextOverlayPanel.tsx   # Text overlay add/edit panel
├── hooks/
│   └── useHistory.ts              # Undo/redo state machine for VideoProject
├── lib/
│   ├── utils.ts                   # Shared utility functions
│   ├── filters.ts                 # Filter presets, ColorAdjustments type, buildFilterStyle()
│   ├── backgroundRemoval.ts       # BackgroundConfig type + Replicate integration
│   ├── stripe.ts                  # Stripe client singleton
│   ├── ffmpeg/
│   │   └── exportVideo.ts         # FFmpeg.wasm export pipeline + downloadBlob()
│   └── supabase/
│       ├── client.ts              # Browser Supabase client
│       └── server.ts              # Server Supabase client (SSR cookies)
├── middleware.ts                  # Auth middleware — protects /dashboard
└── types/
    └── editor.ts                  # All shared TypeScript types
```

---

## Key Types (`src/types/editor.ts`)

```ts
AspectRatio   = "9:16" | "1:1" | "16:9" | "4:5"
Platform      = "tiktok" | "reels" | "youtube" | "custom"
CaptionStyle  = "default" | "highlight" | "boxed" | "outline" | "neon"
CaptionPosition = "bottom" | "top" | "middle"

VideoClip     { id, file, url, name, duration, trimStart, trimEnd, thumbnail? }
TextOverlay   { id, text, x, y, fontSize, color, fontWeight, startTime, endTime }
Caption       { id, text, startTime, endTime, words?: CaptionWord[], styled? }
CaptionWord   { word, start, end }
CaptionSettings { style, position, fontSize, color, bgColor, bold, animation }
VideoProject  { id, name, clips, textOverlays, captions, aspectRatio,
                targetPlatform, music?, filter?, createdAt, updatedAt }
ExportOptions { resolution: "720p"|"1080p"|"4k", format: "mp4"|"webm",
                includeWatermark, platform }
```

---

## Editor Architecture

The editor (`/editor`) is a single-page client app with no server persistence — all state lives in React.

**State flow:**
1. `editor/page.tsx` — creates initial `VideoProject`, wires `useHistory` (undo/redo)
2. `VideoUpload` — shown until a clip is loaded; on file drop sets `project.clips[0]`
3. `VideoEditor` — receives `project` + `onProjectChange`; manages `activeTab`, `adjustments`, `bgConfig`, `captionSettings`
4. All sidebar panels call `update(patch)` which merges into project and triggers `useHistory.push()`
5. `ExportModal` → `exportVideo()` (FFmpeg.wasm) → `downloadBlob()`

**Undo/redo** (`useHistory`): linear history array; `push()` truncates future on new change. Timeline wires `onUndo`/`onRedo` buttons.

**Video preview** renders layers in z-order:
- Background color/gradient (if BG removed)
- Masked subject image (Replicate output)
- Vignette overlay (`radial-gradient`)
- `VideoPlayer` (HTML5 `<video>` with CSS `filter:`)
- `OverlayCanvas` (SVG/absolute-positioned draggable text + stickers)
- `CaptionRenderer` (timed subtitle display)

---

## Filter System (`src/lib/filters.ts`)

- **`ColorAdjustments`**: brightness (0.5–1.5), contrast (0.5–2), saturation (0–2), warmth (-50–50 hue-rotate deg), sharpness (0–2), vignette (0–1)
- **`FILTER_PRESETS`**: 12 presets — Original, Cinematic, Vibrant, Vintage, Cool, Warm, B&W, Dramatic, Golden, Fade, Neon, Matte
- **`buildFilterStyle(adj)`**: converts `ColorAdjustments` → CSS `filter:` string
- Vignette is rendered separately as a `radial-gradient` div (not via CSS filter)
- **`TRANSITIONS`**: None, Fade, Slide Left, Slide Right, Zoom In, Zoom Out (visual only, not FFmpeg-encoded)

---

## Export Pipeline (`src/lib/ffmpeg/exportVideo.ts`)

FFmpeg.wasm is loaded lazily (singleton). Core WASM fetched from `unpkg.com/@ffmpeg/core@0.12.6`.

FFmpeg filter chain applied in order:
1. `trim=start:end` — clip trimming
2. `setpts=PTS-STARTPTS` — reset timestamps
3. `crop` — aspect ratio crop
4. `scale=-2:height` — resize to target resolution
5. `eq=brightness:contrast:saturation` — color correction
6. `drawtext` — watermark (optional)

Codec: `libx264` (mp4) or `libvpx-vp9` (webm). Audio: `aac 128k`. Output blob is copied into a plain `ArrayBuffer` to avoid `SharedArrayBuffer` Blob issues.

---

## API Routes

| Route | Method | What it does |
|---|---|---|
| `/api/captions` | POST | Sends video file to OpenAI Whisper, returns word-level `Caption[]` |
| `/api/auto-edit` | POST | Sends transcript to Claude, returns highlight reel segments |
| `/api/background-remove` | POST | Sends frame to Replicate, returns masked image |
| `/api/hook-generator` | POST | Sends transcript + context to Claude, returns hook variations |
| `/api/stripe/checkout` | POST | Creates Stripe checkout session |
| `/api/stripe/portal` | POST | Creates Stripe billing portal session |
| `/api/stripe/webhook` | POST | Handles Stripe events (subscription updates) |
| `/api/auth/callback` | GET | Supabase OAuth redirect handler |

---

## Auth & Middleware

- Auth via Supabase (email/password + Google OAuth)
- `src/middleware.ts` protects `/dashboard` → redirects unauthenticated users to `/login`
- Logged-in users visiting `/login` or `/signup` are redirected to `/dashboard`
- Middleware skips auth check if Supabase env vars are missing (dev convenience)
- Server client: `src/lib/supabase/server.ts` (cookie-based SSR)
- Browser client: `src/lib/supabase/client.ts`

---

## Payments (Stripe)

- Stripe singleton in `src/lib/stripe.ts`
- Checkout creates session with `STRIPE_PRO_PRICE_ID`
- Webhook handler processes subscription lifecycle events
- `UpgradeButton` component triggers checkout flow

---

## Brand & Styling

| Token | Value |
|---|---|
| Primary | `#7C3AED` (Electric Violet) |
| Accent | `#EC4899` (Hot Pink) |
| Background | `#0F0F0F` |
| Surface | `#1A1A1A` |
| Border | `#2A2A2A` |
| Text muted | `#6B7280` |
| Primary light | `#A78BFA` |

CSS utility classes: `.klyps-gradient` (violet→pink), `.klyps-gradient-text`

Dark-only UI. All editor panels use `#0F0F0F` background with `#2A2A2A` borders.

---

## Environment Variables

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY

# AI
ANTHROPIC_API_KEY
OPENAI_API_KEY
REPLICATE_API_TOKEN

# Stripe
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
STRIPE_PRO_PRICE_ID
```

Copy `.env.local.example` → `.env.local` and fill in values.

---

## Dev Commands

```bash
npm run dev    # Start dev server at localhost:3000
npm run build  # Production build
npm run start  # Start production server
npm run lint   # ESLint
```

---

## Coding Conventions

- All editor components are `"use client"` — no SSR in the editor
- State mutations always go through `update(patch)` in `VideoEditor` to ensure history is tracked
- Prefer `useCallback` for handlers passed as props (avoids unnecessary re-renders)
- API routes live under `src/app/api/` as Next.js Route Handlers
- Types are centralised in `src/types/editor.ts` — add new types there, not inline
- CSS filters on `<video>` via `style={{ filter: filterStyle }}`; vignette via separate `<div>`
- FFmpeg.wasm requires `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` headers (set in `next.config`)

---

## Rules for Claude (AI Agent Instructions)

### General approach
- This is an **active, in-progress product** — make additive, focused changes. Never rewrite working code unless explicitly asked.
- Read the relevant file(s) before editing. Understand existing patterns first.
- Make the smallest change that satisfies the request. Avoid refactoring unrelated code in the same pass.
- Always check `src/types/editor.ts` before adding new types — extend existing interfaces where it makes sense.

### "Klyps" name
- "Klyps" is a **temporary placeholder name**. The real name is TBD.
- Avoid hardcoding the name deep in logic or config. UI-facing strings (labels, headings) are fine.
- When a rename is requested, do a full project-wide find-and-replace across all files.

### Adding new editor features
- New sidebar panels go in `src/components/editor/` as a `<FeatureName>Panel.tsx` client component.
- Register the new tab in the `TABS` constant in `VideoEditor.tsx` and add the render block inside the sidebar `<div>`.
- If the feature affects `VideoProject` state, add the field to `src/types/editor.ts` first.
- All panel state changes must go through `update(patch)` to be tracked by undo/redo.

### Adding new API routes
- Create `src/app/api/<route>/route.ts` as a Next.js Route Handler.
- Always return proper HTTP status codes and `{ error: string }` on failure.
- AI routes (Claude, Whisper, Replicate) must handle errors gracefully — the frontend should never break if an AI call fails.

### Styling rules
- Dark-only UI. Always use brand tokens: bg `#0F0F0F`, surface `#1A1A1A`, border `#2A2A2A`, muted text `#6B7280`.
- Primary interactive elements use `#7C3AED` (violet). Use `.klyps-gradient` for CTAs.
- Active/selected states: `bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/40`.
- Use Tailwind utility classes only — no custom CSS unless absolutely necessary.

### What NOT to do
- Do not add server-side rendering to editor components — keep them `"use client"`.
- Do not add new npm packages without flagging it first.
- Do not modify `src/types/editor.ts` types in a breaking way (removing or renaming fields) without explicit instruction.
- Do not touch `src/lib/ffmpeg/exportVideo.ts` filter chain unless the task specifically requires it.
- Do not add `console.log` statements in production code.
