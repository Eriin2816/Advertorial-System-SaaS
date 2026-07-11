# AdvertsAI Rebrand, PWA, and Mobile Production Upgrade

## Role

Act as a senior **Claude Code SaaS Platform Architect**, **Full-Stack AI Product Builder**, **AI Automation Engineer**, **DevOps Engineer**, **Security Architect**, **Mobile UX Engineer**, **PWA Specialist**, and **Product Execution Lead**.

You are responsible for inspecting, modifying, testing, debugging, securing, and preparing this existing SaaS platform for production.

The main SaaS platform is already built. **Do not rebuild the application from scratch.**

Your task is to:

1. Rebrand the entire user-facing platform to **AdvertsAI**.
2. Add or complete production-ready PWA support.
3. Build and optimize the full mobile-responsive version.
4. Preserve all current working functionality.
5. Test everything and prepare the updated platform for production deployment.

---

# Project Update

## New Brand Name

The platform must now be branded as:

```text
AdvertsAI
```

The previous project or brand name may appear as:

```text
DashboardAI
DashboardAI Advertorial
DashboardAI Advertorial Platform
AI Advertorial Platform
```

Replace outdated user-facing brand references with:

```text
AdvertsAI
```

Do not blindly rename internal identifiers, database tables, API routes, environment variables, storage buckets, or integration keys if doing so could break the existing platform.

Prioritize safe user-facing rebranding first.

---

# Main Objective

Transform the existing SaaS platform into a professionally branded, mobile-ready, installable web application that clients can:

- Use on desktop
- Use on tablets
- Use comfortably on mobile phones
- Add to their iPhone or Android home screen
- Open in standalone app mode
- Use securely while authenticated
- Navigate without broken layouts or horizontal overflow
- Use for advertorial generation, approval, analytics, and publishing workflows

The final result must feel like a professional SaaS application, not just a desktop website squeezed onto a mobile screen.

---

# Mandatory First Step: Inspect Before Editing

Before making changes:

1. Read the entire existing project structure.
2. Read any available project instructions, including:
   - `CLAUDE.md`
   - `README.md`
   - `MASTER_PROMPT.md`
   - Architecture documents
   - Deployment documents
   - Existing task files
3. Identify:
   - Framework and version
   - Routing structure
   - UI component system
   - Styling system
   - Authentication provider
   - Database provider
   - Deployment provider
   - Current branding
   - Existing PWA configuration
   - Existing responsive behavior
   - Current service worker configuration
   - Current manifest configuration
   - Existing mobile navigation
4. Run the existing application and inspect all major routes.
5. Check whether PWA support already exists.
6. Check whether the current application is already partially mobile responsive.
7. Create a clear implementation plan before editing.

Do not assume the stack.

Use the existing project architecture unless there is a strong technical reason to change it.

Do not replace working systems unnecessarily.

---

# Part 1: Rebrand the Platform to AdvertsAI

Rebrand all appropriate user-facing areas.

## Update User-Facing Branding

Inspect and update:

- Application name
- Dashboard name
- Login page
- Signup page
- Password reset page
- Authentication emails if managed in the repository
- Sidebar logo and text
- Header logo and text
- Browser page titles
- Metadata
- Open Graph metadata
- Social sharing metadata
- Favicon references
- PWA manifest
- Apple touch icon
- Mobile home-screen title
- Loading screens
- Empty states
- Error pages
- Footer
- Help text
- Email templates
- Slack notification branding
- Shopify-related generated content branding where appropriate
- Documentation
- Setup instructions
- Deployment documents
- Environment variable examples only when safe
- Default workspace or organization labels
- Generated report headers
- Exported files where the old brand appears

## New Brand Identity

Use:

```text
Brand Name: AdvertsAI
Short Name: AdvertsAI
Product Category: AI Advertorial and Landing Page Automation Platform
```

Use this default description:

```text
AdvertsAI is an AI-powered platform for advertorial generation, approval workflows, landing page production, analytics, experimentation, and Shopify publishing.
```

## Visual Direction

Preserve the existing design system where possible, but align the product with a premium AI SaaS identity.

Preferred visual direction:

- Professional
- Premium
- Modern
- Clean
- Enterprise-ready
- Light-first interface
- Deep blue
- Graphite
- Cyan accent
- High contrast
- Clear typography
- No excessive gradients
- No neon green
- No toy-like AI styling
- No cluttered layouts

## Logo Handling

Inspect whether an approved logo already exists.

If no final AdvertsAI logo exists:

- Create a clean temporary text-based logo treatment.
- Use “AdvertsAI” as the visible wordmark.
- Create replaceable placeholder PWA icons.
- Clearly document where final production logo assets should be placed.
- Do not create a complicated permanent logo system without approval.

## Safe Rebranding Rules

Do not rename internal identifiers unless necessary.

Examples of items that should normally remain unchanged unless required:

- Database table names
- Database column names
- API route paths
- Webhook paths
- Supabase project identifiers
- Storage bucket names
- Vercel project identifiers
- Shopify app credentials
- Slack app credentials
- Environment variable names
- Migration history
- Existing production IDs

If an internal rename is truly required:

1. Explain why.
2. Create a migration plan.
3. Preserve backward compatibility.
4. Add rollback instructions.
5. Do not perform destructive changes without approval.

---

# Part 2: Add or Complete PWA Support

First determine whether the current project already has PWA support.

If PWA support is missing, incomplete, outdated, or unsafe, implement or fix it using the correct approach for the existing framework.

The goal is to allow clients to add AdvertsAI to their phone home screen.

## Required PWA Configuration

Add or verify:

- Web app manifest
- Correct manifest route
- App name
- Short app name
- Description
- Start URL
- Scope
- Display mode
- Theme color
- Background color
- Orientation behavior if appropriate
- App icons
- Maskable icons
- Apple touch icon
- Favicon
- iOS web app meta tags
- Android installation support
- Standalone display behavior
- Offline-safe fallback behavior
- Service worker only if appropriate
- Installability requirements
- HTTPS compatibility
- Production asset paths

Use:

```text
App Name: AdvertsAI
Short Name: AdvertsAI
Description: AI-powered advertorial, landing page, approval, analytics, experimentation, and Shopify publishing platform.
Display Mode: standalone
Theme Color: deep blue matching the existing design system
Background Color: white or a very light neutral
Start URL: the safest authenticated or public entry route for the existing application
```

Do not guess the exact hexadecimal colors if the application already has design tokens. Reuse the existing production design tokens.

## Required PWA Icons

Add or verify:

- 192x192 icon
- 512x512 icon
- Maskable 192x192 icon
- Maskable 512x512 icon
- Apple touch icon
- Favicon
- Browser icon variants currently required by the stack

Icons should:

- Use the AdvertsAI identity
- Be readable at small sizes
- Have safe spacing
- Work on dark and light backgrounds
- Avoid important content near maskable edges
- Be easy to replace with final brand assets later

If final logo assets are not available, create clean temporary placeholders and document replacement steps.

## PWA Installation Experience

Make installation work where supported on:

- iPhone Safari
- Android Chrome
- Desktop Chrome
- Edge
- Other supported Chromium browsers

Add an optional install experience only if it can be implemented professionally.

Possible behavior:

- Show an “Install AdvertsAI” action inside account settings or the user menu.
- Show a lightweight install banner only after the user has interacted with the app.
- Do not repeatedly interrupt users.
- Do not show unsupported installation instructions automatically.
- Detect platform behavior where practical.
- Provide clear iPhone instructions because iOS uses “Add to Home Screen” from the Safari share menu.

Do not create a fake native application download button.

## Service Worker and Caching Security

Security is critical.

Do not cache private authenticated application data in a way that could expose it to another user or after logout.

### Safe Caching Rules

Static assets may use safe caching:

- Fonts
- Public icons
- Public logo assets
- Public CSS
- Public JavaScript bundles
- Public images
- Non-sensitive static pages

Authenticated content must use:

- Network-first
- No-store
- No-cache
- Or another verified safe strategy

Do not persistently cache:

- User profile data
- Organization data
- Brand data
- Product node data
- Advertorial drafts
- Approval data
- Compliance data
- Audit logs
- Analytics containing client data
- Shopify data
- Integration credentials
- API responses containing private information
- Access tokens
- Session tokens
- Slack payloads
- Webhook payloads

### Logout Safety

After logout:

- Private data must not remain viewable from cached pages.
- Back navigation must not expose sensitive content.
- Service worker caches must not expose authenticated responses.
- Session state must be revalidated.

### Offline Behavior

Do not promise full offline editing unless it is deliberately designed and secured.

Preferred first version:

- App shell may load.
- Public/static assets may load.
- A safe offline screen may appear.
- Private actions should require a network connection.
- The UI should explain when the device is offline.
- Do not queue sensitive publish or approval actions silently.

---

# Part 3: Build the Mobile Version

The current platform must be audited and improved for mobile use.

Do not only add CSS breakpoints.

Design the mobile experience intentionally.

## Required Test Widths

Test at minimum:

```text
320px
360px
375px
390px
393px
412px
430px
768px
820px
1024px
Desktop
```

Also test:

- Portrait orientation
- Landscape orientation where practical
- iPhone safe-area behavior
- Devices with notches and home indicators
- Browser mode
- Installed PWA standalone mode

## Global Mobile Requirements

The application must have:

- No unintended horizontal page overflow
- No clipped text
- No overlapping UI
- No hidden primary actions
- No unreadable tables
- No tiny tap targets
- No broken dialogs
- No menus extending outside the viewport
- No fixed elements blocking content
- No keyboard covering required fields or action buttons
- No desktop-only hover dependency
- Proper safe-area padding
- Proper scrolling
- Clear loading states
- Clear error states
- Clear offline state where applicable

Use touch targets of approximately 44x44 pixels or larger for important interactive elements.

---

# Part 4: Mobile Navigation

Inspect the existing navigation before changing it.

Build the most appropriate mobile navigation pattern for the current dashboard.

Possible structure:

- Desktop: persistent sidebar
- Tablet: collapsible sidebar
- Mobile: drawer, compact menu, or carefully selected bottom navigation

Do not place all dashboard sections in a crowded bottom navigation.

The main mobile navigation must provide access to:

- Overview
- Brands
- Product Nodes
- Advertorial Generator
- Drafts
- Approvals
- Design Queue
- Shopify Publishing
- Analytics
- Experiments
- Research Library
- Competitors
- Claims Library
- Compliance
- Settings
- Integrations
- Audit Logs

Recommended mobile approach:

- Primary top bar
- Hamburger menu or navigation drawer
- Visible current page title
- Optional quick-access actions for the most frequently used modules
- Account/workspace switcher
- Logout
- Install AdvertsAI action where supported

Ensure:

- Drawer closes after navigation.
- Focus is trapped correctly when open.
- Escape closes the menu where appropriate.
- Screen readers receive correct labels.
- Background scrolling is controlled.
- The menu is keyboard accessible.
- The workspace context remains clear.

---

# Part 5: Mobile Dashboard

Make the overview dashboard useful on mobile.

Improve:

- Metric cards
- Charts
- Recent activity
- Pending approvals
- Draft counts
- Performance summaries
- Alerts
- Integration status
- Quick actions

Mobile behavior:

- Cards stack cleanly.
- Important metrics appear first.
- Secondary details may collapse.
- Charts remain readable.
- Labels do not overlap.
- Tooltips work with touch.
- Long legends do not break layout.
- Empty states remain understandable.

Avoid shrinking desktop charts until they become unreadable.

---

# Part 6: Mobile Tables and Data Lists

Audit all tables.

Important table areas include:

- Brands
- Product nodes
- Drafts
- Approvals
- Design queue
- Shopify publishing
- Analytics
- Experiments
- Competitors
- Claims
- Compliance
- Users
- Integrations
- Audit logs

Use the best mobile pattern per table:

1. Convert rows to mobile cards.
2. Show only priority columns.
3. Provide expandable row details.
4. Use controlled horizontal scrolling only when necessary.
5. Provide a clear actions menu.
6. Keep filtering and search accessible.
7. Preserve sorting where useful.

Do not hide critical status information.

Each mobile list item should clearly show:

- Name/title
- Status
- Owner or brand where relevant
- Date
- Primary metric
- Primary action
- Additional actions menu

---

# Part 7: Mobile Forms

Audit all forms.

Important forms include:

- Login
- Signup
- Password reset
- Brand creation/editing
- Product node creation/editing
- Claims management
- Advertorial generation
- Draft editing
- Approval feedback
- Shopify settings
- Slack settings
- Figma settings
- Analytics settings
- User settings
- Team management
- Integration configuration

Mobile form requirements:

- Single-column layout when appropriate
- Full-width fields
- Clear labels
- Visible required indicators
- Large touch targets
- Correct mobile keyboard types
- Appropriate autocomplete attributes
- Visible validation messages
- No clipped dropdowns
- No off-screen date pickers
- No modals wider than the viewport
- Clear cancel/save actions
- Unsaved change protection
- Loading state on submission
- Duplicate-submit protection

Use appropriate input modes:

- Email keyboard for email
- URL keyboard for URLs
- Numeric keyboard for numbers
- Telephone keyboard for phone numbers
- Decimal keyboard for currency or percentages where appropriate

---

# Part 8: Mobile Advertorial Generator

The Advertorial Generator is a primary product feature and must be deliberately optimized for mobile.

Build or improve:

- Step-based workflow
- Collapsible input groups
- Brand selector
- Product node selector
- Persona selector
- Angle selector
- Offer input
- Claims selection
- Restricted claims warnings
- Page type selector
- Traffic source selector
- Tone and length controls
- Generation button
- Generation progress state
- Error and retry states
- Draft preview
- Save action
- Send for approval action

On mobile:

- Avoid showing an overly long desktop form all at once.
- Use logical sections or steps.
- Preserve entered data between steps.
- Provide a clear progress indicator.
- Keep important actions reachable.
- Use sticky actions only when they do not hide content.
- Make generated copy readable.
- Allow section-level review.
- Keep compliance warnings visible.
- Support copying text cleanly.
- Support switching between formatted preview and structured output if both exist.

Do not expose raw JSON as the primary mobile experience.

---

# Part 9: Mobile Draft Review and Editing

Users must be able to review and manage drafts on mobile.

Required:

- Readable typography
- Proper paragraph width
- Section headings
- Claims display
- Proof source display
- Compliance warning display
- Version status
- Draft status
- Version history access
- Edit action
- Save action
- Send for approval
- Duplicate/version action if already supported

Avoid using a tiny desktop editor inside the mobile screen.

If the current rich-text editor is not mobile friendly:

- Configure it for mobile.
- Simplify the toolbar.
- Make the content area full width.
- Keep save status visible.
- Prevent the keyboard from hiding actions.

---

# Part 10: Mobile Approval Experience

Reviewers must be able to complete the approval workflow from a phone.

Required actions:

- Review draft
- View brand and product
- View persona and angle
- View claims used
- View compliance warnings
- Approve
- Reject
- Request revision
- Add feedback
- Review version history
- See approval status

Approval buttons must be:

- Clearly differentiated
- Large enough for touch
- Protected against accidental duplicate submission
- Confirmed when the action has major consequences

For rejection or revision requests:

- Require feedback if the workflow expects it.
- Show a clear feedback field.
- Preserve typed feedback if submission fails.

No approved content should be automatically published unless the existing authorized workflow explicitly allows it.

---

# Part 11: Mobile Analytics and Experiments

Optimize analytics for mobile.

Required:

- KPI summaries
- Date-range controls
- Brand filters
- Product filters
- Funnel metrics
- Conversion metrics
- Experiment status
- Variant performance
- Winning variant indicators
- Traffic and event summaries

Mobile behavior:

- Priority metrics first
- Simplified chart controls
- Touch-friendly tooltips
- Scrollable data only where necessary
- No unreadable dense charts
- Expandable detail sections
- Clear empty/loading/error states

Do not display every desktop metric at once on mobile.

---

# Part 12: Mobile Modals, Drawers, and Overlays

Audit every modal and overlay.

Requirements:

- Fit inside the viewport
- Use full-screen or bottom-sheet behavior when appropriate
- Handle mobile keyboard correctly
- Allow scrolling inside long content
- Keep header and primary actions visible
- Have clear close controls
- Use proper focus management
- Respect safe-area insets
- Avoid nested modals where possible

---

# Part 13: Accessibility

Maintain or improve accessibility.

Required:

- Semantic HTML
- Proper labels
- Accessible form errors
- Visible focus states
- Keyboard navigation
- Screen-reader labels
- Appropriate ARIA only where necessary
- Sufficient contrast
- Reduced-motion support where appropriate
- Logical heading hierarchy
- Accessible navigation drawer
- Accessible install action
- Accessible tables or mobile card alternatives

Do not sacrifice accessibility for visual styling.

---

# Part 14: Performance

The mobile and PWA implementation must not make the application unnecessarily heavy.

Audit:

- Bundle size
- Initial page load
- Image sizes
- Icon sizes
- Font loading
- Chart libraries
- Unused JavaScript
- Route loading
- API request duplication
- Excessive client-side rendering
- Service worker updates
- Cache size

Optimize:

- Code splitting
- Lazy loading
- Image optimization
- Route-level loading states
- Skeleton states
- Efficient data fetching
- Reduced unnecessary re-renders
- Proper caching without exposing private data

Do not remove functionality only to improve a performance score.

---

# Part 15: Security Requirements

Do not weaken the existing Tier 3 security.

Preserve and verify:

- Authentication
- Organization isolation
- Multi-tenant security
- Role-based access control
- Row-level security where used
- API authorization
- Server-side permission checks
- Secure session handling
- Input validation
- Output validation
- Rate limiting
- CSRF protections where appropriate
- XSS protections
- SQL injection protections
- Secure webhooks
- Slack signature verification
- Shopify webhook verification
- Audit logging
- Secret management
- Environment variable protection
- Dependency scanning
- Error logging
- Secure file handling

## PWA-Specific Security

Verify that:

- Service workers do not cache private API responses.
- Tokens are not embedded in cached assets.
- Private pages are not accessible after logout.
- Cached public assets do not contain secrets.
- Installability does not bypass authentication.
- Deep links still enforce authorization.
- Offline mode cannot submit false successful actions.
- Background sync is not used for sensitive actions unless explicitly secured.
- Notifications are not enabled without a clear permission flow.

## Mobile-Specific Security

Verify that:

- Sensitive values are not exposed in URLs.
- Tokens are not displayed in error messages.
- Password managers work correctly.
- Copy/paste behavior does not expose hidden secrets.
- Integration secrets are masked.
- Secret fields are never returned unnecessarily to the client.
- Mobile screenshots are not assumed to be secure storage.

---

# Part 16: Preserve Existing Functionality

Do not break existing working features.

Regression-test:

- Authentication
- User roles
- Organization switching
- Brand management
- Product node management
- Claims management
- Advertorial generation
- Draft saving
- Version history
- Slack approval
- Approval feedback
- Design queue
- Shopify integration
- Analytics
- Experiments
- Audit logs
- Settings
- Integrations
- Admin features

Desktop behavior must remain professional after mobile changes.

Do not solve mobile problems by degrading desktop usability.

---

# Part 17: Documentation Deliverables

Create or update the following documents:

```text
REBRAND_ADVERTSAI.md
PWA_IMPLEMENTATION.md
MOBILE_RESPONSIVE_AUDIT.md
MOBILE_TESTING_CHECKLIST.md
SECURITY_REVIEW_PWA_MOBILE.md
DEPLOYMENT_NOTES.md
CHANGELOG.md
```

## REBRAND_ADVERTSAI.md

Document:

- Old user-facing brand references found
- New references applied
- Logo/icon asset locations
- Metadata changes
- Items intentionally not renamed
- Remaining brand assets requiring approval

## PWA_IMPLEMENTATION.md

Document:

- PWA architecture
- Manifest location
- Service worker location
- Caching strategy
- Security restrictions
- Icon locations
- Installation instructions
- Update behavior
- Offline behavior
- Browser limitations

## MOBILE_RESPONSIVE_AUDIT.md

Document:

- Routes audited
- Problems found
- Components changed
- Table strategies used
- Mobile navigation approach
- Remaining limitations

## MOBILE_TESTING_CHECKLIST.md

Include testing instructions for:

- iPhone Safari
- Installed iPhone PWA
- Android Chrome
- Installed Android PWA
- Tablet
- Desktop
- Authentication
- Logout
- Navigation
- Forms
- Generator
- Approvals
- Analytics
- Offline behavior

## SECURITY_REVIEW_PWA_MOBILE.md

Document:

- Cache security
- Auth behavior
- Service worker risks
- Token storage
- Logout behavior
- Offline behavior
- Deep-link authorization
- Findings and fixes

## DEPLOYMENT_NOTES.md

Document:

- Required environment variables
- Build commands
- Migration requirements
- Asset requirements
- Deployment steps
- Post-deployment tests
- Rollback steps
- Cache/service worker update considerations

---

# Part 18: Required Testing

Run all available project checks.

At minimum:

- Install dependencies
- Type check
- Lint
- Production build
- Existing tests
- New relevant tests
- Route smoke testing
- Responsive viewport testing
- Manifest validation
- PWA installability review
- Service worker review
- Authentication testing
- Logout cache testing
- Mobile navigation testing
- Form testing
- Advertorial generator testing
- Approval workflow testing
- Desktop regression testing

Use browser automation if the existing project supports it.

Use screenshots or visual verification where practical.

Do not claim a feature works unless it was actually tested or clearly mark it as requiring manual testing.

---

# Part 19: Manual Device Testing Instructions

Provide clear final instructions for testing on real devices.

## iPhone

Include:

1. Open the production or staging URL in Safari.
2. Log in.
3. Test the main dashboard.
4. Tap the Safari Share button.
5. Select “Add to Home Screen.”
6. Confirm the AdvertsAI name and icon.
7. Open AdvertsAI from the home screen.
8. Confirm standalone display.
9. Test login/session behavior.
10. Test generator and approval flow.
11. Log out.
12. Confirm private data cannot be reopened from cache.

## Android

Include:

1. Open the production or staging URL in Chrome.
2. Log in.
3. Test the dashboard.
4. Use “Install app” or “Add to Home screen.”
5. Confirm the AdvertsAI icon and name.
6. Open from the home screen.
7. Confirm standalone display.
8. Test navigation, forms, generator, and approvals.
9. Log out.
10. Confirm private data is not available offline.

---

# Part 20: Implementation Process

Follow this execution order.

## Step 1: Inspection

- Read repository instructions.
- Inspect architecture.
- Run current project.
- Identify current branding.
- Identify current PWA implementation.
- Audit mobile behavior.
- Identify security concerns.
- Document findings.

## Step 2: Plan

Before editing, provide:

- Existing stack summary
- Current PWA status
- Current responsive status
- Rebranding plan
- PWA implementation plan
- Mobile implementation plan
- Security plan
- Files expected to change
- Risks
- Test plan

Then proceed with implementation unless an action would be destructive or requires credentials that are unavailable.

## Step 3: Rebrand

- Update user-facing branding to AdvertsAI.
- Update metadata.
- Update manifest.
- Update icons/placeholders.
- Update documentation.
- Preserve safe internal identifiers.

## Step 4: PWA

- Add or repair manifest.
- Add or repair icons.
- Add safe PWA metadata.
- Add or repair service worker if appropriate.
- Implement safe caching.
- Add install experience if appropriate.
- Test installability.

## Step 5: Mobile UI

- Fix global layout.
- Build mobile navigation.
- Fix dashboard cards.
- Fix tables.
- Fix forms.
- Fix generator.
- Fix approvals.
- Fix analytics.
- Fix modals.
- Test all major routes.

## Step 6: Security Review

- Review caching.
- Review auth.
- Review logout behavior.
- Review deep links.
- Review token handling.
- Review API authorization.
- Review client/server boundaries.

## Step 7: Quality Checks

- Type check
- Lint
- Test
- Build
- Manual route review
- Mobile viewport review
- Desktop regression review

## Step 8: Documentation

Create all required documentation and deployment notes.

---

# Approval and External Action Rules

You may inspect and modify the repository.

Do not perform destructive or external production actions without approval.

You must ask for approval before:

- Deploying to production
- Changing production environment variables
- Rotating credentials
- Changing live Shopify themes
- Publishing Shopify pages
- Sending Slack messages to real users
- Changing live database security policies
- Running destructive database migrations
- Deleting production data
- Changing DNS
- Changing domains
- Creating paid external resources

You may prepare all code, migrations, documentation, and deployment commands before approval.

---

# Definition of Done

This task is complete only when all applicable requirements below are satisfied:

```text
The existing project was inspected before changes.

The user-facing platform is rebranded to AdvertsAI.

Old user-facing DashboardAI references are removed or documented.

The AdvertsAI metadata, favicon, PWA name, and icons are configured.

The platform can be added to supported phone home screens.

The installed PWA opens in standalone mode where supported.

Private authenticated data is not cached insecurely.

Logout prevents access to private cached content.

The application works at major mobile widths.

There is no unintended horizontal overflow.

Mobile navigation works correctly.

Dashboard cards are readable on mobile.

Tables have a deliberate mobile strategy.

Forms work correctly with mobile keyboards.

The Advertorial Generator works on mobile.

Draft review works on mobile.

Approval, rejection, revision, and feedback work on mobile.

Analytics and experiment views are usable on mobile.

Modals and drawers fit mobile screens.

Accessibility has not been degraded.

Desktop behavior remains working.

Authentication and RBAC remain enforced.

Type checking passes.

Linting passes.

Production build passes.

Existing tests pass or failures are clearly documented.

PWA and mobile documentation is complete.

Deployment and rollback notes are ready.

No production deployment or destructive external action was performed without approval.
```

---

# Final Reporting Format

When finished, provide a final report containing:

## 1. Inspection Summary

- Framework
- Current architecture
- Existing PWA status
- Existing mobile status
- Main problems found

## 2. Rebranding Completed

- Files changed
- User-facing names updated
- Metadata updated
- Icons updated
- Items intentionally left unchanged

## 3. PWA Completed

- Manifest
- Icons
- Service worker
- Caching strategy
- Install experience
- Offline behavior
- Security protections

## 4. Mobile Improvements Completed

- Navigation
- Dashboard
- Tables
- Forms
- Generator
- Draft review
- Approvals
- Analytics
- Modals

## 5. Testing Results

- Type check
- Lint
- Build
- Tests
- Responsive tests
- PWA validation
- Security tests
- Desktop regression tests

## 6. Remaining Manual Actions

List only actions that genuinely require:

- Credentials
- Final logo assets
- Production access
- Real-device testing
- Deployment approval
- Third-party configuration

## 7. Production Deployment Plan

Provide:

- Exact deployment steps
- Environment variable checks
- Database checks
- Cache/service worker precautions
- Post-deployment validation
- Rollback steps

---

# Start Instruction

Begin now by inspecting the existing repository.

Do not rebuild the application.

First provide the inspection summary and implementation plan, then execute the rebranding, PWA, mobile, security, testing, and documentation work.

The final product name is:

# AdvertsAI
