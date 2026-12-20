import { Badge, Button, Group, Paper, Stack, Switch, Text } from "@mantine/core";
import { IconEyeOff, IconPencil } from "@tabler/icons-react";
import type { Field, Json, ListField, SelectField } from "../../api/types";
import { joinPath, moveItem } from "../../lib/data";
import { useFormActions } from "../context";
import type { FieldProps } from "../FieldInput";
import { SortableItem, SortableList, useItemKeys } from "./sortable";

/**
 * The landing page's section manager: drag to reorder, switch to show/hide,
 * and jump straight to a section's content.
 */
export function SectionOrderInput({ field, value, path }: FieldProps<ListField>) {
  const { setAt, errors, jumpToField } = useFormActions();
  const items = (Array.isArray(value) ? value : []) as Json[];
  const keys = useItemKeys(items.length);
  const keyField = (field.of as Field[]).find((f) => f.name === "key") as SelectField | undefined;
  const labelOf = (k: unknown) => keyField?.options.find((o) => o.value === k)?.label ?? String(k);
  const shown = items.filter((s) => s.enabled === true).length;

  function move(from: number, to: number) {
    keys.move(from, to);
    setAt(path, moveItem(items, from, to));
  }

  return (
    <Stack gap="sm">
      <Group justify="space-between" align="flex-end">
        <div>
          <Text fw={650} size="lg">
            {field.label}
          </Text>
          <Text size="sm" c="dimmed">
            {field.help}
          </Text>
        </div>
        <Badge variant="light" size="lg">
          {shown} of {items.length} shown
        </Badge>
      </Group>
      {errors[path] && (
        <Text c="red" size="sm">
          {errors[path]}
        </Text>
      )}
      <SortableList keys={keys.keys} onMove={move}>
        <Stack gap={8}>
          {items.map((section, i) => {
            const key = keys.keys[i];
            const enabled = section.enabled === true;
            return (
              <SortableItem key={key} id={key}>
                {(handle) => (
                  <Paper withBorder radius="md" px="sm" py={10} style={{ opacity: enabled ? 1 : 0.65 }}>
                    <Group justify="space-between" wrap="nowrap">
                      <Group gap="sm" wrap="nowrap">
                        {handle}
                        <Text size="sm" c="dimmed" w={20} ta="right">
                          {i + 1}
                        </Text>
                        <Text fw={500}>{labelOf(section.key)}</Text>
                        {!enabled && (
                          <Badge size="sm" color="gray" variant="light" leftSection={<IconEyeOff size={12} />}>
                            Hidden
                          </Badge>
                        )}
                      </Group>
                      <Group gap="md" wrap="nowrap">
                        {jumpToField && typeof section.key === "string" && (
                          <Button
                            size="compact-sm"
                            variant="subtle"
                            leftSection={<IconPencil size={14} />}
                            onClick={() => jumpToField(section.key as string)}
                          >
                            Edit
                          </Button>
                        )}
                        <Switch
                          checked={enabled}
                          onChange={(e) => setAt(joinPath(joinPath(path, i), "enabled"), e.currentTarget.checked)}
                          aria-label={`Show ${labelOf(section.key)}`}
                        />
                      </Group>
                    </Group>
                  </Paper>
                )}
              </SortableItem>
            );
          })}
        </Stack>
      </SortableList>
    </Stack>
  );
}
