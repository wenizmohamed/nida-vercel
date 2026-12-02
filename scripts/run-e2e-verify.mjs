import { spawn } from "node:child_process";

const PORT = "3099";
const BASE = `http://127.0.0.1:${PORT}`;

const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-p", PORT, "-H", "127.0.0.1"],
  {
    cwd: process.cwd(),
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, PORT },
  }
);

server.stdout.on("data", (d) => process.stderr.write(`[server] ${d}`));
server.stderr.on("data", (d) => process.stderr.write(`[server] ${d}`));

async function waitReady(timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/.well-known/apple-app-site-association`);
      if (r.ok) return;
    } catch {}
    await new Promise((res) => setTimeout(res, 350));
  }
  throw new Error("Server failed to start within timeout");
}

try {
  await waitReady();
  const tester = spawn(process.execPath, ["--test", "tests/baldour.test.mjs"], {
    cwd: process.cwd(),
    stdio: "inherit",
    env: { ...process.env, TEST_BASE_URL: BASE },
  });
  const code = await new Promise((resolve) => tester.on("exit", resolve));
  server.kill();
  process.exit(code ?? 1);
} catch (err) {
  console.error(err);
  server.kill();
  process.exit(1);
}
