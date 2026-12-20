import { Grid } from "@mantine/core";
import type { Field, Json } from "../api/types";
import { joinPath } from "../lib/data";
import { FieldInput } from "./FieldInput";

function span(field: Field) {
  if (field.type === "list" || field.type === "group" || field.type === "richtext") return 12;
  if (field.width === "half") return 6;
  if (field.width === "third") return 4;
  return 12;
}

/** Lay out a set of fields on a 12-column grid using each field's width hint. */
export function FieldGrid({ fields, value, path }: { fields: Field[]; value: unknown; path: string }) {
  const data = (typeof value === "object" && value !== null ? value : {}) as Json;
  return (
    <Grid gap="md">
      {fields.map((field) => (
        <Grid.Col key={field.name} span={{ base: 12, sm: span(field) }}>
          <FieldInput field={field} value={data[field.name]} path={joinPath(path, field.name)} />
        </Grid.Col>
      ))}
    </Grid>
  );
}
