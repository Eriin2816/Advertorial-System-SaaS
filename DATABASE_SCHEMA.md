# DATABASE_SCHEMA.md — DashboardAI Advertorial Platform

> Human-readable schema reference. The executable source of truth is
> `src/server/db/schema/*.ts` (Drizzle) + generated SQL in `drizzle/`.
> All tables use UUID v4 primary keys, `created_at`/`updated_at` timestamptz.
> Every tenant-owned table carries `org_id` (FK → organizations) — service layer scopes
> every query by it; RLS policies mirror it when hosted on Supabase (§8).

---

## 1. Identity & tenancy

### organizations
| column | type | notes |
| --- | --- | --- |
| id | uuid PK | |
| name | text | |
| slug | text unique | url-safe |
| settings | jsonb | org-level prefs (timezone, defaults) |

### users
| column | type | notes |
| --- | --- | --- |
| id | uuid PK | |
| email | citext/text unique | lowercased |
| name | text | |
| password_hash | text | bcrypt(12); null when OAuth-only later |
| token_version | int default 0 | bump to force JWT refresh on role change |
| last_login_at | timestamptz null | |

### memberships
| column | type | notes |
| --- | --- | --- |
| id | uuid PK | |
| org_id | uuid FK | |
| user_id | uuid FK | |
| role | enum `member_role` | see roles below |
| UNIQUE(org_id, user_id) | | |

`member_role` enum: `super_admin, admin, strategist, copy_reviewer, designer, developer, viewer, client_reviewer`

### invitations
| column | type | notes |
| --- | --- | --- |
| id | uuid PK | |
| org_id | uuid FK | |
| email | text | |
| role | member_role | |
| token_hash | text | sha256 of one-time token; raw token only in invite link |
| status | enum: pending, accepted, revoked, expired | |
| invited_by | uuid FK users | |
| expires_at | timestamptz | default now()+7d |

## 2. Brand domain

### brands
| column | type | notes |
| --- | --- | --- |
| id, org_id | | |
| name | text | e.g. LifePro |
| slug | text | unique per org |
| website | text null | |
| shopify_store_url | text null | |
| brand_voice | text | prose guide injected into prompts |
| compliance_rules | text | prose rules injected into prompts |
| target_personas | jsonb | array of {name, description, painPoints[]} |
| competitor_list | jsonb | array of {name, url, notes} |
| ad_account_refs | jsonb | references only, no credentials |
| analytics_config | jsonb | tracking ids (non-secret) |
| status | enum: active, archived | |
| created_by | uuid FK users | |

Shopify credentials live in `integration_settings` (encrypted), **not** on brands.

### product_nodes
| column | type | notes |
| --- | --- | --- |
| id, org_id, brand_id | | |
| name | text | e.g. Dumbbells |
| slug | text | unique per brand |
| description | text | |
| product_data | jsonb | pricing, specs, inventory refs, images (Shopify metadata in Ph2) |
| personas | jsonb | node-level persona overrides/additions |
| objections | jsonb | array of {objection, response} |
| proof_points | jsonb | array of {claim, source, verified:boolean} |
| angles | jsonb | array of {name, description, performance_note} |
| offers | jsonb | array of {name, structure, guarantee} |
| winning_hooks | jsonb | array (populated by learning loop, Ph2+) |
| winning_ctas | jsonb | array |
| research_notes | text | |
| status | enum: active, archived | |

### claims
| column | type | notes |
| --- | --- | --- |
| id, org_id, brand_id | | |
| product_node_id | uuid FK null | null = brand-wide |
| type | enum: approved, restricted | |
| text | text | the claim itself |
| category | enum: general, health, medical, clinical, financial, weight_loss, legal, performance | |
| risk_level | enum: low, medium, high, critical | health/medical/financial/weight_loss/legal ⇒ ≥ high |
| substantiation | text null | proof/source; required to mark approved |
| notes | text null | |
| status | enum: active, archived | |
| created_by | uuid FK users | |

## 3. Advertorial pipeline

### advertorial_drafts
| column | type | notes |
| --- | --- | --- |
| id, org_id, brand_id, product_node_id | | |
| title | text | |
| status | enum `draft_status` | state machine, see below |
| page_type | enum `page_type` | advertorial, listicle, quiz, bundle, sales, upsell, problem_solution, review_comparison |
| flow_template | text | e.g. hook_retain_sell_demo |
| persona | text | selected persona name |
| angle | text | |
| offer | text null | |
| current_version | int default 1 | |
| created_by | uuid FK users | |

`draft_status` enum: `draft_generated, sent_for_review, approved, rejected,
revision_requested, revised, approved_for_design, sent_to_design, ready_for_shopify,
published, archived`

### draft_versions
| column | type | notes |
| --- | --- | --- |
| id, draft_id (FK), org_id | | |
| version | int | unique per draft |
| content | jsonb | validated `AdvertorialContent` (headlines[], hooks[], sections[], ctas[], claims_used[], proof_used[], design_notes, shopify_notes) |
| markdown_preview | text | rendered readable preview |
| generation_inputs | jsonb | full input snapshot (brand voice, claims injected, persona, tone, length, funnel stage, traffic source, objective) |
| model | text | e.g. claude model id used |
| input_tokens / output_tokens | int null | usage tracking |
| revision_reason | text null | required when version > 1 |
| compliance_flags | jsonb | array of {type, severity, detail, claim_text?} from post-scan |
| created_by | uuid FK users | |

### approvals
| column | type | notes |
| --- | --- | --- |
| id, org_id, draft_id, version_id | | |
| decision | enum: approved, rejected, revision_requested | |
| feedback | text null | required for rejected/revision_requested |
| decided_via | enum: slack, dashboard | |
| decided_by_user_id | uuid FK null | dashboard decisions |
| slack_user_id / slack_user_name | text null | slack decisions |
| slack_channel / slack_message_ts | text null | to update message in place |

## 4. Governance

### audit_logs (append-only; no update/delete paths in code)
| column | type | notes |
| --- | --- | --- |
| id, org_id | | |
| actor_type | enum: user, system, slack | |
| actor_user_id | uuid null | |
| actor_label | text | email / "slack:brendan" / "system" |
| action | text | dot-namespaced: `draft.approved`, `integration.credentials_updated`, `member.role_changed`, … |
| entity_type / entity_id | text / uuid null | |
| metadata | jsonb | before/after diffs for sensitive changes (no secrets) |
| ip_address | text null | |
| created_at | timestamptz | (no updated_at — immutable) |

Logged sensitive actions (spec §Module 13): user invitation, role change, integration
credential change, AI copy approval/rejection, Shopify publish, theme asset update,
experiment launch, analytics key creation, compliance rule change.

### integration_settings
| column | type | notes |
| --- | --- | --- |
| id, org_id | | |
| provider | enum: slack, anthropic, shopify, figma, foreplay, openpanel | |
| config | jsonb | NON-secret config (channel ids, store domain, flags) |
| encrypted_credentials | text null | AES-256-GCM envelope (iv:tag:ciphertext, base64) |
| credentials_hint | text null | e.g. `xoxb-…k3F9` last-4 display |
| status | enum: unconfigured, active, error, disabled | |
| last_verified_at | timestamptz null | |
| UNIQUE(org_id, provider) | | |

## 5. Analytics foundation (Phase 1 schema; ingestion grows in Ph3)

### analytics_events
| column | type | notes |
| --- | --- | --- |
| id, org_id | | |
| brand_id / product_node_id / draft_id | uuid null | attribution |
| event_name | text | typed constants: page_view, advertorial_view, cta_click, scroll_25/50/75/100, checkout_click, add_to_cart, purchase, variant_assigned, approval_submitted, page_published |
| session_id / visitor_id | text | anonymous ids |
| url / referrer | text null | |
| utm | jsonb null | source/medium/campaign/content/term |
| variant_id | uuid null | FK experiments Ph3 |
| properties | jsonb | free-form event payload (validated size-capped) |
| created_at | | indexed (org_id, event_name, created_at) |

### Phase 3 documented, not yet created:
`experiments`, `experiment_variants`, `variant_assignments`, `pages`
(landing page registry), `ingestion_jobs`, `competitor_snapshots`, `training_items`
(Module 5 structured advertorial intelligence — hooks/personas/angles/CTAs/claims/proof
with performance score & version history).

## 6. Relationships (summary)

```
organizations 1─* memberships *─1 users
organizations 1─* brands 1─* product_nodes 1─* advertorial_drafts 1─* draft_versions
brands 1─* claims (optionally scoped to product_node)
advertorial_drafts 1─* approvals (each tied to a draft_version)
organizations 1─* audit_logs / integration_settings / analytics_events / invitations
```

## 7. Indexing baseline

- FKs indexed; `(org_id)` on every tenant table.
- `drafts (org_id, status)`, `draft_versions (draft_id, version) unique`,
  `claims (brand_id, type, status)`, `audit_logs (org_id, created_at desc)`,
  `analytics_events (org_id, event_name, created_at)`.

## 8. Row-Level Security plan (applies when DB = Supabase/Postgres with roles)

- Enable RLS on all tenant tables; policy: `org_id IN (SELECT org_id FROM memberships WHERE user_id = auth.uid())`.
- App connects with a service-role connection in Phase 1 (service layer enforces
  scoping); RLS is enabled as defense-in-depth at Supabase migration time. Documented
  policies live alongside migrations in `drizzle/rls/` (Phase 1 ships the SQL, applied
  when the target supports it).
