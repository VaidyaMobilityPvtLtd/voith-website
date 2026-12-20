import {
  ActionIcon,
  AppShell,
  Avatar,
  Badge,
  Box,
  Burger,
  Group,
  Kbd,
  Menu,
  NavLink as MantineNavLink,
  ScrollArea,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
  UnstyledButton,
  useComputedColorScheme,
  useMantineColorScheme,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { spotlight } from "@mantine/spotlight";
import {
  IconBuildingFactory2,
  IconChevronDown,
  IconExternalLink,
  IconFlag,
  IconInbox,
  IconLayoutDashboard,
  IconLogout,
  IconMoon,
  IconPhoto,
  IconSearch,
  IconSun,
  IconUser,
  IconUserShield,
  type Icon,
} from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { SITE_URL } from "../api/client";
import { logout, useDashboard, useMe, useSchemas } from "../api/hooks";
import { typeIcon } from "../lib/icons";
import { CommandPalette } from "./CommandPalette";

type NavItem = { to: string; label: string; icon: Icon; badge?: number; end?: boolean };

function NavSection({ title, items, onNavigate }: { title?: string; items: NavItem[]; onNavigate: () => void }) {
  const location = useLocation();
  return (
    <Box mb="sm">
      {title && (
        <Text size="xs" fw={700} c="dimmed" tt="uppercase" px="sm" mb={4} mt="xs" style={{ letterSpacing: 0.4 }}>
          {title}
        </Text>
      )}
      {items.map((item) => {
        const active = item.end
          ? location.pathname === item.to
          : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
        return (
          <MantineNavLink
            key={item.to}
            component={NavLink}
            to={item.to}
            label={item.label}
            active={active}
            onClick={onNavigate}
            leftSection={<item.icon size={18} stroke={1.6} />}
            rightSection={
              item.badge ? (
                <Badge size="sm" circle={item.badge < 10} variant="filled">
                  {item.badge}
                </Badge>
              ) : undefined
            }
            style={{ borderRadius: "var(--mantine-radius-md)" }}
          />
        );
      })}
    </Box>
  );
}

function ColorSchemeToggle() {
  const { setColorScheme } = useMantineColorScheme();
  const computed = useComputedColorScheme("light");
  return (
    <Tooltip label={computed === "dark" ? "Light mode" : "Dark mode"}>
      <ActionIcon
        variant="default"
        size="lg"
        aria-label="Toggle colour scheme"
        onClick={() => setColorScheme(computed === "dark" ? "light" : "dark")}
      >
        {computed === "dark" ? <IconSun size={18} /> : <IconMoon size={18} />}
      </ActionIcon>
    </Tooltip>
  );
}

export function AppLayout() {
  const [opened, { toggle, close }] = useDisclosure();
  const { data: me } = useMe();
  const { data: types } = useSchemas();
  const { data: dashboard } = useDashboard();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const singletons = (types ?? []).filter((t) => t.kind === "singleton");
  const website = singletons
    .filter((t) => t.group === "Site")
    .map((t) => ({ to: `/content/${t.name}`, label: t.label, icon: typeIcon(t.icon) }));
  const pages = singletons
    .filter((t) => t.group === "Pages")
    .map((t) => {
      const short = t.label.replace(/ page$/, "");
      // "Industries" is already the sectors & companies screen above.
      return { to: `/content/${t.name}`, label: short === "Industries" ? "Industries intro" : short, icon: typeIcon(t.icon) };
    });

  async function signOut() {
    await logout().catch(() => {});
    qc.clear();
    qc.setQueryData(["me"], null);
    navigate("/");
  }

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 264, breakpoint: "sm", collapsed: { mobile: !opened } }}
      padding={0}
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" aria-label="Menu" />
            <UnstyledButton component={NavLink} to="/" onClick={close}>
              <Group gap={10} wrap="nowrap">
                <ThemeIcon size={32} radius="md">
                  <Text fw={800} c="white">
                    V
                  </Text>
                </ThemeIcon>
                <Box visibleFrom="xs">
                  <Text fw={700} lh={1.1}>
                    VOITH
                  </Text>
                  <Text size="xs" c="dimmed" lh={1.1}>
                    Website admin
                  </Text>
                </Box>
              </Group>
            </UnstyledButton>
          </Group>

          <UnstyledButton
            onClick={() => spotlight.open()}
            visibleFrom="sm"
            px="sm"
            py={6}
            style={{
              border: "1px solid var(--mantine-color-default-border)",
              borderRadius: "var(--mantine-radius-md)",
              width: 340,
            }}
          >
            <Group justify="space-between" wrap="nowrap">
              <Group gap={8} wrap="nowrap">
                <IconSearch size={16} color="var(--mantine-color-dimmed)" />
                <Text size="sm" c="dimmed">
                  Find a page, company, story…
                </Text>
              </Group>
              <Group gap={2}>
                <Kbd size="xs">Ctrl</Kbd>
                <Kbd size="xs">K</Kbd>
              </Group>
            </Group>
          </UnstyledButton>

          <Group gap="xs" wrap="nowrap">
            <ActionIcon variant="default" size="lg" hiddenFrom="sm" onClick={() => spotlight.open()} aria-label="Search">
              <IconSearch size={18} />
            </ActionIcon>
            <Tooltip label="Open the website">
              <ActionIcon
                variant="default"
                size="lg"
                component="a"
                href={SITE_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Open the website"
              >
                <IconExternalLink size={18} />
              </ActionIcon>
            </Tooltip>
            <ColorSchemeToggle />
            <Menu position="bottom-end" width={220}>
              <Menu.Target>
                <UnstyledButton aria-label="Account menu">
                  <Group gap={6} wrap="nowrap">
                    <Avatar size={34} radius="xl" color="voith" name={me?.name} />
                    <IconChevronDown size={14} />
                  </Group>
                </UnstyledButton>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Label>
                  <Text size="sm" fw={600} c="var(--mantine-color-text)" truncate>
                    {me?.name}
                  </Text>
                  <Text size="xs" c="dimmed" truncate>
                    {me?.email} · {me?.role === "admin" ? "Admin" : "Editor"}
                  </Text>
                </Menu.Label>
                <Menu.Divider />
                <Menu.Item leftSection={<IconUser size={16} />} component={NavLink} to="/account">
                  Your account
                </Menu.Item>
                <Menu.Item leftSection={<IconLogout size={16} />} color="red" onClick={signOut}>
                  Sign out
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="sm">
        <AppShell.Section grow component={ScrollArea} scrollbarSize={6}>
          <NavSection
            items={[{ to: "/", label: "Dashboard", icon: IconLayoutDashboard, end: true }]}
            onNavigate={close}
          />
          {types ? (
            <>
              <NavSection title="Website" items={website} onNavigate={close} />
              <NavSection
                title="Content"
                items={[
                  { to: "/industries", label: "Industries", icon: IconBuildingFactory2 },
                  { to: "/collections/milestone", label: "Milestones", icon: IconFlag },
                ]}
                onNavigate={close}
              />
              <NavSection title="Pages" items={pages} onNavigate={close} />
            </>
          ) : (
            <Stack gap={8} p="sm">
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} h={28} />
              ))}
            </Stack>
          )}
          <NavSection
            title="Library"
            items={[
              { to: "/media", label: "Media", icon: IconPhoto },
              { to: "/inbox", label: "Inbox", icon: IconInbox, badge: dashboard?.unreadInquiries || undefined },
            ]}
            onNavigate={close}
          />
          {me?.role === "admin" && (
            <NavSection
              title="Admin"
              items={[{ to: "/users", label: "Users", icon: IconUserShield }]}
              onNavigate={close}
            />
          )}
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main className="app-main">
        <Outlet />
      </AppShell.Main>
      <CommandPalette />
    </AppShell>
  );
}
