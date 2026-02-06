/**
 * Simple load test: run against API Gateway.
 * Usage: node scripts/load-test.js [GATEWAY_URL] [DURATION_SEC] [RPS]
 * Example: node scripts/load-test.js http://localhost:8080 10 20
 * Reports: requests, errors, min/avg/max latency (ms).
 */
const BASE = process.argv[2] || "http://localhost:8080";
const DURATION_SEC = parseInt(process.argv[3] || "10", 10);
const TARGET_RPS = parseInt(process.argv[4] || "20", 10);

const INTERVAL_MS = 1000 / TARGET_RPS;
const latencies = [];
let requests = 0;
let errors = 0;

async function oneRequest() {
  const start = Date.now();
  try {
    const res = await fetch(`${BASE}/products/products`);
    if (!res.ok) errors++;
    await res.text();
  } catch (e) {
    errors++;
  } finally {
    latencies.push(Date.now() - start);
    requests++;
  }
}

async function run() {
  const endAt = Date.now() + DURATION_SEC * 1000;
  while (Date.now() < endAt) {
    oneRequest();
    await new Promise((r) => setTimeout(r, INTERVAL_MS));
  }
  await new Promise((r) => setTimeout(r, 2000));
  const sorted = latencies.slice().sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  const avg = sorted.length ? (sum / sorted.length).toFixed(2) : 0;
  const min = sorted[0] ?? 0;
  const max = sorted[sorted.length - 1] ?? 0;
  const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  console.log(JSON.stringify({
    gateway: BASE,
    duration_sec: DURATION_SEC,
    target_rps: TARGET_RPS,
    total_requests: requests,
    errors,
    latency_ms: { min, avg: parseFloat(avg), max, p95 },
  }, null, 2));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
