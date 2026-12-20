import { useNavigate, useParams } from "react-router";
import { useEntry, useSchemas, useTypeMap } from "../api/hooks";
import { EntryEditor, type ExtraTab } from "../editor/EntryEditor";
import { EntryList } from "../editor/EntryList";
import { PageError, PageLoader } from "./common";

/** Edit one collection entry (sector, company, brand, milestone). */
export function EntryPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data, error, isLoading, refetch } = useEntry(id);
  const { data: types } = useSchemas();
  const typeMap = useTypeMap();

  if (isLoading || !types) return <PageLoader />;
  if (error || !data) return <PageError error={error} onRetry={refetch} />;
  const { entry, children } = data;
  const type = typeMap.get(entry.type);
  if (!type) return <PageError error={new Error(`Unknown content type ${entry.type}`)} />;

  const inIndustries = ["sector", "company", "brand"].includes(type.name);
  const listTo = inIndustries ? "/industries" : `/collections/${type.name}`;
  const crumbs = [
    { label: "Dashboard", to: "/" },
    { label: inIndustries ? "Industries" : (type.pluralLabel ?? type.label), to: listTo },
    ...entry.parents.map((p) => ({ label: p.title, to: `/entries/${p.id}` })),
    { label: entry.title },
  ];

  const extraTabs: ExtraTab[] = types
    .filter((t) => t.parent === type.name)
    .map((child) => ({
      value: `children:${child.name}`,
      label: child.pluralLabel ?? child.label,
      badge: children[child.name] ?? 0,
      content: <EntryList type={child} parentId={entry.id} parentTitle={entry.title} />,
    }));

  return (
    <EntryEditor
      key={entry.id}
      initial={entry}
      type={type}
      crumbs={crumbs}
      extraTabs={extraTabs}
      onDeleted={() => setTimeout(() => navigate(entry.parents.length ? `/entries/${entry.parents[entry.parents.length - 1].id}` : listTo), 0)}
    />
  );
}
