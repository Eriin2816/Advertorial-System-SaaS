# AdvertsAI 14-Day Trial System Master Prompt

## Role

Act as a senior **Claude Code SaaS Platform Architect, Full-Stack AI Product Builder, AI Automation Engineer, DevOps Engineer, Security Architect, and Product Execution Lead**.

The AdvertsAI platform is already built and the Anthropic, Slack, Shopify, and Figma integrations are already implemented.

**Do not rebuild the platform.  
Do not rebuild, replace, or redesign the existing integrations.  
Do not add subscription billing or in-app payment processing.**

Your only primary task is to inspect the existing project and add a secure, production-ready **14-day free trial system**, including trial notifications, super-admin controls, access enforcement, testing, and documentation.

The one-time payment will be handled **outside AdvertsAI**.

After payment is confirmed externally, an authorized `super_admin` must be able to manually convert the client organization from trial access to full access.

---

# 1. Commercial Access Model

Use this access model:

```text
14-day free trial
→ payment handled outside AdvertsAI
→ super_admin manually activates full access
```

Do not implement:

- Stripe
- PayPal
- In-app checkout
- Monthly subscriptions
- Annual subscriptions
- Recurring billing
- Recurring invoices
- Subscription plans
- Subscription upgrades or downgrades
- Payment webhooks
- Credit-card storage
- Billing portals

The current scope is only:

1. Trial creation
2. Trial countdown
3. Trial notifications
4. Trial expiration enforcement
5. Super-admin trial management
6. Manual full-access activation after external payment
7. Regression testing of all existing features

---

# 2. Existing Integrations

The following integrations already exist:

- Anthropic
- Slack
- Shopify
- Figma

Do not rebuild them.

Do not replace their current architecture unless an existing bug directly prevents the trial system from working.

Your responsibilities for integrations are limited to:

- Verify they still work during an active trial
- Verify they are correctly restricted after trial expiration where required
- Verify they work again after full access is manually activated
- Preserve existing credentials, OAuth flows, permissions, webhooks, and integration settings
- Add trial access checks at the correct server-side execution points
- Run regression tests
- Document any existing integration issue discovered during testing

Do not change production integration credentials or provider configuration without approval.

---


---

# 3. Trial Scope

Each new client organization should receive a 14-day free trial.

The trial should be organization-based, not only user-based.

All users inside the same organization should use the same organization trial.

The trial duration is:

```text
14 calendar days
```

Use server timestamps and a consistent timezone strategy.

Prefer UTC for storage and backend calculations.

Do not trust client-side dates or countdowns for access decisions.

---

# 4. Trial Start

Determine the safest trial start event based on the current application flow.

Preferred order:

1. Organization/workspace creation
2. Completion of organization onboarding
3. First successful organization activation

Choose one event and document it clearly.

Do not start a new trial every time a user logs in.

Store or derive fields similar to:

- `trial_started_at`
- `trial_ends_at`
- `trial_status`
- `trial_used`
- `trial_extended_at`
- `trial_extended_by_user_id`
- `trial_extension_reason`
- `full_access_activated_at`
- `full_access_activated_by_user_id`
- `access_status`
- `suspended_at`
- `suspended_by_user_id`
- `suspension_reason`
- `created_at`
- `updated_at`

Reuse existing tables if appropriate.

Do not create unnecessary duplicate tables.

---

# 5. Trial and Access States

Support clear organization access states such as:

```text
TRIAL_ACTIVE
TRIAL_EXPIRING
TRIAL_EXPIRED
FULL_ACCESS
SUSPENDED
```

If the existing project already uses a different validated state model, adapt to it instead of duplicating concepts.

Define one server-side source of truth for organization access.

Do not calculate access independently in many UI components.

---

# 6. Trial Access Behavior

## During Active Trial

All existing AdvertsAI features should work properly during the active trial, subject only to existing role permissions and current product safeguards.

This includes the existing:

- Anthropic features
- Slack features
- Shopify features
- Figma features
- Dashboard
- Brand management
- Product nodes
- Advertorial generation
- Drafts
- Approvals
- Design workflow
- Publishing workflow
- Analytics
- Experiments
- Settings
- Team features
- PWA and mobile experience

Do not create fake or partially disabled trial features unless explicitly configured.

The objective is to let prospective clients properly test the complete platform.

## When Trial Is Expiring

The platform should remain fully functional until the actual trial end timestamp.

Show clear notices without blocking normal use.

## After Trial Expiration

Preserve all client data.

Do not delete:

- Organizations
- Users
- Brands
- Product nodes
- Drafts
- Generated advertorials
- Approvals
- Analytics
- Integrations
- Integration credentials
- Settings
- Audit logs

After expiration:

- Block new AI generations
- Block new publishing actions
- Block new experiment launches
- Block new automated workflows
- Block other high-value write or execution actions
- Allow login
- Allow safe read-only access where practical
- Allow access to account/profile
- Allow viewing trial status
- Allow viewing contact or purchase instructions
- Allow a super admin to activate full access

Do not break normal logout, authentication, or account recovery.

## After Full Access Activation

All existing features should immediately work again according to role permissions.

The user should not need to reconnect existing integrations.

Do not delete or reset trial data during activation.

---

# 7. Centralized Access Enforcement

Create or improve a centralized server-side access service.

Use functions or equivalents such as:

```text
getOrganizationAccessStatus()
isTrialActive()
isTrialExpiring()
isTrialExpired()
hasFullAccess()
requireActiveOrganizationAccess()
canPerformRestrictedAction()
getTrialDaysRemaining()
```

Backend enforcement is authoritative.

Frontend checks are only for UX.

Apply access checks at the correct execution points, including:

- Anthropic generation requests
- Slack approval or automation actions
- Shopify import/publish actions
- Figma export/design actions
- Experiment creation
- Workflow execution
- Other high-value write operations

Do not rely only on disabled buttons.

Prevent direct API access after trial expiration.

---

# 8. Super Admin Role

Verify whether `super_admin` already exists.

If it exists:

- Reuse it
- Do not create a duplicate platform-admin role
- Verify its permissions are server-side
- Add trial-management permissions to it

If it does not exist:

- Add a true platform-level `super_admin`
- Keep it separate from organization owner/admin roles
- Do not let normal organization admins assign themselves as `super_admin`
- Protect role assignment server-side
- Audit all role changes

The `super_admin` must be able to:

- View all organizations
- View trial status
- View trial start and end timestamps
- View days remaining
- Filter active, expiring, expired, and full-access organizations
- Extend a trial
- Set a custom trial end date when authorized
- Activate full access after external payment
- Suspend organization access
- Restore organization access
- View safe internal notes
- Add an external payment/invoice reference
- Add a reason for trial extension or access change
- View trial-related audit logs

The `super_admin` should not be blocked by client trial restrictions when using the platform administration area.

Do not expose super-admin controls to normal organization users.

---

# 9. Manual Full-Access Activation

Because payment occurs outside the app, create a safe manual activation flow.

Suggested flow:

```text
Client requests full access
→ payment is completed outside AdvertsAI
→ super_admin verifies payment
→ super_admin activates full access
→ client organization regains/keeps all features
```

The activation form may include:

- Organization
- Current trial status
- Client name
- External payment/invoice reference
- Internal note
- Confirmation checkbox
- Activate Full Access button

Requirements:

- Server-side `super_admin` authorization
- Confirmation before activation
- Idempotent activation
- Audit log
- Activation timestamp
- Activating admin ID
- Immediate access refresh
- Clear success/failure state

Do not store card details or sensitive payment data.

Do not add payment processing.

---

# 10. Trial Notifications

Add reliable notifications when the trial is approaching its end.

Required notification milestones:

```text
7 days remaining
3 days remaining
1 day remaining
Trial expired
Full access activated
```

Also add a trial-start confirmation if appropriate.

## In-App Notifications

At minimum, implement in-app notifications.

Possible surfaces:

- Dashboard banner
- Header notice
- Notification center
- Account/settings trial card
- Expired-trial screen

The banner should show:

- Trial status
- Days remaining
- Exact expiration date
- Request Full Access or Contact Sales action
- Dismiss behavior only if appropriate

Do not allow dismissal to permanently hide critical 1-day or expired notices.

## Email Notifications

If the project already has a working email provider and notification architecture:

- Add email templates and scheduled delivery
- Reuse the existing provider
- Do not add a new provider unnecessarily
- Do not send real production emails during development
- Use test mode or mocks

If no email system exists:

- Implement in-app notifications now
- Prepare an email-notification interface and documentation
- Clearly mark email sending as deferred
- Do not expand scope into building a full email platform

## Slack Notifications

Do not automatically send trial notices to client Slack workspaces unless this is explicitly approved.

Existing Slack integration should remain focused on its current purpose.

## Notification Idempotency

Do not send duplicate milestone notifications.

Track notification events such as:

- `TRIAL_STARTED`
- `TRIAL_7_DAYS_REMAINING`
- `TRIAL_3_DAYS_REMAINING`
- `TRIAL_1_DAY_REMAINING`
- `TRIAL_EXPIRED`
- `FULL_ACCESS_ACTIVATED`

Store:

- Organization ID
- Notification type
- Channel
- Scheduled date
- Sent date
- Status
- Failure reason
- Idempotency key

---

# 11. Notification Scheduler

Use the existing background-job or scheduled-task architecture if available.

If the app is deployed on Vercel, inspect whether the project already uses:

- Vercel Cron
- Supabase scheduled functions
- Database cron
- Queue workers
- Another scheduler

Do not add multiple competing schedulers.

The notification process should:

1. Run at least daily
2. Find organizations reaching notification milestones
3. Create/send the correct notification
4. Prevent duplicates
5. Record success or failure
6. Retry safe failures
7. Log errors without leaking private data

Use UTC-safe date calculations.

Do not rely on the user opening the app for trial expiration enforcement.

---

# 12. Request Full Access UX

Add or verify a clear action for trial customers:

```text
Request Full Access
```

Possible behavior:

- Show contact instructions
- Open a request form
- Send an internal request to super admins
- Create an admin notification
- Display the external sales contact process

Do not collect payment inside the app.

A request may capture:

- Organization
- Requesting user
- Contact email
- Optional note
- Requested date
- Status

Possible statuses:

- `REQUESTED`
- `CONTACTED`
- `PAYMENT_PENDING`
- `COMPLETED`
- `DECLINED`

Keep this lightweight.

Do not turn it into a billing system.

---

# 13. Trial UI

Add clear trial status UI.

## Active Trial

Example:

```text
Free Trial: 9 days remaining
Ends July 26, 2026
```

## Expiring Trial

Use a more prominent warning for 3 days and 1 day remaining.

## Expired Trial

Show:

- Trial expired
- Expiration date
- Data remains preserved
- Request Full Access
- Contact instructions
- Read-only access explanation

## Full Access

Show:

```text
Full Access
```

Do not display subscription language.

Do not display monthly pricing.

---

# 14. Roles and Permissions

Preserve existing roles.

Typical behavior:

## `super_admin`

- Platform-wide trial management
- Full-access activation
- Trial extension
- Suspension/restoration
- View all trial records
- View trial audit logs

## Organization Owner/Admin

- View organization trial status
- View expiration date
- Request full access
- Continue using all features during active trial
- Cannot extend its own trial
- Cannot activate its own full access
- Cannot assign `super_admin`

## Other Organization Roles

- Use features according to existing permissions
- View trial notices where appropriate
- Cannot manage trial dates or access status

Enforce all permissions server-side.

---

# 15. Audit Logging

Audit:

- Trial created
- Trial started
- Trial notification created
- Trial notification sent
- Trial notification failed
- Trial extended
- Trial expired
- Full-access request created
- Full access activated
- Organization suspended
- Organization restored
- Trial/access status manually changed
- `super_admin` role changed

Audit records may include:

- Organization ID
- Acting user ID
- Event
- Timestamp
- Safe before/after state
- Reason
- Safe external reference

Never log:

- API keys
- OAuth tokens
- Integration secrets
- Sensitive payment information

---

# 16. Database and Migration Requirements

Inspect the schema first.

Prefer extending the existing organization/access model.

Possible entities:

```text
organization_trials
organization_access
trial_notifications
full_access_requests
access_events
```

Do not create all of these if the current schema can support the requirements cleanly.

Requirements:

- Organization foreign keys
- Unique trial per organization
- Indexes for trial status and end date
- Idempotency for notifications
- Validated states
- Created/updated timestamps
- Safe migration
- Safe rollback
- No destructive production migration without approval

Do not add subscription or billing tables.

---

# 17. Security Requirements

Preserve existing Tier 3 security.

Verify:

- Authentication
- Multi-tenant isolation
- RBAC
- Server-side authorization
- Row-level security where applicable
- Secure cookies
- CSRF protection where applicable
- Input validation
- SQL injection protection
- XSS protection
- Rate limiting
- Audit logging
- Secure error handling
- Safe scheduled-job authentication
- No exposure of integration secrets

Trial rules must not create a security bypass.

The following must not be possible:

- Changing trial dates from the browser
- Calling restricted APIs after expiration
- Assigning `super_admin` from a normal account
- Activating full access without `super_admin`
- Accessing another organization’s trial data
- Triggering duplicate notification sends
- Bypassing trial status using client-side state
- Reusing an expired trial by repeatedly recreating records

---

# 18. Existing Feature Regression Testing

Because the integrations and platform already work, run regression tests.

Test during an active trial:

- Login
- Dashboard
- Anthropic generation
- Slack workflows
- Shopify connection and allowed actions
- Figma connection and allowed actions
- Brand management
- Product nodes
- Drafts
- Approvals
- Analytics
- Experiments
- PWA
- Mobile views
- Team permissions

Test after trial expiration:

- Login still works
- Data remains visible where allowed
- Restricted actions are blocked server-side
- Integrations remain stored
- Credentials are not removed
- Clear trial-expired messaging appears
- Request Full Access works

Test after super-admin activation:

- Restricted features work again
- Integrations do not require reconnection
- Existing client data remains intact
- Trial banners disappear or change to Full Access
- Access change is audit logged

---

# 19. Testing Requirements

Run all available checks:

- Type check
- Lint
- Production build
- Unit tests
- Integration tests
- Migration tests
- Trial start tests
- Trial countdown tests
- Trial expiration tests
- Timezone boundary tests
- 7-day notification tests
- 3-day notification tests
- 1-day notification tests
- Expiration notification tests
- Notification idempotency tests
- Notification retry tests
- Super-admin authorization tests
- Normal-admin denial tests
- Full-access activation tests
- Trial extension tests
- Suspension/restoration tests
- Multi-tenant isolation tests
- Restricted API tests
- Existing integration regression tests
- Desktop tests
- Mobile tests
- PWA tests

Do not claim that a provider integration was tested live unless valid test credentials were available.

Clearly list manual tests still required.

---

# 20. Documentation Deliverables

Create or update:

```text
TRIAL_SYSTEM.md
SUPER_ADMIN_TRIAL_GUIDE.md
TRIAL_NOTIFICATION_SYSTEM.md
TRIAL_ACCESS_RULES.md
TRIAL_TESTING_CHECKLIST.md
TRIAL_SECURITY_REVIEW.md
DEPLOYMENT_NOTES.md
CHANGELOG.md
```

## `TRIAL_SYSTEM.md`

Document:

- Trial start event
- Trial duration
- Trial states
- Access behavior
- Expiration behavior
- Full-access activation
- Data preservation

## `SUPER_ADMIN_TRIAL_GUIDE.md`

Document:

- Viewing trials
- Filtering trial states
- Extending trials
- Activating full access
- Suspending/restoring access
- Adding safe payment references
- Audit-log review

## `TRIAL_NOTIFICATION_SYSTEM.md`

Document:

- Notification milestones
- Scheduler
- In-app notifications
- Email behavior if available
- Idempotency
- Retry logic
- Testing

## `TRIAL_ACCESS_RULES.md`

Document:

- Features available during trial
- Features blocked after expiration
- Read-only behavior
- Full-access restoration
- Server-side enforcement points

## `TRIAL_SECURITY_REVIEW.md`

Document:

- Authorization
- Multi-tenant isolation
- Super-admin protection
- API enforcement
- Scheduler security
- Notification security
- Findings and fixes

## `DEPLOYMENT_NOTES.md`

Document:

- Database migration order
- Scheduler/cron setup
- Environment variables if any
- Staging validation
- Production validation
- Rollback steps
- Manual actions

Do not include real secrets.

---

# 21. External Action Rules

You may:

- Inspect and modify code
- Add safe migrations
- Add tests
- Add documentation
- Prepare cron/scheduler configuration
- Prepare deployment commands

Ask for approval before:

- Production deployment
- Production migrations
- Changing production roles
- Activating full access for a real client
- Extending a real client trial
- Suspending a real client
- Sending production emails
- Changing production scheduler configuration
- Changing production environment variables
- Modifying live integration credentials
- Connecting or disconnecting live integrations

---

# 22. Implementation Order

## Phase 1: Inspect

- Architecture
- Roles
- Existing access logic
- Existing trial fields
- Notifications
- Scheduler
- Existing integrations
- Security

## Phase 2: Trial Data Model

- Trial fields/tables
- Access states
- Migration
- Seed/default behavior where appropriate

## Phase 3: Access Service

- Central status resolver
- Server-side restrictions
- UI status
- API enforcement

## Phase 4: Super Admin

- Trial management page
- Extension
- Full-access activation
- Suspension/restoration
- Audit logs

## Phase 5: Notifications

- Milestones
- In-app notifications
- Scheduler
- Email integration only if already supported
- Idempotency and retries

## Phase 6: Trial UX

- Banner
- Expiring notices
- Expired screen
- Request Full Access
- Full Access state

## Phase 7: Regression Tests

- Active trial
- Expired trial
- Full access
- Anthropic
- Slack
- Shopify
- Figma
- All major platform features

## Phase 8: Documentation

- Trial
- Super admin
- Notifications
- Security
- Deployment
- Testing

---

# 23. Definition of Done

This task is complete only when:

```text
The existing repository was inspected before changes.

The existing Anthropic, Slack, Shopify, and Figma integrations were preserved.

A new client organization receives a backend-enforced 14-day trial.

The trial is organization-based.

The trial start and expiration timestamps are stored safely.

All existing features work during the active trial according to current role permissions.

Trial notices appear at 7 days, 3 days, and 1 day remaining.

A trial-expired notification is created.

Notifications are idempotent and do not duplicate.

The trial expires even if the user does not open the app.

Expired organizations retain their data.

Restricted actions are blocked server-side after expiration.

Login and safe read-only access remain available where appropriate.

A real platform-level super_admin can manage trials.

Normal organization admins cannot grant themselves super_admin.

A super_admin can extend a trial.

A super_admin can activate full access after external payment.

A super_admin can suspend and restore access.

Full-access activation restores features without reconnecting integrations.

Trial and access actions are audit logged.

No payment processing or subscription billing was added.

No customer integration was unnecessarily rebuilt.

Multi-tenant isolation is verified.

Type check passes.

Lint passes.

Production build passes.

Tests pass or failures are documented.

Trial, notification, security, super-admin, and deployment documentation is complete.

No live or destructive external action was performed without approval.
```

---

# 24. Final Report Format

When finished, provide:

## 1. Existing Architecture

- Framework
- Authentication
- Database
- Organization model
- Roles
- Existing notification system
- Existing scheduler
- Existing trial/access logic

## 2. Trial System Added

- Start event
- Duration
- States
- Backend enforcement
- Expiration behavior
- Data preservation

## 3. Super Admin Controls

- Trial management
- Extension
- Full-access activation
- Suspension/restoration
- Audit logs

## 4. Notifications

- Milestones
- In-app behavior
- Email behavior
- Scheduler
- Idempotency
- Retry behavior

## 5. Existing Feature Regression Results

- Anthropic
- Slack
- Shopify
- Figma
- Other major platform modules
- Desktop
- Mobile
- PWA

## 6. Database Changes

- Tables
- Columns
- Indexes
- Migrations
- Security policies

## 7. Security Review

- Access enforcement
- Super-admin protection
- Multi-tenant isolation
- Scheduler security
- Notification security

## 8. Test Results

- Type check
- Lint
- Build
- Unit tests
- Integration tests
- Manual tests required

## 9. Deployment Plan

- Migration order
- Scheduler setup
- Staging validation
- Production validation
- Rollback

---

# Start Instruction

Begin by inspecting the existing AdvertsAI repository.

Do not rebuild the application.

Do not rebuild the existing Anthropic, Slack, Shopify, or Figma integrations.

Do not add subscription billing or in-app payment processing.

First provide:

1. Current architecture summary
2. Existing role and `super_admin` status
3. Existing trial/access logic
4. Existing notification system
5. Existing scheduler/background-job system
6. Existing integration status
7. Required database changes
8. Security risks
9. Files expected to change
10. Step-by-step implementation plan
11. Testing plan

Then continue implementing:

- Organization-based 14-day trial
- 7-day, 3-day, 1-day, and expired notifications
- Backend access enforcement
- Super-admin trial controls
- Manual full-access activation after external payment
- Trial-expiration UX
- Request Full Access flow
- Audit logging
- Regression testing
- Security review
- Documentation

The final product name is:

# AdvertsAI
