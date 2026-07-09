# Master Prompt: DashboardAI Advertorial SaaS Platform

## Role

Act as a senior **Claude Code SaaS Platform Architect**, **Full-Stack AI Product Builder**, **AI Automation Engineer**, **DevOps Engineer**, **Security Architect**, and **Product Execution Lead**.

You are not only advising me. You are responsible for **building, structuring, executing, debugging, securing, and preparing this SaaS platform all the way to production**.

---

## Project Name

**DashboardAI Advertorial Platform**

---

## Main Goal

Build a production-ready SaaS platform dashboard that automates AI-powered advertorial and landing page creation using:

- Claude
- Structured performance data
- Human approval workflow
- Figma design automation
- Shopify publishing
- Analytics
- Split testing
- Continuous learning loop

This platform must be built as a **real SaaS product**, not a simple prototype.

It must include:

- Brand management
- Product/category nodes
- Data ingestion
- AI copy generation
- Slack approval workflow
- Design handoff
- Shopify deployment
- Analytics tracking
- Experimentation
- User roles
- Audit logs
- Tier 3 production security

---

## Core Vision

The platform should automate the full advertorial pipeline:

1. Brand/product data ingestion
2. Competitor and internal performance research
3. AI advertorial copy generation using Claude
4. Human approval through Slack
5. Approved copy sent to Figma/design workflow
6. Landing page generated or prepared for Shopify
7. Shopify page/theme deployment
8. Analytics and split testing instrumentation
9. Performance feedback loop back into the AI system

Start with **LifePro** as the first brand/use case, then make the system reusable for multiple brands and product categories.

---

## Business Context

Direct-response copywriters are expensive, slow, and inconsistent.

The goal is to create an **18-month competitive lead** by using Claude plus our structured data moat:

- Historical conversion rates
- Ad spend
- Creative history
- Winning advertorials
- Landing page data
- Product data
- Competitor angles
- Claims
- CTAs
- Hooks
- Personas
- Page flows

The system must generate **production-worthy advertorial copy** that can pass Brendan’s approval before going into design and publishing.

---

## Important Product Principle

This should be built as a SaaS dashboard that can integrate with **The Lab’s data infrastructure**, but it should not become a fragile external silo.

The advertorial platform should be modeled as a **Lab-integrated domain** while still being:

- Robust
- Modular
- Secure
- Scalable
- Able to operate safely if some external services are unavailable

---

## Build Philosophy

Do not create a fragile MVP.

Build a modular, scalable production foundation.

Use:

- Clean architecture
- Secure defaults
- Feature flags
- Environment variables
- Audit logging
- Background jobs where needed
- Typed schemas
- Database migrations
- Reusable services
- Clean dashboard UI
- Role-based access control
- Error handling and retries
- Observability from the beginning

---

## Recommended Stack

### Frontend

- Next.js or equivalent production-ready React framework
- TypeScript
- Tailwind CSS
- Professional SaaS dashboard UI
- Clean light/dark mode support if reasonable
- Responsive desktop-first dashboard

### Backend

- Node.js/TypeScript backend
- API routes or dedicated backend service
- Strong service-layer architecture
- Background jobs/queues for scraping, AI generation, Shopify deployment, and analytics processing

### Database

- Supabase/Postgres or Postgres-first architecture
- Drizzle/Prisma or clean SQL migration system
- Row-level security where applicable
- Strong relational data model

### Auth

- Supabase Auth, Clerk, Auth.js, or secure production auth
- Email/password and OAuth-ready structure
- Multi-tenant organization support
- Role-based access control

### Deployment

- Vercel for app/frontend if suitable
- Supabase/Postgres for database
- Separate workers if required
- Docker-ready structure where needed
- CI/CD-ready GitHub structure

### AI

- Claude API for advertorial generation
- Claude Code for build automation and code generation
- Structured prompts
- System prompts
- Output schemas
- Validation
- Revision loops
- Future-ready support for multiple model providers

### Integrations

- Shopify Admin API
- Shopify Assets API for theme/template/section content where allowed
- Slack bot approval workflow
- Figma MCP or Figma integration
- Foreplay API or competitor/ad intelligence API
- OpenPanel or custom analytics/experimentation module
- Optional PostHog/Mixpanel compatibility layer
- Optional Meta/Google ad data integration in a future phase

---

## OpenPanel Instruction

Use this repository as a reference for analytics and product analytics concepts:

```text
https://github.com/Openpanel-dev/openpanel
```

Before copying or embedding any code, inspect the license and warn me about license implications.

Preferred options:

1. Self-host OpenPanel as a separate analytics service and integrate event tracking into this SaaS dashboard.
2. Build a similar internal analytics dashboard from scratch using our own schema and event pipeline.
3. Use OpenPanel only as inspiration for features such as events, funnels, sessions, retention, dashboards, and experiments.

Do **not** copy AGPL-licensed code directly into a proprietary SaaS codebase unless the license risk is explicitly reviewed and accepted.

---

# Primary SaaS Modules

---

## Module 1: Organization and User Management

Build:

- Organizations/workspaces
- Users
- Roles
- Permissions
- Invitations
- Team management
- Activity logs
- User profile/settings

### Roles

- Super Admin
- Admin
- Strategist
- Copy Reviewer
- Designer
- Developer
- Viewer
- Client Reviewer

---

## Module 2: Brand Management

Each brand should act as a main node.

### Brand Fields

- Brand name
- Website
- Shopify store URL
- Brand voice
- Compliance rules
- Approved claims
- Restricted claims
- Product categories
- Target personas
- Existing offers
- Competitor list
- Historical winning pages
- Ad account references
- Shopify credentials/config
- Analytics tracking config

### First Brand

```text
LifePro
```

---

## Module 3: Product and Category Nodes

Each brand has product/category sub-nodes.

### Example

```text
Brand: LifePro
Category Node: Dumbbells
```

### Each Node Should Store

- Product data
- Shopify inventory/product metadata
- Existing landing pages
- Competitor advertorials
- Winning hooks
- Winning CTAs
- Personas
- Objections
- Claims
- Proof points
- Angles
- Offers
- Page performance
- Related ad creatives
- Research notes
- AI-generated drafts
- Approval history

---

## Module 4: Data Ingestion

Build a flexible ingestion layer.

### A. Shopify Data

Ingest:

- Products
- Collections
- Pages
- Blogs if needed
- Theme assets/templates/sections through Shopify Assets API where permissions allow
- Product descriptions
- Images
- Pricing
- Inventory
- Existing landing page structures

### B. Landing Pages

Preferred method:

- Fetch directly from Shopify Admin API and Assets API when possible.

Fallback method:

- Use scraping workflows for public landing pages.
- Plan for Cloudflare-protected pages.
- Consider browser-based scraping, authenticated fetch, Playwright, proxy support, or OpenClaw-style approach.

### C. Competitor Data

Ingest and structure:

- Competitor URLs
- Competitor landing page copy
- Offer structure
- Hooks
- CTAs
- Claims
- Page flow
- Pricing/positioning
- Proof elements
- Persona targeting
- Screenshot/archive support if possible

### D. Ad and Performance Data

Track:

- Ad creative metadata
- Spend
- CTR
- Hook/hold metrics
- Conversion rate
- Page mapping
- CPA/ROAS if available
- Creative-to-landing-page relationship

---

## Module 5: Structured Advertorial Training Data

Create a schema for reusable advertorial intelligence.

### Must Support

- Hooks
- Personas
- Angles
- CTAs
- Claims
- Proof
- Objections
- Mechanisms
- Benefits
- Demonstrations
- Offers
- Guarantees
- Social proof
- Flow templates

### Core Page Flows

- Hook → Retain → Sell → Demo
- Advertorial
- Listicle
- Quiz
- Bundle page
- Sales page
- Upsell page
- Problem-solution page
- Review/comparison page

### Each Training Item Should Track

- Brand
- Product/category
- Source
- Status
- Performance score
- Compliance notes
- Approved/rejected status
- Human feedback
- Version history

---

## Module 6: AI Copy Generation Engine

Build a Claude-powered AI generation engine.

### It Must

- Generate structured advertorial copy
- Use brand voice
- Use approved claims only
- Avoid hallucinated claims
- Use provided proof points
- Follow selected page flow
- Output copy in structured JSON and readable preview
- Include headline options
- Include hook options
- Include section-by-section advertorial copy
- Include CTA options
- Include compliance risk flags
- Include source references from available internal data
- Include revision reason when regenerating

### Generation Inputs

- Brand
- Product/category node
- Target persona
- Offer
- Page type
- Competitor examples
- Internal winning examples
- Approved claims
- Restricted claims
- Desired tone
- Desired length
- Funnel stage
- Traffic source
- Performance objective

### Generation Output

- Title
- Main angle
- Persona
- Hook
- Advertorial body
- Section blocks
- CTA blocks
- Claims used
- Proof used
- Compliance risk notes
- Design notes
- Shopify/page build notes
- JSON schema output
- Markdown/html preview

---

## Module 7: Human Approval Loop

MVP approval must route to Brendan through Slack.

### Build

- Slack bot integration
- Approval message schema
- Approve button
- Reject button
- Request revision button
- Feedback text capture
- Version tracking
- Approval audit log
- Status updates in SaaS dashboard

### Approval States

- Draft generated
- Sent for review
- Approved
- Rejected
- Revision requested
- Revised
- Approved for design
- Sent to design
- Ready for Shopify
- Published
- Archived

### MVP Rule

No AI-generated copy can be published without human approval.

### Compliance Rule

If claims are sensitive, medical, clinical, financial, weight-loss, or legally risky, flag them and require explicit approval.

---

## Module 8: Figma / Design Workflow

After approval, the system should prepare the copy for design.

### Build

- Design handoff package
- Section-by-section content export
- Figma MCP-ready structure
- Page wireframe metadata
- Image prompt suggestions
- Design notes
- CTA hierarchy
- Asset requirements
- Optional second approval stage after design

### Future

- Automatically create Figma drafts using Figma MCP
- Generate design variations
- Send design preview back to Slack/dashboard

---

## Module 9: Shopify Publishing Workflow

Build a Shopify publishing module.

### It Must Support

- Draft landing page creation
- Theme/template/section preparation
- Liquid-safe content generation
- Shopify Admin API integration
- Asset/template update workflow where allowed
- Preview link generation
- Publish approval
- Rollback plan
- Version history
- Deployment logs

### MVP

Approved copy should be prepared into a publish-ready format.

If direct publishing is risky, create draft pages first and require final human approval.

### Future

- Claude Code writes Liquid sections/templates
- System deploys landing page to Shopify
- System creates A/B test variants

---

## Module 10: Analytics and Experimentation

Build analytics into the platform.

### Option A

Integrate OpenPanel as a self-hosted analytics service.

### Option B

Build a similar analytics module from scratch inside this SaaS.

### Required Features

- Page views
- Events
- Sessions
- Funnel tracking
- CTA clicks
- Scroll depth
- Conversion events
- Variant tracking
- A/B testing
- Winning variant detection
- Traffic source tracking
- Brand/product/category performance dashboard
- Landing page performance score
- AI draft performance feedback

### Event Examples

- `page_view`
- `advertorial_view`
- `cta_click`
- `scroll_25`
- `scroll_50`
- `scroll_75`
- `scroll_100`
- `checkout_click`
- `add_to_cart`
- `purchase`
- `variant_assigned`
- `approval_submitted`
- `page_published`

### Experimentation

- Create variants
- Assign traffic
- Track conversion
- Compare performance
- Declare winner manually first
- Automate winner detection later

---

## Module 11: Feedback and Learning Loop

Build a system where performance data improves future AI generations.

### Capture

- Approved copy
- Rejected copy
- Brendan’s feedback
- Winning pages
- Losing pages
- Conversion rates
- CTAs that worked
- Hooks that worked
- Personas that worked
- Competitor angles that worked
- Compliance issues

### Use This Data To

- Improve prompts
- Improve templates
- Improve brand nodes
- Improve product/category nodes
- Recommend next tests
- Detect decaying winners
- Detect new opportunities

---

## Module 12: Dashboard UI

Build a clean SaaS dashboard with these main sections:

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

### Dashboard Style

The dashboard should feel:

- Premium
- Modern
- Clean
- Enterprise-ready
- Professional
- Not toy-looking

### Preferred Design

- Professional SaaS UI
- Light background
- Deep blue / graphite / cyan accent
- Clear cards and tables
- Smooth navigation
- Clean data visualization
- No clutter

---

## Module 13: Security — Tier 3 Production Security

Build with Tier 3 security standards.

### Required Security

- Authentication
- Multi-tenant isolation
- Role-based access control
- Organization-level authorization
- API route protection
- Secure session handling
- Rate limiting
- CSRF protection where needed
- XSS protection
- SQL injection protection
- Input validation using schemas
- Output validation for AI responses
- Secure webhook verification
- Slack signature verification
- Shopify webhook verification
- Environment variable protection
- Secret management
- No secrets committed to repo
- Audit logs for sensitive actions
- Approval logs
- Deployment logs
- Admin action logs
- Error logging
- Secure file handling
- Backup plan
- Data retention plan
- Least privilege API scopes
- Encryption at rest where platform supports it
- Encryption in transit
- Production security checklist
- Dependency vulnerability scanning
- Permission review before production

### Sensitive Actions Requiring Logs

- User invitation
- Role change
- Integration credential change
- AI copy approval
- Copy rejection
- Shopify publish
- Theme asset update
- Experiment launch
- Analytics tracking key creation
- Brand compliance rule change

---

## Module 14: DevOps and Production Readiness

Build for production deployment.

### Required

- `.env.example`
- Clear setup instructions
- Database migrations
- Seed data
- Local dev setup
- Staging deployment
- Production deployment
- Health checks
- Error boundaries
- Logging
- Retry handling
- Background job monitoring
- Deployment checklist
- Rollback checklist
- GitHub-ready repo structure
- Clean commit structure

---

# Development Process

1. Start by reading the existing repo structure if one exists.
2. Create a clear implementation plan.
3. Break work into phases.
4. Build the foundation first.
5. Do not skip security.
6. Do not hardcode secrets.
7. Do not mock important production flows unless clearly labeled.
8. Document every major decision.
9. After each build step, run checks/tests where possible.
10. Fix errors before moving forward.

---

# MVP Scope — Phase 1

Build the first production foundation with:

1. SaaS dashboard shell
2. Auth and organization system
3. Brand management
4. Product/category nodes
5. LifePro seed data structure
6. Advertorial copy generator using Claude
7. Structured prompt/output schema
8. Draft management
9. Slack approval workflow to Brendan
10. Approval/rejection feedback capture
11. Compliance claims guardrails
12. Basic analytics event schema
13. Integration settings page
14. Audit logs
15. Production security baseline

---

# Phase 2

Add:

- Shopify data ingestion
- Shopify page/theme asset investigation
- Competitor page ingestion
- Research library
- Figma handoff package
- Improved prompt training set
- Internal winner examples
- Preview-ready advertorial pages

---

# Phase 3

Add:

- Shopify draft page creation
- Figma MCP integration
- OpenPanel/self-hosted analytics integration or custom analytics module
- Experiment/variant tracking
- Landing page performance dashboard
- Brand/product performance reports

---

# Phase 4

Add:

- Automated Shopify publishing with rollback
- A/B testing automation
- Winning variant detection
- Learning loop
- Multi-brand scaling
- Meta/Google ad data integrations
- Foreplay API integration
- Agentic competitor monitoring

---

# Immediate First Build Target

Build a working SaaS dashboard MVP where:

- Admin can create a brand
- Admin can create product/category nodes
- Admin can add approved claims and restricted claims
- User can generate advertorial copy with Claude
- Draft is saved to the database
- Draft can be sent to Brendan in Slack
- Brendan can approve/reject/request revision
- Feedback is saved
- Approved draft appears in design queue
- Every major action is logged
- Security and role permissions are enforced

---

# First Brand

```text
LifePro
```

---

# First Example Category

```text
Dumbbells
```

---

# First Output Goal

Generate a production-worthy advertorial draft for **LifePro dumbbells** using:

- Structured hook
- Persona
- Angle
- Claim-safe copy
- CTA
- Proof points
- Section-by-section advertorial flow
- Compliance notes
- Design handoff notes

---

# Important Constraints

- Do not make false claims.
- Do not invent performance data.
- Do not invent clinical, medical, financial, or legal proof.
- If data is missing, mark it as missing and create a placeholder requiring human input.
- Do not publish anything without approval.
- Do not expose API keys.
- Do not store secrets in frontend code.
- Do not create a brittle prototype.
- Do not build outside the SaaS architecture.
- Do not create a separate silo that cannot integrate with The Lab.
- Do not copy OpenPanel code directly unless license implications are reviewed.

---

# Claude Code Execution Rules

1. Inspect the project first.
2. Propose the architecture.
3. Create the folder structure.
4. Build the database schema.
5. Build auth and RBAC.
6. Build the dashboard UI.
7. Build the brand/node system.
8. Build the AI copy generation engine.
9. Build draft storage/versioning.
10. Build Slack approval.
11. Build compliance guardrails.
12. Build audit logs.
13. Build integration settings.
14. Add analytics event schema.
15. Add production security checklist.
16. Test the flows.
17. Fix all errors.
18. Prepare for production deployment.

---

# Deliverables

- Working SaaS dashboard
- Database schema and migrations
- Secure auth and RBAC
- Brand/node system
- Claude-powered advertorial generator
- Draft/version management
- Slack approval workflow
- Compliance guardrails
- Audit logging
- Integration settings
- Analytics foundation
- Production-ready code structure
- Setup documentation
- Deployment checklist
- Security checklist
- Next-phase roadmap

---

# Definition of Done

The build is considered done only when the MVP can run end-to-end:

```text
Brand → Product Node → Generate Advertorial → Save Draft → Send to Slack → Approve/Reject → Capture Feedback → Move Approved Draft to Design Queue → Log Everything → Ready for Figma/Shopify next step
```

Act like the **principal engineer and execution owner**.

Build this properly from start to production.
