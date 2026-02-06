#!/usr/bin/env node
/**
 * Update postman-environment.json with idToken (and optionally adminToken).
 * Reads tokens from get-cognito-token.js output or from env.
 *
 * Usage:
 *   node scripts/get-cognito-token.js | node scripts/update-postman-env-with-token.js
 *   Or: set COGNITO_ID_TOKEN=eyJ... and run node scripts/update-postman-env-with-token.js
 *   For admin: set COGNITO_ADMIN_TOKEN=eyJ... and run (or pipe admin token as second line).
 */

const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, "..", "postman-environment.json");
let stdin = "";

function updateEnv(idToken, adminToken) {
  const raw = fs.readFileSync(envPath, "utf8");
  const env = JSON.parse(raw);
  const values = env.values || env;
  const arr = Array.isArray(values) ? values : Object.entries(values).map(([key, val]) => ({
    key,
    value: typeof val === "object" && val !== null && "value" in val ? val.value : val,
    type: "secret",
    enabled: true,
  }));

  const set = (key, value) => {
    const entry = arr.find((e) => e.key === key);
    if (entry) entry.value = value;
    else arr.push({ key, value, type: "secret", enabled: true });
  };
  if (idToken) set("userToken", idToken);
  if (adminToken) set("adminToken", adminToken);

  env.values = arr;
  fs.writeFileSync(envPath, JSON.stringify(env, null, 2));
  console.error("Updated postman-environment.json with token(s).");
}

if (process.env.COGNITO_ID_TOKEN) {
  updateEnv(process.env.COGNITO_ID_TOKEN, process.env.COGNITO_ADMIN_TOKEN);
  process.exit(0);
}

process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => { stdin += chunk; });
process.stdin.on("end", () => {
  const lines = stdin.trim().split("\n");
  let idToken = null;
  let adminToken = null;
  for (const line of lines) {
    try {
      const obj = JSON.parse(line);
      if (obj.idToken) {
        if (!idToken) idToken = obj.idToken;
        else adminToken = obj.idToken;
      }
    } catch (_) {}
  }
  if (!idToken) {
    console.error("No idToken in stdin. Pipe output of get-cognito-token.js or set COGNITO_ID_TOKEN.");
    process.exit(1);
  }
  updateEnv(idToken, adminToken);
});
