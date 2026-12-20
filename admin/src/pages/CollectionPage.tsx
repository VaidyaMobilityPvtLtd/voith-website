import { useParams } from "react-router";
import { useTypeMap } from "../api/hooks";
import { EntryList } from "../editor/EntryList";
import { NotFoundPage } from "./NotFoundPage";
import { Page, PageHeader, PageLoader } from "./common";

/** A top-level collection, e.g. Milestones. */
export function CollectionPage() {
  const { type: typeName = "" } = useParams();
  const typeMap = useTypeMap();
  if (typeMap.size === 0) return <PageLoader />;
  const type = typeMap.get(typeName);
  if (!type || type.kind !== "collection" || type.parent) return <NotFoundPage />;
  return (
    <Page size="md">
      <PageHeader title={type.pluralLabel ?? type.label} description={type.description} />
      <EntryList type={type} parentId={null} />
    </Page>
  );
}
