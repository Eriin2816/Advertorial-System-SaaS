import type { AdvertorialContent } from "@/shared/schemas/advertorial";

/** Readable markdown preview stored alongside the structured content. */
export function renderMarkdownPreview(content: AdvertorialContent): string {
  const lines: string[] = [];

  lines.push(`# ${content.title}`);
  lines.push("");
  lines.push(`> **Angle:** ${content.mainAngle}  `);
  lines.push(`> **Persona:** ${content.persona}`);
  lines.push("");

  lines.push("## Headline options");
  content.headlineOptions.forEach((h, i) => lines.push(`${i + 1}. ${h}`));
  lines.push("");

  lines.push("## Hook options");
  content.hookOptions.forEach((h, i) => lines.push(`${i + 1}. ${h}`));
  lines.push("");

  lines.push("---");
  for (const section of content.sections) {
    lines.push("");
    lines.push(`## ${section.heading}`);
    lines.push("");
    lines.push(section.body);
    if (section.designNotes) {
      lines.push("");
      lines.push(`*Design: ${section.designNotes}*`);
    }
  }

  lines.push("");
  lines.push("---");
  lines.push("## CTAs");
  for (const cta of content.ctaBlocks) {
    lines.push(`- **${cta.label}** (${cta.placement})${cta.urgencyNote ? ` — ${cta.urgencyNote}` : ""}`);
  }

  if (content.missingData.length > 0) {
    lines.push("");
    lines.push("## ⚠ Missing data (requires human input)");
    content.missingData.forEach((m) => lines.push(`- ${m}`));
  }

  return lines.join("\n");
}
