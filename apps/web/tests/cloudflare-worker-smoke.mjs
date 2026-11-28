import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const cwd = process.cwd();
const apiUrl = "http://127.0.0.1:4318";
const requestTimeoutMs = 5_000;
const recentLogs = new Map();

function startProcess(label, command, args) {
  const child = spawn(command, args, {
    cwd,
    detached: process.platform !== "win32",
    env: { ...process.env, CI: "true", WRANGLER_SEND_METRICS: "false", NO_UPDATE_NOTIFIER: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  recentLogs.set(label, "");

  const append = (chunk) => {
    const current = recentLogs.get(label) ?? "";
    recentLogs.set(label, (current + chunk.toString()).slice(-12_000));
  };
  child.stdout.on("data", append);
  child.stderr.on("data", append);
  child.on("error", (error) => append("\nProcess error: " + error.message));

  const closed = new Promise((resolveClose) => child.once("close", resolveClose));
  return { child, closed };
}

function diagnostics() {
  return [...recentLogs.entries()]
    .map(([label, output]) => label + " log:\n" + output)
    .join("\n\n");
}

function signalProcessTree(handle, signal) {
  if (!handle?.child) return;
  const child = handle.child;
  if (process.platform !== "win32" && child.pid) {
    try {
      process.kill(-child.pid, signal);
    } catch {
      // The process group may already have exited.
    }
  } else if (child.exitCode === null) {
    child.kill(signal);
  }
}

async function stopProcess(handle) {
  if (!handle?.child) return;
  signalProcessTree(handle, "SIGTERM");
  await Promise.race([handle.closed, delay(5_000)]);
  // npx/wrangler starts workerd and helper children. Kill the entire detached
  // process group so CI does not leave orphan workers after a successful smoke.
  if (handle.child.exitCode === null && handle.child.signalCode === null) {
    signalProcessTree(handle, "SIGKILL");
  }
  await Promise.race([handle.closed, delay(2_000)]);
  handle.child.stdout?.destroy();
  handle.child.stderr?.destroy();
}

async function waitForApi(handle) {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (handle.child.exitCode !== null || handle.child.signalCode !== null) throw new Error("Mock API exited before becoming ready.\n" + diagnostics());
    try {
      const response = await fetch(apiUrl + "/health", {
        signal: AbortSignal.timeout(requestTimeoutMs),
      });
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await delay(250);
  }
  throw new Error("Mock API did not become ready.\n" + diagnostics());
}

async function get(hostname, path, headers = {}) {
  return fetch("http://" + hostname + ":8787" + path, {
    headers,
    signal: AbortSignal.timeout(requestTimeoutMs),
  });
}

async function waitForWorker(handle) {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (handle.child.exitCode !== null || handle.child.signalCode !== null) throw new Error("Local Cloudflare Worker exited during startup.\n" + diagnostics());
    try {
      const response = await get("tenant-a.localhost", "/");
      const body = await response.text();
      if (response.status === 200 && body.includes("Alpha Temple")) {
        return { response, body };
      }
    } catch {
      // Wrangler is still starting or the mock API is not reachable yet.
    }
    await delay(500);
  }
  throw new Error("Local Cloudflare Worker did not serve the Alpha tenant in time.\n" + diagnostics());
}

async function assertTenantPage(hostname, path, expectedText) {
  const response = await get(hostname, path);
  assert.equal(response.status, 200, hostname + path + " should return 200");
  const body = await response.text();
  assert.ok(body.includes(expectedText), hostname + path + " should contain " + expectedText);
  return { response, body };
}

async function main() {
  let api;
  let worker;
  try {
    api = startProcess("mock-api", process.execPath, ["tests/mock-api-server.mjs"]);
    await waitForApi(api);

    const wrangler = process.platform === "win32"
      ? "node_modules/.bin/wrangler.cmd"
      : "node_modules/.bin/wrangler";
    worker = startProcess("wrangler", wrangler, [
      "dev",
      "--local",
      "--ip",
      "127.0.0.1",
      "--port",
      "8787",
      "--var",
      "JCP_API_BASE_URL:http://127.0.0.1:4318/api",
    ]);

    const home = await waitForWorker(worker);
    const baselineHeaders = {
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "permissions-policy": "camera=(), microphone=(), geolocation=()",
      "x-permitted-cross-domain-policies": "none",
    };
    for (const [name, value] of Object.entries(baselineHeaders)) {
      assert.equal(home.response.headers.get(name), value, "home " + name);
    }
    assert.ok(home.body.includes("http://tenant-a.localhost:8787"));

    await assertTenantPage("tenant-a.localhost", "/events/alpha-event", "Alpha Annual Event");
    await assertTenantPage("tenant-a.localhost", "/gallery", "Alpha Photo");
    await assertTenantPage("tenant-a.localhost", "/seva", "Volunteer with Alpha");
    await assertTenantPage("tenant-a.localhost", "/contact", "alpha@temple.example");
    await assertTenantPage("tenant-a.localhost", "/darshan", "Fixture-only timing");
    const betaDarshan = await get("tenant-b.localhost", "/darshan");
    assert.equal(betaDarshan.status, 404, "tenant B must not expose a darshan route without configured quick info");
    const emptyDarshan = await get("tenant-empty.localhost", "/darshan");
    assert.equal(emptyDarshan.status, 404, "legacy tenants without quickInfo must fail closed");
    const alphaCampaigns = await assertTenantPage("tenant-a.localhost", "/campaigns", "Alpha Temple Renovation");
    assert.ok(!alphaCampaigns.body.includes("Alpha Paused Campaign"));
    assert.ok(!alphaCampaigns.body.includes("<form"));
    assert.ok(!alphaCampaigns.body.includes("upi:"));


    const beta = await assertTenantPage("tenant-b.localhost", "/", "Beta Temple");
    const betaCampaigns = await assertTenantPage("tenant-b.localhost", "/campaigns", "Beta Annakshetra");
    assert.ok(!betaCampaigns.body.includes("Alpha Temple Renovation"));

    assert.ok(!beta.body.includes("Alpha Temple"), "tenant B must not render tenant A's hero");

    const localized = await get("tenant-a.localhost", "/", { cookie: "jcp_locale=mr" });
    assert.equal(localized.status, 200);
    const localizedBody = await localized.text();
    assert.ok(localizedBody.includes("Alpha Temple Marathi"));
    assert.ok(localizedBody.includes('lang="mr"'));

    const spoofed = await get("tenant-a.localhost", "/", {
      "x-forwarded-host": "tenant-b.localhost",
    });
    assert.equal(spoofed.status, 200);
    const spoofedBody = await spoofed.text();
    assert.ok(spoofedBody.includes("Alpha Temple"));
    assert.ok(!spoofedBody.includes("Beta Temple"));
    assert.ok(spoofedBody.includes("Alpha Temple Renovation"), "campaigns must remain scoped to the request Host");
    assert.ok(!spoofedBody.includes("Beta Annakshetra"), "spoofed forwarded host must not switch campaign tenant");
    assert.ok(spoofedBody.includes("http://tenant-a.localhost:8787"));

    const sitemap = await get("tenant-a.localhost", "/sitemap.xml");
    assert.equal(sitemap.status, 200);
    const sitemapBody = await sitemap.text();
    assert.ok(sitemapBody.includes("http://tenant-a.localhost:8787/events/alpha-event"));
    assert.ok(sitemapBody.includes("http://tenant-a.localhost:8787/campaigns"));
    assert.ok(sitemapBody.includes("http://tenant-a.localhost:8787/darshan"));
    assert.ok(!sitemapBody.includes("tenant-b.localhost"));
    const betaSitemap = await get("tenant-b.localhost", "/sitemap.xml");
    const betaSitemapBody = await betaSitemap.text();
    assert.ok(!betaSitemapBody.includes("/darshan"));

    const robots = await get("tenant-a.localhost", "/robots.txt");
    assert.equal(robots.status, 200);
    const robotsBody = await robots.text();
    assert.ok(robotsBody.includes("http://tenant-a.localhost:8787/sitemap.xml"));
    for (const [name, value] of Object.entries(baselineHeaders)) {
      assert.equal(sitemap.headers.get(name), value, "sitemap " + name);
      assert.equal(robots.headers.get(name), value, "robots " + name);
    }

    const unknown = await get("unknown.localhost", "/");
    assert.equal(unknown.status, 404, "unknown tenant host must fail closed");

    console.log("Cloudflare Worker local runtime smoke passed for tenant routing, pages, locale, SEO and security headers.");
  } finally {
    await stopProcess(worker);
    await stopProcess(api);
  }
}

try {
  await main();
} catch (error) {
  console.error("Cloudflare Worker local runtime smoke failed: " + error.message);
  if (recentLogs.size) console.error(diagnostics());
  process.exitCode = 1;
}
