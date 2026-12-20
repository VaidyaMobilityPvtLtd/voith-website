import { Badge, Button, Drawer, Group, Loader, Stack, Text, Timeline } from "@mantine/core";
import { modals } from "@mantine/modals";
import { IconHistory } from "@tabler/icons-react";
import { useState } from "react";
import { fetchRevision, useRevisions } from "../api/hooks";
import type { ContentType, Field, Json } from "../api/types";
import { sameContent } from "../lib/data";
import { formatDate, timeAgo } from "../lib/format";

/** Labels of the fields that differ between two versions (top level, and inside groups). */
function changedFields(fields: Field[], a: Json, b: Json, prefix = ""): string[] {
  const out: string[] = [];
  for (const f of fields) {
    const av = a?.[f.name];
    const bv = b?.[f.name];
    if (sameContent({ v: av }, { v: bv })) continue;
    if (f.type === "group") {
      const inner = changedFields(f.fields, (av ?? {}) as Json, (bv ?? {}) as Json, `${prefix}${f.label} › `);
      out.push(...(inner.length ? inner : [`${prefix}${f.label}`]));
    } else out.push(`${prefix}${f.label}`);
  }
  return out;
}

export function HistoryDrawer({
  opened,
  onClose,
  entryId,
  type,
  current,
  onRestore,
}: {
  opened: boolean;
  onClose: () => void;
  entryId: string;
  type: ContentType;
  current: Json;
  onRestore: (revId: string) => Promise<void>;
}) {
  const { data, isLoading } = useRevisions(entryId, opened);
  const [diffs, setDiffs] = useState<Record<string, string[] | "loading">>({});

  async function showChanges(revId: string) {
    setDiffs((d) => ({ ...d, [revId]: "loading" }));
    const rev = await fetchRevision(entryId, revId);
    setDiffs((d) => ({ ...d, [revId]: changedFields(type.fields, rev.data, current) }));
  }

  function confirmRestore(revId: string, when: string) {
    modals.openConfirmModal({
      title: "Restore this version?",
      children: (
        <Text size="sm">
          The version published {when} becomes your draft. The website doesn’t change until you publish it.
        </Text>
      ),
      labels: { confirm: "Restore as draft", cancel: "Cancel" },
      onConfirm: async () => {
        await onRestore(revId);
        onClose();
      },
    });
  }

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="right"
      size="md"
      title={
        <Group gap={8}>
          <IconHistory size={18} />
          <Text fw={600}>Published versions</Text>
        </Group>
      }
    >
      {isLoading ? (
        <Loader size="sm" />
      ) : !data?.length ? (
        <Text c="dimmed" size="sm">
          Nothing has been published yet. Each time you publish, a copy is kept here (the last 30).
        </Text>
      ) : (
        <Timeline bulletSize={14} lineWidth={2} active={0}>
          {data.map((rev, i) => {
            const diff = diffs[rev.id];
            return (
              <Timeline.Item
                key={rev.id}
                title={
                  <Group gap={6}>
                    <Text size="sm" fw={600}>
                      {timeAgo(rev.createdAt)}
                    </Text>
                    {i === 0 && (
                      <Badge size="xs" color="green" variant="light">
                        Live
                      </Badge>
                    )}
                  </Group>
                }
              >
                <Text size="xs" c="dimmed">
                  {formatDate(rev.createdAt)}
                  {rev.createdByName ? ` · ${rev.createdByName}` : " · imported"}
                </Text>
                {Array.isArray(diff) && (
                  <Text size="xs" mt={4}>
                    {diff.length === 0 ? "Same as your current draft." : `Differs in: ${diff.slice(0, 8).join(", ")}${diff.length > 8 ? "…" : ""}`}
                  </Text>
                )}
                <Group gap={6} mt={6}>
                  <Button size="compact-xs" variant="subtle" loading={diff === "loading"} onClick={() => showChanges(rev.id)}>
                    Compare with draft
                  </Button>
                  <Button size="compact-xs" variant="light" onClick={() => confirmRestore(rev.id, timeAgo(rev.createdAt))}>
                    Restore
                  </Button>
                </Group>
              </Timeline.Item>
            );
          })}
        </Timeline>
      )}
      <Stack mt="lg">
        <Text size="xs" c="dimmed">
          Restoring puts an older version into your draft. Nothing goes live until you publish.
        </Text>
      </Stack>
    </Drawer>
  );
}
