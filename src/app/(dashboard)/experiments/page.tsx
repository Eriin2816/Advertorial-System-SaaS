import { ComingSoon } from "@/components/dashboard/coming-soon";

export const metadata = { title: "Experiments" };

export default function ExperimentsPage() {
  return (
    <ComingSoon
      title="Experiments"
      description="A/B variants, traffic assignment, and winning-variant detection."
      phase="Phase 3"
      icon="experiment"
      planned={[
        "Variant creation from approved advertorials",
        "Traffic assignment and variant tracking events",
        "Conversion comparison with manual winner declaration first",
        "Automated winner detection in Phase 4",
      ]}
    />
  );
}
