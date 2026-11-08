"use strict";

/**
 * Minimal, dependency-light live preview server for the profile README.
 *
 * Renders README.md to HTML with GitHub-flavored styling so the rendered
 * profile can be reviewed exactly as it will appear on GitHub. The file is
 * re-read on every request, and the browser auto-reloads when README.md
 * changes on disk, so edits show up immediately during development.
 */

const http = require("http");
const fs = require("fs");
const path = require("path");
const MarkdownIt = require("markdown-it");

const REPO_ROOT = path.resolve(__dirname, "..", "..");
const README_PATH = path.join(REPO_ROOT, "README.md");
const GITHUB_CSS_PATH = require.resolve("github-markdown-css/github-markdown.css");

const HOST = process.env.PREVIEW_HOST || "0.0.0.0";
const PORT = Number(process.env.PREVIEW_PORT || 4100);

const md = new MarkdownIt({ html: true, linkify: true, typographer: false });

function readReadme() {
  return fs.readFileSync(README_PATH, "utf8");
}

function currentMtimeMs() {
  try {
    return String(fs.statSync(README_PATH).mtimeMs);
  } catch {
    return "0";
  }
}

function renderPage() {
  const source = readReadme();
  const body = md.render(source);
  const css = fs.readFileSync(GITHUB_CSS_PATH, "utf8");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>README preview</title>
<style>${css}</style>
<style>
  body { margin: 0; background: #f6f8fa; }
  .markdown-body {
    box-sizing: border-box;
    min-width: 200px;
    max-width: 980px;
    margin: 0 auto;
    padding: 32px 45px;
    background: #ffffff;
  }
</style>
</head>
<body>
<article class="markdown-body">
${body}
</article>
<script>
  const initial = "${currentMtimeMs()}";
  setInterval(async () => {
    try {
      const res = await fetch("/__mtime");
      const now = await res.text();
      if (now !== initial) location.reload();
    } catch (_) {}
  }, 1000);
</script>
</body>
</html>`;
}

const server = http.createServer((req, res) => {
  try {
    if (req.url === "/__mtime") {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end(currentMtimeMs());
      return;
    }
    if (req.url === "/healthz") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", readme: README_PATH }));
      return;
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(renderPage());
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Preview error: " + err.message);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`README preview running at http://${HOST}:${PORT}`);
  console.log(`Rendering: ${README_PATH}`);
});
