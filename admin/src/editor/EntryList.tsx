import { Avatar, Badge, Box, Button, Group, Paper, Skeleton, Stack, Text, UnstyledButton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconChevronRight, IconPlus } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { assetUrl, errorMessage } from "../api/client";
import { entryApi, useEntries, useInvalidateEntries } from "../api/hooks";
import type { ContentType, EntrySummary } from "../api/types";
import { moveItem } from "../lib/data";
import { typeIcon } from "../lib/icons";
import { timeAgo } from "../lib/format";
import { SortableItem, SortableList } from "../form/fields/sortable";
import { CreateEntryModal } from "./CreateEntryModal";
import { StatusBadge } from "./StatusBadge";

export function EntryRow({ entry, type, handle, extra }: { entry: EntrySummary; type?: ContentType; handle?: React.ReactNode; extra?: React.ReactNode }) {
  const Icon = typeIcon(type?.icon);
  return (
    <Paper withBorder radius="md" className="hover-card">
      <Group gap="sm" wrap="nowrap" px="sm" py={8}>
        {handle}
        <UnstyledButton component={Link} to={`/entries/${entry.id}`} style={{ flex: 1, minWidth: 0 }}>
          <Group gap="sm" wrap="nowrap">
            <Avatar src={assetUrl(entry.image)} radius="md" size={44} color="voith" styles={{ image: { objectFit: "contain", background: "var(--mantine-color-gray-0)" } }}>
              <Icon size={20} />
            </Avatar>
            <Box style={{ minWidth: 0, flex: 1 }}>
              <Text fw={600} size="sm" truncate>
                {entry.title}
              </Text>
              <Text size="xs" c="dimmed" truncate>
                {[entry.subtitle, entry.slug ? `/${entry.slug}` : null].filter(Boolean).join(" · ")}
              </Text>
            </Box>
            {extra}
            <Stack gap={2} align="flex-end" visibleFrom="sm">
              <StatusBadge status={entry.status} size="xs" />
              <Text size="xs" c="dimmed">
                {timeAgo(entry.updatedAt)}
              </Text>
            </Stack>
            <IconChevronRight size={16} color="var(--mantine-color-dimmed)" />
          </Group>
        </UnstyledButton>
      </Group>
    </Paper>
  );
}

/** Drag-to-reorder list of a collection's entries under one parent, with "Add". */
export function EntryList({
  type,
  parentId,
  parentTitle,
  emptyText,
  renderExtra,
}: {
  type: ContentType;
  parentId: string | null;
  parentTitle?: string;
  emptyText?: string;
  renderExtra?: (e: EntrySummary) => React.ReactNode;
}) {
  const { data, isLoading } = useEntries(type.name, parentId);
  const invalidate = useInvalidateEntries();
  const [order, setOrder] = useState<EntrySummary[]>([]);
  const [creating, { open, close }] = useDisclosure(false);

  useEffect(() => {
    if (data) setOrder(data);
  }, [data]);

  async function move(from: number, to: number) {
    const next = moveItem(order, from, to);
    setOrder(next);
    try {
      await entryApi.reorder(next.map((e) => e.id));
      invalidate();
      notifications.show({ message: "New order saved. It’s live on the website." });
    } catch (err) {
      setOrder(order);
      notifications.show({ color: "red", title: "Couldn't save the new order", message: errorMessage(err) });
    }
  }

  const noun = type.label.toLowerCase();
  return (
    <Stack gap="xs">
      {isLoading ? (
        Array.from({ length: 3 }, (_, i) => <Skeleton key={i} h={62} radius="md" />)
      ) : order.length === 0 ? (
        <Paper withBorder radius="md" p="lg" style={{ borderStyle: "dashed" }}>
          <Text size="sm" c="dimmed" ta="center">
            {emptyText ?? `No ${type.pluralLabel?.toLowerCase() ?? `${noun}s`} yet.`}
          </Text>
        </Paper>
      ) : (
        <SortableList keys={order.map((e) => e.id)} onMove={move}>
          <Stack gap="xs">
            {order.map((e) => (
              <SortableItem key={e.id} id={e.id} disabled={order.length < 2}>
                {(handle) => <EntryRow entry={e} type={type} handle={handle} extra={renderExtra?.(e)} />}
              </SortableItem>
            ))}
          </Stack>
        </SortableList>
      )}
      {!type.fixed && (
        <Group justify="space-between" mt={4}>
          <Button variant="light" leftSection={<IconPlus size={16} />} onClick={open}>
            Add {noun}
          </Button>
          {order.length > 1 && (
            <Text size="xs" c="dimmed" component="div">
              Drag <Badge size="xs" variant="default">⋮⋮</Badge> to change the order on the website.
            </Text>
          )}
        </Group>
      )}
      <CreateEntryModal type={type} parentId={parentId} parentTitle={parentTitle} opened={creating} onClose={close} />
    </Stack>
  );
}
