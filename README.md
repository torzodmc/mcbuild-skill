# MCBuild Skill — AI Minecraft Build Generator & Built-in 3D Litematica Studio

This is a skill to generate minecraft builds by AI Agents. This is supposed to be used by software such as claude code, antigravity , codex etc but i have also indcluded standalone skill files so that the users can generate a build from any ai agent they want to.

So basicly, the outputs the builds in a json format ( this is like the best way i could think of ) , and i have build a renderer type thing where you can just open it and upload the json file to view the build in 3d. Its kinda cool. If ur using something like antigravity to generate a build, after its done it will output a html file in the folder for you to see the 3d view, no need to manually deal with the json file. In the 3d viewer, theres an option to export the build as a schematic or litematica file to actually use in minecraft.

So this is still in development and but its kinda good, better than what i hoped for. Still working on large projects tho, right now when dealing with massive builds, to keep the details and beauty intact, it splits it into multiple sections nand launches sub agents to build them, but right now the ai kind of lacks a sence of detail and beauty etc etc, im defently working on improving it tho 

TIP : it may show errors on the first try but just copy paste it to the ai and it should work file and just dont expect the ai to actually give you exactly what you expect in the first prompt itself, keep prompting it to correct or fit to your expectations


---

## Which File Should You Use?

| File | Intended Environment | How It Works |
| :--- | :--- | :--- |
| **[SKILL.md](SKILL.md)** | **Antigravity (`/mcbuild`), Claude Code, Cursor, Codex** | Full agentic skill using DSL `v1.1` (`vars`, `zones`, `in_zone` border/shell locks, `.mcarea.json`, `compound_roof`, `clearance`, `mask.except`), `mcbuild check` + opt-in `--split` / `mcbuild snap` interior cameras, and standalone offline `view_<build>.html` generation. |
| **[PROMPT_STANDALONE.md](PROMPT_STANDALONE.md)** | **Standalone Web Chatbots (ChatGPT, Gemini, Claude web)** | Copy-paste system prompt for environments **without** a terminal or CLI. Paste the JSON output into MCBuild Studio's **Blueprint** tab (or drag-and-drop the `.mcbuild.json` file). |

---

## Quick Setup (Windows / Antigravity)

### 1. Clone & Install the `/mcbuild` Antigravity Skill
```bash
git clone https://github.com/torzodmc/mcbuild-skill.git
cd mcbuild-skill
npm install
npm run install:skill
```
Or simply run **`python install_skill.py`** (cross-platform, zero `.bat` files).

This compiles the Browser 3D Studio (`dist/`), bundles the standalone CLI (`scripts/mcbuild.mjs`), and installs the self-contained `/mcbuild` skill into `%USERPROFILE%\.gemini\config\skills\mcbuild\`.

Start a new Antigravity chat in **any folder** and type:
```text
/mcbuild build me a cozy medieval blacksmith cottage with a working anvil forge
```
or:
```text
/mcbuild design an 8-slice overflow-proof automatic item sorter
```

When the AI finishes running `check` and visually inspecting the rendered PNGs, it drops a self-contained offline **`view_<name>.html`** right next to the `.mcbuild.json`. **Open or double-click `view_<name>.html` in any browser** (completely offline, zero terminal required!) — or run `python launch_studio.py` for **Live SSE Hot-Reload** — to explore your build in 3D Studio with:
- **Orbit**, **Fly**, and **Walk** (1.62m eye height, 0.6x1.8 collision, stair/slab step-up) cameras
- **Live SSE Hot-Reload** (re-compiles automatically without resetting your camera when `.mcbuild.json` updates)
- **Y-layer slicer** & **Build Pass** progression scrubber
- **Physics, Redstone & Spatial QA diagnostics**
- **Survival Bill of Materials** (items, stacks of 64, shulker boxes)
- **1-click Export Schematic** (`.litematic`, `.schem`, `.nbt`)

---

## CLI Commands

```bash
node scripts/mcbuild.mjs check <file.mcbuild.json> [--no-render] [--no-launcher] [--png out.png] [--split] [--out-dir <dir>]
node scripts/mcbuild.mjs render <file.mcbuild.json> [-o out.png] [--views ...] [--split] [--out-dir <dir>]
node scripts/mcbuild.mjs snap <file.mcbuild.json|.mcassembly.json|.litematic|.schem|.nbt> [--all-rooms] [--corners] [--all-stairs] [--all-floors] [--zone <id>] [--shot "pos=x,y,z dir=north"] [--out-dir <dir>]
node scripts/mcbuild.mjs inspect <file.mcbuild.json> [--summary] [--slice-y 0,2,5] [--elevation]
node scripts/mcbuild.mjs validate <file.mcbuild.json>
node scripts/mcbuild.mjs materials <file.mcbuild.json|.litematic|.schem|.nbt> [--json]
node scripts/mcbuild.mjs import <file.litematic|.schem|.nbt> [-o out.mcbuild.json]
node scripts/mcbuild.mjs export <file.mcbuild.json> -o <out.litematic|out.schem|out.nbt> [--mc-version 1.21.4]
node scripts/mcbuild.mjs blocks <search-query>
node scripts/mcbuild.mjs view [file.mcbuild.json|.mcassembly.json|.litematic|.schem|.nbt] [--port 4173]
node scripts/mcbuild.mjs launcher <file.mcbuild.json|.mcassembly.json|.litematic|.schem|.nbt> [-o view_<name>.html]
```

---

## Mega-Scale Modular Builds (`/mcbuild-large`)

Need a **300–500+ block castle, palace, citadel, or city complex** (up to `1024 × 384 × 1024`)? Use the dedicated **`/mcbuild-large`** modular assembly format (`.mcassembly.json` + reusable `modules/*.mcbuild.json` components), compiled directly in a sparse `16×16×16` chunk grid with cross-module socket & seam QA:

- **No context rot:** Masterplan defines global palettes, site terrain (`sitePasses`), placements (`rotate`, `mirror`, `repeat`), and flush `sockets` (`connections`), while each unique wing is crafted cleanly as its own module.
- **Native multi-region `.litematic` export:** Every building wing exports as its own tightly bounded Litematica sub-region — zero empty courtyard air bloat.
- **3D Studio Mega-Build Viewer:** Switch wings with **Focus Wing**, jump straight into interiors with **Walk Here**, and auto-reload whenever either the assembly or any `modules/*.mcbuild.json` file updates.
- **Showcase Sample:** See [grand-citadel.mcassembly.json](public/samples/grand-citadel/grand-citadel.mcassembly.json) (`320 × 84 × 320` fortified medieval citadel with outer moat, bridge, courtyard fountain, curtain walls, 4 bastions, twin gatehouse, and 3-story royal keep).

```bash
node scripts/mcbuild.mjs init-assembly <project-dir> --size 320x84x320 --name "Grand Citadel"
node scripts/mcbuild.mjs check <file.mcassembly.json>
node scripts/mcbuild.mjs render <file.mcassembly.json> --wireframe -o wireframe.png
node scripts/mcbuild.mjs render <file.mcassembly.json> --focus <placementId> -o focus.png
node scripts/mcbuild.mjs export <file.mcassembly.json> -o <out.litematic|out.schem>
```

---

## Loading Exported Files in Minecraft

- **Litematica (`.litematic`):** Copy into `.minecraft/schematics/`, press `M` in-game → **Load Schematics**.
- **WorldEdit / Axiom (`.schem`):** Copy into `.minecraft/config/worldedit/schematics/` and run `//schem load <name>` → `//paste`.
- **Vanilla Structure Block (`.nbt`):** Copy into `saves/<world>/generated/minecraft/structures/`.

---

## Launch Studio Directly & Run Tests

Run **`python launch_studio.py`** (cross-platform Windows/macOS/Linux, zero `.bat` files) or run:
```bash
npm run dev
npm test
npm run build:skill
```
