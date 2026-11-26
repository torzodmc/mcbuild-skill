import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

function main(): void {
  const root = process.cwd();
  const targetDir = join(homedir(), '.gemini', 'config', 'skills', 'mcbuild');

  const requiredFiles = [
    join(root, 'SKILL.md'),
    join(root, 'PROMPT_STANDALONE.md'),
    join(root, 'Launch-MCBuild-Studio.bat'),
    join(root, 'scripts', 'mcbuild.mjs'),
    join(root, 'dist', 'index.html'),
    join(root, 'dist', 'mcmeta', 'blocks.json'),
  ];

  for (const f of requiredFiles) {
    if (!existsSync(f)) {
      throw new Error(
        `Missing required skill artifact: ${f}. Run "npm run build:skill" first.`
      );
    }
  }

  rmSync(targetDir, { recursive: true, force: true });
  mkdirSync(join(targetDir, 'scripts'), { recursive: true });

  cpSync(join(root, 'SKILL.md'), join(targetDir, 'SKILL.md'));
  cpSync(join(root, 'PROMPT_STANDALONE.md'), join(targetDir, 'PROMPT_STANDALONE.md'));
  cpSync(join(root, 'Launch-MCBuild-Studio.bat'), join(targetDir, 'Launch-MCBuild-Studio.bat'));
  cpSync(join(root, 'scripts', 'mcbuild.mjs'), join(targetDir, 'scripts', 'mcbuild.mjs'));
  cpSync(join(root, 'dist'), join(targetDir, 'dist'), { recursive: true });

  console.log(`Installed global Antigravity /mcbuild skill -> ${targetDir}`);
  console.log('Included:');
  console.log(`  - ${join(targetDir, 'SKILL.md')}`);
  console.log(`  - ${join(targetDir, 'PROMPT_STANDALONE.md')}`);
  console.log(`  - ${join(targetDir, 'scripts', 'mcbuild.mjs')}`);
  console.log(`  - ${join(targetDir, 'dist')} (3D Studio + 1.21.4 textures & blocks)`);
  console.log(`  - ${join(targetDir, 'Launch-MCBuild-Studio.bat')}`);
}

main();
