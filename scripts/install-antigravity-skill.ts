import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

interface SkillPackageSpec {
  name: string;
  targetDir: string;
  skillDocSrc: string;
  aestheticsSrc: string;
  promptSrc: string;
  promptName: string;
  includeStitcher?: boolean;
}

function installSkillPackage(root: string, spec: SkillPackageSpec): void {
  rmSync(spec.targetDir, { recursive: true, force: true });
  mkdirSync(join(spec.targetDir, 'scripts'), { recursive: true });

  cpSync(spec.skillDocSrc, join(spec.targetDir, 'SKILL.md'));
  cpSync(spec.aestheticsSrc, join(spec.targetDir, 'aesthetics.md'));
  cpSync(spec.promptSrc, join(spec.targetDir, spec.promptName));
  cpSync(join(root, 'tools', 'launch_studio.py'), join(spec.targetDir, 'launch_studio.py'));
  if (spec.includeStitcher) {
    cpSync(join(root, 'tools', 'stitch_to_html.py'), join(spec.targetDir, 'stitch_to_html.py'));
  }
  cpSync(join(root, 'scripts', 'mcbuild.mjs'), join(spec.targetDir, 'scripts', 'mcbuild.mjs'));
  cpSync(join(root, 'dist'), join(spec.targetDir, 'dist'), { recursive: true });

  console.log(`Installed global Antigravity /${spec.name} skill -> ${spec.targetDir}`);
  console.log('Included:');
  console.log(`  - ${join(spec.targetDir, 'SKILL.md')}`);
  console.log(`  - ${join(spec.targetDir, 'aesthetics.md')}`);
  console.log(`  - ${join(spec.targetDir, spec.promptName)}`);
  console.log(`  - ${join(spec.targetDir, 'scripts', 'mcbuild.mjs')}`);
  console.log(`  - ${join(spec.targetDir, 'dist')} (3D Studio + offline HTML template + 1.21.4 textures & blocks)`);
  console.log(`  - ${join(spec.targetDir, 'launch_studio.py')}`);
  if (spec.includeStitcher) {
    console.log(`  - ${join(spec.targetDir, 'stitch_to_html.py')}`);
  }
}

function main(): void {
  const root = process.cwd();
  const skillsRoot = join(homedir(), '.gemini', 'config', 'skills');

  const aestheticsSrc = join(root, 'skills', 'mcbuild', 'aesthetics.md');
  const requiredFiles = [
    join(root, 'skills', 'mcbuild', 'SKILL.md'),
    aestheticsSrc,
    join(root, 'prompts', 'mcbuild', 'SKILL.md'),
    join(root, 'skills', 'mcbuild-large', 'SKILL.md'),
    join(root, 'prompts', 'mcbuild-large', 'SKILL.md'),
    join(root, 'skills', 'mcbuild-redstone', 'SKILL.md'),
    join(root, 'prompts', 'mcbuild-redstone', 'SKILL.md'),
    join(root, 'tools', 'launch_studio.py'),
    join(root, 'tools', 'stitch_to_html.py'),
    join(root, 'scripts', 'mcbuild.mjs'),
    join(root, 'dist', 'index.html'),
    join(root, 'dist', 'standalone-template.html'),
    join(root, 'dist', 'mcmeta', 'blocks.json'),
  ];

  for (const f of requiredFiles) {
    if (!existsSync(f)) {
      throw new Error(
        `Missing required skill artifact: ${f}. Run "npm run build:skill" first.`
      );
    }
  }

  // Clean up deprecated separate mcbuild-aesthetics skill (now folded into aesthetics.md)
  rmSync(join(skillsRoot, 'mcbuild-aesthetics'), { recursive: true, force: true });

  installSkillPackage(root, {
    name: 'mcbuild',
    targetDir: join(skillsRoot, 'mcbuild'),
    skillDocSrc: join(root, 'skills', 'mcbuild', 'SKILL.md'),
    aestheticsSrc,
    promptSrc: join(root, 'prompts', 'mcbuild', 'SKILL.md'),
    promptName: 'standalone-SKILL.md',
  });

  installSkillPackage(root, {
    name: 'mcbuild-large',
    targetDir: join(skillsRoot, 'mcbuild-large'),
    skillDocSrc: join(root, 'skills', 'mcbuild-large', 'SKILL.md'),
    aestheticsSrc,
    promptSrc: join(root, 'prompts', 'mcbuild-large', 'SKILL.md'),
    promptName: 'standalone-SKILL.md',
    includeStitcher: true,
  });

  installSkillPackage(root, {
    name: 'mcbuild-redstone',
    targetDir: join(skillsRoot, 'mcbuild-redstone'),
    skillDocSrc: join(root, 'skills', 'mcbuild-redstone', 'SKILL.md'),
    aestheticsSrc,
    promptSrc: join(root, 'prompts', 'mcbuild-redstone', 'SKILL.md'),
    promptName: 'standalone-SKILL.md',
    includeStitcher: true,
  });
}

main();
