# MCBuild Skill — AI Minecraft Build Generator & Built-in 3D Litematica Studio

An AI-first Minecraft architecture and redstone engineering skill with a **built-in 3D WebGL Viewer** (`deepslate` + vanilla 1.21.4 textures), **physics & redstone linter**, and **1-click `.litematic` / `.schem` / `.nbt` exporter**.

---

## Which File Should You Use?

| File | Intended Environment | How It Works |
| :--- | :--- | :--- |
| **[SKILL.md](SKILL.md)** | **Antigravity (`/mcbuild`), Claude Code, Cursor, Codex** | Full agentic skill with the **5-cycle iterative build & ASCII inspection loop**. After building `.mcbuild.json`, the agent automatically runs `launcher` to drop a **`view_<build>.bat`** file right into your working folder — just double-click it to open your build directly in 3D and export `.litematic`! |
| **[PROMPT_STANDALONE.md](PROMPT_STANDALONE.md)** | **Standalone Web Chatbots (ChatGPT, Gemini, Claude web)** | Copy-paste system prompt for environments **without** a terminal, CLI, or `.bat` generator. Paste the JSON output into MCBuild Studio's **Blueprint** tab (or drag-and-drop the `.json` file). |

---

## Quick Setup (Windows / Antigravity)

### 1. Clone & Install the `/mcbuild` Antigravity Skill
```bash
git clone https://github.com/torzodmc/mcbuild-skill.git
cd mcbuild-skill
```
Then simply double-click **`Install-Antigravity-Skill.bat`** (or run):
```bash
npm install
npm run install:skill
```
This builds the standalone CLI (`scripts/mcbuild.mjs`), compiles the Browser 3D Studio (`dist/`), and installs a **self-contained `/mcbuild` skill** into `%USERPROFILE%\.gemini\config\skills\mcbuild\`.

Start a new Antigravity chat in **any folder** and type:
```text
/mcbuild build me a cozy medieval blacksmith cottage with a working anvil forge
```
or:
```text
/mcbuild design a 16-slice overflow-proof automatic item sorter
```
When the AI finishes verifying the build, it creates a **`view_<name>.bat`** right next to the generated `.mcbuild.json`. **Double-click `view_<name>.bat`** and your browser automatically opens straight to your 3D build with:
- Orbit & WASD Free-Fly cameras
- Y-layer slicer & Build Pass progression scrubber
- Physics & Redstone diagnostics
- Survival shopping list (items, stacks of 64, shulker boxes)
- 1-click **Export Schematic** (`.litematic`, `.schem`, `.nbt`)

---

## Launch the 3D Studio Directly Anytime

Double-click **[Launch-MCBuild-Studio.bat](Launch-MCBuild-Studio.bat)** (bootstraps automatically on first run if needed), or run:
```bash
npm run dev
```

You can also view any `.mcbuild.json`, `.litematic`, `.schem`, or `.nbt` file from the command line:
```bash
node scripts/mcbuild.mjs view path/to/build.mcbuild.json
node scripts/mcbuild.mjs launcher path/to/build.mcbuild.json
node scripts/mcbuild.mjs inspect path/to/build.mcbuild.json --elevation
node scripts/mcbuild.mjs blocks copper
node scripts/mcbuild.mjs export path/to/build.mcbuild.json -o out.litematic
```

---

## Loading Exported Files in Minecraft

- **Litematica (`.litematic`):** Copy into `.minecraft/schematics/`, press `M` in-game → **Load Schematics**.
- **WorldEdit / Axiom (`.schem`):** Copy into `.minecraft/config/worldedit/schematics/` and run `//schem load <name>` → `//paste`.
- **Vanilla Structure Block (`.nbt`):** Copy into `saves/<world>/generated/minecraft/structures/`.

---

## Tests

```bash
npm test
npm run build:skill
```
