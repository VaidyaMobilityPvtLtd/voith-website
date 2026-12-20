import {
  AspectRatio,
  Box,
  Card,
  Center,
  Group,
  Image,
  Loader,
  Modal,
  Pagination,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
} from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import { useDebouncedValue } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconFileTypePdf, IconPhoto, IconSearch, IconUpload, IconVideo, IconX } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { assetUrl, errorMessage } from "../api/client";
import { keys, uploadMedia, useMedia } from "../api/hooks";
import type { Media, MediaKind } from "../api/types";
import { formatBytes } from "../lib/format";

export type Accept = "image" | "video" | "file" | "any";

export const ACCEPT_MIME: Record<Accept, string[]> = {
  image: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml", "image/avif"],
  video: ["video/mp4", "video/webm"],
  file: ["application/pdf"],
  any: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/svg+xml",
    "image/avif",
    "application/pdf",
    "video/mp4",
    "video/webm",
  ],
};

export const ACCEPT_HINT: Record<Accept, string> = {
  image: "JPG, PNG, WebP, GIF, SVG or AVIF, up to 15 MB",
  video: "MP4 or WebM, up to 100 MB",
  file: "PDF, up to 25 MB",
  any: "Images up to 15 MB, PDFs up to 25 MB, videos up to 100 MB",
};

export function MediaThumb({ media, height = 120 }: { media: Pick<Media, "kind" | "url" | "name">; height?: number }) {
  if (media.kind === "image") {
    return (
      <Box className="checker" h={height} style={{ overflow: "hidden" }}>
        <Image src={assetUrl(media.url)} alt={media.name} h={height} fit="contain" loading="lazy" />
      </Box>
    );
  }
  const Icon = media.kind === "video" ? IconVideo : IconFileTypePdf;
  return (
    <Center h={height} bg="var(--mantine-color-default-hover)">
      <ThemeIcon size={48} variant="light" radius="xl">
        <Icon size={26} />
      </ThemeIcon>
    </Center>
  );
}

/** Upload one file, refreshing the library. Returns the stored media or null. */
export function useUpload() {
  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);
  async function upload(file: File): Promise<Media | null> {
    setUploading(true);
    try {
      const { media } = await uploadMedia(file);
      qc.invalidateQueries({ queryKey: keys.media });
      return media;
    } catch (err) {
      notifications.show({ color: "red", title: `Couldn't upload ${file.name}`, message: errorMessage(err) });
      return null;
    } finally {
      setUploading(false);
    }
  }
  return { upload, uploading };
}

export function UploadDropzone({
  accept,
  onUploaded,
  multiple = false,
  compact = false,
}: {
  accept: Accept;
  onUploaded: (media: Media) => void;
  multiple?: boolean;
  compact?: boolean;
}) {
  const { upload, uploading } = useUpload();
  return (
    <Dropzone
      onDrop={async (files) => {
        for (const file of files) {
          const m = await upload(file);
          if (m) onUploaded(m);
        }
      }}
      onReject={(rejections) =>
        notifications.show({
          color: "red",
          title: "This file can't be used here",
          message: `${rejections[0]?.file.name}: use ${ACCEPT_HINT[accept]}.`,
        })
      }
      accept={ACCEPT_MIME[accept]}
      multiple={multiple}
      loading={uploading}
      radius="md"
    >
      <Group justify="center" gap="lg" mih={compact ? 90 : 180} style={{ pointerEvents: "none" }}>
        <Dropzone.Accept>
          <IconUpload size={40} stroke={1.5} color="var(--mantine-color-voith-6)" />
        </Dropzone.Accept>
        <Dropzone.Reject>
          <IconX size={40} stroke={1.5} color="var(--mantine-color-red-6)" />
        </Dropzone.Reject>
        <Dropzone.Idle>
          <IconPhoto size={40} stroke={1.5} color="var(--mantine-color-dimmed)" />
        </Dropzone.Idle>
        <div>
          <Text size={compact ? "sm" : "lg"} fw={500}>
            Drag {multiple ? "files" : "a file"} here or click to choose
          </Text>
          <Text size="sm" c="dimmed" mt={4}>
            {ACCEPT_HINT[accept]}
          </Text>
        </div>
      </Group>
    </Dropzone>
  );
}

/** Choose a file from the library, or upload a new one. */
export function MediaPicker({
  opened,
  onClose,
  accept,
  onSelect,
  current,
}: {
  opened: boolean;
  onClose: () => void;
  accept: Accept;
  onSelect: (media: Media) => void;
  current?: string;
}) {
  const [tab, setTab] = useState<"library" | "upload">("library");
  const [q, setQ] = useState("");
  const [debounced] = useDebouncedValue(q, 250);
  const [page, setPage] = useState(1);
  const kind: MediaKind | "" = accept === "any" ? "" : accept;
  const { data, isFetching } = useMedia({ q: debounced, kind, page, pageSize: 24 });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const choose = (m: Media) => {
    onSelect(m);
    onClose();
  };

  return (
    <Modal opened={opened} onClose={onClose} size="xl" title={accept === "image" ? "Choose an image" : "Choose a file"}>
      <Stack>
        <SegmentedControl
          value={tab}
          onChange={(v) => setTab(v as "library" | "upload")}
          data={[
            { value: "library", label: "Media library" },
            { value: "upload", label: "Upload new" },
          ]}
        />
        {tab === "upload" ? (
          <UploadDropzone accept={accept} onUploaded={choose} />
        ) : (
          <>
            <TextInput
              placeholder="Search by name or description"
              leftSection={<IconSearch size={16} />}
              rightSection={isFetching ? <Loader size="xs" /> : undefined}
              value={q}
              onChange={(e) => {
                setQ(e.currentTarget.value);
                setPage(1);
              }}
              data-autofocus
            />
            {data && data.items.length === 0 ? (
              <Stack align="center" py="xl" gap="xs">
                <Text c="dimmed">{debounced ? "Nothing matches your search." : "The library is empty."}</Text>
                <Text size="sm" c="dimmed">
                  Use “Upload new” to add a file.
                </Text>
              </Stack>
            ) : (
              <SimpleGrid cols={{ base: 2, sm: 3, md: 4 }} spacing="sm">
                {(data?.items ?? []).map((m) => (
                  <Card
                    key={m.id}
                    withBorder
                    padding={0}
                    className="hover-card"
                    component="button"
                    type="button"
                    onClick={() => choose(m)}
                    style={{
                      textAlign: "left",
                      cursor: "pointer",
                      outline: current === m.url ? "2px solid var(--mantine-color-voith-6)" : undefined,
                    }}
                  >
                    <AspectRatio ratio={4 / 3}>
                      <MediaThumb media={m} />
                    </AspectRatio>
                    <Box p={8}>
                      <Text size="xs" fw={500} truncate>
                        {m.name}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {m.width && m.height ? `${m.width}×${m.height} · ` : ""}
                        {formatBytes(m.bytes)}
                      </Text>
                    </Box>
                  </Card>
                ))}
              </SimpleGrid>
            )}
            {pages > 1 && (
              <Group justify="center">
                <Pagination value={page} onChange={setPage} total={pages} size="sm" />
              </Group>
            )}
          </>
        )}
      </Stack>
    </Modal>
  );
}
