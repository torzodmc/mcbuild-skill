# MCBuild Studio — AI Minecraft Build Generator & Offline 3D Viewer

This is a skill to generate minecraft builds by AI Agents. This is supposed to be used by software such as claude code, antigravity , codex etc but i have also indcluded standalone skill files so that the users can generate a build from any ai agent they want to.

So basicly, the outputs the builds in a json format ( this is like the best way i could think of ) , and i have build a renderer type thing where you can just open it and upload the json file to view the build in 3d. Its kinda cool. If ur using something like antigravity to generate a build, after its done it will output a html file in the folder for you to see the 3d view, no need to manually deal with the json file. In the 3d viewer, theres an option to export the build as a schematic or litematica file to actually use in minecraft.

So this is still in development and but its kinda good, better than what i hoped for. Still working on large projects tho, right now when dealing with massive builds, to keep the details and beauty intact, it splits it into multiple sections nand launches sub agents to build them, and it now includes a 1.21.4 aesthetics guide plus offline WebGL shader lighting inside the HTML viewer (`Golden Hour`, `Daylight`, `Sunset`, `Moonlight`, `Overcast`, and `Studio Flat`).

TIP : it may show errors on the first try but just copy paste it to the ai and it should work file and just dont expect the ai to actually give you exactly what you expect in the first prompt itself, keep prompting it to correct or fit to your expectations

---

## Simple Repo Map (Where Everything Lives)

| Folder / File | What It Is For |
| :--- | :--- |
| **`prompts/mcbuild/SKILL.md`** | **Web / VM AI (Gemini / ChatGPT / Claude):** All-in-one uploadable `SKILL.md` for **1 building** (auto-clones repo, full DSL, full 1.21.4 aesthetics & palettes). |
| **`prompts/mcbuild-large/SKILL.md`** | **Web / VM AI (Gemini / ChatGPT / Claude):** All-in-one uploadable `SKILL.md` for **multi-file castles & towns** (auto-clones repo, 3-stage pipeline, full 1.21.4 aesthetics, stitches to one `view_<slug>.html`). |
| **`tools/stitch_to_html.py`** | **Zero-dependency Python stitcher:** Bundles a master `.mcassembly.json` (or `.mcbuild.json`) + all referenced module/area JSONs into a single clickable offline **`view_<slug>.html`**. |
| **`tools/standalone-template.html`** | Tracked self-contained 3D Studio HTML template (automatically downloaded & cached by `stitch_to_html.py`). |
| **`tools/launch_studio.py`** | Optional local Python launcher for 3D Studio (zero `.bat` files). |
| **`tools/install_skill.py`** | Cross-platform installer for Antigravity (`/mcbuild` & `/mcbuild-large`). |
| **`skills/mcbuild/`** | Antigravity **`/mcbuild`** skill (`SKILL.md` + `aesthetics.md` master 1.21.4 beauty & palette guide). |
| **`skills/mcbuild-large/`** | Antigravity **`/mcbuild-large`** skill (mega-scale modular assemblies up to `1024×384×1024`). |

---

## Quick Start

### Option A — Use With Gemini Web / ChatGPT / Claude (No Install)
1. Upload or paste **`prompts/mcbuild/SKILL.md`** (1 building) or **`prompts/mcbuild-large/SKILL.md`** (multi-file castle/town).
2. For multi-file builds, the AI generates a master `.mcassembly.json` + `modules/*.mcbuild.json`, downloads **`tools/stitch_to_html.py`**, and outputs one clickable **`view_<slug>.html`** *(or if a web sandbox blocks internet downloads, run it locally in 1 line)*:
   ```bash
   python tools/stitch_to_html.py path/to/master.mcassembly.json
   ```

### Option B — Install Antigravity Skills (`/mcbuild` & `/mcbuild-large`)
```bash
python tools/install_skill.py
```
*(Or `npm install && npm run install:skill`.)*

Start a new Antigravity chat in any folder:
- `/mcbuild build me a cozy medieval alchemist cottage with glowing lanterns`
- `/mcbuild-large design a grand citadel fortress with twin gatehouse and royal keep`

---

## Features Inside `view_<slug>.html` & Live Studio
- **Offline WebGL Shader Lighting (Zero Internet / Zero Extra Packages):** `Golden Hour`, `Daylight`, `Sunset`, `Moonlight`, `Overcast`, and `Studio Flat` (press **`L`** to cycle, adjust sun angle, soft PCF shadows, lantern bloom, sky clouds, distance fog, animated water sheen, and PNG screenshot export).
- **Cameras:** **Orbit**, **Fly**, and **First-Person Walk** (`WASD` + `Space` jump + collision + stair climbing) + **Rooms / Wing Switcher**.
- **QA & Survival Prep:** Y-layer slicer, Build Pass scrubber, Physics/Redstone/Spatial diagnostics, Survival Bill of Materials, and 1-click **`.litematic`**, **`.schem`**, and **`.nbt`** export.

---

## Developer & CLI Commands

```bash
node scripts/mcbuild.mjs check <file.mcbuild.json|.mcassembly.json> [--split] [--out-dir <dir>]
node scripts/mcbuild.mjs snap <file> [--all-rooms] [--corners] [--all-stairs] [--all-floors] [--shot "pos=x,y,z dir=north"]
node scripts/mcbuild.mjs render <file> [-o out.png] [--wireframe] [--focus <id>]
node scripts/mcbuild.mjs materials <file> [--json]
node scripts/mcbuild.mjs export <file> -o <out.litematic|out.schem|out.nbt>
node scripts/mcbuild.mjs import <file.litematic|.schem|.nbt> -o <out.mcbuild.json>
node scripts/mcbuild.mjs blocks <query>
node scripts/mcbuild.mjs view [file] [--port 4173]
python tools/launch_studio.py [file]
```

Run checks & rebuild:
```bash
npm run dev
npm test
npm run install:skill
```
