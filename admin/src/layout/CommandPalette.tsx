import { Spotlight, type SpotlightActionData, type SpotlightActionGroupData } from "@mantine/spotlight";
import {
  type Icon,
  IconBuildingFactory2,
  IconFlag,
  IconInbox,
  IconLayoutDashboard,
  IconPhoto,
  IconSearch,
  IconUser,
  IconUserShield,
} from "@tabler/icons-react";
import { useNavigate } from "react-router";
import { useEntries, useMe, useSchemas, useTypeMap } from "../api/hooks";
import { typeIcon } from "../lib/icons";

/** Ctrl/Cmd+K: jump to any page, company, brand or story. */
export function CommandPalette() {
  const navigate = useNavigate();
  const { data: types } = useSchemas();
  const typeMap = useTypeMap();
  const { data: me } = useMe();
  const { data: entries } = useEntries(undefined);

  const go = (to: string) => () => navigate(to);
  const icon = (I: Icon) => <I size={20} stroke={1.5} />;

  const general: SpotlightActionData[] = [
    { id: "dashboard", label: "Dashboard", onClick: go("/"), leftSection: icon(IconLayoutDashboard) },
    { id: "industries", label: "Industries", description: "Sectors, companies and brands", onClick: go("/industries"), leftSection: icon(IconBuildingFactory2) },
    { id: "milestones", label: "Milestones", description: "News stories", onClick: go("/collections/milestone"), leftSection: icon(IconFlag) },
    { id: "media", label: "Media library", onClick: go("/media"), leftSection: icon(IconPhoto) },
    { id: "inbox", label: "Inbox", description: "Contact form messages", onClick: go("/inbox"), leftSection: icon(IconInbox) },
    { id: "account", label: "Your account", onClick: go("/account"), leftSection: icon(IconUser) },
    ...(me?.role === "admin"
      ? [{ id: "users", label: "Users", onClick: go("/users"), leftSection: icon(IconUserShield) }]
      : []),
  ];

  const pages: SpotlightActionData[] = (types ?? [])
    .filter((t) => t.kind === "singleton")
    .map((t) => ({
      id: `type:${t.name}`,
      label: t.label,
      description: t.description,
      keywords: [t.name, t.group],
      onClick: go(`/content/${t.name}`),
      leftSection: icon(typeIcon(t.icon)),
    }));

  const items: SpotlightActionData[] = (entries ?? [])
    .filter((e) => typeMap.get(e.type)?.kind === "collection")
    .map((e) => {
      const t = typeMap.get(e.type);
      return {
        id: `entry:${e.id}`,
        label: e.title,
        description: [t?.label, e.subtitle].filter(Boolean).join(" · "),
        keywords: [e.slug ?? "", t?.label ?? ""],
        onClick: go(`/entries/${e.id}`),
        leftSection: icon(typeIcon(t?.icon)),
      };
    });

  const actions: SpotlightActionGroupData[] = [
    { group: "Go to", actions: general },
    { group: "Website & pages", actions: pages },
    { group: "Companies, brands & stories", actions: items },
  ];

  return (
    <Spotlight
      actions={actions}
      shortcut={["mod + K", "/"]}
      limit={12}
      nothingFound="Nothing found"
      highlightQuery
      scrollable
      maxHeight={480}
      searchProps={{ leftSection: <IconSearch size={18} />, placeholder: "Find a page, company, brand or story…" }}
    />
  );
}
