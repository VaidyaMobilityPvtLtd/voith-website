// Starts the website, the CMS API and the admin panel together, with labelled output.
// Usage: npm run dev:all   (start the database first: npm run db:up)
import { spawn, execFileSync } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const apps = [
  { name: "site ", color: 36, cwd: root, url: "http://localhost:3000" },
  { name: "api  ", color: 33, cwd: path.join(root, "server"), url: "http://localhost:4100" },
  { name: "admin", color: 35, cwd: path.join(root, "admin"), url: "http://localhost:5180" },
];

function portOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: "127.0.0.1" });
    socket.once("connect", () => (socket.end(), resolve(true)));
    socket.once("error", () => resolve(false));
    socket.setTimeout(1000, () => (socket.destroy(), resolve(false)));
  });
}

if (!(await portOpen(5450))) {
  console.warn("\x1b[31mThe database isn't running on port 5450. Start it with: npm run db:up\x1b[0m\n");
}

const children = [];
let stopping = false;

function stopAll(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode !== null) continue;
    if (process.platform === "win32") {
      try {
        execFileSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
      } catch {
        /* already gone */
      }
    } else {
      child.kill("SIGTERM");
    }
  }
  process.exit(code);
}

for (const app of apps) {
  const label = `\x1b[${app.color}m[${app.name}]\x1b[0m `;
  const child = spawn("npm run dev", {
    cwd: app.cwd,
    shell: true,
    env: { ...process.env, FORCE_COLOR: "1" },
  });
  children.push(child);
  for (const stream of [child.stdout, child.stderr]) {
    let buffer = "";
    stream.on("data", (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) process.stdout.write(label + line + "\n");
    });
  }
  child.on("exit", (code) => {
    if (stopping) return;
    console.error(`${label}stopped (exit code ${code}). Stopping the others.`);
    stopAll(code ?? 1);
  });
}

console.log(apps.map((a) => `\x1b[${a.color}m${a.name.trim()}\x1b[0m ${a.url}`).join("   ") + "\n");

process.on("SIGINT", () => stopAll(0));
process.on("SIGTERM", () => stopAll(0));
