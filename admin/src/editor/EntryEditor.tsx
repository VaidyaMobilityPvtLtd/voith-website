import {
  ActionIcon,
  Alert,
  Anchor,
  Badge,
  Box,
  Breadcrumbs,
  Button,
  Container,
  Group,
  Kbd,
  Menu,
  Modal,
  Paper,
  Stack,
  Tabs,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { useHotkeys } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import {
  IconAlertTriangle,
  IconArrowBackUp,
  IconCopy,
  IconDeviceFloppy,
  IconDots,
  IconExternalLink,
  IconEye,
  IconHistory,
  IconSend,
  IconTrash,
} from "@tabler/icons-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useBlocker, useNavigate } from "react-router";
import { errorMessage, SITE_URL } from "../api/client";
import { entryApi, useInvalidateEntries } from "../api/hooks";
import type { ContentType, EntryDetail, Field } from "../api/types";
import { errorsUnder } from "../lib/data";
import { formatDate, timeAgo } from "../lib/format";
import { FormActionsContext, FormRootContext, type FormActions } from "../form/context";
import { fieldsInTab } from "../form/empty";
import { FieldGrid } from "../form/FieldGrid";
import { HistoryDrawer } from "./HistoryDrawer";
import { StatusBadge } from "./StatusBadge";
import { useEntryEditor } from "./useEntryEditor";

export type ExtraTab = { value: string; label: string; badge?: number; content: ReactNode };

type Crumb = { label: string; to?: string };

/** Labels for error paths, for the summary at the top. */
function labelFor(fields: Field[], path: string): string {
  const parts = path.split(".");
  const labels: string[] = [];
  let current: Field[] | undefined = fields;
  for (let i = 0; i < parts.length && current; i++) {
    const p = parts[i];
    if (/^\d+$/.test(p)) {
      labels.push(`#${Number(p) + 1}`);
      continue;
    }
    const f: Field | undefined = current.find((x) => x.name === p);
    if (!f) break;
    labels.push(f.label);
    current = f.type === "group" ? f.fields : f.type === "list" && f.of !== "string" ? f.of : undefined;
  }
  return labels.join(" › ") || path;
}

export function EntryEditor({
  initial,
  type,
  crumbs,
  extraTabs = [],
  onDeleted,
}: {
  initial: EntryDetail;
  type: ContentType;
  crumbs: Crumb[];
  extraTabs?: ExtraTab[];
  onDeleted?: () => void;
}) {
  const ed = useEntryEditor(initial);
  const { entry, data, errors, dirty } = ed;
  const navigate = useNavigate();
  const invalidate = useInvalidateEntries();
  const [historyOpen, setHistoryOpen] = useState(false);
  const tabs = type.tabs ?? [];
  const [tab, setTab] = useState<string | null>(tabs[0]?.label ?? (extraTabs.length ? "__content" : null));
  const isCollection = type.kind === "collection";
  const canRemove = isCollection && !type.fixed;

  // Ctrl/Cmd+S saves, even while typing in a field.
  useHotkeys(
    [
      [
        "mod+S",
        () => {
          if (dirty && !ed.saving) void ed.save();
        },
      ],
    ],
    [],
    true,
  );

  // Warn before leaving with unsaved changes (in-app and closing the tab).
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const actions: FormActions = useMemo(
    () => ({
      setAt: ed.setAt,
      errors,
      isPublished: entry.publishedAt !== null,
      jumpToField: (name: string) => {
        const t = tabs.find((x) => x.fields.includes(name));
        if (t) {
          setTab(t.label);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      },
    }),
    [ed.setAt, errors, entry.publishedAt],
  );

  const errorList = Object.entries(errors);
  const tabErrorCount = (fieldNames: string[]) => fieldNames.reduce((n, name) => n + errorsUnder(errors, name), 0);

  async function preview() {
    // Open the window now (pop-up blockers allow it only during the click).
    const win = window.open("about:blank", "_blank");
    try {
      if (dirty) {
        const saved = await ed.save({ quiet: true });
        if (!saved) {
          win?.close();
          return;
        }
      }
      const url = await entryApi.previewUrl(ed.entry.previewPath);
      if (win) {
        win.location.href = url;
      } else {
        // The browser blocked the new tab: offer a link the person can click.
        notifications.show({
          title: "Preview is ready",
          message: (
            <Anchor href={url} target="_blank" rel="noreferrer" size="sm">
              Open the preview in a new tab
            </Anchor>
          ),
          autoClose: 15000,
        });
      }
    } catch (err) {
      win?.close();
      notifications.show({ color: "red", title: "Couldn't open the preview", message: errorMessage(err) });
    }
  }

  function confirmDiscard() {
    modals.openConfirmModal({
      title: "Discard your changes?",
      children: <Text size="sm">Your draft goes back to the version that’s live on the website. This can’t be undone.</Text>,
      labels: { confirm: "Discard changes", cancel: "Keep editing" },
      confirmProps: { color: "red" },
      onConfirm: () => (entry.publishedAt ? ed.discard() : ed.revertLocal()),
    });
  }

  async function duplicate() {
    try {
      const { entry: copy } = await entryApi.duplicate(entry.id);
      invalidate();
      notifications.show({ color: "green", message: `Created “${copy.title}”. It isn’t published yet.` });
      navigate(`/entries/${copy.id}`);
    } catch (err) {
      notifications.show({ color: "red", title: "Couldn't duplicate", message: errorMessage(err) });
    }
  }

  function confirmDelete() {
    const kids = extraTabs.reduce((n, t) => n + (t.badge ?? 0), 0);
    modals.openConfirmModal({
      title: `Delete “${entry.title}”?`,
      children: (
        <Text size="sm">
          {kids > 0 ? `This also deletes the ${kids} item(s) inside it. ` : ""}
          {entry.publishedAt ? "It disappears from the website right away. " : ""}This can’t be undone.
        </Text>
      ),
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await entryApi.remove(entry.id);
          invalidate();
          notifications.show({ message: `Deleted “${entry.title}”` });
          ed.revertLocal();
          onDeleted?.();
        } catch (err) {
          notifications.show({ color: "red", title: "Couldn't delete", message: errorMessage(err) });
        }
      },
    });
  }

  const liveUrl = entry.publishedAt ? `${SITE_URL}${entry.previewPath}` : null;
  const upToDate = entry.status === "published" && !dirty;

  const formBody = (fields: Field[]) => (
    <Paper withBorder p={{ base: "md", sm: "xl" }}>
      <FieldGrid fields={fields} value={data} path="" />
    </Paper>
  );

  return (
    <FormActionsContext.Provider value={actions}>
      <FormRootContext.Provider value={data}>
        <Box className="editor-header" px={{ base: "md", sm: "xl" }} py="sm">
          <Group justify="space-between" wrap="wrap" gap="sm">
            <Box style={{ minWidth: 0 }}>
              <Breadcrumbs separatorMargin={6} fz="xs" mb={2}>
                {crumbs.map((c) =>
                  c.to ? (
                    <Anchor key={c.label} component={Link} to={c.to} size="xs" c="dimmed">
                      {c.label}
                    </Anchor>
                  ) : (
                    <Text key={c.label} size="xs" c="dimmed">
                      {c.label}
                    </Text>
                  ),
                )}
              </Breadcrumbs>
              <Group gap="sm" wrap="nowrap">
                <Title order={3} lh={1.2} lineClamp={1}>
                  {isCollection ? (data[type.titleField ?? ""] as string) || entry.title : type.label}
                </Title>
                <StatusBadge status={entry.status} dirty={dirty} />
              </Group>
              <Text size="xs" c="dimmed" mt={2}>
                {dirty ? (
                  <Text span c="yellow.8" fw={500} size="xs">
                    Unsaved changes ·{" "}
                  </Text>
                ) : null}
                Saved {timeAgo(entry.updatedAt)}
                {entry.updatedByName ? ` by ${entry.updatedByName}` : ""}
                {entry.publishedAt ? ` · Published ${timeAgo(entry.publishedAt)}` : ""}
              </Text>
            </Box>
            <Group gap="xs" wrap="nowrap">
              <Tooltip label="Published versions">
                <ActionIcon variant="default" size="lg" onClick={() => setHistoryOpen(true)} aria-label="Version history">
                  <IconHistory size={18} />
                </ActionIcon>
              </Tooltip>
              <Button variant="default" leftSection={<IconEye size={16} />} onClick={preview} visibleFrom="xs">
                Preview
              </Button>
              <Tooltip
                label={
                  <Group gap={4}>
                    Save without publishing <Kbd size="xs">Ctrl</Kbd>+<Kbd size="xs">S</Kbd>
                  </Group>
                }
              >
                <Button
                  variant="default"
                  leftSection={<IconDeviceFloppy size={16} />}
                  onClick={() => ed.save()}
                  loading={ed.saving && !ed.publishing}
                  disabled={!dirty}
                >
                  Save draft
                </Button>
              </Tooltip>
              <Button
                leftSection={<IconSend size={16} />}
                onClick={ed.publish}
                loading={ed.publishing}
                disabled={upToDate}
                color={upToDate ? "green" : undefined}
              >
                {upToDate ? "Published" : "Publish"}
              </Button>
              <Menu position="bottom-end" width={230}>
                <Menu.Target>
                  <ActionIcon variant="default" size="lg" aria-label="More actions">
                    <IconDots size={18} />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item leftSection={<IconEye size={16} />} onClick={preview} hiddenFrom="xs">
                    Preview
                  </Menu.Item>
                  {liveUrl && (
                    <Menu.Item leftSection={<IconExternalLink size={16} />} component="a" href={liveUrl} target="_blank" rel="noreferrer">
                      View on website
                    </Menu.Item>
                  )}
                  <Menu.Item
                    leftSection={<IconArrowBackUp size={16} />}
                    disabled={!dirty && entry.status !== "changed"}
                    onClick={confirmDiscard}
                  >
                    Discard changes
                  </Menu.Item>
                  {canRemove && (
                    <>
                      <Menu.Item leftSection={<IconCopy size={16} />} onClick={duplicate}>
                        Duplicate
                      </Menu.Item>
                      <Menu.Divider />
                      <Menu.Item color="red" leftSection={<IconTrash size={16} />} onClick={confirmDelete}>
                        Delete
                      </Menu.Item>
                    </>
                  )}
                </Menu.Dropdown>
              </Menu>
            </Group>
          </Group>
        </Box>

        <Container size="lg" py="lg" px={{ base: "md", sm: "xl" }}>
          <Stack gap="md">
            {type.description && (
              <Text size="sm" c="dimmed">
                {type.description}
              </Text>
            )}

            {ed.backup && (
              <Alert color="blue" variant="light" title="You have unsaved changes from earlier">
                <Text size="sm">
                  Changes you made {timeAgo(ed.backup.savedAt)} on this device were never saved.
                </Text>
                <Group gap="xs" mt="xs">
                  <Button size="xs" onClick={ed.restoreBackup}>
                    Bring them back
                  </Button>
                  <Button size="xs" variant="subtle" onClick={ed.dismissBackup}>
                    Throw them away
                  </Button>
                </Group>
              </Alert>
            )}

            {errorList.length > 0 && (
              <Alert color="red" variant="light" icon={<IconAlertTriangle size={18} />} title={`${errorList.length} ${errorList.length === 1 ? "field needs" : "fields need"} attention`}>
                <Stack gap={2}>
                  {errorList.slice(0, 6).map(([path, message]) => {
                    const top = path.split(".")[0];
                    const t = tabs.find((x) => x.fields.includes(top));
                    return (
                      <Text size="sm" key={path}>
                        {t ? (
                          <Anchor component="button" type="button" size="sm" onClick={() => setTab(t.label)}>
                            {labelFor(type.fields, path)}
                          </Anchor>
                        ) : (
                          <b>{labelFor(type.fields, path)}</b>
                        )}
                        : {message}
                      </Text>
                    );
                  })}
                  {errorList.length > 6 && (
                    <Text size="sm" c="dimmed">
                      and {errorList.length - 6} more…
                    </Text>
                  )}
                </Stack>
              </Alert>
            )}

            {tabs.length > 0 || extraTabs.length > 0 ? (
              <Tabs value={tab} onChange={setTab} keepMounted={false} variant="pills" radius="md">
                <Paper withBorder p={6} mb="md">
                  <Tabs.List style={{ flexWrap: "wrap" }}>
                    {tabs.length === 0 && (
                      <Tabs.Tab
                        value="__content"
                        rightSection={
                          errorList.length > 0 ? (
                            <Badge size="xs" color="red" circle>
                              {errorList.length}
                            </Badge>
                          ) : undefined
                        }
                      >
                        Content
                      </Tabs.Tab>
                    )}
                    {tabs.map((t) => {
                      const n = tabErrorCount(t.fields);
                      return (
                        <Tabs.Tab
                          key={t.label}
                          value={t.label}
                          rightSection={
                            n > 0 ? (
                              <Badge size="xs" color="red" circle>
                                {n}
                              </Badge>
                            ) : undefined
                          }
                        >
                          {t.label}
                        </Tabs.Tab>
                      );
                    })}
                    {extraTabs.map((t) => (
                      <Tabs.Tab
                        key={t.value}
                        value={t.value}
                        rightSection={
                          t.badge !== undefined ? (
                            <Badge size="xs" variant="default" circle>
                              {t.badge}
                            </Badge>
                          ) : undefined
                        }
                      >
                        {t.label}
                      </Tabs.Tab>
                    ))}
                  </Tabs.List>
                </Paper>
                {tabs.map((t) => (
                  <Tabs.Panel key={t.label} value={t.label}>
                    {formBody(fieldsInTab(type.fields, t.fields))}
                  </Tabs.Panel>
                ))}
                {tabs.length === 0 && (
                  <Tabs.Panel value="__content">{formBody(type.fields)}</Tabs.Panel>
                )}
                {extraTabs.map((t) => (
                  <Tabs.Panel key={t.value} value={t.value}>
                    {t.content}
                  </Tabs.Panel>
                ))}
              </Tabs>
            ) : (
              formBody(type.fields)
            )}

            {entry.publishedAt && (
              <Text size="xs" c="dimmed" ta="center">
                Last published {formatDate(entry.publishedAt)}
              </Text>
            )}
          </Stack>
        </Container>

        <HistoryDrawer
          opened={historyOpen}
          onClose={() => setHistoryOpen(false)}
          entryId={entry.id}
          type={type}
          current={data}
          onRestore={ed.restoreRevision}
        />

        <Modal opened={Boolean(ed.conflict)} onClose={ed.dismissConflict} title="Someone else changed this">
          <Text size="sm">
            {ed.conflict?.updatedBy ?? "Another person"} saved this {ed.conflict ? timeAgo(ed.conflict.updatedAt) : ""}, after you
            opened it.
          </Text>
          <Text size="sm" mt="xs" c="dimmed">
            Load their version to see what changed (your edits here are lost), or save yours over it.
          </Text>
          <Group justify="flex-end" mt="lg">
            <Button variant="default" onClick={() => ed.resolveConflict("reload")}>
              Load their version
            </Button>
            <Button color="red" onClick={() => ed.resolveConflict("overwrite")}>
              Save mine over it
            </Button>
          </Group>
        </Modal>

        <Modal
          opened={blocker.state === "blocked"}
          onClose={() => blocker.reset?.()}
          title="Leave without saving?"
        >
          <Text size="sm">You have changes that aren’t saved yet.</Text>
          <Group justify="flex-end" mt="lg">
            <Button variant="default" onClick={() => blocker.reset?.()}>
              Stay
            </Button>
            <Button
              variant="light"
              color="red"
              onClick={() => {
                ed.dismissBackup();
                blocker.proceed?.();
              }}
            >
              Leave without saving
            </Button>
            <Button
              onClick={async () => {
                const saved = await ed.save({ quiet: true });
                if (saved) blocker.proceed?.();
                else blocker.reset?.();
              }}
            >
              Save and leave
            </Button>
          </Group>
        </Modal>
      </FormRootContext.Provider>
    </FormActionsContext.Provider>
  );
}
