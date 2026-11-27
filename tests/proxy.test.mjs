import test from "node:test";
import assert from "node:assert/strict";
import { allowed, corsHeaders, readConfig } from "../lib/proxy-policy.mjs";
test("proxy solo permite rutas y métodos conocidos", () => {
  assert(allowed("GET", "auth/me"));
  assert(
    allowed(
      "POST",
      "conversations/6f928223-4bae-4f5f-aa20-8c0de0c11849/messages",
    ),
  );
  assert(!allowed("GET", "../../secret"));
  assert(!allowed("POST", "admin/users/../password"));
  assert(!allowed("PUT", "auth/me"));
});
test("CORS acepta cualquier origen y conserva validación del backend", () => {
  for (const origin of ["https://otro.com", "https://episi.edu.pe"]) {
    const headers = corsHeaders(origin);
    assert.equal(headers["Access-Control-Allow-Origin"], origin);
    assert.equal(headers["Access-Control-Allow-Credentials"], "true");
    assert.match(headers["Access-Control-Allow-Methods"], /OPTIONS/);
  }
  assert.equal(corsHeaders(null)["Access-Control-Allow-Origin"], "*");
  assert.throws(() =>
    readConfig({
      EPISI_API_ACCESS_KEY: "x".repeat(32),
      EPISI_API_BASE_URL: "http://outside.com",
    }),
  );
});
