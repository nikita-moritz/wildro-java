import assert from "node:assert/strict";
import { test } from "node:test";

type Env = typeof import("./env");

// env.ts reads SITE_URL once per module instance, so every case loads its own copy.
let copies = 0;

async function brandFor(siteUrl: string): Promise<ReturnType<Env["brand"]>> {
  process.env.SITE_URL = siteUrl;
  const copy: Env = await import(`./env.ts?copy=${copies++}`);
  return copy.brand();
}

test("wildro.app shows the production name and icons", async () => {
  assert.deepEqual(await brandFor("https://wildro.app"), { name: "wildro", icons: "/icons" });
});

test("java.wildro.app shows j_wildro with the production icons", async () => {
  assert.deepEqual(await brandFor("https://java.wildro.app"), {
    name: "j_wildro",
    icons: "/icons",
  });
});

test("any other host shows the grey demo", async () => {
  const demo = { name: "demo.w", icons: "/icons/demo" };
  assert.deepEqual(await brandFor("https://go.wildro.app"), demo);
  assert.deepEqual(await brandFor("http://localhost:3000"), demo);
});
