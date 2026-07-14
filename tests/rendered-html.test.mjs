import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the AI Coding learning product", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>学习肌肉｜AI Coding 学习与表达训练<\/title>/);
  assert.match(html, /14 个专题 \/ 58 个知识点 \/ 39 道高频题/);
  assert.match(html, /系统全局认知/);
  assert.match(html, /主动回忆/);
  assert.match(html, /AI 表达教练/);
  assert.doesNotMatch(html, /面试/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
});

test("enforces the readable Microsoft YaHei typography system", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

  assert.match(css, /font-family:\s*"Microsoft YaHei",\s*"微软雅黑"/);
  assert.match(css, /body\s*\{[^}]*font-size:\s*13px/s);
  assert.match(css, /\.rich-text\s*\{[^}]*font-size:\s*13px/s);
  assert.match(css, /textarea\s*\{[^}]*font-size:\s*13px/s);
  assert.doesNotMatch(css, /font-size:\s*(?:7|8|9|10)px/);
  assert.doesNotMatch(css, /font:\s*[^;]*(?:7|8|9|10|11)px/);
  assert.doesNotMatch(css, /Georgia|Songti/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.doesNotMatch(page, /—|–/);
});
