/** Small immutable helpers for editing nested entry data by path ("hero.title", "items.2.name"). */

export type Path = string;

export function joinPath(base: Path, key: string | number): Path {
  return base ? `${base}.${key}` : String(key);
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function getIn(obj: unknown, path: Path): unknown {
  if (!path) return obj;
  let node: unknown = obj;
  for (const key of path.split(".")) {
    if (Array.isArray(node)) node = node[Number(key)];
    else if (isPlainObject(node)) node = node[key];
    else return undefined;
  }
  return node;
}

/** Return a copy of `obj` with `value` at `path`, creating objects/arrays on the way. */
export function setIn<T>(obj: T, path: Path, value: unknown): T {
  if (!path) return value as T;
  const [head, ...rest] = path.split(".");
  const restPath = rest.join(".");
  if (Array.isArray(obj)) {
    const copy = [...obj];
    const i = Number(head);
    copy[i] = setIn(copy[i], restPath, value);
    return copy as T;
  }
  const source: Record<string, unknown> = isPlainObject(obj) ? obj : {};
  const nextIsIndex = rest.length > 0 && /^\d+$/.test(rest[0]);
  const child = source[head] ?? (nextIsIndex ? [] : {});
  return { ...source, [head]: rest.length ? setIn(child, restPath, value) : value } as T;
}

/** Drop '', null, undefined, [] and {} recursively (mirrors the server's compact). */
export function compact<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => compact(v)).filter((v) => !(isPlainObject(v) && Object.keys(v).length === 0)) as T;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      const c = compact(v);
      if (c === undefined || c === null || c === "") continue;
      if (Array.isArray(c) && c.length === 0) continue;
      if (isPlainObject(c) && Object.keys(c).length === 0) continue;
      out[k] = c;
    }
    return out as T;
  }
  return value;
}

/** Order-insensitive (for object keys) deep equality of JSON values. */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const ka = Object.keys(a);
    if (ka.length !== Object.keys(b).length) return false;
    return ka.every((k) => k in b && deepEqual(a[k], b[k]));
  }
  return false;
}

/** Same content once empty values are ignored. */
export function sameContent(a: unknown, b: unknown) {
  return deepEqual(compact(a ?? {}), compact(b ?? {}));
}

export type ErrorMap = Record<Path, string>;

export function issuesToErrors(issues: { path: (string | number)[]; message: string }[]): ErrorMap {
  const out: ErrorMap = {};
  for (const issue of issues) {
    const key = issue.path.join(".");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/** Errors at or below a path (for badges on collapsed groups, list items and tabs). */
export function errorsUnder(errors: ErrorMap, path: Path): number {
  let n = 0;
  for (const key of Object.keys(errors)) {
    if (key === path || key.startsWith(`${path}.`)) n += 1;
  }
  return n;
}

/** Move an array item (returns a copy). */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  const copy = [...items];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}
