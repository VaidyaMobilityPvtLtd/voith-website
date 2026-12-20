import { config } from "../config.js";

async function send(reason: string): Promise<boolean> {
  try {
    const res = await fetch(`${config.siteUrl}/api/revalidate`, {
      method: "POST",
      headers: { "x-revalidate-secret": config.revalidateSecret, "content-type": "application/json" },
      body: JSON.stringify({ reason }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.warn(`[revalidate] site responded ${res.status} (${reason})`);
    return res.ok;
  } catch (err) {
    console.warn(`[revalidate] could not reach the site at ${config.siteUrl}: ${(err as Error).message}`);
    return false;
  }
}

let timer: ReturnType<typeof setTimeout> | null = null;
let pending: string[] = [];

/**
 * Tells the Next.js site to refresh its cached content after a publish.
 * Runs in the background (so publishing never waits on the site) and folds
 * changes made within 300 ms into one refresh. Failures are only logged: the
 * content is saved either way, and the site also refreshes hourly.
 */
export const siteNotifier = {
  notify(reason: string): void {
    if (config.nodeEnv === "test") return;
    pending.push(reason);
    if (timer) return;
    timer = setTimeout(() => {
      const reasons = [...new Set(pending)].join(", ");
      pending = [];
      timer = null;
      void send(reasons);
    }, 300);
  },
};
