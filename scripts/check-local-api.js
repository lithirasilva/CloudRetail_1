#!/usr/bin/env node
/**
 * Check if the local backend (gateway on 8080) is up and has product data.
 * Run from repo root: node scripts/check-local-api.js
 * Start backend first: docker compose up -d
 */

const http = require("http");

const GATEWAY = "http://localhost:8080";

function get(url) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    http.get(
      { hostname: u.hostname, port: u.port || 80, path: u.pathname + u.search },
      (res) => {
        let body = "";
        res.on("data", (ch) => (body += ch));
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch {
            resolve({ status: res.statusCode, data: body });
          }
        });
      }
    ).on("error", reject);
  });
}

async function main() {
  console.log("Checking local backend at", GATEWAY, "\n");

  try {
    const health = await get(GATEWAY + "/health");
    console.log("1. Gateway /health:", health.status, health.data?.gateway ? "OK" : health.data);
  } catch (err) {
    console.log("1. Gateway /health: FAILED -", err.message);
    console.log("\n   Start the backend: docker compose up -d");
    process.exit(1);
  }

  try {
    const products = await get(GATEWAY + "/products/products");
    const list = Array.isArray(products.data) ? products.data : products.data?.items ?? [];
    console.log("2. Products /products/products:", products.status, "-", list.length, "items");
    if (list.length === 0) {
      console.log("   No products in DB. Seed data: docker compose up (init runs db/init.sql) or run db/seed-products.sql");
    } else {
      console.log("   Sample:", list[0]?.name || list[0]);
    }
  } catch (err) {
    console.log("2. Products: FAILED -", err.message);
  }

  console.log("\nIf both pass, frontend at http://localhost:3000 should show products.");
}

main();
