import { build } from 'esbuild';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { deflate } from 'pako';

async function main(): Promise<void> {
  const root = process.cwd();
  const distDir = resolve(root, 'dist');
  const assetsDir = join(distDir, 'assets');
  const mcmetaDir = join(distDir, 'mcmeta');

  if (!existsSync(distDir) || !existsSync(assetsDir) || !existsSync(mcmetaDir)) {
    throw new Error('Missing built dist/ assets. Run "npm run build" before "npm run build:offline".');
  }

  const cssFile = readdirSync(assetsDir).find((f) => f.endsWith('.css'));
  const cssText = cssFile ? readFileSync(join(assetsDir, cssFile), 'utf8') : '';

  const esbuildRes = await build({
    entryPoints: [resolve(root, 'src', 'web', 'main.tsx')],
    bundle: true,
    platform: 'browser',
    format: 'iife',
    target: 'es2022',
    minify: true,
    write: false,
    loader: { '.css': 'empty' },
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  const jsBundle = esbuildRes.outputFiles[0]?.text ?? '';
  if (!jsBundle) {
    throw new Error('Failed to generate browser IIFE bundle for standalone-template.html');
  }

  const packedMcmeta = {
    blocks: JSON.parse(readFileSync(join(mcmetaDir, 'blocks.json'), 'utf8')),
    blockDefinitions: JSON.parse(readFileSync(join(mcmetaDir, 'block_definitions.json'), 'utf8')),
    models: JSON.parse(readFileSync(join(mcmetaDir, 'models.json'), 'utf8')),
    atlas: JSON.parse(readFileSync(join(mcmetaDir, 'atlas.json'), 'utf8')),
  };
  const mcmetaCompressed = deflate(Buffer.from(JSON.stringify(packedMcmeta), 'utf8'), { level: 9 });
  const mcmetaGzipBase64 = Buffer.from(mcmetaCompressed).toString('base64');
  const atlasPngBase64 = readFileSync(join(mcmetaDir, 'atlas.png')).toString('base64');

  const safeAssetsJson = JSON.stringify({ atlasPngBase64, mcmetaGzipBase64 }).replace(
    /</g,
    '\\u003c'
  );
  const safeJsBundle = jsBundle.replace(/<\/script/gi, '<\\/script');

  const html = `<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content" />
    <meta name="theme-color" content="#0f172a" />
    <meta name="color-scheme" content="dark" />
    <title>MCBuild 3D Studio</title>
    <style>${cssText}</style>
  </head>
  <body class="bg-slate-950 text-slate-100 antialiased selection:bg-emerald-500/30">
    <div id="root"></div>
    <script>
      window.__MCBUILD_OFFLINE_ASSETS__ = ${safeAssetsJson};
      window.__MCBUILD_EMBEDDED_BUILD__ = /*__MCBUILD_EMBEDDED_BUILD_JSON__*/null;
    </script>
    <script>${safeJsBundle}</script>
  </body>
</html>
`;

  mkdirSync(distDir, { recursive: true });
  const outPath = join(distDir, 'standalone-template.html');
  writeFileSync(outPath, html, 'utf8');
  const toolsDir = resolve(root, 'tools');
  mkdirSync(toolsDir, { recursive: true });
  copyFileSync(outPath, join(toolsDir, 'standalone-template.html'));
  console.log(
    `Built offline single-file HTML template (${Math.round(Buffer.byteLength(html) / 1024)} KB) -> ${outPath} (+ tools/standalone-template.html)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
