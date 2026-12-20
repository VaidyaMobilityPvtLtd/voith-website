import { Alert, Anchor, Badge, Box, Card, Code, Group, Paper, SimpleGrid, Skeleton, Stack, Text, ThemeIcon, Title, UnstyledButton } from "@mantine/core";
import { IconAlertTriangle, IconBuildingFactory2, IconFlag, IconHome, IconInbox, IconPhoto, IconSettings, type Icon } from "@tabler/icons-react";
import { Link } from "react-router";
import { useDashboard, useMe, useTypeMap } from "../api/hooks";
import type { EntrySummary } from "../api/types";
import { StatusBadge } from "../editor/StatusBadge";
import { timeAgo } from "../lib/format";
import { typeIcon } from "../lib/icons";
import { Page, PageError } from "./common";

function hrefFor(e: EntrySummary, kind: string | undefined) {
  return kind === "singleton" ? `/content/${e.type}` : `/entries/${e.id}`;
}

function QuickLink({ to, icon: I, title, text, badge }: { to: string; icon: Icon; title: string; text: string; badge?: number }) {
  return (
    <UnstyledButton component={Link} to={to}>
      <Card withBorder className="hover-card" h="100%">
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <ThemeIcon variant="light" size={40} radius="md">
            <I size={22} />
          </ThemeIcon>
          {badge ? <Badge>{badge} new</Badge> : null}
        </Group>
        <Text fw={600} mt="sm">
          {title}
        </Text>
        <Text size="sm" c="dimmed">
          {text}
        </Text>
      </Card>
    </UnstyledButton>
  );
}

export function DashboardPage() {
  const { data, error, isLoading, refetch } = useDashboard();
  const { data: me } = useMe();
  const typeMap = useTypeMap();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  if (error) return <PageError error={error} onRetry={refetch} />;

  const row = (e: EntrySummary, by?: string | null) => {
    const t = typeMap.get(e.type);
    const I = typeIcon(t?.icon);
    return (
      <UnstyledButton key={e.id} component={Link} to={hrefFor(e, t?.kind)} py={8} px={4} style={{ borderRadius: 8, display: "block" }}>
        <Group wrap="nowrap" gap="sm">
          <ThemeIcon variant="default" size={32} radius="md">
            <I size={16} />
          </ThemeIcon>
          <Box style={{ flex: 1, minWidth: 0 }}>
            <Text size="sm" fw={500} truncate>
              {e.title}
            </Text>
            <Text size="xs" c="dimmed" truncate>
              {t?.kind === "collection" ? `${t.label} · ` : ""}
              {timeAgo(e.updatedAt)}
              {by ? ` by ${by}` : ""}
            </Text>
          </Box>
          <StatusBadge status={e.status} size="xs" />
        </Group>
      </UnstyledButton>
    );
  };

  return (
    <Page>
      <Stack gap={4} mb="xl">
        <Title order={2}>
          {greeting}
          {me?.name ? `, ${me.name.split(" ")[0]}` : ""}
        </Title>
        <Text c="dimmed">Edit any part of the website here. Changes go live when you publish them.</Text>
      </Stack>

      {data && !data.contentImported && (
        <Alert color="yellow" icon={<IconAlertTriangle size={18} />} title="The website's content hasn't been imported yet" mb="xl">
          Until it is, the website keeps showing its built-in content and most editors here start empty. In the project
          folder, run <Code>npm run seed --prefix server</Code>, then reload this page.
        </Alert>
      )}

      <SimpleGrid cols={{ base: 1, xs: 2, md: 3 }} spacing="md" mb="xl">
        <QuickLink to="/content/home" icon={IconHome} title="Landing page" text="Sections, order and every text on the home page" />
        <QuickLink to="/industries" icon={IconBuildingFactory2} title="Industries" text="Sectors, companies and brands" />
        <QuickLink to="/collections/milestone" icon={IconFlag} title="Milestones" text="News stories and articles" />
        <QuickLink to="/content/site" icon={IconSettings} title="Site settings" text="Menu, footer, contact details and values" />
        <QuickLink to="/media" icon={IconPhoto} title="Media library" text={`${data?.counts.media ?? "…"} files`} />
        <QuickLink to="/inbox" icon={IconInbox} title="Inbox" text="Messages from the contact form" badge={data?.unreadInquiries} />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <Paper withBorder p="md">
          <Group justify="space-between" mb="xs">
            <Text fw={650}>Waiting to be published</Text>
            {data && <Badge variant="light" color={data.pending.length ? "yellow" : "green"}>{data.pending.length}</Badge>}
          </Group>
          {isLoading ? (
            <Skeleton h={160} />
          ) : data?.pending.length ? (
            <Stack gap={0}>{data.pending.slice(0, 8).map((e) => row(e))}</Stack>
          ) : (
            <Text size="sm" c="dimmed" py="md">
              Everything is published. The website is up to date.
            </Text>
          )}
        </Paper>
        <Paper withBorder p="md">
          <Text fw={650} mb="xs">
            Recently edited
          </Text>
          {isLoading ? <Skeleton h={160} /> : <Stack gap={0}>{data?.recent.map((e) => row(e, e.updatedByName))}</Stack>}
          <Anchor component={Link} to="/industries" size="xs" mt="xs" display="block">
            Browse all content →
          </Anchor>
        </Paper>
      </SimpleGrid>
    </Page>
  );
}
