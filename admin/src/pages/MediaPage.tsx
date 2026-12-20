import {
  ActionIcon,
  Alert,
  AspectRatio,
  Badge,
  Box,
  Button,
  Card,
  CopyButton,
  Drawer,
  Group,
  List,
  Loader,
  Pagination,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconCloud, IconCopy, IconExternalLink, IconFolder, IconSearch, IconTrash, IconUpload } from "@tabler/icons-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ApiError, assetUrl, errorMessage } from "../api/client";
import { keys, mediaApi, useMedia } from "../api/hooks";
import type { Media, MediaKind, Usage } from "../api/types";
import { formatBytes, formatDate } from "../lib/format";
import { MediaThumb, UploadDropzone } from "../media/MediaPicker";
import { Page, PageHeader } from "./common";

function MediaDetails({ media, onClose }: { media: Media; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(media.name);
  const [alt, setAlt] = useState(media.alt);
  const [saving, setSaving] = useState(false);
  const { data: usages, isLoading } = useQuery({
    queryKey: ["media-usages", media.id],
    queryFn: () => mediaApi.usages(media.id),
  });

  useEffect(() => {
    setName(media.name);
    setAlt(media.alt);
  }, [media]);

  async function save() {
    setSaving(true);
    try {
      await mediaApi.update(media.id, { name: name.trim() || media.name, alt });
      qc.invalidateQueries({ queryKey: keys.media });
      notifications.show({ color: "green", message: "Saved" });
    } catch (err) {
      notifications.show({ color: "red", title: "Couldn't save", message: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  async function remove(force = false) {
    try {
      await mediaApi.remove(media.id, force);
      qc.invalidateQueries({ queryKey: keys.media });
      notifications.show({ message: `Deleted ${media.name}` });
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        const list = (err.body.usages as Usage[]) ?? [];
        modals.openConfirmModal({
          title: "This file is still in use",
          children: (
            <Stack gap="xs">
              <Text size="sm">It’s used in {list.length} place(s). Deleting it leaves a broken image there:</Text>
              <List size="sm">
                {list.slice(0, 8).map((u) => (
                  <List.Item key={u.id}>{u.title}</List.Item>
                ))}
              </List>
            </Stack>
          ),
          labels: { confirm: "Delete anyway", cancel: "Keep it" },
          confirmProps: { color: "red" },
          onConfirm: () => remove(true),
        });
        return;
      }
      notifications.show({ color: "red", title: "Couldn't delete", message: errorMessage(err) });
    }
  }

  const href = assetUrl(media.url)!;
  return (
    <Stack>
      <Box style={{ borderRadius: 8, overflow: "hidden" }}>
        <MediaThumb media={media} height={220} />
      </Box>
      <Group gap="xs">
        <Badge variant="light">{media.format?.toUpperCase() ?? media.kind}</Badge>
        <Text size="sm" c="dimmed">
          {media.width && media.height ? `${media.width} × ${media.height} · ` : ""}
          {formatBytes(media.bytes)}
        </Text>
      </Group>
      <TextInput label="Name" value={name} onChange={(e) => setName(e.currentTarget.value)} />
      {media.kind === "image" && (
        <TextInput
          label="Description (alt text)"
          description="What the image shows, for screen readers and search engines."
          value={alt}
          onChange={(e) => setAlt(e.currentTarget.value)}
        />
      )}
      <Group>
        <Button onClick={save} loading={saving} disabled={name === media.name && alt === media.alt}>
          Save
        </Button>
      </Group>
      <TextInput
        label="Link"
        readOnly
        value={media.url}
        rightSectionWidth={64}
        rightSection={
          <Group gap={2}>
            <CopyButton value={media.url}>
              {({ copied, copy }) => (
                <Tooltip label={copied ? "Copied" : "Copy"}>
                  <ActionIcon variant="subtle" onClick={copy} aria-label="Copy link">
                    {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                  </ActionIcon>
                </Tooltip>
              )}
            </CopyButton>
            <ActionIcon variant="subtle" component="a" href={href} target="_blank" rel="noreferrer" aria-label="Open">
              <IconExternalLink size={14} />
            </ActionIcon>
          </Group>
        }
      />
      <div>
        <Text size="sm" fw={500} mb={4}>
          Used in
        </Text>
        {isLoading ? (
          <Loader size="xs" />
        ) : usages?.length ? (
          <List size="sm" spacing={2}>
            {usages.map((u) => (
              <List.Item key={u.id}>
                <Link to={u.type.startsWith("page-") || ["site", "home", "footprint"].includes(u.type) ? `/content/${u.type}` : `/entries/${u.id}`}>
                  {u.title}
                </Link>
              </List.Item>
            ))}
          </List>
        ) : (
          <Text size="sm" c="dimmed">
            Not used anywhere yet.
          </Text>
        )}
      </div>
      <Text size="xs" c="dimmed">
        Uploaded {formatDate(media.createdAt)}
      </Text>
      <Group>
        <Button color="red" variant="light" leftSection={<IconTrash size={16} />} onClick={() => remove(false)}>
          Delete file
        </Button>
      </Group>
    </Stack>
  );
}

export function MediaPage() {
  const [q, setQ] = useState("");
  const [debounced] = useDebouncedValue(q, 250);
  const [kind, setKind] = useState<MediaKind | "">("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Media | null>(null);
  const [uploadOpen, { toggle: toggleUpload }] = useDisclosure(false);
  const { data, isFetching } = useMedia({ q: debounced, kind, page, pageSize: 40 });
  const { data: storage } = useQuery({ queryKey: ["storage"], queryFn: mediaApi.storage, staleTime: Infinity });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <Page>
      <PageHeader
        title="Media library"
        description="Images, videos and PDFs used on the website. Files you choose in any editor are uploaded here."
        actions={
          <Button leftSection={<IconUpload size={16} />} onClick={toggleUpload}>
            Upload files
          </Button>
        }
      />
      {storage === "local" && (
        <Alert variant="light" color="yellow" icon={<IconFolder size={18} />} mb="md" title="Files are stored on this computer">
          Cloudinary isn’t set up, so uploads are saved in the server’s uploads folder. Add your Cloudinary keys to
          server/.env to store them in the cloud.
        </Alert>
      )}
      {storage === "cloudinary" && (
        <Group gap={6} mb="md">
          <IconCloud size={16} color="var(--mantine-color-dimmed)" />
          <Text size="xs" c="dimmed">
            Stored on Cloudinary
          </Text>
        </Group>
      )}
      {uploadOpen && (
        <Box mb="lg">
          <UploadDropzone accept="any" multiple onUploaded={(m) => notifications.show({ color: "green", message: `Uploaded ${m.name}` })} />
        </Box>
      )}
      <Group mb="md" gap="sm">
        <TextInput
          placeholder="Search files"
          leftSection={<IconSearch size={16} />}
          rightSection={isFetching ? <Loader size="xs" /> : undefined}
          value={q}
          onChange={(e) => {
            setQ(e.currentTarget.value);
            setPage(1);
          }}
          style={{ flex: 1, maxWidth: 360 }}
        />
        <SegmentedControl
          value={kind}
          onChange={(v) => {
            setKind(v as MediaKind | "");
            setPage(1);
          }}
          data={[
            { value: "", label: "All" },
            { value: "image", label: "Images" },
            { value: "video", label: "Videos" },
            { value: "file", label: "PDFs" },
          ]}
        />
        {data && (
          <Text size="sm" c="dimmed">
            {data.total} files
          </Text>
        )}
      </Group>

      {data && data.items.length === 0 ? (
        <Card withBorder p="xl" style={{ borderStyle: "dashed" }}>
          <Stack align="center" gap="xs">
            <Text fw={500}>{debounced || kind ? "Nothing matches." : "No files yet."}</Text>
            <Text size="sm" c="dimmed">
              Upload files here, or choose “Upload new” from any image field. Images already on the website keep working
              without being in the library.
            </Text>
          </Stack>
        </Card>
      ) : (
        <SimpleGrid cols={{ base: 2, sm: 3, md: 4, lg: 5 }} spacing="md">
          {(data?.items ?? []).map((m) => (
            <Card
              key={m.id}
              withBorder
              padding={0}
              className="hover-card"
              component="button"
              type="button"
              onClick={() => setSelected(m)}
              style={{ textAlign: "left", cursor: "pointer" }}
            >
              <AspectRatio ratio={4 / 3}>
                <MediaThumb media={m} />
              </AspectRatio>
              <Box p={8}>
                <Text size="xs" fw={500} truncate>
                  {m.name}
                </Text>
                <Text size="xs" c="dimmed">
                  {formatBytes(m.bytes)}
                  {m.kind === "image" && !m.alt ? " · no description" : ""}
                </Text>
              </Box>
            </Card>
          ))}
        </SimpleGrid>
      )}
      {pages > 1 && (
        <Group justify="center" mt="lg">
          <Pagination value={page} onChange={setPage} total={pages} />
        </Group>
      )}

      <Drawer opened={Boolean(selected)} onClose={() => setSelected(null)} position="right" size="md" title="File details">
        {selected && <MediaDetails media={selected} onClose={() => setSelected(null)} />}
      </Drawer>
    </Page>
  );
}
