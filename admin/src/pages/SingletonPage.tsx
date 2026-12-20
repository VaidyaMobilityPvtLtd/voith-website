import { useParams } from "react-router";
import { useSingleton, useTypeMap } from "../api/hooks";
import { EntryEditor } from "../editor/EntryEditor";
import { NotFoundPage } from "./NotFoundPage";
import { PageError, PageLoader } from "./common";

export function SingletonPage() {
  const { type: typeName = "" } = useParams();
  const typeMap = useTypeMap();
  const type = typeMap.get(typeName);
  const { data, error, isLoading, refetch } = useSingleton(typeName);
  if (typeMap.size > 0 && (!type || type.kind !== "singleton")) return <NotFoundPage />;
  if (isLoading || !type) return <PageLoader />;
  if (error || !data) return <PageError error={error} onRetry={refetch} />;
  return (
    <EntryEditor
      key={data.id}
      initial={data}
      type={type}
      crumbs={[{ label: "Dashboard", to: "/" }, { label: type.group === "Pages" ? "Pages" : "Website" }, { label: type.label }]}
    />
  );
}
