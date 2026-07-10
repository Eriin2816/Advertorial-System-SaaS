import type { AdvertorialContent } from "@/shared/schemas/advertorial";

/**
 * Shared public advertorial renderer — used by draft previews and experiment
 * variants. Server component; analytics via an inline vanilla-JS snippet
 * (values are server-controlled, JSON-encoded).
 */

export interface PreviewAnalytics {
  trackingKey: string;
  draftId: string;
  brandId: string;
  productNodeId: string;
  variantId?: string;
  /** Fired once per visitor per variant (experiment assignment). */
  assignedOnceEvent?: "variant_assigned";
}

export function buildAnalyticsSnippet(a: PreviewAnalytics): string {
  return `(function(){
var K=${JSON.stringify(a.trackingKey)};
var ids=${JSON.stringify({
    draftId: a.draftId,
    brandId: a.brandId,
    productNodeId: a.productNodeId,
    variantId: a.variantId ?? null,
  })};
var sid=Math.random().toString(36).slice(2);
var vid=localStorage.getItem("da_vid")||Math.random().toString(36).slice(2);
localStorage.setItem("da_vid",vid);
function send(ev,props){try{fetch("/api/analytics/track",{method:"POST",keepalive:true,headers:{"content-type":"application/json","x-tracking-key":K},body:JSON.stringify({event:ev,sessionId:sid,visitorId:vid,url:location.href,referrer:document.referrer||undefined,draftId:ids.draftId,brandId:ids.brandId,productNodeId:ids.productNodeId,variantId:ids.variantId||undefined,properties:props||{}})});}catch(e){}}
${
  a.assignedOnceEvent && a.variantId
    ? `var akey="da_assigned_"+ids.variantId;
if(!localStorage.getItem(akey)){localStorage.setItem(akey,"1");send(${JSON.stringify(a.assignedOnceEvent)});}`
    : ""
}
send("advertorial_view");
var fired={};
window.addEventListener("scroll",function(){
var h=document.documentElement;var d=(h.scrollTop+window.innerHeight)/h.scrollHeight*100;
[[25,"scroll_25"],[50,"scroll_50"],[75,"scroll_75"],[100,"scroll_100"]].forEach(function(m){
if(d>=m[0]&&!fired[m[1]]){fired[m[1]]=true;send(m[1]);}});},{passive:true});
document.querySelectorAll("[data-cta]").forEach(function(el){
el.addEventListener("click",function(){send("cta_click",{label:el.getAttribute("data-cta")});});});
})();`;
}

export function AdvertorialView({
  content,
  brandName,
  bannerText,
  publishedDate,
  analytics,
}: {
  content: AdvertorialContent;
  brandName: string;
  bannerText: string;
  publishedDate: Date;
  analytics: PreviewAnalytics | null;
}) {
  return (
    <div className="min-h-screen bg-[#faf9f7] text-[#1c1917]">
      {/* Honest draft banner — this is a preview, not a published page */}
      <div className="sticky top-0 z-20 bg-[#16264d] px-4 py-2 text-center text-[12px] font-medium tracking-wide text-white">
        {bannerText}
      </div>

      <article className="mx-auto max-w-2xl px-5 pb-24 pt-12">
        <div className="mb-8 flex items-center justify-between border-b border-[#e4e0da] pb-4 text-[12px] uppercase tracking-[0.14em] text-[#78716c]">
          <span>{brandName} Journal</span>
          <span>Advertorial</span>
        </div>

        <h1 className="font-serif text-4xl font-bold leading-[1.15] tracking-tight">
          {content.headlineOptions[0]}
        </h1>
        <p className="mt-5 text-xl italic leading-relaxed text-[#44403c]">
          {content.hookOptions[0]}
        </p>

        <div className="mt-6 flex items-center gap-3 border-y border-[#e4e0da] py-3 text-[13px] text-[#78716c]">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#16264d] font-semibold text-white">
            {brandName.slice(0, 1)}
          </span>
          <span>
            By the {brandName} team ·{" "}
            {publishedDate.toLocaleDateString(undefined, {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>

        {content.sections.map((section, i) => (
          <section key={section.key} className="mt-10">
            <h2 className="font-serif text-2xl font-bold leading-snug">
              {section.heading}
            </h2>
            {section.imagePromptSuggestion && (
              <div className="mt-4 flex aspect-[16/9] items-center justify-center rounded-lg border border-dashed border-[#d6d1c8] bg-[#f1efe9] px-6 text-center">
                <span className="text-[12px] italic text-[#a8a29e]">
                  [ Image placeholder: {section.imagePromptSuggestion} ]
                </span>
              </div>
            )}
            <div className="mt-4 space-y-4 text-[17px] leading-[1.75] text-[#292524]">
              {section.body.split(/\n{2,}/).map((para, j) => (
                <p key={j}>{para}</p>
              ))}
            </div>

            {i === Math.floor(content.sections.length / 2) - 1 &&
              content.ctaBlocks[0] && (
                <div className="mt-8 rounded-xl bg-[#16264d] px-6 py-7 text-center">
                  <button
                    data-cta={content.ctaBlocks[0].label}
                    className="cursor-pointer rounded-lg bg-[#0891b2] px-7 py-3 text-[15px] font-semibold text-white transition-transform hover:scale-[1.02]"
                  >
                    {content.ctaBlocks[0].label}
                  </button>
                  {content.ctaBlocks[0].urgencyNote && (
                    <p className="mt-2.5 text-[12.5px] text-white/70">
                      {content.ctaBlocks[0].urgencyNote}
                    </p>
                  )}
                </div>
              )}
          </section>
        ))}

        {content.ctaBlocks.length > 0 && (
          <div className="mt-12 rounded-xl border-2 border-[#16264d] px-6 py-8 text-center">
            <h3 className="font-serif text-xl font-bold">
              {content.headlineOptions[1] ?? content.title}
            </h3>
            <button
              data-cta={content.ctaBlocks[content.ctaBlocks.length - 1].label}
              className="mt-4 cursor-pointer rounded-lg bg-[#16264d] px-8 py-3.5 text-[15px] font-semibold text-white transition-transform hover:scale-[1.02]"
            >
              {content.ctaBlocks[content.ctaBlocks.length - 1].label}
            </button>
          </div>
        )}

        <footer className="mt-14 border-t border-[#e4e0da] pt-5 text-[12px] leading-relaxed text-[#a8a29e]">
          <p>
            This is an unpublished draft preview generated by DashboardAI for
            internal review. Claims and pricing are pending final verification
            {content.missingData.length > 0
              ? ` (${content.missingData.length} item(s) still require human input)`
              : ""}
            . CTA buttons are inactive placeholders.
          </p>
        </footer>
      </article>

      {analytics && (
        <script
          dangerouslySetInnerHTML={{ __html: buildAnalyticsSnippet(analytics) }}
        />
      )}
    </div>
  );
}
