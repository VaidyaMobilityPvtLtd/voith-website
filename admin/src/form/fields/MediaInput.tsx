import { ActionIcon, Box, Button, Collapse, Group, Image, Input, Paper, Stack, Text, TextInput, Tooltip } from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import { useDisclosure } from "@mantine/hooks";
import { IconExternalLink, IconFileTypePdf, IconLink, IconPhoto, IconTrash, IconVideo } from "@tabler/icons-react";
import { useState } from "react";
import { assetUrl } from "../../api/client";
import type { ScalarField } from "../../api/types";
import { ACCEPT_MIME, MediaPicker, useUpload, type Accept } from "../../media/MediaPicker";
import { useFormActions } from "../context";
import type { FieldProps } from "../FieldInput";

function kindOf(url: string): "image" | "video" | "file" {
  const clean = url.split("?")[0].toLowerCase();
  if (/\.(mp4|webm|mov)$/.test(clean) || clean.includes("/video/upload/")) return "video";
  if (/\.pdf$/.test(clean)) return "file";
  return "image";
}

function fileName(url: string) {
  const last = url.split("?")[0].split("/").pop() ?? url;
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

/** Image, video or PDF: preview, choose from the library, upload (or drop), or paste a link. */
export function MediaInput({ field, value, path }: FieldProps<ScalarField>) {
  const { setAt, errors } = useFormActions();
  const url = typeof value === "string" ? value : "";
  const accept: Accept = field.type === "image" ? "image" : (field.accept ?? "any");
  const [picker, { open, close }] = useDisclosure(false);
  const [showLink, setShowLink] = useState(false);
  const { upload, uploading } = useUpload();
  const kind = url ? kindOf(url) : accept === "video" ? "video" : accept === "file" ? "file" : "image";
  const preview = assetUrl(url);
  const [broken, setBroken] = useState(false);

  return (
    <Input.Wrapper label={field.label} description={field.help} error={errors[path]} withAsterisk={field.required}>
      <Stack gap={6} mt={4}>
        <Dropzone
          onDrop={async (files) => {
            const m = files[0] && (await upload(files[0]));
            if (m) setAt(path, m.url);
          }}
          accept={ACCEPT_MIME[accept]}
          multiple={false}
          activateOnClick={false}
          loading={uploading}
          p={0}
          radius="md"
          styles={{ root: { borderWidth: 1, borderStyle: url ? "solid" : "dashed" } }}
        >
          <Group gap="md" p={8} wrap="nowrap" align="center">
            <Paper
              className="checker"
              w={field.type === "image" ? 112 : 64}
              h={field.type === "image" ? 84 : 64}
              radius="sm"
              style={{ overflow: "hidden", flexShrink: 0, display: "grid", placeItems: "center" }}
            >
              {url && kind === "image" && !broken ? (
                <Image src={preview} alt="" w="100%" h="100%" fit="contain" onError={() => setBroken(true)} onLoad={() => setBroken(false)} />
              ) : kind === "video" ? (
                <IconVideo size={26} color="var(--mantine-color-dimmed)" />
              ) : kind === "file" ? (
                <IconFileTypePdf size={26} color="var(--mantine-color-dimmed)" />
              ) : (
                <IconPhoto size={26} color="var(--mantine-color-dimmed)" />
              )}
            </Paper>
            <Box style={{ flex: 1, minWidth: 0 }}>
              {url ? (
                <>
                  <Text size="sm" fw={500} truncate>
                    {fileName(url)}
                  </Text>
                  <Text size="xs" c={broken ? "red" : "dimmed"} truncate>
                    {broken
                      ? url.startsWith("/") && !url.startsWith("/uploads/")
                        ? "No preview: this file lives on the website, which isn't reachable right now."
                        : "This image can't be loaded. Check the link."
                      : url}
                  </Text>
                </>
              ) : (
                <Text size="sm" c="dimmed">
                  No {kind === "image" ? "image" : "file"} yet. Choose one, or drop a file here.
                </Text>
              )}
              <Group gap={6} mt={6}>
                <Button size="compact-sm" variant="light" onClick={open}>
                  {url ? "Replace" : "Choose"}
                </Button>
                <Tooltip label="Paste a link instead">
                  <ActionIcon variant="subtle" color="gray" onClick={() => setShowLink((s) => !s)} aria-label="Edit link">
                    <IconLink size={16} />
                  </ActionIcon>
                </Tooltip>
                {url && preview && (
                  <Tooltip label="Open in a new tab">
                    <ActionIcon
                      variant="subtle"
                      color="gray"
                      component="a"
                      href={preview}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Open file"
                    >
                      <IconExternalLink size={16} />
                    </ActionIcon>
                  </Tooltip>
                )}
                {url && (
                  <Tooltip label="Remove">
                    <ActionIcon variant="subtle" color="red" onClick={() => setAt(path, "")} aria-label="Remove file">
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Tooltip>
                )}
              </Group>
            </Box>
          </Group>
        </Dropzone>
        <Collapse expanded={showLink}>
          <TextInput
            size="xs"
            placeholder={field.type === "image" ? "/path/on/the/site.jpg" : "https://… or /path/on/the/site.pdf"}
            value={url}
            onChange={(e) => setAt(path, e.currentTarget.value)}
            description={
              field.type === "image"
                ? "A path to an image in the website's public folder, or a Cloudinary link. Images on other websites can't be shown; upload them instead."
                : "A full address, or a path to a file in the website's public folder."
            }
          />
        </Collapse>
      </Stack>
      <MediaPicker opened={picker} onClose={close} accept={accept} current={url} onSelect={(m) => setAt(path, m.url)} />
    </Input.Wrapper>
  );
}
