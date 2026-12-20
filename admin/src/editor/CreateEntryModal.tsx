import { Button, Group, Modal, Stack, Text, TextInput } from "@mantine/core";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { ApiError, errorMessage } from "../api/client";
import { entryApi, useInvalidateEntries } from "../api/hooks";
import type { ContentType } from "../api/types";
import { SLUG_RE, slugify } from "../lib/format";

/** Ask for a name (and address), create the entry as a draft, then open it. */
export function CreateEntryModal({
  type,
  parentId,
  parentTitle,
  opened,
  onClose,
}: {
  type: ContentType;
  parentId?: string | null;
  parentTitle?: string;
  opened: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const invalidate = useInvalidateEntries();
  const titleField = type.fields.find((f) => f.name === type.titleField);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<{ title?: string; slug?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (opened) {
      setTitle("");
      setSlug("");
      setSlugTouched(false);
      setErrors({});
    }
  }, [opened]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!title.trim()) next.title = `Enter a ${titleField?.label.toLowerCase() ?? "name"}`;
    if (type.slugField && !SLUG_RE.test(slug)) next.slug = "Use lowercase letters, numbers and single dashes";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const data: Record<string, unknown> = {};
      if (type.titleField) data[type.titleField] = title.trim();
      if (type.slugField) data[type.slugField] = slug;
      const { entry } = await entryApi.create(type.name, data, parentId ?? null);
      invalidate();
      onClose();
      navigate(`/entries/${entry.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.body.field === type.slugField) setErrors({ slug: err.message });
      else setErrors({ form: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  const noun = type.label.toLowerCase();
  return (
    <Modal opened={opened} onClose={onClose} title={`New ${noun}${parentTitle ? ` in ${parentTitle}` : ""}`}>
      <form onSubmit={submit}>
        <Stack>
          <TextInput
            label={titleField?.label ?? "Name"}
            value={title}
            onChange={(e) => {
              const v = e.currentTarget.value;
              setTitle(v);
              if (!slugTouched) setSlug(slugify(v));
            }}
            error={errors.title}
            data-autofocus
            required
          />
          {type.slugField && (
            <TextInput
              label="URL slug"
              description="Part of the page address. Lowercase letters, numbers and dashes."
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.currentTarget.value.toLowerCase().replace(/\s+/g, "-"));
              }}
              error={errors.slug}
              required
            />
          )}
          {errors.form && (
            <Text c="red" size="sm">
              {errors.form}
            </Text>
          )}
          <Text size="xs" c="dimmed">
            It’s saved as a draft. Fill in the details, then publish it when it’s ready.
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              Create {noun}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
