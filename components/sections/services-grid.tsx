import MotionFlowFeatures from "@/components/ui/cue-motionflow-feature-grid-showcase";
import { services } from "@/lib/site";

const homeServices = services.filter(({ slug }) =>
  slug === "marketing-websites" || slug === "landing-pages" || slug === "ongoing-support",
);

export default function ServicesGrid() {
  return (
    <MotionFlowFeatures items={homeServices.map(({ slug, label, summary, outcomes }) => ({
      slug,
      label,
      summary,
      outcomes,
    }))} />
  );
}
