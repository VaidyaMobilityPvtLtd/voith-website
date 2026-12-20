import {
  ActionIcon,
  Badge,
  Box,
  Button,
  ColorSwatch,
  Grid,
  Group,
  NumberInput,
  Paper,
  ScrollArea,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
} from "@mantine/core";
import { IconMapPin, IconTrash } from "@tabler/icons-react";
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { assetUrl } from "../../api/client";
import type { ListField } from "../../api/types";
import { joinPath } from "../../lib/data";
import { useFormActions, useFormRoot } from "../context";
import type { FieldProps } from "../FieldInput";
import { notifyRemoved } from "./ListInput";

type Dot = { id: string; brand: string; x: number; y: number; size?: number; city?: string; label?: string };
type Brand = { key: string; name: string; color: string };

const round = (n: number) => Math.round(n * 100) / 100;
const clamp = (n: number) => Math.min(100, Math.max(0, n));

function nextId(dots: Dot[], brand: string) {
  const used = new Set(dots.map((d) => d.id));
  for (let n = 1; ; n++) {
    const id = `${brand || "pin"}-${String(n).padStart(2, "0")}`;
    if (!used.has(id)) return id;
  }
}

/**
 * Footprint map pins: click the map to add a pin for the chosen brand, drag a pin
 * to move it, and edit or remove the selected pin beside the map.
 */
export default function MapDotsInput({ field, value, path }: FieldProps<ListField>) {
  const { setAt, errors } = useFormActions();
  const root = useFormRoot();
  const dots = (Array.isArray(value) ? value : []) as Dot[];
  const brands = ((Array.isArray(root.brands) ? root.brands : []) as Brand[]).filter((b) => b && b.key);
  const brandMap = new Map(brands.map((b) => [b.key, b]));
  const [newBrand, setNewBrand] = useState<string | null>(brands[0]?.key ?? null);
  const [selected, setSelected] = useState<number | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ index: number; moved: boolean } | null>(null);
  const image = assetUrl(typeof root.image === "string" ? root.image : "");

  function pointToPercent(clientX: number, clientY: number) {
    const rect = mapRef.current!.getBoundingClientRect();
    return {
      x: round(clamp(((clientX - rect.left) / rect.width) * 100)),
      y: round(clamp(((clientY - rect.top) / rect.height) * 100)),
    };
  }

  function addAt(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget && !(e.target as HTMLElement).dataset.mapImage) return;
    const brand = newBrand ?? brands[0]?.key ?? "";
    const { x, y } = pointToPercent(e.clientX, e.clientY);
    const dot: Dot = { id: nextId(dots, brand), brand, x, y };
    setAt(path, [...dots, dot]);
    setSelected(dots.length);
  }

  function startDrag(e: ReactPointerEvent<HTMLDivElement>, index: number) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { index, moved: false };
    setSelected(index);
  }
  function onDrag(e: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    drag.current.moved = true;
    const { x, y } = pointToPercent(e.clientX, e.clientY);
    const i = drag.current.index;
    setAt(joinPath(path, i), { ...dots[i], x, y });
  }
  function endDrag() {
    drag.current = null;
  }

  function remove(i: number) {
    const before = dots;
    setAt(path, dots.filter((_, j) => j !== i));
    setSelected(null);
    notifyRemoved("pin", () => setAt(path, before));
  }

  const sel = selected !== null ? dots[selected] : undefined;
  const selPath = selected !== null ? joinPath(path, selected) : "";
  const set = (key: keyof Dot, v: unknown) => setAt(joinPath(selPath, key), v);
  const shown = dots.map((d, i) => ({ d, i })).filter(({ d }) => !filter || d.brand === filter);

  return (
    <Stack gap="sm">
      <div>
        <Group gap={8}>
          <Text fw={650} size="lg">
            {field.label}
          </Text>
          <Badge variant="default">{dots.length}</Badge>
        </Group>
        <Text size="sm" c="dimmed">
          {field.help}
        </Text>
        {errors[path] && (
          <Text size="sm" c="red">
            {errors[path]}
          </Text>
        )}
      </div>

      <Grid gap="md">
        <Grid.Col span={{ base: 12, md: 8 }}>
          <Paper withBorder p="xs" radius="md">
            <Group mb="xs" gap="sm">
              <Select
                size="xs"
                label="New pins are for"
                data={brands.map((b) => ({ value: b.key, label: b.name }))}
                value={newBrand}
                onChange={setNewBrand}
                w={220}
                allowDeselect={false}
                renderOption={({ option }) => (
                  <Group gap={8}>
                    <ColorSwatch color={brandMap.get(option.value)?.color ?? "#999"} size={12} />
                    {option.label}
                  </Group>
                )}
              />
              <Text size="xs" c="dimmed" mt={18}>
                Click the map to add a pin. Drag a pin to move it.
              </Text>
            </Group>
            {image ? (
              <Box
                ref={mapRef}
                pos="relative"
                onPointerDown={addAt}
                onPointerMove={onDrag}
                onPointerUp={endDrag}
                style={{ cursor: "crosshair", userSelect: "none", touchAction: "none" }}
              >
                <img
                  src={image}
                  alt="Map"
                  data-map-image="1"
                  draggable={false}
                  style={{ width: "100%", display: "block", borderRadius: 6 }}
                />
                {dots.map((d, i) => {
                  const size = 12 * (d.size ?? 1);
                  const dim = filter && d.brand !== filter;
                  return (
                    <div
                      key={`${d.id}-${i}`}
                      className="map-pin"
                      data-selected={selected === i}
                      title={`${brandMap.get(d.brand)?.name ?? d.brand}${d.city ? ` · ${d.city}` : ""} (${d.id})`}
                      onPointerDown={(e) => startDrag(e, i)}
                      style={{
                        left: `${d.x}%`,
                        top: `${d.y}%`,
                        width: size,
                        height: size,
                        background: brandMap.get(d.brand)?.color ?? "#888",
                        opacity: dim ? 0.25 : 1,
                      }}
                    />
                  );
                })}
              </Box>
            ) : (
              <Text c="dimmed" size="sm" p="xl" ta="center">
                Add a map image on the “Map & labels” tab first.
              </Text>
            )}
          </Paper>
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 4 }}>
          <Paper withBorder p="sm" radius="md" h="100%">
            {sel ? (
              <Stack gap="xs">
                <Group justify="space-between">
                  <Group gap={6}>
                    <IconMapPin size={16} />
                    <Text fw={600} size="sm">
                      Selected pin
                    </Text>
                  </Group>
                  <Button size="compact-xs" variant="subtle" color="red" leftSection={<IconTrash size={12} />} onClick={() => remove(selected!)}>
                    Remove
                  </Button>
                </Group>
                <Select
                  size="xs"
                  label="Brand"
                  data={brands.map((b) => ({ value: b.key, label: b.name }))}
                  value={sel.brand}
                  onChange={(v) => v && set("brand", v)}
                  allowDeselect={false}
                  error={errors[joinPath(selPath, "brand")]}
                />
                <TextInput size="xs" label="ID" value={sel.id} onChange={(e) => set("id", e.currentTarget.value)} error={errors[joinPath(selPath, "id")]} />
                <Group grow gap="xs">
                  <NumberInput size="xs" label="Across %" value={sel.x} min={0} max={100} step={0.1} decimalScale={2} onChange={(v) => set("x", Number(v) || 0)} />
                  <NumberInput size="xs" label="Down %" value={sel.y} min={0} max={100} step={0.1} decimalScale={2} onChange={(v) => set("y", Number(v) || 0)} />
                </Group>
                <NumberInput
                  size="xs"
                  label="Size"
                  description="1 = standard"
                  value={sel.size ?? ""}
                  min={0.2}
                  max={5}
                  step={0.1}
                  decimalScale={2}
                  onChange={(v) => set("size", v === "" ? undefined : Number(v))}
                />
                <TextInput size="xs" label="City" value={sel.city ?? ""} onChange={(e) => set("city", e.currentTarget.value)} />
                <TextInput size="xs" label="Label" value={sel.label ?? ""} onChange={(e) => set("label", e.currentTarget.value)} />
              </Stack>
            ) : (
              <Stack gap={6}>
                <Text fw={600} size="sm">
                  Brands
                </Text>
                {brands.map((b) => {
                  const n = dots.filter((d) => d.brand === b.key).length;
                  return (
                    <Group
                      key={b.key}
                      justify="space-between"
                      onClick={() => setFilter(filter === b.key ? null : b.key)}
                      style={{ cursor: "pointer", opacity: filter && filter !== b.key ? 0.5 : 1 }}
                    >
                      <Group gap={8}>
                        <ColorSwatch color={b.color} size={14} />
                        <Text size="sm">{b.name}</Text>
                      </Group>
                      <Text size="sm" c="dimmed">
                        {n}
                      </Text>
                    </Group>
                  );
                })}
                <Text size="xs" c="dimmed" mt="xs">
                  Click a brand to highlight its pins. Click a pin to edit it.
                </Text>
              </Stack>
            )}
          </Paper>
        </Grid.Col>
      </Grid>

      <Paper withBorder radius="md">
        <ScrollArea h={260}>
          <Table highlightOnHover stickyHeader verticalSpacing={4} fz="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Pin</Table.Th>
                <Table.Th>Brand</Table.Th>
                <Table.Th>City</Table.Th>
                <Table.Th ta="right">Across / Down</Table.Th>
                <Table.Th w={40} />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {shown.map(({ d, i }) => (
                <Table.Tr
                  key={`${d.id}-${i}`}
                  onClick={() => setSelected(i)}
                  bg={selected === i ? "var(--mantine-color-voith-light)" : undefined}
                  style={{ cursor: "pointer" }}
                >
                  <Table.Td>{d.id}</Table.Td>
                  <Table.Td>
                    <Group gap={6} wrap="nowrap">
                      <ColorSwatch color={brandMap.get(d.brand)?.color ?? "#888"} size={10} />
                      {brandMap.get(d.brand)?.name ?? (
                        <Text span c="red" size="sm">
                          {d.brand || "none"}
                        </Text>
                      )}
                    </Group>
                  </Table.Td>
                  <Table.Td c="dimmed">{d.city}</Table.Td>
                  <Table.Td ta="right" c="dimmed">
                    {d.x} / {d.y}
                  </Table.Td>
                  <Table.Td>
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      color="gray"
                      onClick={(e) => {
                        e.stopPropagation();
                        remove(i);
                      }}
                      aria-label={`Remove pin ${d.id}`}
                    >
                      <IconTrash size={14} />
                    </ActionIcon>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </ScrollArea>
      </Paper>
    </Stack>
  );
}

