import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { IconGripVertical } from "@tabler/icons-react";
import { useRef, type CSSProperties, type ReactNode } from "react";

let seq = 0;
const newKey = () => `k${++seq}`;

/**
 * Stable React/drag keys for a list whose items have no ids. Kept in step with
 * the list's length; callers update them alongside the data on insert, remove
 * and move.
 */
export function useItemKeys(length: number) {
  const ref = useRef<string[]>([]);
  if (ref.current.length !== length) {
    const next = ref.current.slice(0, length);
    while (next.length < length) next.push(newKey());
    ref.current = next;
  }
  return {
    keys: ref.current,
    insert(at: number) {
      ref.current = [...ref.current.slice(0, at), newKey(), ...ref.current.slice(at)];
      return ref.current[at];
    },
    remove(at: number) {
      ref.current = ref.current.filter((_, i) => i !== at);
    },
    move(from: number, to: number) {
      const copy = [...ref.current];
      const [k] = copy.splice(from, 1);
      copy.splice(to, 0, k);
      ref.current = copy;
    },
    reset(keys: string[]) {
      ref.current = keys;
    },
  };
}

export function SortableList({
  keys,
  onMove,
  children,
}: {
  keys: string[];
  onMove: (from: number, to: number) => void;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const from = keys.indexOf(String(e.active.id));
    const to = keys.indexOf(String(e.over.id));
    if (from !== -1 && to !== -1) onMove(from, to);
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={keys} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

/** Renders children with a drag handle element passed in. */
export function SortableItem({
  id,
  children,
  disabled,
}: {
  id: string;
  disabled?: boolean;
  children: (handle: ReactNode, dragging: boolean) => ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled,
  });
  const style: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    position: "relative",
    zIndex: isDragging ? 10 : undefined,
  };
  const handle = disabled ? null : (
    <span
      ref={setActivatorNodeRef}
      className="drag-handle"
      aria-label="Drag to reorder"
      {...attributes}
      {...listeners}
      style={{ display: "inline-flex", padding: 2 }}
    >
      <IconGripVertical size={16} />
    </span>
  );
  return (
    <div ref={setNodeRef} style={style} className={isDragging ? "list-item-dragging" : undefined}>
      {children(handle, isDragging)}
    </div>
  );
}
