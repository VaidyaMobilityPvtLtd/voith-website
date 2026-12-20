import { ActionIcon, Badge, Button, Group, Input, Stack, Textarea, TextInput, Tooltip } from "@mantine/core";
import { IconPlus, IconX } from "@tabler/icons-react";
import { useEffect, useRef } from "react";
import type { ListField } from "../../api/types";
import { joinPath, moveItem } from "../../lib/data";
import { useFormActions } from "../context";
import type { FieldProps } from "../FieldInput";
import { notifyRemoved } from "./ListInput";
import { SortableItem, SortableList, useItemKeys } from "./sortable";

/** A reorderable list of plain text lines or paragraphs. */
export function StringListInput({ field, value, path }: FieldProps<ListField>) {
  const { setAt, errors } = useFormActions();
  const items = Array.isArray(value) ? (value as unknown[]).map((v) => (typeof v === "string" ? v : "")) : [];
  const keys = useItemKeys(items.length);
  const focusKey = useRef<string | null>(null);
  const inputs = useRef(new Map<string, HTMLInputElement | HTMLTextAreaElement>());
  const noun = field.itemName ?? "item";
  const multiline = field.itemType === "textarea";
  const canAdd = !field.fixed && (field.max === undefined || items.length < field.max);

  useEffect(() => {
    if (focusKey.current) {
      inputs.current.get(focusKey.current)?.focus();
      focusKey.current = null;
    }
  });

  function insertAt(at: number) {
    focusKey.current = keys.insert(at);
    setAt(path, [...items.slice(0, at), "", ...items.slice(at)]);
  }
  function remove(i: number) {
    const before = items;
    const beforeKeys = [...keys.keys];
    keys.remove(i);
    setAt(path, items.filter((_, j) => j !== i));
    if (before[i].trim()) {
      notifyRemoved(noun, () => {
        keys.reset(beforeKeys);
        setAt(path, before);
      });
    }
  }
  function move(from: number, to: number) {
    keys.move(from, to);
    setAt(path, moveItem(items, from, to));
  }

  return (
    <Input.Wrapper
      label={
        <Group gap={8} component="span">
          <span>{field.label}</span>
          <Badge size="sm" variant="default" radius="sm">
            {items.length}
          </Badge>
        </Group>
      }
      description={field.help}
      error={errors[path]}
      withAsterisk={field.required}
    >
      <Stack gap={6} mt={6}>
        <SortableList keys={keys.keys} onMove={move}>
          {items.map((item, i) => {
            const key = keys.keys[i];
            const itemPath = joinPath(path, i);
            const props = {
              value: item,
              error: errors[itemPath],
              placeholder: `${noun.charAt(0).toUpperCase()}${noun.slice(1)} ${i + 1}`,
              "aria-label": `${field.label} ${i + 1}`,
              style: { flex: 1 },
            };
            return (
              <SortableItem key={key} id={key}>
                {(handle) => (
                  <Group gap={6} wrap="nowrap" align={multiline ? "flex-start" : "center"}>
                    <div style={{ paddingTop: multiline ? 8 : 0 }}>{handle}</div>
                    {multiline ? (
                      <Textarea
                        {...props}
                        ref={(el) => {
                          if (el) inputs.current.set(key, el);
                        }}
                        autosize
                        minRows={2}
                        maxRows={16}
                        onChange={(e) => setAt(itemPath, e.currentTarget.value)}
                      />
                    ) : (
                      <TextInput
                        {...props}
                        ref={(el) => {
                          if (el) inputs.current.set(key, el);
                        }}
                        onChange={(e) => setAt(itemPath, e.currentTarget.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && canAdd) {
                            e.preventDefault();
                            insertAt(i + 1);
                          }
                          if (e.key === "Backspace" && item === "" && items.length > 0 && !field.fixed) {
                            e.preventDefault();
                            const prev = keys.keys[i - 1];
                            remove(i);
                            if (prev) focusKey.current = prev;
                          }
                        }}
                      />
                    )}
                    {!field.fixed && (
                      <Tooltip label="Remove">
                        <ActionIcon variant="subtle" color="gray" onClick={() => remove(i)} aria-label={`Remove ${noun} ${i + 1}`}>
                          <IconX size={16} />
                        </ActionIcon>
                      </Tooltip>
                    )}
                  </Group>
                )}
              </SortableItem>
            );
          })}
        </SortableList>
        {canAdd && (
          <Group>
            <Button
              variant="subtle"
              size="compact-sm"
              leftSection={<IconPlus size={14} />}
              onClick={() => insertAt(items.length)}
            >
              Add {noun}
            </Button>
          </Group>
        )}
      </Stack>
    </Input.Wrapper>
  );
}
