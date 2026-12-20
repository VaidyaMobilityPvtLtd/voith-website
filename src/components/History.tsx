import InteractiveTimeline from "./InteractiveTimeline";
import type { HistorySection, StoryMilestone } from "@/lib/cms-types";

type Props = { section: HistorySection; items: StoryMilestone[] };

export default function History({ section, items }: Props) {
  if (items.length === 0) return null;
  return <InteractiveTimeline section={section} items={items} />;
}
