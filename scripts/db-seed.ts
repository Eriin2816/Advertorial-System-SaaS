import "./load-env";
import path from "node:path";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import * as schema from "../src/server/db/schema";

const MISSING = "MISSING — requires human input";

async function connect() {
  const url = process.env.DATABASE_URL ?? "";
  if (url.startsWith("postgres://") || url.startsWith("postgresql://")) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const pool = new Pool({ connectionString: url, max: 1 });
    return {
      db: drizzle(pool, { schema }),
      close: () => pool.end(),
    };
  }
  const dir = url.startsWith("pglite://")
    ? url.slice("pglite://".length)
    : ".data/pg";
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const fs = await import("node:fs");
  const abs = path.resolve(process.cwd(), dir);
  fs.mkdirSync(abs, { recursive: true });
  const client = new PGlite(abs);
  return {
    db: drizzle(client, { schema }) as unknown as ReturnType<
      typeof import("drizzle-orm/node-postgres").drizzle<typeof schema>
    >,
    close: () => client.close(),
  };
}

function passwordFor(envVar: string): { password: string; generated: boolean } {
  const fromEnv = process.env[envVar];
  if (fromEnv) return { password: fromEnv, generated: false };
  return {
    password: crypto.randomBytes(9).toString("base64url"),
    generated: true,
  };
}

async function main() {
  const { db, close } = await connect();

  const existing = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.slug, "the-lab"));
  if (existing.length > 0) {
    console.log("✓ seed already applied (org 'the-lab' exists) — skipping");
    await close();
    return;
  }

  const [org] = await db
    .insert(schema.organizations)
    .values({ name: "The Lab", slug: "the-lab" })
    .returning();

  // --- Users -------------------------------------------------------------
  const admin = passwordFor("SEED_ADMIN_PASSWORD");
  const reviewer = passwordFor("SEED_REVIEWER_PASSWORD");

  const [adminUser] = await db
    .insert(schema.users)
    .values({
      email: process.env.SEED_ADMIN_EMAIL ?? "admin@lab.local",
      name: "Platform Admin",
      passwordHash: await bcrypt.hash(admin.password, 12),
    })
    .returning();

  const [brendanUser] = await db
    .insert(schema.users)
    .values({
      email: process.env.SEED_REVIEWER_EMAIL ?? "brendan@lab.local",
      name: "Brendan",
      passwordHash: await bcrypt.hash(reviewer.password, 12),
    })
    .returning();

  await db.insert(schema.memberships).values([
    { orgId: org.id, userId: adminUser.id, role: "super_admin" },
    { orgId: org.id, userId: brendanUser.id, role: "copy_reviewer" },
  ]);

  // --- LifePro brand -------------------------------------------------------
  const [lifepro] = await db
    .insert(schema.brands)
    .values({
      orgId: org.id,
      name: "LifePro",
      slug: "lifepro",
      website: "https://lifeprofitness.com",
      shopifyStoreUrl: MISSING,
      brandVoice: [
        "Energetic but trustworthy home-fitness brand voice.",
        "Speak to everyday people building strength at home — encouraging, plain-spoken, zero gym-bro jargon.",
        "Confident direct-response style: concrete benefits, vivid but honest imagery, short sentences.",
        "Never hype beyond what the product verifiably does. Respect the reader's intelligence.",
      ].join("\n"),
      complianceRules: [
        "No medical, clinical, or disease-treatment claims of any kind.",
        "No weight-loss promises or guarantees; fitness results vary by individual.",
        "No doctor/expert endorsement claims unless a verified endorsement is on file.",
        "All performance claims must map to an approved claim in the claims library.",
        "FTC-safe language: typical-results framing, no fabricated urgency or fake scarcity.",
        "Warranty/guarantee terms must be quoted exactly as published by LifePro.",
      ].join("\n"),
      targetPersonas: [
        {
          name: "Home Fitness Beginner",
          description:
            "30–50, wants to get in shape at home, intimidated by gyms and complex equipment.",
          painPoints: [
            "No space for a rack of weights",
            "Doesn't know which weight to start with",
            "Fear of wasting money on unused equipment",
          ],
        },
        {
          name: "Busy Professional",
          description:
            "28–45, short on time, wants efficient strength workouts between obligations.",
          painPoints: [
            "No time to commute to a gym",
            "Needs fast setup and weight changes",
            "Clutter-averse — equipment must store away cleanly",
          ],
        },
        {
          name: "Active Senior",
          description:
            "55+, focused on maintaining strength, mobility, and independence safely.",
          painPoints: [
            "Worried about joint strain and injury",
            "Needs manageable weight increments",
            "Wants guidance, not just gear",
          ],
        },
      ],
      competitorList: [
        { name: "Bowflex", url: "https://www.bowflex.com", notes: `${MISSING}: confirm current competitor set` },
        { name: "PowerBlock", url: "https://powerblock.com", notes: `${MISSING}: confirm current competitor set` },
        { name: "NordicTrack", url: "https://www.nordictrack.com", notes: `${MISSING}: confirm current competitor set` },
      ],
      createdBy: adminUser.id,
    })
    .returning();

  // --- Dumbbells product node ---------------------------------------------
  const [dumbbells] = await db
    .insert(schema.productNodes)
    .values({
      orgId: org.id,
      brandId: lifepro.id,
      name: "Dumbbells",
      slug: "dumbbells",
      description:
        "LifePro adjustable and fixed dumbbell lines for home strength training.",
      productData: {
        priceRange: `${MISSING}: confirm current pricing`,
        specs: {
          weightRange: `${MISSING}: confirm weight range per SKU`,
          adjustmentMechanism: `${MISSING}: confirm dial/pin mechanism per SKU`,
          warranty: `${MISSING}: confirm published warranty terms`,
        },
        notes:
          "Structural placeholder — populate from Shopify product data in Phase 2 ingestion.",
      },
      personas: [],
      objections: [
        {
          objection: "Adjustable dumbbells feel bulky or awkward compared to fixed ones.",
          response: `${MISSING}: add verified ergonomic/design response`,
        },
        {
          objection: "Cheaper to buy a used set of fixed dumbbells.",
          response:
            "Frame total cost against an equivalent fixed-weight range and the space saved (use approved claims only).",
        },
        {
          objection: "Will I actually use it, or will it gather dust?",
          response:
            "Address habit formation and low-friction home workouts (no outcome guarantees).",
        },
      ],
      proofPoints: [
        { claim: "Customer review themes (durability, ease of use)", source: MISSING, verified: false },
        { claim: "Warranty/guarantee terms", source: MISSING, verified: false },
        { claim: "Sales/units milestones", source: MISSING, verified: false },
      ],
      angles: [
        {
          name: "Replace the rack",
          description:
            "One adjustable pair replaces a full rack of fixed weights — space and money framing.",
        },
        {
          name: "Home gym economics",
          description:
            "Cost of gym membership + commute time vs. one-time equipment investment.",
        },
        {
          name: "Start where you are",
          description:
            "Beginner-friendly: adjustable increments let you progress without re-buying gear.",
        },
      ],
      offers: [
        {
          name: `${MISSING}: confirm current offer`,
          structure: "e.g. bundle / discount / financing — must be confirmed before generation",
          guarantee: `${MISSING}: confirm guarantee terms`,
        },
      ],
      researchNotes:
        "Seed structure only. Populate performance data, winning hooks/CTAs, and competitor advertorials via Phase 2 ingestion. Do not treat placeholders as facts.",
      createdBy: adminUser.id,
    })
    .returning();

  // --- Claims library -------------------------------------------------------
  await db.insert(schema.claims).values([
    {
      orgId: org.id,
      brandId: lifepro.id,
      productNodeId: dumbbells.id,
      type: "approved",
      text: "Adjustable design lets one pair cover multiple fixed-weight dumbbells.",
      category: "general",
      riskLevel: "low",
      substantiation: "Product design specification — verify against current SKU listing before publish.",
      createdBy: adminUser.id,
    },
    {
      orgId: org.id,
      brandId: lifepro.id,
      productNodeId: dumbbells.id,
      type: "approved",
      text: "Compact footprint designed for home use.",
      category: "general",
      riskLevel: "low",
      substantiation: "Product design specification — verify dimensions against current SKU listing.",
      createdBy: adminUser.id,
    },
    {
      orgId: org.id,
      brandId: lifepro.id,
      productNodeId: dumbbells.id,
      type: "approved",
      text: "Quick weight changes between sets.",
      category: "performance",
      riskLevel: "low",
      substantiation: `${MISSING}: confirm adjustment time/mechanism claim wording`,
      createdBy: adminUser.id,
    },
    {
      orgId: org.id,
      brandId: lifepro.id,
      productNodeId: null,
      type: "restricted",
      text: "Guaranteed weight loss / lose X pounds",
      category: "weight_loss",
      riskLevel: "critical",
      notes: "Never permitted. Outcome guarantee + weight-loss claim.",
      createdBy: adminUser.id,
    },
    {
      orgId: org.id,
      brandId: lifepro.id,
      productNodeId: null,
      type: "restricted",
      text: "Clinically proven / scientifically proven results",
      category: "clinical",
      riskLevel: "critical",
      notes: "No clinical substantiation on file.",
      createdBy: adminUser.id,
    },
    {
      orgId: org.id,
      brandId: lifepro.id,
      productNodeId: null,
      type: "restricted",
      text: "Doctors / physical therapists recommend",
      category: "medical",
      riskLevel: "high",
      notes: "No verified endorsement on file.",
      createdBy: adminUser.id,
    },
    {
      orgId: org.id,
      brandId: lifepro.id,
      productNodeId: null,
      type: "restricted",
      text: "Relieves joint pain / treats or cures any condition",
      category: "medical",
      riskLevel: "critical",
      notes: "Disease/treatment claim — never permitted.",
      createdBy: adminUser.id,
    },
  ]);

  // --- Integration placeholders --------------------------------------------
  await db.insert(schema.integrationSettings).values(
    (["slack", "anthropic", "shopify", "figma"] as const).map((provider) => ({
      orgId: org.id,
      provider,
      createdBy: adminUser.id,
    })),
  );

  await db.insert(schema.auditLogs).values({
    orgId: org.id,
    actorType: "system",
    actorLabel: "seed-script",
    action: "system.seeded",
    metadata: { brand: "LifePro", node: "Dumbbells" },
  });

  console.log("✓ seed complete");
  console.log(`  org:      The Lab (${org.slug})`);
  console.log(`  admin:    ${adminUser.email}  password: ${admin.generated ? admin.password + "  (generated — change after first login)" : "(from SEED_ADMIN_PASSWORD)"}`);
  console.log(`  reviewer: ${brendanUser.email}  password: ${reviewer.generated ? reviewer.password + "  (generated — change after first login)" : "(from SEED_REVIEWER_PASSWORD)"}`);
  console.log(`  brand:    LifePro → node: Dumbbells (+ ${7} claims)`);

  await close();
}

main().catch((err) => {
  console.error("seed failed:", err);
  process.exit(1);
});
