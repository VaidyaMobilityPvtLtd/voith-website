import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Collapse,
  Group,
  Input,
  Menu,
  Paper,
  Stack,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconArrowDown,
  IconArrowUp,
  IconChevronDown,
  IconCopy,
  IconDots,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useState } from "react";
import type { Field, ListField } from "../../api/types";
import { errorsUnder, joinPath, moveItem } from "../../lib/data";
import { useFormActions } from "../context";
import { emptyValue, itemTitle } from "../empty";
import type { FieldProps } from "../FieldInput";
import { FieldGrid } from "../FieldGrid";
import { SortableItem, SortableList, useItemKeys } from "./sortable";

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Show an "Undo" notification after removing something from a list. */
export function notifyRemoved(what: string, undo: () => void) {
  const id = `removed-${Date.now()}`;
  notifications.show({
    id,
    message: (
      <Group justify="space-between" wrap="nowrap" gap="sm">
        <Text size="sm">{cap(what)} removed</Text>
        <Button
          size="compact-xs"
          variant="light"
          onClick={() => {
            undo();
            notifications.hide(id);
          }}
        >
          Undo
        </Button>
      </Group>
    ),
    autoClose: 6000,
  });
}

/** A reorderable list of cards, one per item, each with its own fields. */
export function ListInput({ field, value, path }: FieldProps<ListField>) {
  const { setAt, errors } = useFormActions();
  const items = Array.isArray(value) ? value : [];
  const of = field.of as Field[];
  const keys = useItemKeys(items.length);
  const [open, setOpen] = useState<Set<string>>(() => new Set(items.length <= 2 ? keys.keys : []));
  const noun = field.itemName ?? "item";
  const canAdd = !field.fixed && (field.max === undefined || items.length < field.max);
  const listError = errors[path];

  const toggle = (key: string) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  function add() {
    const key = keys.insert(items.length);
    setAt(path, [...items, emptyValue(of)]);
    setOpen((s) => new Set(s).add(key));
  }
  function duplicate(i: number) {
    const key = keys.insert(i + 1);
    const copy = structuredClone(items[i]);
    setAt(path, [...items.slice(0, i + 1), copy, ...items.slice(i + 1)]);
    setOpen((s) => new Set(s).add(key));
  }
  function remove(i: number) {
    const before = items;
    const beforeKeys = [...keys.keys];
    keys.remove(i);
    setAt(path, items.filter((_, j) => j !== i));
    notifyRemoved(noun, () => {
      keys.reset(beforeKeys);
      setAt(path, before);
    });
  }
  function move(from: number, to: number) {
    if (to < 0 || to >= items.length) return;
    keys.move(from, to);
    setAt(path, moveItem(items, from, to));
  }

  const allOpen = items.length > 0 && keys.keys.every((k) => open.has(k));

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
      error={listError}
      withAsterisk={field.required}
      styles={{ label: { width: "100%" } }}
    >
      <Stack gap={8} mt={6}>
        {items.length > 2 && (
          <Group justify="flex-end" mt={-30} mb={-4}>
            <Button
              size="compact-xs"
              variant="subtle"
              color="gray"
              onClick={() => setOpen(allOpen ? new Set() : new Set(keys.keys))}
            >
              {allOpen ? "Collapse all" : "Expand all"}
            </Button>
          </Group>
        )}
        <SortableList keys={keys.keys} onMove={move}>
          {items.map((item, i) => {
            const key = keys.keys[i];
            const itemPath = joinPath(path, i);
            const errorCount = errorsUnder(errors, itemPath);
            const expanded = open.has(key) || errorCount > 0;
            const title = itemTitle(of, item, field.itemLabel, `${cap(noun)} ${i + 1}`);
            return (
              <SortableItem key={key} id={key}>
                {(handle) => (
                  <Paper withBorder radius="md" p={0}>
                    <Group gap={6} px={8} py={6} wrap="nowrap">
                      {handle}
                      <UnstyledButton onClick={() => toggle(key)} style={{ flex: 1, minWidth: 0 }} aria-expanded={expanded}>
                        <Group gap={8} wrap="nowrap">
                          <Text size="sm" c="dimmed" w={22} ta="right" style={{ flexShrink: 0 }}>
                            {i + 1}
                          </Text>
                          <Text size="sm" fw={500} truncate>
                            {title}
                          </Text>
                          {errorCount > 0 && (
                            <Badge color="red" variant="light" size="xs" style={{ flexShrink: 0 }}>
                              {errorCount} to fix
                            </Badge>
                          )}
                        </Group>
                      </UnstyledButton>
                      <ActionIcon variant="subtle" color="gray" onClick={() => toggle(key)} aria-label={expanded ? "Collapse" : "Expand"}>
                        <IconChevronDown
                          size={16}
                          style={{ transform: expanded ? "rotate(180deg)" : undefined, transition: "transform 150ms" }}
                        />
                      </ActionIcon>
                      <Menu position="bottom-end" withinPortal>
                        <Menu.Target>
                          <ActionIcon variant="subtle" color="gray" aria-label={`Actions for ${title}`}>
                            <IconDots size={16} />
                          </ActionIcon>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item leftSection={<IconArrowUp size={14} />} disabled={i === 0} onClick={() => move(i, i - 1)}>
                            Move up
                          </Menu.Item>
                          <Menu.Item
                            leftSection={<IconArrowDown size={14} />}
                            disabled={i === items.length - 1}
                            onClick={() => move(i, i + 1)}
                          >
                            Move down
                          </Menu.Item>
                          {canAdd && (
                            <Menu.Item leftSection={<IconCopy size={14} />} onClick={() => duplicate(i)}>
                              Duplicate
                            </Menu.Item>
                          )}
                          {!field.fixed && (
                            <>
                              <Menu.Divider />
                              <Menu.Item color="red" leftSection={<IconTrash size={14} />} onClick={() => remove(i)}>
                                Remove
                              </Menu.Item>
                            </>
                          )}
                        </Menu.Dropdown>
                      </Menu>
                    </Group>
                    <Collapse expanded={expanded}>
                      <Box px="md" pb="md" pt={6} style={{ borderTop: "1px solid var(--mantine-color-default-border)" }}>
                        <FieldGrid fields={of} value={item} path={itemPath} />
                      </Box>
                    </Collapse>
                  </Paper>
                )}
              </SortableItem>
            );
          })}
        </SortableList>
        {items.length === 0 && (
          <Paper withBorder radius="md" p="md" style={{ borderStyle: "dashed" }}>
            <Text size="sm" c="dimmed" ta="center">
              No {noun}s yet.
            </Text>
          </Paper>
        )}
        {canAdd && (
          <Group>
            <Button variant="light" leftSection={<IconPlus size={16} />} onClick={add} size="sm">
              Add {noun}
            </Button>
          </Group>
        )}
      </Stack>
    </Input.Wrapper>
  );
}
