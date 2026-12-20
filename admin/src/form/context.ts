import { createContext, useContext } from "react";
import type { Json } from "../api/types";
import type { ErrorMap, Path } from "../lib/data";

export type FormActions = {
  /** Set a value anywhere in the entry data. Stable for the editor's lifetime. */
  setAt: (path: Path, value: unknown) => void;
  errors: ErrorMap;
  /** The entry has a published version (slug changes then break links). */
  isPublished: boolean;
  /** Open the tab that holds a top-level field. */
  jumpToField?: (name: string) => void;
};

export const FormActionsContext = createContext<FormActions | null>(null);
/** The whole entry's data, for editors that need sibling values (slugs, the map). */
export const FormRootContext = createContext<Json>({});

export function useFormActions(): FormActions {
  const ctx = useContext(FormActionsContext);
  if (!ctx) throw new Error("useFormActions outside a form");
  return ctx;
}

export function useFormRoot(): Json {
  return useContext(FormRootContext);
}
