# Mobile Responsive Audit

Test widths: 375px (phone), 768px (tablet), 1280px (desktop). Desktop layout is
unchanged — all mobile styles live below the `sm`/`lg` breakpoints.

## Global changes (every route benefits)

| Component | Change |
|---|---|
| `src/app/(dashboard)/layout.tsx` | `h-dvh` shell, safe-area bottom padding, tighter mobile page padding |
| `src/components/dashboard/sidebar.tsx` | Desktop sidebar hidden below `lg`; nav extracted to shared `SidebarContent`; exported `BrandWordmark` |
| `src/components/dashboard/mobile-nav.tsx` | New drawer nav (below `lg`): hamburger in topbar, backdrop, Escape/backdrop close, scroll lock, focus management, closes after navigation, ≥44px targets, safe-area padding. **Portaled to `<body>`** because the topbar's `backdrop-blur` creates a containing block that would trap `position: fixed` |
| `src/components/dashboard/topbar.tsx` | `menuSlot` for the hamburger; user name/email collapse into the avatar dropdown below `sm`; safe-area top padding |
| `src/components/ui.tsx` Button | ≥44px (md) / ≥40px (sm) touch height on mobile; exact desktop heights restored at `sm:` |
| `src/components/ui.tsx` Input/Select/Textarea | 16px font on mobile (kills iOS focus-zoom), 44px height; desktop compact sizing at `sm:` |
| `src/components/ui.tsx` Table | horizontal scroll container + `min-w-[640px]` floor below `sm` so columns stay readable |
| `src/app/globals.css` | drawer slide-in keyframes + `prefers-reduced-motion` opt-out |

## Per-route audit

| Route | Problem found | Fix |
|---|---|---|
| `/` (overview) | none — stat grid already `grid-cols-2 lg:grid-cols-5` | — |
| `/drafts` | 6-column table unusable at 375px | Mobile card list (title, version, status, type, brand→node, date) below `sm`; full table at `sm+` |
| `/approvals` | review form (`w-72`) crushed the draft info side-by-side | Stacks below `lg` with divider; decision buttons full-width ≥44px, stacked on phones (`flex-col sm:flex-row`); Approve/revision/Reject visually differentiated (green/neutral/red) |
| `/drafts/[id]` | version badges could overflow the card header | badges wrap (`flex-wrap justify-end`); content grid already stacks (`lg:grid-cols-3`) |
| `/generator` | none — field grids already collapse (`sm:grid-cols-2 lg:grid-cols-4`) and inherit 44px/16px inputs | verified single-column at 375px |
| `/analytics` | wide metric tables | shared Table scroll strategy; funnel/event bars and card grids stack (`lg:grid-cols-3`) |
| `/settings` | — | added Install-app card; forms inherit global field fixes |
| brands/nodes/research/competitors/experiments/claims/compliance/integrations/design-queue/shopify/audit-logs | all layout grids audited — every multi-column grid already declares a 1-column base with `sm:`/`lg:` overrides; tables use the shared Table | verified via class audit (no non-responsive `grid-cols-N`/fixed widths remain) |
| `/login`, `/register`, `/preview/*` | — | already single-column/mobile-first; verified at 375px |

## Table strategies used

1. **Card list** (`/drafts`) — highest-traffic list gets a purpose-built phone layout.
2. **Contained horizontal scroll** (all other tables) — `overflow-x-auto` inside
   the card with a 640px min-width so data-dense tables (analytics, audit logs)
   stay readable without per-page rewrites.

## Mobile navigation approach

Hamburger → left drawer (280px, max 85vw) reusing the exact desktop nav tree
(single source of truth in `SidebarContent`). Role-based visibility is identical
to desktop because it is the same component.

## Remaining limitations

- Tables other than `/drafts` scroll horizontally rather than reflowing into
  cards — acceptable for admin-density data, revisit per-route if usage demands.
- The advertorial generator works on mobile but long generations (~1 min) have
  no progressive status beyond the existing pending state.
- Real-device safe-area behavior (notch) is implemented via `env(safe-area-inset-*)`
  but was verified in an emulated viewport only — see MOBILE_TESTING_CHECKLIST.md.
