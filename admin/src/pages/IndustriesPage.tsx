import { Accordion, Avatar, Badge, Box, Button, Group, Skeleton, Stack, Text } from "@mantine/core";
import { IconPencil } from "@tabler/icons-react";
import { Link } from "react-router";
import { assetUrl } from "../api/client";
import { useEntries, useTypeMap } from "../api/hooks";
import { EntryList } from "../editor/EntryList";
import { StatusBadge } from "../editor/StatusBadge";
import { Page, PageHeader } from "./common";

/** Sectors → companies → brands, with drag-to-reorder at each level. */
export function IndustriesPage() {
  const typeMap = useTypeMap();
  const { data: sectors, isLoading } = useEntries("sector", null);
  const { data: brands } = useEntries("brand");
  const sectorType = typeMap.get("sector");
  const companyType = typeMap.get("company");

  const brandCount = new Map<string, number>();
  for (const b of brands ?? []) if (b.parentId) brandCount.set(b.parentId, (brandCount.get(b.parentId) ?? 0) + 1);

  return (
    <Page size="md">
      <PageHeader
        title="Industries"
        description="The four sectors and the companies and brands inside them. Open a company to edit its page and its brands."
      />
      {isLoading || !sectorType || !companyType ? (
        <Stack>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} h={72} radius="lg" />
          ))}
        </Stack>
      ) : (
        <Accordion multiple variant="separated" radius="lg" defaultValue={sectors?.[0] ? [sectors[0].id] : []}>
          {(sectors ?? []).map((s) => (
            <Accordion.Item key={s.id} value={s.id}>
              <Accordion.Control>
                <Group wrap="nowrap" gap="md">
                  <Avatar src={assetUrl(s.image)} radius="md" size={48} color="voith">
                    {s.title.charAt(0)}
                  </Avatar>
                  <Box style={{ flex: 1, minWidth: 0 }}>
                    <Group gap={8}>
                      <Text fw={650}>{s.title}</Text>
                      <StatusBadge status={s.status} size="xs" />
                    </Group>
                    <Text size="sm" c="dimmed" truncate>
                      {s.subtitle}
                    </Text>
                  </Box>
                </Group>
              </Accordion.Control>
              <Accordion.Panel>
                <Group justify="space-between" mb="sm">
                  <Text size="sm" fw={600} c="dimmed">
                    Companies
                  </Text>
                  <Button component={Link} to={`/entries/${s.id}`} size="xs" variant="default" leftSection={<IconPencil size={14} />}>
                    Edit sector page
                  </Button>
                </Group>
                <EntryList
                  type={companyType}
                  parentId={s.id}
                  parentTitle={s.title}
                  renderExtra={(c) =>
                    brandCount.get(c.id) ? (
                      <Badge variant="default" size="sm" visibleFrom="xs">
                        {brandCount.get(c.id)} brands
                      </Badge>
                    ) : null
                  }
                />
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>
      )}
    </Page>
  );
}
