import type { AdvertorialContent } from "@/shared/schemas/advertorial";

/**
 * Renders an approved advertorial as self-contained HTML for a Shopify page
 * body (Module 9: "Liquid-safe content generation").
 *
 * Safety:
 *  - every text value is HTML-escaped (AI output never lands raw in HTML)
 *  - `{{` and `{%` sequences are neutralized so content can never be
 *    interpreted as Liquid if it's later moved into a theme template
 */

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    // Liquid neutralization — after HTML escaping so entities stay intact.
    .replace(/\{\{/g, "&#123;&#123;")
    .replace(/\{%/g, "&#123;%");
}

function paragraphs(body: string): string {
  return body
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p.trim())}</p>`)
    .join("\n");
}

export function renderPageHtml(args: {
  content: AdvertorialContent;
  brandName: string;
}): string {
  const { content, brandName } = args;
  const midIndex = Math.floor(content.sections.length / 2) - 1;
  const firstCta = content.ctaBlocks[0];
  const lastCta = content.ctaBlocks[content.ctaBlocks.length - 1];

  const sections = content.sections
    .map((s, i) => {
      const midCta =
        i === midIndex && firstCta
          ? `<div class="da-cta-band"><a class="da-cta" href="#offer">${esc(firstCta.label)}</a>${
              firstCta.urgencyNote
                ? `<p class="da-cta-note">${esc(firstCta.urgencyNote)}</p>`
                : ""
            }</div>`
          : "";
      return `<section class="da-section">
<h2>${esc(s.heading)}</h2>
${paragraphs(s.body)}
${midCta}
</section>`;
    })
    .join("\n");

  return `<div class="da-advertorial">
<style>
.da-advertorial{max-width:680px;margin:0 auto;padding:24px 16px;font-family:Georgia,'Times New Roman',serif;color:#1c1917;line-height:1.75}
.da-advertorial .da-kicker{display:flex;justify-content:space-between;font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#78716c;border-bottom:1px solid #e4e0da;padding-bottom:12px;margin-bottom:24px}
.da-advertorial h1{font-size:34px;line-height:1.15;margin:0 0 16px}
.da-advertorial .da-hook{font-size:19px;font-style:italic;color:#44403c;margin:0 0 20px}
.da-advertorial h2{font-size:24px;line-height:1.3;margin:36px 0 12px}
.da-advertorial p{font-size:17px;margin:0 0 16px}
.da-advertorial .da-cta-band{background:#16264d;border-radius:12px;text-align:center;padding:26px 20px;margin:28px 0}
.da-advertorial .da-cta{display:inline-block;background:#0891b2;color:#fff;font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:15px;text-decoration:none;padding:13px 30px;border-radius:8px}
.da-advertorial .da-cta-note{color:rgba(255,255,255,.7);font-family:Arial,Helvetica,sans-serif;font-size:12px;margin:10px 0 0}
.da-advertorial .da-final{border:2px solid #16264d;border-radius:12px;text-align:center;padding:30px 20px;margin:40px 0 0}
.da-advertorial .da-final h3{font-size:21px;margin:0 0 16px}
</style>
<div class="da-kicker"><span>${esc(brandName)} Journal</span><span>Advertorial</span></div>
<h1>${esc(content.headlineOptions[0] ?? content.title)}</h1>
<p class="da-hook">${esc(content.hookOptions[0] ?? "")}</p>
${sections}
${
  lastCta
    ? `<div class="da-final" id="offer">
<h3>${esc(content.headlineOptions[1] ?? content.title)}</h3>
<a class="da-cta" href="#">${esc(lastCta.label)}</a>
</div>`
    : ""
}
</div>`;
}
