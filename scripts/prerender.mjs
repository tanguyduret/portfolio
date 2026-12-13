import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createServer } from "vite";

const pages = [
  { language: "fr", directory: "" },
  { language: "en", directory: "en/" },
  { language: "es", directory: "es/" },
];

const server = await createServer({
  configFile: false,
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, watch: null },
});
try {
  const { renderPortfolio } = await server.ssrLoadModule("/scripts/portfolio.server.tsx");
  // Validate all entries before writing any of them. A client-only shell
  // or a missing localised PDF must fail the build, not silently ship.
  const outputs = [];
  for (const { language, directory } of pages) {
    const path = `dist/${directory}index.html`;
    const template = await readFile(path, "utf8");
    const slot = /<div id="root">\s*<\/div>/g;
    assert.equal(template.match(slot)?.length, 1, `Expected one empty root in ${path}`);
    const html = renderPortfolio(language);
    assert.equal(html.match(/<h1\b/g)?.length, 1, `Expected one main heading in ${path}`);
    for (const id of ["experience", "expertise", "education", "projects", "portrait", "contact"]) {
      assert.ok(html.includes(`id="${id}"`), `Missing ${id} in ${path}`);
    }
    const cv = `${language.toUpperCase()}_CV_Tanguy_Duret.pdf`;
    assert.equal(html.split(`href="/${cv}"`).length - 1, 2, `Check CV links in ${path}`);
    const original = await readFile(`public/${cv}`);
    const built = await readFile(`dist/${cv}`);
    assert.ok(original.equals(built), `PDF changed during build: ${cv}`);
    outputs.push([path, template.replace(slot, () => `<div id="root">${html}</div>`)]);
  }
  for (const [path, html] of outputs) await writeFile(path, html);
  console.log("Pre-rendered portfolio pages and verified CV copies: fr, en, es.");
} finally {
  await server.close();
}
