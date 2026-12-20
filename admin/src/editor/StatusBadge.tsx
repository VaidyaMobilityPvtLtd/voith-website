import { Badge, Tooltip } from "@mantine/core";
import type { EntryStatus } from "../api/types";

const META: Record<EntryStatus, { label: string; color: string; tip: string }> = {
  draft: { label: "Not published", color: "gray", tip: "Not on the website yet." },
  changed: { label: "Unpublished changes", color: "yellow", tip: "The website shows an older version. Publish to update it." },
  published: { label: "Published", color: "green", tip: "The website shows this version." },
};

export function StatusBadge({ status, dirty = false, size = "sm" }: { status: EntryStatus; dirty?: boolean; size?: "xs" | "sm" | "md" | "lg" }) {
  const s = dirty && status === "published" ? "changed" : status;
  const m = META[s];
  return (
    <Tooltip label={m.tip}>
      <Badge color={m.color} variant="light" size={size} radius="sm">
        {m.label}
      </Badge>
    </Tooltip>
  );
}
