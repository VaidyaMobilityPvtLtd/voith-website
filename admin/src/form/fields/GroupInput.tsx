import { Badge, Box, Collapse, Group, Paper, Text, UnstyledButton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconChevronDown } from "@tabler/icons-react";
import type { GroupField } from "../../api/types";
import { errorsUnder } from "../../lib/data";
import { useFormActions } from "../context";
import type { FieldProps } from "../FieldInput";
import { FieldGrid } from "../FieldGrid";

/** A titled box of related fields; top-level groups render as page sections. */
export function GroupInput({ field, value, path }: FieldProps<GroupField>) {
  const { errors } = useFormActions();
  const nested = path.includes(".");
  const [open, { toggle }] = useDisclosure(!field.collapsed);
  const errorCount = errorsUnder(errors, path);

  if (!nested) {
    // Top level: a plain section, so a tab holding one group reads as a page.
    return (
      <Box>
        <Group gap={8} mb={field.help ? 2 : "sm"}>
          <Text fw={650} size="lg">
            {field.label}
          </Text>
          {errorCount > 0 && (
            <Badge color="red" variant="light" size="sm">
              {errorCount} to fix
            </Badge>
          )}
        </Group>
        {field.help && (
          <Text size="sm" c="dimmed" mb="md">
            {field.help}
          </Text>
        )}
        <FieldGrid fields={field.fields} value={value} path={path} />
      </Box>
    );
  }

  return (
    <Paper withBorder radius="md" p={0}>
      <UnstyledButton onClick={toggle} w="100%" px="md" py="sm" aria-expanded={open}>
        <Group justify="space-between" wrap="nowrap">
          <Box>
            <Group gap={8}>
              <Text fw={600} size="sm">
                {field.label}
              </Text>
              {errorCount > 0 && (
                <Badge color="red" variant="light" size="xs">
                  {errorCount} to fix
                </Badge>
              )}
            </Group>
            {field.help && (
              <Text size="xs" c="dimmed">
                {field.help}
              </Text>
            )}
          </Box>
          <IconChevronDown
            size={16}
            style={{ transform: open ? "rotate(180deg)" : undefined, transition: "transform 150ms" }}
          />
        </Group>
      </UnstyledButton>
      <Collapse expanded={open || errorCount > 0}>
        <Box px="md" pb="md" pt={4}>
          <FieldGrid fields={field.fields} value={value} path={path} />
        </Box>
      </Collapse>
    </Paper>
  );
}
