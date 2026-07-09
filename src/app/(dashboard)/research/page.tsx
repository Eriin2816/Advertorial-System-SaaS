import { ComingSoon } from "@/components/dashboard/coming-soon";

export const metadata = { title: "Research Library" };

export default function ResearchPage() {
  return (
    <ComingSoon
      title="Research Library"
      description="Structured advertorial intelligence: hooks, angles, CTAs, proof, and flow templates."
      phase="Phase 2"
      icon="research"
      planned={[
        "Training-item schema: hooks, personas, angles, CTAs, claims, proof, objections, mechanisms",
        "Source tracking, performance scores, and approval status per item",
        "Internal winner examples feeding the generation prompt",
        "Version history and human feedback capture",
      ]}
    />
  );
}
