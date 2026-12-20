import {
  ActionIcon,
  ColorInput,
  Group,
  Input,
  Loader,
  NumberInput,
  Select,
  Switch,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { IconLock, IconRefresh } from "@tabler/icons-react";
import { lazy, memo, Suspense, type ReactNode } from "react";
import type { Field, ScalarField } from "../api/types";
import { getIn } from "../lib/data";
import { slugify } from "../lib/format";
import { useFormActions, useFormRoot } from "./context";
import { GroupInput } from "./fields/GroupInput";
import { ListInput } from "./fields/ListInput";
import { MediaInput } from "./fields/MediaInput";
import { StringListInput } from "./fields/StringListInput";
import { SectionOrderInput } from "./fields/SectionOrderInput";

const RichTextInput = lazy(() => import("./fields/RichTextInput"));
const MapDotsInput = lazy(() => import("./fields/MapDotsInput"));

export type FieldProps<F extends Field = Field> = { field: F; value: unknown; path: string };

const BRAND_SWATCHES = ["#C41A1A", "#0B1F3A", "#1F7A4D", "#C9A227", "#3B6FB6", "#7A3E9D", "#E46A1F", "#111111"];

function str(v: unknown): string {
  return typeof v === "string" ? v : v === undefined || v === null ? "" : String(v);
}

function Counter({ value, max }: { value: string; max?: number }) {
  if (!max || value.length < max * 0.8) return null;
  return (
    <Text size="xs" c={value.length > max ? "red" : "dimmed"}>
      {value.length}/{max}
    </Text>
  );
}

/** The parent object's path ("items.2" for "items.2.slug"). */
function parentPath(path: string) {
  const i = path.lastIndexOf(".");
  return i === -1 ? "" : path.slice(0, i);
}

function SlugInput({ field, value, path }: FieldProps<ScalarField>) {
  const { setAt, errors, isPublished } = useFormActions();
  const root = useFormRoot();
  const parent = parentPath(path);
  const source = field.from ? str(getIn(root, parent ? `${parent}.${field.from}` : field.from)) : "";
  const current = str(value);
  const suggested = slugify(source);
  const topLevel = !parent;
  return (
    <TextInput
      label={field.label}
      description={
        field.help && (
          <>
            {field.help}
            {isPublished && topLevel && !field.readOnly && current ? " Changing it breaks links to the old address." : ""}
          </>
        )
      }
      withAsterisk={field.required && !field.readOnly}
      placeholder={field.placeholder ?? (suggested || "my-page")}
      value={current}
      error={errors[path]}
      readOnly={field.readOnly}
      variant={field.readOnly ? "filled" : "default"}
      leftSection={field.readOnly ? <IconLock size={14} /> : undefined}
      onChange={(e) => setAt(path, e.currentTarget.value.toLowerCase().replace(/\s+/g, "-"))}
      onBlur={(e) => {
        const cleaned = slugify(e.currentTarget.value);
        if (cleaned !== e.currentTarget.value) setAt(path, cleaned);
      }}
      rightSectionWidth={36}
      rightSection={
        !field.readOnly && field.from && suggested && suggested !== current ? (
          <Tooltip label={`Make from ${source ? `"${source}"` : "the name"}`}>
            <ActionIcon variant="subtle" onClick={() => setAt(path, suggested)} aria-label="Generate the slug">
              <IconRefresh size={16} />
            </ActionIcon>
          </Tooltip>
        ) : undefined
      }
    />
  );
}

function Lazy({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <Group justify="center" p="lg">
          <Loader size="sm" />
        </Group>
      }
    >
      {children}
    </Suspense>
  );
}

function FieldInputInner({ field, value, path }: FieldProps) {
  const { setAt, errors } = useFormActions();
  const error = errors[path];
  const common = {
    label: field.label,
    description: field.help,
    withAsterisk: field.required && !field.readOnly,
    error,
    placeholder: field.placeholder,
  };

  switch (field.type) {
    case "text":
    case "url": {
      const v = str(value);
      return (
        <TextInput
          {...common}
          value={v}
          type={field.type === "url" ? "text" : undefined}
          inputMode={field.type === "url" ? "url" : undefined}
          readOnly={field.readOnly}
          maxLength={field.maxLength ? field.maxLength + 20 : undefined}
          onChange={(e) => setAt(path, e.currentTarget.value)}
          inputWrapperOrder={["label", "description", "input", "error"]}
          rightSection={<Counter value={v} max={field.maxLength} />}
          rightSectionWidth={field.maxLength ? 64 : undefined}
        />
      );
    }
    case "textarea": {
      const v = str(value);
      return (
        <Textarea
          {...common}
          value={v}
          readOnly={field.readOnly}
          onChange={(e) => setAt(path, e.currentTarget.value)}
          autosize
          minRows={2}
          maxRows={16}
        />
      );
    }
    case "slug":
      return <SlugInput field={field} value={value} path={path} />;
    case "color":
      return (
        <ColorInput
          {...common}
          value={str(value)}
          format="hex"
          swatches={BRAND_SWATCHES}
          swatchesPerRow={8}
          onChange={(v) => setAt(path, v)}
          placeholder={field.placeholder ?? "#C41A1A"}
        />
      );
    case "image":
    case "file":
      return <MediaInput field={field} value={value} path={path} />;
    case "richtext":
      return (
        <Lazy>
          <RichTextInput field={field} value={value} path={path} />
        </Lazy>
      );
    case "number":
      return (
        <NumberInput
          {...common}
          value={typeof value === "number" ? value : ""}
          min={field.min}
          max={field.max}
          step={field.step}
          decimalScale={field.step && field.step < 1 ? 2 : undefined}
          onChange={(v) => setAt(path, v === "" || v === null ? undefined : Number(v))}
        />
      );
    case "boolean":
      return (
        <Input.Wrapper description={field.help} error={error} mt={4}>
          <Switch
            label={field.label}
            checked={value === true}
            onChange={(e) => setAt(path, e.currentTarget.checked)}
            mt={2}
          />
        </Input.Wrapper>
      );
    case "select":
      return (
        <Select
          {...common}
          data={field.options}
          value={str(value) || null}
          onChange={(v) => setAt(path, v ?? "")}
          allowDeselect={!field.required}
          clearable={!field.required}
          disabled={field.readOnly}
          searchable={field.options.length > 8}
          comboboxProps={{ withinPortal: true }}
        />
      );
    case "list":
      if (field.widget === "section-order") return <SectionOrderInput field={field} value={value} path={path} />;
      if (field.widget === "map-dots")
        return (
          <Lazy>
            <MapDotsInput field={field} value={value} path={path} />
          </Lazy>
        );
      if (field.of === "string") return <StringListInput field={field} value={value} path={path} />;
      return <ListInput field={field} value={value} path={path} />;
    case "group":
      return <GroupInput field={field} value={value} path={path} />;
  }
}

/** One field of any type. Memoised: re-renders only when its own value changes. */
export const FieldInput = memo(FieldInputInner);
