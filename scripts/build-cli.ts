import { build } from 'esbuild';
import { resolve } from 'node:path';

async function main(): Promise<void> {
  const entry = resolve(process.cwd(), 'src', 'cli', 'index.ts');
  const outfile = resolve(process.cwd(), 'scripts', 'mcbuild.mjs');

  await build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    sourcemap: false,
    minify: false,
    banner: {
      js: `import { createRequire } from 'node:module';\nconst require = createRequire(import.meta.url);\n`,
    },
  });

  console.log(`Bundled standalone CLI -> ${outfile}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
