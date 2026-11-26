# MCBuild Studio — AI Minecraft Build Generator & 3D Litematica Engine

An end-to-end AI Minecraft architecture & redstone engineering suite consisting of:
1. **The AI Architect Skill** ([SKILL.md](skills/minecraft-architect/SKILL.md) for coding agents, plus [PROMPT_STANDALONE.md](skills/minecraft-architect/PROMPT_STANDALONE.md) for any web chatbot) that designs buildings, organic sculptures, and working redstone farms as compact parametric `.mcbuild.json` blueprints.
2. **Deterministic Compiler, Auto-State Solver & Physics/Redstone Linter** (`src/core/`) shared across both the CLI inspector (`npm run mcbuild`) and the browser UI.
3. **Browser 3D Schematic Studio** (`src/web/`) using **Misode `deepslate` + vanilla 1.21.4 block models/textures** with Orbit & WASD Fly cameras, Y-layer slicing, Build Pass scrubbing, live blueprint editing, survival Bill of Materials (stacks & shulker boxes), and 1-click export to **`.litematic`**, **`.schem`**, and **`.nbt`**.

---

## Quick Start

```bash
npm install
npm run fetch-assets   # Downloads & caches Minecraft 1.21.4 block models/atlas into public/mcmeta/
npm run dev            # Opens Browser 3D Schematic Studio (http://localhost:5173)
```

---

## Using the AI Architect

### Option A — Agentic 5-Cycle Mode (Recommended for Complex Builds & Farms)
Load [skills/minecraft-architect/SKILL.md](skills/minecraft-architect/SKILL.md) in your AI agent. The agent writes a `.mcbuild.json` blueprint iteratively across 5 cycles, inspects ASCII cross-sections and physics/redstone diagnostics after each stage:

```bash
npm run mcbuild -- inspect my-build.mcbuild.json --slice-y 0,2,5 --elevation
npm run mcbuild -- blocks copper                  # Query exact 1.21.4 block IDs & states
npm run mcbuild -- export my-build.mcbuild.json -o my-build.litematic
```

### Option B — Standalone Web Chatbot Mode (No CLI Required)
1. Paste [skills/minecraft-architect/PROMPT_STANDALONE.md](skills/minecraft-architect/PROMPT_STANDALONE.md) into any LLM chat.
2. Describe any build or farm you want.
3. Copy the generated `.mcbuild.json` into the **Blueprint** tab inside the Browser 3D Studio (or drag-and-drop the `.json` file onto the window).
4. Inspect in 3D, scrub Y-layers, and click **Export Schematic → `.litematic`**.

---

## Using Exported Schematics in Minecraft

- **Litematica (`.litematic`):** Copy the downloaded file into `.minecraft/schematics/`, press `M` in-game → **Load Schematics**.
- **WorldEdit / Axiom (`.schem`):** Copy into `.minecraft/config/worldedit/schematics/` and run `//schem load <name>` → `//paste`.
- **Vanilla Structure Block (`.nbt`):** Copy into `saves/<world>/generated/minecraft/structures/`.

---

## Testing & Verification

```bash
npm test       # Runs unit, redstone orientation, linter, binary .litematic round-trip & E2E sample tests
npm run build  # Typechecks & bundles production Studio into dist/
```
