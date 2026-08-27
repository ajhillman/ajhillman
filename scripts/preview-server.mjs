// Local GitHub-styled preview server for the profile README.
// Renders README.md with GitHub-Flavored Markdown on every request, so
// editing the file and refreshing the browser shows the latest content.
// No network or authentication required — rendering is fully local.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { Marked } from "marked";
import { gfmHeadingId } from "marked-gfm-heading-id";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, "..");
const readmePath = join(repoRoot, "README.md");
const cssPath = join(
  repoRoot,
  "node_modules",
  "github-markdown-css",
  "github-markdown.css",
);

const PORT = Number(process.env.PORT ?? 6419);
const HOST = process.env.HOST ?? "0.0.0.0";

const marked = new Marked({ gfm: true, breaks: false });
marked.use(gfmHeadingId());

async function loadCss() {
  try {
    return await readFile(cssPath, "utf8");
  } catch {
    return "body{font-family:sans-serif;max-width:920px;margin:2rem auto;padding:0 1rem;}";
  }
}

function page(bodyHtml, css) {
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
    margin: 24px auto;
    padding: 45px;
    background: #ffffff;
    border: 1px solid #d0d7de;
    border-radius: 6px;
  }
</style>
</head>
<body>
<article class="markdown-body">
${bodyHtml}
</article>
</body>
</html>`;
}

const server = createServer(async (req, res) => {
  if (req.url === "/healthz") {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");
    return;
  }
  if (req.url && req.url !== "/" && req.url !== "/index.html") {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("Not found");
    return;
  }
  try {
    const [markdown, css] = await Promise.all([
      readFile(readmePath, "utf8"),
      loadCss(),
    ]);
    const html = page(await marked.parse(markdown), css);
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(html);
  } catch (err) {
    res.writeHead(500, { "content-type": "text/plain" });
    res.end(`Failed to render README.md: ${err.message}`);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`README preview server running at http://${HOST}:${PORT}/`);
  console.log(`Rendering ${readmePath}`);
});
