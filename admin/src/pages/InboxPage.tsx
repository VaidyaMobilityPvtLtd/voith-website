import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Grid,
  Group,
  Loader,
  Paper,
  ScrollArea,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  Tooltip,
  UnstyledButton,
  Skeleton,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { IconArchive, IconInbox, IconMail, IconMailOpened, IconPhone, IconSearch, IconTrash } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { errorMessage } from "../api/client";
import { inquiryApi, keys, useInquiries } from "../api/hooks";
import type { Inquiry, InquiryStatus } from "../api/types";
import { formatDate, timeAgo } from "../lib/format";
import { Page, PageHeader } from "./common";

const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

export function InboxPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<InquiryStatus | "">("");
  const [q, setQ] = useState("");
  const [debounced] = useDebouncedValue(q, 250);
  const { data, isFetching, isPending } = useInquiries(status, debounced);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const items = data?.items ?? [];
  const selected = items.find((i) => i.id === selectedId) ?? null;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: keys.inquiries });
    qc.invalidateQueries({ queryKey: keys.dashboard });
  };

  async function setItemStatus(item: Inquiry, next: InquiryStatus, quiet = false) {
    try {
      await inquiryApi.setStatus(item.id, next);
      refresh();
      if (!quiet) notifications.show({ message: next === "archived" ? "Archived" : next === "new" ? "Marked as unread" : "Moved to inbox" });
    } catch (err) {
      notifications.show({ color: "red", title: "Couldn't update the message", message: errorMessage(err) });
    }
  }

  // Opening a new message marks it as read.
  useEffect(() => {
    if (selected?.status === "new") void setItemStatus(selected, "read", true);
  }, [selected?.id]);

  function confirmDelete(item: Inquiry) {
    modals.openConfirmModal({
      title: "Delete this message?",
      children: <Text size="sm">The message from {item.firstName} is removed for good.</Text>,
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await inquiryApi.remove(item.id);
          setSelectedId(null);
          refresh();
        } catch (err) {
          notifications.show({ color: "red", title: "Couldn't delete", message: errorMessage(err) });
        }
      },
    });
  }

  const counts = data?.counts;
  return (
    <Page size="xl">
      <PageHeader title="Inbox" description="Messages sent through the website’s contact form." />
      <Group mb="md" gap="sm">
        <SegmentedControl
          value={status}
          onChange={(v) => {
            setStatus(v as InquiryStatus | "");
            setSelectedId(null);
          }}
          data={[
            { value: "", label: "Inbox" },
            { value: "new", label: `Unread${counts?.new ? ` (${counts.new})` : ""}` },
            { value: "archived", label: `Archived${counts?.archived ? ` (${counts.archived})` : ""}` },
          ]}
        />
        <TextInput
          placeholder="Search messages"
          leftSection={<IconSearch size={16} />}
          rightSection={isFetching ? <Loader size="xs" /> : undefined}
          value={q}
          onChange={(e) => setQ(e.currentTarget.value)}
          style={{ flex: 1, maxWidth: 320 }}
        />
      </Group>
      <Grid gap="md">
        <Grid.Col span={{ base: 12, md: 5 }}>
          <Paper withBorder>
            <ScrollArea.Autosize mah="calc(100vh - 260px)">
              {isPending ? (
                <Stack p="md" gap="sm">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} h={44} radius="sm" />
                  ))}
                </Stack>
              ) : items.length === 0 ? (
                <Stack align="center" p="xl" gap="xs">
                  <IconInbox size={32} color="var(--mantine-color-dimmed)" />
                  <Text c="dimmed" size="sm">
                    {debounced ? "No messages match." : "No messages here."}
                  </Text>
                </Stack>
              ) : (
                items.map((item) => (
                  <UnstyledButton
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    w="100%"
                    px="md"
                    py="sm"
                    style={{
                      borderBottom: "1px solid var(--mantine-color-default-border)",
                      background: item.id === selectedId ? "var(--mantine-color-voith-light)" : undefined,
                    }}
                  >
                    <Group justify="space-between" wrap="nowrap" align="flex-start">
                      <Box style={{ minWidth: 0 }}>
                        <Group gap={8} wrap="nowrap">
                          {item.status === "new" && <Box w={8} h={8} bg="voith.6" style={{ borderRadius: 8, flexShrink: 0 }} />}
                          <Text size="sm" fw={item.status === "new" ? 700 : 500} truncate>
                            {item.firstName} {item.lastName}
                          </Text>
                        </Group>
                        <Text size="xs" c="dimmed" truncate>
                          {item.topic ? `${item.topic} · ` : ""}
                          {item.message}
                        </Text>
                      </Box>
                      <Text size="xs" c="dimmed" style={{ flexShrink: 0 }}>
                        {timeAgo(item.createdAt)}
                      </Text>
                    </Group>
                  </UnstyledButton>
                ))
              )}
            </ScrollArea.Autosize>
          </Paper>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 7 }}>
          {selected ? (
            <Paper withBorder p="lg">
              <Group justify="space-between" align="flex-start" mb="md">
                <div>
                  <Text fw={650} size="lg">
                    {selected.firstName} {selected.lastName}
                  </Text>
                  <Text size="sm" c="dimmed">
                    {selected.contact} · {formatDate(selected.createdAt)}
                  </Text>
                  {selected.topic && (
                    <Badge variant="light" mt={6}>
                      {selected.topic}
                    </Badge>
                  )}
                </div>
                <Group gap={4}>
                  <Tooltip label="Mark as unread">
                    <ActionIcon variant="default" onClick={() => setItemStatus(selected, "new")} aria-label="Mark as unread">
                      <IconMailOpened size={16} />
                    </ActionIcon>
                  </Tooltip>
                  {selected.status !== "archived" ? (
                    <Tooltip label="Archive">
                      <ActionIcon variant="default" onClick={() => setItemStatus(selected, "archived")} aria-label="Archive">
                        <IconArchive size={16} />
                      </ActionIcon>
                    </Tooltip>
                  ) : (
                    <Tooltip label="Move back to the inbox">
                      <ActionIcon variant="default" onClick={() => setItemStatus(selected, "read")} aria-label="Unarchive">
                        <IconInbox size={16} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                  <Tooltip label="Delete">
                    <ActionIcon variant="default" color="red" onClick={() => confirmDelete(selected)} aria-label="Delete">
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Tooltip>
                </Group>
              </Group>
              <Text style={{ whiteSpace: "pre-wrap" }}>{selected.message}</Text>
              <Group mt="xl">
                {isEmail(selected.contact) ? (
                  <Button
                    component="a"
                    href={`mailto:${selected.contact}?subject=${encodeURIComponent(`Re: ${selected.topic ?? "Your message to VOITH"}`)}`}
                    leftSection={<IconMail size={16} />}
                  >
                    Reply by email
                  </Button>
                ) : (
                  <Button component="a" href={`tel:${selected.contact.replace(/[^\d+]/g, "")}`} leftSection={<IconPhone size={16} />}>
                    Call {selected.contact}
                  </Button>
                )}
              </Group>
            </Paper>
          ) : (
            <Paper withBorder p="xl" h="100%">
              <Stack align="center" justify="center" h="100%" gap="xs" py="xl">
                <IconMail size={32} color="var(--mantine-color-dimmed)" />
                <Text c="dimmed" size="sm">
                  Choose a message to read it.
                </Text>
              </Stack>
            </Paper>
          )}
        </Grid.Col>
      </Grid>
    </Page>
  );
}
