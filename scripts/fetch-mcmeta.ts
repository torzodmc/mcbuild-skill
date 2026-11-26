import { mkdirSync, existsSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

interface AssetTarget {
  url: string;
  filename: string;
  minBytes: number;
  kind: 'json' | 'png';
}

const MCMETA_ASSETS: AssetTarget[] = [
  {
    url: 'https://raw.githubusercontent.com/misode/mcmeta/1.21.4-summary/blocks/data.min.json',
    filename: 'blocks.json',
    minBytes: 50_000,
    kind: 'json',
  },
  {
    url: 'https://raw.githubusercontent.com/misode/mcmeta/1.21.4-summary/assets/block_definition/data.min.json',
    filename: 'block_definitions.json',
    minBytes: 300_000,
    kind: 'json',
  },
  {
    url: 'https://raw.githubusercontent.com/misode/mcmeta/1.21.4-summary/assets/model/data.min.json',
    filename: 'models.json',
    minBytes: 300_000,
    kind: 'json',
  },
  {
    url: 'https://raw.githubusercontent.com/misode/mcmeta/1.21.4-atlas/all/data.min.json',
    filename: 'atlas.json',
    minBytes: 40_000,
    kind: 'json',
  },
  {
    url: 'https://raw.githubusercontent.com/misode/mcmeta/1.21.4-atlas/all/atlas.png',
    filename: 'atlas.png',
    minBytes: 500_000,
    kind: 'png',
  },
];

async function downloadAsset(target: AssetTarget, outDir: string, force: boolean): Promise<void> {
  const outPath = join(outDir, target.filename);
  if (!force && existsSync(outPath) && statSync(outPath).size >= target.minBytes) {
    console.log(`[cached] ${target.filename} (${statSync(outPath).size} bytes)`);
    return;
  }

  console.log(`[fetch]  ${target.url} -> ${target.filename}`);
  const res = await fetch(target.url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${target.url}: HTTP ${res.status} ${res.statusText}`);
  }
  const arrayBuf = await res.arrayBuffer();
  const buf = Buffer.from(arrayBuf);
  if (buf.byteLength < target.minBytes) {
    throw new Error(
      `Downloaded ${target.filename} is unexpectedly small (${buf.byteLength} < ${target.minBytes} bytes)`
    );
  }

  if (target.kind === 'json') {
    // Validate JSON parses cleanly before saving
    JSON.parse(buf.toString('utf8'));
  } else {
    // Verify PNG magic signature
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    if (!buf.subarray(0, 8).equals(pngSig)) {
      throw new Error(`Downloaded ${target.filename} does not have a valid PNG signature`);
    }
  }

  writeFileSync(outPath, buf);
  console.log(`[saved]  ${target.filename} (${buf.byteLength} bytes)`);
}

async function main(): Promise<void> {
  const force = process.argv.includes('--force');
  const outDir = resolve(process.cwd(), 'public', 'mcmeta');
  mkdirSync(outDir, { recursive: true });

  await Promise.all(MCMETA_ASSETS.map((asset) => downloadAsset(asset, outDir, force)));

  const blocksRaw = JSON.parse(readFileSync(join(outDir, 'blocks.json'), 'utf8')) as Record<string, unknown>;
  const count = Object.keys(blocksRaw).length;
  console.log(`[verify] blocks.json contains ${count} vanilla block definitions.`);
  if (count < 1000) {
    throw new Error(`Expected >1000 blocks in blocks.json, got ${count}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
