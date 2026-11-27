import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

interface SkillPackageSpec {
  name: string;
  targetDir: string;
  skillDocSrc: string;
  standalonePromptSrc: string;
  standalonePromptName: string;
}

function installSkillPackage(root: string, spec: SkillPackageSpec): void {
  rmSync(spec.targetDir, { recursive: true, force: true });
  mkdirSync(join(spec.targetDir, 'scripts'), { recursive: true });

  cpSync(spec.skillDocSrc, join(spec.targetDir, 'SKILL.md'));
  cpSync(spec.standalonePromptSrc, join(spec.targetDir, spec.standalonePromptName));
  cpSync(join(root, 'launch_studio.py'), join(spec.targetDir, 'launch_studio.py'));
  cpSync(join(root, 'scripts', 'mcbuild.mjs'), join(spec.targetDir, 'scripts', 'mcbuild.mjs'));
  cpSync(join(root, 'dist'), join(spec.targetDir, 'dist'), { recursive: true });

  console.log(`Installed global Antigravity /${spec.name} skill -> ${spec.targetDir}`);
  console.log('Included:');
  console.log(`  - ${join(spec.targetDir, 'SKILL.md')}`);
  console.log(`  - ${join(spec.targetDir, spec.standalonePromptName)}`);
  console.log(`  - ${join(spec.targetDir, 'scripts', 'mcbuild.mjs')}`);
  console.log(`  - ${join(spec.targetDir, 'dist')} (3D Studio + offline HTML template + 1.21.4 textures & blocks)`);
  console.log(`  - ${join(spec.targetDir, 'launch_studio.py')}`);
}

function main(): void {
  const root = process.cwd();
  const skillsRoot = join(homedir(), '.gemini', 'config', 'skills');

  const requiredFiles = [
    join(root, 'SKILL.md'),
    join(root, 'PROMPT_STANDALONE.md'),
    join(root, 'skills', 'mcbuild-large', 'SKILL.md'),
    join(root, 'PROMPT_LARGE_STANDALONE.md'),
    join(root, 'launch_studio.py'),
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

  installSkillPackage(root, {
    name: 'mcbuild',
    targetDir: join(skillsRoot, 'mcbuild'),
    skillDocSrc: join(root, 'SKILL.md'),
    standalonePromptSrc: join(root, 'PROMPT_STANDALONE.md'),
    standalonePromptName: 'PROMPT_STANDALONE.md',
  });

  installSkillPackage(root, {
    name: 'mcbuild-large',
    targetDir: join(skillsRoot, 'mcbuild-large'),
    skillDocSrc: join(root, 'skills', 'mcbuild-large', 'SKILL.md'),
    standalonePromptSrc: join(root, 'PROMPT_LARGE_STANDALONE.md'),
    standalonePromptName: 'PROMPT_LARGE_STANDALONE.md',
  });
}

main();
