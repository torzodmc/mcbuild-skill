#!/usr/bin/env python3
"""Stitch a master .mcassembly.json (or single .mcbuild.json) and all referenced
module / area JSON files into one self-contained clickable offline view_<slug>.html.

IMPORTANT — Compile-Before-Output Gate:
  Before writing ANY HTML file, this script validates & compiles the blueprint(s):
    1. If Node.js + scripts/mcbuild.mjs are available locally, runs the exact
       MCBuild compiler (`node scripts/mcbuild.mjs validate <file>`).
    2. Otherwise (pure-Python VM / web sandboxes with no Node.js), runs a full
       built-in Python mirror of the MCBuild v1.2 / Assembly v1.0 schema,
       expression evaluator, palette/component/zone reference checker, and
       official Minecraft 1.21.4 block + blockstate property registry validator
       (loaded from local mcmeta/blocks.json or extracted directly from
       standalone-template.html).

  If ANY compilation error is detected, NO HTML file is written — only the exact
  compilation errors are printed to stderr and the script exits with code 1 so
  the AI can fix the JSON and re-run.

Zero external dependencies (Python 3.8+ standard library only).

Usage:
  python stitch_to_html.py
  python stitch_to_html.py grand_citadel.mcassembly.json
  python stitch_to_html.py path/to/master.mcassembly.json -o view_citadel.html
  python stitch_to_html.py master.mcbuild.json --check-only
"""

from __future__ import annotations

import argparse
import base64
import html
import json
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from typing import Any
import urllib.error
import urllib.request
import zlib

TEMPLATE_MARKER = "/*__MCBUILD_EMBEDDED_BUILD_JSON__*/null"
GITHUB_RAW_TEMPLATE_URL = (
    "https://raw.githubusercontent.com/torzodmc/mcbuild-skill/main/tools/standalone-template.html"
)
GITHUB_RAW_SCRIPT_URL = (
    "https://raw.githubusercontent.com/torzodmc/mcbuild-skill/main/tools/stitch_to_html.py"
)

# ---------------------------------------------------------------------------
# Exact mirrors of src/core/schema.ts, assembly-schema.ts, expr.ts, aliases.ts
# ---------------------------------------------------------------------------

HORIZONTAL_DIRS = {"north", "south", "east", "west"}
DIRS_6 = {"north", "south", "east", "west", "up", "down"}
AXES = {"x", "y", "z"}
ROTATIONS = {0, 90, 180, 270}
MIRROR_AXES = {"none", "x", "z"}
MODES = {"aesthetic", "technical", "hybrid"}

VALID_OPS = {
    "set",
    "points",
    "box",
    "plane",
    "line",
    "cylinder",
    "sphere",
    "dome",
    "cone",
    "pyramid",
    "bezier_tube",
    "gable_roof",
    "hip_roof",
    "compound_roof",
    "arch",
    "stairs_run",
    "spiral_stairs",
    "door",
    "bed",
    "double_chest",
    "sign",
    "container",
    "redstone_component",
    "rail_track",
    "hopper_chain",
    "water_stream",
    "place",
    "repeat",
    "in_zone",
    "polar_repeat",
    "mirror",
    "replace",
    "scatter",
    "clearance",
    "layers",
    "place_in_zone",
    "room_trim",
}

ZONE_ANCHORS = {
    "north_wall",
    "south_wall",
    "east_wall",
    "west_wall",
    "nw_corner",
    "ne_corner",
    "sw_corner",
    "se_corner",
    "center",
    "ceiling_center",
}

OPENING_KIND_SYNONYMS = {
    "arch": "archway",
    "archway": "archway",
    "passage": "archway",
    "opening": "archway",
    "corridor": "archway",
    "tunnel": "archway",
    "portal": "archway",
    "door": "door",
    "doorway": "door",
    "gate": "door",
    "entrance": "door",
    "exit": "door",
    "trapdoor": "door",
    "hatch": "door",
    "stair_entry": "stair_entry",
    "stairway": "stair_entry",
    "stairs": "stair_entry",
    "stair": "stair_entry",
    "staircase": "stair_entry",
    "ladder": "stair_entry",
    "stair_exit": "stair_exit",
    "landing": "stair_exit",
    "stair_top": "stair_exit",
    "window": "window",
    "balcony": "window",
}

ZONE_KIND_SYNONYMS = {
    "room": "room",
    "chamber": "room",
    "bedroom": "room",
    "kitchen": "room",
    "study": "room",
    "library": "room",
    "basement": "room",
    "attic": "room",
    "cellar": "room",
    "storage": "room",
    "workshop": "room",
    "tower": "room",
    "hall": "room",
    "interior": "room",
    "hallway": "hallway",
    "corridor": "hallway",
    "foyer": "hallway",
    "entry": "hallway",
    "entryway": "hallway",
    "landing": "hallway",
    "passage": "hallway",
    "gallery": "hallway",
    "stairwell": "stairwell",
    "stairs": "stairwell",
    "staircase": "stairwell",
    "stairway": "stairwell",
    "farm_bay": "farm_bay",
    "farm": "farm_bay",
    "redstone": "farm_bay",
    "storage_bay": "farm_bay",
    "machine": "farm_bay",
    "exterior": "exterior",
    "garden": "exterior",
    "courtyard": "exterior",
    "patio": "exterior",
    "porch": "exterior",
    "balcony": "exterior",
    "terrace": "exterior",
    "roof": "exterior",
    "yard": "exterior",
}

REDSTONE_COMPONENT_KINDS = {
    "repeater",
    "comparator",
    "observer",
    "piston",
    "sticky_piston",
    "dispenser",
    "dropper",
    "hopper",
    "crafter",
    "copper_bulb",
}

SIM_MOB_TYPES = {
    "zombie",
    "skeleton",
    "creeper",
    "spider",
    "witch",
    "enderman",
    "iron_golem",
    "villager",
    "chicken",
    "cow",
    "sheep",
    "pig",
    "slime",
    "zombified_piglin",
    "blaze",
    "wither_skeleton",
    "guardian",
    "drowned",
    "cat",
    "snow_golem",
    "endermite",
}

SIM_ENTITY_TYPES = SIM_MOB_TYPES | {
    "minecart",
    "hopper_minecart",
    "chest_minecart",
    "tnt_minecart",
    "item",
}

SIM_SPAWNER_TYPES = {"point", "zone", "dark_room", "villager_golem", "cage"}
SIM_TRIGGER_ACTIONS = {"pulse_button", "toggle_lever", "inject_items", "trigger_spawner", "grow_crops"}
SOCKET_KINDS = {"doorway", "hallway", "wall_walk", "bridge"}

BLOCK_ALIASES = {
    "grass": "short_grass",
    "grass_block_top": "grass_block",
    "grass_path": "dirt_path",
    "path_block": "dirt_path",
    "vines": "vine",
    "sugar_cane_block": "sugar_cane",
    "sugarcane": "sugar_cane",
    "reeds": "sugar_cane",
    "lilypad": "lily_pad",
    "azalea_leaves_flowering": "flowering_azalea_leaves",
    "hay": "hay_block",
    "haybale": "hay_block",
    "hay_bale": "hay_block",
    "snow_block_full": "snow_block",
    "snow_layer": "snow",
    "clay_block": "clay",
    "moss": "moss_block",
    "mushroom_stem_block": "mushroom_stem",
    "brick": "bricks",
    "brick_block": "bricks",
    "bricks_stairs": "brick_stairs",
    "bricks_slab": "brick_slab",
    "bricks_wall": "brick_wall",
    "stone_brick": "stone_bricks",
    "stone_bricks_block": "stone_bricks",
    "stone_bricks_stairs": "stone_brick_stairs",
    "stone_bricks_slab": "stone_brick_slab",
    "stone_bricks_wall": "stone_brick_wall",
    "mossy_stone_brick": "mossy_stone_bricks",
    "mossy_stone_bricks_stairs": "mossy_stone_brick_stairs",
    "mossy_stone_bricks_slab": "mossy_stone_brick_slab",
    "mossy_stone_bricks_wall": "mossy_stone_brick_wall",
    "cracked_stone_brick": "cracked_stone_bricks",
    "chiseled_stone_brick": "chiseled_stone_bricks",
    "deepslate_brick": "deepslate_bricks",
    "deepslate_bricks_stairs": "deepslate_brick_stairs",
    "deepslate_bricks_slab": "deepslate_brick_slab",
    "deepslate_bricks_wall": "deepslate_brick_wall",
    "cracked_deepslate_brick": "cracked_deepslate_bricks",
    "deepslate_tile": "deepslate_tiles",
    "deepslate_tiles_stairs": "deepslate_tile_stairs",
    "deepslate_tiles_slab": "deepslate_tile_slab",
    "deepslate_tiles_wall": "deepslate_tile_wall",
    "cracked_deepslate_tile": "cracked_deepslate_tiles",
    "polished_deepslate_brick": "deepslate_bricks",
    "tuff_brick": "tuff_bricks",
    "tuff_bricks_stairs": "tuff_brick_stairs",
    "tuff_bricks_slab": "tuff_brick_slab",
    "tuff_bricks_wall": "tuff_brick_wall",
    "mud_brick": "mud_bricks",
    "mud_bricks_stairs": "mud_brick_stairs",
    "mud_bricks_slab": "mud_brick_slab",
    "mud_bricks_wall": "mud_brick_wall",
    "nether_brick": "nether_bricks",
    "nether_brick_block": "nether_bricks",
    "nether_bricks_stairs": "nether_brick_stairs",
    "nether_bricks_slab": "nether_brick_slab",
    "nether_bricks_wall": "nether_brick_wall",
    "nether_bricks_fence": "nether_brick_fence",
    "red_nether_brick": "red_nether_bricks",
    "red_nether_bricks_stairs": "red_nether_brick_stairs",
    "red_nether_bricks_slab": "red_nether_brick_slab",
    "red_nether_bricks_wall": "red_nether_brick_wall",
    "end_stone_brick": "end_stone_bricks",
    "end_stone_bricks_stairs": "end_stone_brick_stairs",
    "end_stone_bricks_slab": "end_stone_brick_slab",
    "end_stone_bricks_wall": "end_stone_brick_wall",
    "prismarine_brick": "prismarine_bricks",
    "prismarine_bricks_stairs": "prismarine_brick_stairs",
    "prismarine_bricks_slab": "prismarine_brick_slab",
    "polished_blackstone_brick": "polished_blackstone_bricks",
    "polished_blackstone_bricks_stairs": "polished_blackstone_brick_stairs",
    "polished_blackstone_bricks_slab": "polished_blackstone_brick_slab",
    "polished_blackstone_bricks_wall": "polished_blackstone_brick_wall",
    "quartz_brick": "quartz_bricks",
    "resin_brick": "resin_bricks",
    "resin_bricks_stairs": "resin_brick_stairs",
    "resin_bricks_slab": "resin_brick_slab",
    "resin_bricks_wall": "resin_brick_wall",
    "cobble": "cobblestone",
    "cobble_stairs": "cobblestone_stairs",
    "cobble_slab": "cobblestone_slab",
    "cobble_wall": "cobblestone_wall",
    "mossy_cobble": "mossy_cobblestone",
    "smooth_stone_stairs": "stone_stairs",
    "quartz": "quartz_block",
    "smooth_quartz_block": "smooth_quartz",
    "planks": "oak_planks",
    "wood_planks": "oak_planks",
    "wooden_planks": "oak_planks",
    "oak_plank": "oak_planks",
    "spruce_plank": "spruce_planks",
    "birch_plank": "birch_planks",
    "jungle_plank": "jungle_planks",
    "acacia_plank": "acacia_planks",
    "dark_oak_plank": "dark_oak_planks",
    "mangrove_plank": "mangrove_planks",
    "cherry_plank": "cherry_planks",
    "bamboo_plank": "bamboo_planks",
    "crimson_plank": "crimson_planks",
    "warped_plank": "warped_planks",
    "pale_oak_plank": "pale_oak_planks",
    "wooden_door": "oak_door",
    "wooden_trapdoor": "oak_trapdoor",
    "wooden_fence": "oak_fence",
    "wooden_slab": "oak_slab",
    "wooden_stairs": "oak_stairs",
    "wooden_button": "oak_button",
    "wooden_pressure_plate": "oak_pressure_plate",
    "fence": "oak_fence",
    "fence_gate": "oak_fence_gate",
    "trapdoor": "oak_trapdoor",
    "sign": "oak_sign",
    "copper": "copper_block",
    "waxed_copper": "waxed_copper_block",
    "cut_copper_block": "cut_copper",
    "iron_bar": "iron_bars",
    "chain_block": "chain",
    "glass_block": "glass",
    "stained_glass_block": "white_stained_glass",
    "stained_glass_pane": "white_stained_glass_pane",
    "terracotta_block": "terracotta",
    "hardened_clay": "terracotta",
    "concrete_block": "white_concrete",
    "wool_block": "white_wool",
    "glowstone_block": "glowstone",
    "redstone_dust": "redstone_wire",
    "redstone": "redstone_wire",
    "redstone_repeater": "repeater",
    "redstone_comparator": "comparator",
    "piston_sticky": "sticky_piston",
    "slime": "slime_block",
    "honey": "honey_block",
    "workbench": "crafting_table",
    "enchantment_table": "enchanting_table",
    "book_shelf": "bookshelf",
    "chest_block": "chest",
    "furnace_block": "furnace",
    "water_source": "water",
    "lava_source": "lava",
    "flower_pot_empty": "flower_pot",
    "cauldron_empty": "cauldron",
    "note_block": "note_block",
    "noteblock": "note_block",
}

WOOD_TYPES = (
    "oak", "spruce", "birch", "jungle", "acacia", "dark_oak",
    "mangrove", "cherry", "bamboo", "crimson", "warped", "pale_oak",
)

DYE_COLORS = (
    "white", "orange", "magenta", "light_blue", "yellow", "lime", "pink", "gray",
    "light_gray", "cyan", "purple", "blue", "brown", "green", "red", "black",
)


# ---------------------------------------------------------------------------
# Helper utilities (Levenshtein, expressions, block registry)
# ---------------------------------------------------------------------------

def is_real_int(v: Any) -> bool:
    return isinstance(v, int) and not isinstance(v, bool)


def is_real_num(v: Any) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def levenshtein(a: str, b: str) -> int:
    if len(a) < len(b):
        a, b = b, a
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        curr = [i]
        for j, cb in enumerate(b, 1):
            curr.append(min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + (0 if ca == cb else 1)))
        prev = curr
    return prev[-1]


def suggest_closest(query: str, candidates: list[str], limit: int = 3) -> list[str]:
    q = query.strip().lower()
    if q.startswith("minecraft:"):
        q = q[len("minecraft:"):]
    q_tokens = set(t for t in q.split("_") if t)
    scored: list[tuple[float, str]] = []
    for cand in candidates:
        score = float(levenshtein(q, cand))
        if q in cand or cand in q:
            score -= 4.0
        overlap = len(q_tokens & set(cand.split("_")))
        score -= overlap * 1.5
        scored.append((score, cand))
    scored.sort(key=lambda x: (x[0], x[1]))
    return [c for _, c in scored[:limit]]


class ExprError(ValueError):
    pass


ALLOWED_FNS = {"floor", "ceil", "min", "max", "abs", "round"}


def _tokenize_expr(expr: str) -> list[tuple[str, Any]]:
    tokens: list[tuple[str, Any]] = []
    i = 0
    n = len(expr)
    while i < n:
        ch = expr[i]
        if ch in " \t\n\r":
            i += 1
            continue
        if ch.isdigit() or (ch == "." and i + 1 < n and expr[i + 1].isdigit()):
            end = i
            while end < n and (expr[end].isdigit() or expr[end] == "."):
                end += 1
            raw_num = expr[i:end]
            try:
                num = float(raw_num)
            except ValueError as exc:
                raise ExprError(f'Invalid number "{raw_num}" in expression "{expr}"') from exc
            if not math.isfinite(num):
                raise ExprError(f'Invalid number "{raw_num}" in expression "{expr}"')
            tokens.append(("num", num))
            i = end
            continue
        if ch == "$":
            end = i + 1
            while end < n and (expr[end].isalnum() or expr[end] == "_"):
                end += 1
            if end == i + 1:
                raise ExprError(f'Empty variable name "$" in expression "{expr}"')
            tokens.append(("var", expr[i + 1 : end]))
            i = end
            continue
        if ch.isalpha() or ch == "_":
            end = i + 1
            while end < n and (expr[end].isalnum() or expr[end] == "_"):
                end += 1
            ident = expr[i:end]
            if ident in ALLOWED_FNS:
                tokens.append(("fn", ident))
            else:
                tokens.append(("var", ident))
            i = end
            continue
        if ch in "+-*/%":
            tokens.append(("op", ch))
            i += 1
            continue
        if ch in "()":
            tokens.append(("paren", ch))
            i += 1
            continue
        if ch == ",":
            tokens.append(("comma", ","))
            i += 1
            continue
        raise ExprError(f'Unexpected character "{ch}" in expression "{expr}"')
    return tokens


class _ExprParser:
    def __init__(self, tokens: list[tuple[str, Any]], scope: dict[str, float], raw: str) -> None:
        self.tokens = tokens
        self.scope = scope
        self.raw = raw
        self.pos = 0

    def peek(self) -> tuple[str, Any] | None:
        return self.tokens[self.pos] if self.pos < len(self.tokens) else None

    def consume(self) -> tuple[str, Any] | None:
        if self.pos >= len(self.tokens):
            return None
        tok = self.tokens[self.pos]
        self.pos += 1
        return tok

    def parse_add_sub(self) -> float:
        left = self.parse_mul_div()
        while True:
            tok = self.peek()
            if tok and tok[0] == "op" and tok[1] in ("+", "-"):
                self.consume()
                right = self.parse_mul_div()
                left = left + right if tok[1] == "+" else left - right
            else:
                break
        return left

    def parse_mul_div(self) -> float:
        left = self.parse_unary()
        while True:
            tok = self.peek()
            if tok and tok[0] == "op" and tok[1] in ("*", "/", "%"):
                self.consume()
                right = self.parse_unary()
                if tok[1] in ("/", "%") and right == 0:
                    raise ExprError(f'Division by zero in expression "{self.raw}"')
                if tok[1] == "*":
                    left *= right
                elif tok[1] == "/":
                    left /= right
                else:
                    left = math.fmod(left, right)
            else:
                break
        return left

    def parse_unary(self) -> float:
        tok = self.peek()
        if tok and tok[0] == "op" and tok[1] == "-":
            self.consume()
            return -self.parse_unary()
        if tok and tok[0] == "op" and tok[1] == "+":
            self.consume()
            return self.parse_unary()
        return self.parse_primary()

    def parse_primary(self) -> float:
        tok = self.peek()
        if not tok:
            raise ExprError(f'Unexpected end of expression "{self.raw}"')
        if tok[0] == "num":
            self.consume()
            return float(tok[1])
        if tok[0] == "var":
            self.consume()
            name = str(tok[1])
            if name in self.scope:
                return float(self.scope[name])
            if f"${name}" in self.scope:
                return float(self.scope[f"${name}"])
            avail = ", ".join(k if k.startswith("$") else f"${k}" for k in self.scope.keys())
            raise ExprError(f'Unknown variable "${name}" in expression "{self.raw}". Defined vars: [{avail}]')
        if tok[0] == "fn":
            self.consume()
            fn_name = str(tok[1])
            op = self.consume()
            if not op or op != ("paren", "("):
                raise ExprError(f'Expected "(" after function "{fn_name}" in "{self.raw}"')
            args: list[float] = []
            if self.peek() != ("paren", ")"):
                args.append(self.parse_add_sub())
                while self.peek() and self.peek()[0] == "comma":
                    self.consume()
                    args.append(self.parse_add_sub())
            cl = self.consume()
            if not cl or cl != ("paren", ")"):
                raise ExprError(f'Expected ")" closing function "{fn_name}" in "{self.raw}"')
            if not args:
                raise ExprError(f'Function "{fn_name}()" requires at least 1 argument in "{self.raw}"')
            if fn_name == "floor":
                return float(math.floor(args[0]))
            if fn_name == "ceil":
                return float(math.ceil(args[0]))
            if fn_name == "round":
                return float(math.floor(args[0] + 0.5))
            if fn_name == "abs":
                return abs(args[0])
            if fn_name == "min":
                return min(args)
            if fn_name == "max":
                return max(args)
        if tok == ("paren", "("):
            self.consume()
            val = self.parse_add_sub()
            cl = self.consume()
            if not cl or cl != ("paren", ")"):
                raise ExprError(f'Missing closing ")" in expression "{self.raw}"')
            return val
        raise ExprError(f'Unexpected token in expression "{self.raw}"')

    def parse_complete(self) -> float:
        res = self.parse_add_sub()
        if self.pos < len(self.tokens):
            raise ExprError(f'Unexpected trailing tokens in expression "{self.raw}"')
        return res


def eval_num_expr(val: Any, scope: dict[str, float]) -> float:
    if is_real_num(val):
        return float(val)
    if isinstance(val, str):
        trimmed = val.strip()
        if not trimmed:
            raise ExprError("Expression string cannot be empty")
        tokens = _tokenize_expr(trimmed)
        return _ExprParser(tokens, scope, trimmed).parse_complete()
    raise ExprError(f"Expected number or expression string, got {type(val).__name__}")


def eval_int_expr(val: Any, scope: dict[str, float]) -> int:
    if is_real_int(val):
        return int(val)
    if isinstance(val, str):
        num = eval_num_expr(val, scope)
        return int(math.floor(num + 0.5))
    raise ExprError(f"Expected integer or expression string, got {type(val).__name__}")


def load_block_registry(script_dir: Path, template_html: str | None = None) -> dict[str, Any] | None:
    """Loads Mojang 1.21.4 blocks.json from disk OR extracts it from standalone-template.html."""
    candidates = [
        script_dir.parent / "public" / "mcmeta" / "blocks.json",
        script_dir.parent / "dist" / "mcmeta" / "blocks.json",
        script_dir / "dist" / "mcmeta" / "blocks.json",
        Path.cwd() / "public" / "mcmeta" / "blocks.json",
        Path.cwd() / "dist" / "mcmeta" / "blocks.json",
    ]
    for c in candidates:
        if c.is_file():
            try:
                data = json.loads(c.read_text(encoding="utf-8"))
                if isinstance(data, dict) and "stone" in data:
                    return data
            except Exception:
                pass

    if template_html:
        m = re.search(r'"mcmetaGzipBase64"\s*:\s*"([A-Za-z0-9+/=]+)"', template_html)
        if m:
            try:
                raw_bytes = zlib.decompress(base64.b64decode(m.group(1)))
                packed = json.loads(raw_bytes.decode("utf-8"))
                blocks = packed.get("blocks")
                if isinstance(blocks, dict) and "stone" in blocks:
                    return blocks
            except Exception:
                pass
    return None


def resolve_contextual_block(short_id: str, props: dict[str, str]) -> tuple[str, dict[str, str]]:
    next_props = dict(props)
    if short_id == "torch" and "facing" in next_props:
        return "wall_torch", next_props
    if short_id == "soul_torch" and "facing" in next_props:
        return "soul_wall_torch", next_props
    if short_id == "redstone_torch" and "facing" in next_props:
        return "redstone_wall_torch", next_props
    for wood in WOOD_TYPES:
        if short_id == f"{wood}_sign" and "facing" in next_props:
            return f"{wood}_wall_sign", next_props
        if short_id == f"{wood}_hanging_sign" and "facing" in next_props:
            return f"{wood}_wall_hanging_sign", next_props
    for color in DYE_COLORS:
        if short_id == f"{color}_banner" and "facing" in next_props:
            return f"{color}_wall_banner", next_props
    if short_id.endswith("_slab") and next_props.get("half") in ("top", "bottom", "double"):
        next_props["type"] = next_props.pop("half")
    if short_id.endswith("_stairs"):
        if next_props.get("half") == "upper":
            next_props["half"] = "top"
        elif next_props.get("half") == "lower":
            next_props["half"] = "bottom"
    if short_id.endswith("_door"):
        if next_props.get("half") == "top":
            next_props["half"] = "upper"
        elif next_props.get("half") == "lower":
            next_props["half"] = "lower"
    return short_id, next_props


class PurePythonBlueprintValidator:
    """Comprehensive zero-dependency validator mirroring MCBuild schema + compiler + 1.21.4 blocks."""

    def __init__(self, blocks_registry: dict[str, Any] | None) -> None:
        self.blocks = blocks_registry
        self.all_block_ids = sorted(blocks_registry.keys()) if blocks_registry else []
        self.errors: list[str] = []

    def err(self, file_label: str, path: str, msg: str) -> None:
        if len(self.errors) < 80:
            self.errors.append(f"{file_label} [{path}] {msg}")

    def validate_block_string(self, raw: str, file_label: str, path: str) -> None:
        trimmed = raw.strip()
        if not trimmed:
            self.err(file_label, path, "Block string cannot be empty")
            return
        bracket_idx = trimmed.find("[")
        id_part = trimmed
        raw_props: dict[str, str] = {}
        if bracket_idx != -1:
            if not trimmed.endswith("]"):
                self.err(file_label, path, f'Malformed blockstate brackets in "{raw}" (missing closing "]")')
                return
            id_part = trimmed[:bracket_idx].strip()
            inside = trimmed[bracket_idx + 1 : -1].strip()
            if inside:
                for pair in inside.split(","):
                    if "=" not in pair:
                        self.err(
                            file_label,
                            path,
                            f'Malformed blockstate property "{pair.strip()}" in "{raw}" (expected key=value)',
                        )
                        return
                    k, v = pair.split("=", 1)
                    raw_props[k.strip().lower()] = v.strip().lower()

        short = id_part.strip().lower()
        if short.startswith("minecraft:"):
            short = short[len("minecraft:"):]
        aliased = BLOCK_ALIASES.get(short, short)
        ctx_id, ctx_props = resolve_contextual_block(aliased, raw_props)

        if self.blocks is None:
            return

        resolved = ctx_id if ctx_id in self.blocks else BLOCK_ALIASES.get(ctx_id, ctx_id)
        if resolved not in self.blocks:
            sug = [f"minecraft:{s}" for s in suggest_closest(id_part, self.all_block_ids, 3)]
            self.err(
                file_label,
                path,
                f'Unknown block "{id_part}". Did you mean: {", ".join(sug)}?',
            )
            return

        allowed_props = self.blocks[resolved][0]
        for pk, pv in ctx_props.items():
            if pk not in allowed_props:
                valid_keys = ", ".join(allowed_props.keys())
                self.err(
                    file_label,
                    path,
                    f'Block "minecraft:{resolved}" does not have property "{pk}". Valid properties: [{valid_keys}]',
                )
            elif pv not in allowed_props[pk]:
                valid_vals = ", ".join(allowed_props[pk])
                self.err(
                    file_label,
                    path,
                    f'Invalid value "{pv}" for "{pk}" on "minecraft:{resolved}". Valid values: [{valid_vals}]',
                )

    def validate_block_spec(
        self,
        spec: Any,
        palettes: dict[str, Any],
        file_label: str,
        path: str,
        depth: int = 0,
    ) -> None:
        if depth > 8:
            self.err(file_label, path, f'Circular palette reference detected for "{spec}"')
            return
        if isinstance(spec, str):
            if not spec.strip():
                self.err(file_label, path, "Block string cannot be empty")
                return
            if spec.startswith("$"):
                ref = palettes.get(spec)
                if ref is None:
                    ref = palettes.get(spec[1:])
                if ref is None:
                    avail = ", ".join(palettes.keys())
                    self.err(
                        file_label,
                        path,
                        f'Unknown palette reference "{spec}". Defined palettes: [{avail}]',
                    )
                    return
                self.validate_block_spec(ref, palettes, file_label, path, depth + 1)
                return
            self.validate_block_string(spec, file_label, path)
            return
        if isinstance(spec, list):
            if len(spec) == 0:
                self.err(file_label, path, "Weighted block spec array must contain at least 1 entry")
                return
            for i, entry in enumerate(spec):
                ep = f"{path}.{i}"
                if not isinstance(entry, dict):
                    self.err(file_label, ep, "Expected weighted block entry object { block, weight }")
                    continue
                blk = entry.get("block")
                wt = entry.get("weight")
                if not isinstance(blk, str) or not blk.strip():
                    self.err(file_label, f"{ep}.block", "Expected non-empty block string")
                else:
                    self.validate_block_spec(blk, palettes, file_label, f"{ep}.block", depth + 1)
                if not is_real_num(wt) or wt <= 0:
                    self.err(file_label, f"{ep}.weight", "Expected positive number for weight")
            return
        self.err(file_label, path, "Expected non-empty block string or weighted block array [{block, weight}]")

    def validate_mask(self, mask: Any, palettes: dict[str, Any], file_label: str, path: str) -> None:
        if mask is None:
            return
        if isinstance(mask, str):
            if mask not in ("replace_all", "only_air", "only_solid"):
                self.err(file_label, path, f'Invalid mask "{mask}". Expected "replace_all" | "only_air" | "only_solid" or {{only/except}}')
            return
        if isinstance(mask, dict):
            only = mask.get("only")
            exc = mask.get("except")
            if only is None and exc is None:
                self.err(file_label, path, 'Block mask object must specify at least "only" or "except"')
                return
            for key, arr in (("only", only), ("except", exc)):
                if arr is None:
                    continue
                if not isinstance(arr, list) or len(arr) == 0:
                    self.err(file_label, f"{path}.{key}", "Expected non-empty list of block strings")
                    continue
                for idx, item in enumerate(arr):
                    if not isinstance(item, str) or not item.strip():
                        self.err(file_label, f"{path}.{key}.{idx}", "Expected non-empty block string")
                    else:
                        self.validate_block_spec(item, palettes, file_label, f"{path}.{key}.{idx}")
            return
        self.err(file_label, path, "Invalid mask value")

    def validate_int_expr(self, val: Any, scope: dict[str, float], file_label: str, path: str) -> int | None:
        try:
            return eval_int_expr(val, scope)
        except ExprError as exc:
            self.err(file_label, path, str(exc))
            return None

    def validate_num_expr(self, val: Any, scope: dict[str, float], file_label: str, path: str) -> float | None:
        try:
            return eval_num_expr(val, scope)
        except ExprError as exc:
            self.err(file_label, path, str(exc))
            return None

    def validate_vec3_expr(self, val: Any, scope: dict[str, float], file_label: str, path: str) -> list[int] | None:
        if not isinstance(val, list) or len(val) != 3:
            self.err(file_label, path, "Expected 3-element coordinate tuple [x, y, z]")
            return None
        out: list[int] = []
        for idx in range(3):
            r = self.validate_int_expr(val[idx], scope, file_label, f"{path}.{idx}")
            if r is None:
                return None
            out.append(r)
        return out

    def validate_enum(self, val: Any, allowed: set[str], file_label: str, path: str, label: str = "value") -> None:
        if not isinstance(val, str) or val not in allowed:
            exp = " | ".join(sorted(allowed))
            self.err(file_label, path, f'Invalid {label} {val!r}. Expected: {exp}')

    def validate_item_stack(self, stack: Any, file_label: str, path: str) -> None:
        if not isinstance(stack, dict):
            self.err(file_label, path, "Expected item stack object")
            return
        item_id = stack.get("item") if stack.get("item") is not None else stack.get("id")
        if not isinstance(item_id, str) or not item_id.strip():
            self.err(file_label, path, 'Item stack must specify non-empty "item" (or "id")')
        if "slot" in stack:
            s = stack["slot"]
            if not is_real_int(s) or s < 0 or s > 53:
                self.err(file_label, f"{path}.slot", "Expected integer slot 0..53")
        if "count" in stack:
            c = stack["count"]
            if not is_real_int(c) or c < 1 or c > 64:
                self.err(file_label, f"{path}.count", "Expected integer count 1..64")
        if "customName" in stack and (not isinstance(stack["customName"], str) or not stack["customName"].strip()):
            self.err(file_label, f"{path}.customName", "Expected non-empty string for customName")

    def validate_op(
        self,
        op: Any,
        scope: dict[str, float],
        palettes: dict[str, Any],
        components: dict[str, Any],
        zones: dict[str, dict[str, Any]],
        file_label: str,
        path: str,
    ) -> None:
        if not isinstance(op, dict):
            self.err(file_label, path, "Expected build op object")
            return
        kind = op.get("op")
        if not isinstance(kind, str) or kind not in VALID_OPS:
            if isinstance(kind, str):
                sug = suggest_closest(kind, sorted(VALID_OPS), 3)
                self.err(file_label, f"{path}.op", f'Unknown op "{kind}". Did you mean: {", ".join(sug)}?')
            else:
                self.err(file_label, f"{path}.op", "Missing required string field 'op'")
            return

        if "mask" in op:
            self.validate_mask(op["mask"], palettes, file_label, f"{path}.mask")
        if "seed" in op and not is_real_int(op["seed"]):
            self.err(file_label, f"{path}.seed", "Expected integer seed")

        if kind == "set":
            self.validate_vec3_expr(op.get("pos"), scope, file_label, f"{path}.pos")
            self.validate_block_spec(op.get("block"), palettes, file_label, f"{path}.block")
        elif kind == "points":
            entries = op.get("entries")
            if not isinstance(entries, list):
                self.err(file_label, f"{path}.entries", "Expected array of [x, y, z, block]")
            else:
                for i, e in enumerate(entries):
                    if not isinstance(e, list) or len(e) != 4:
                        self.err(file_label, f"{path}.entries.{i}", "Expected 4-tuple [x, y, z, block]")
                    else:
                        for c in range(3):
                            self.validate_int_expr(e[c], scope, file_label, f"{path}.entries.{i}.{c}")
                        self.validate_block_spec(e[3], palettes, file_label, f"{path}.entries.{i}.3")
        elif kind == "box":
            self.validate_vec3_expr(op.get("from"), scope, file_label, f"{path}.from")
            self.validate_vec3_expr(op.get("to"), scope, file_label, f"{path}.to")
            self.validate_block_spec(op.get("block"), palettes, file_label, f"{path}.block")
            if "mode" in op:
                self.validate_enum(op["mode"], {"solid", "hollow", "walls", "frame"}, file_label, f"{path}.mode", "box mode")
            if "wallThickness" in op and (not is_real_int(op["wallThickness"]) or op["wallThickness"] < 1):
                self.err(file_label, f"{path}.wallThickness", "Expected integer >= 1")
        elif kind == "plane":
            self.validate_vec3_expr(op.get("from"), scope, file_label, f"{path}.from")
            self.validate_vec3_expr(op.get("to"), scope, file_label, f"{path}.to")
            self.validate_block_spec(op.get("block"), palettes, file_label, f"{path}.block")
        elif kind == "line":
            self.validate_vec3_expr(op.get("from"), scope, file_label, f"{path}.from")
            self.validate_vec3_expr(op.get("to"), scope, file_label, f"{path}.to")
            self.validate_block_spec(op.get("block"), palettes, file_label, f"{path}.block")
            if "radius" in op and (not is_real_num(op["radius"]) or op["radius"] < 0):
                self.err(file_label, f"{path}.radius", "Expected number >= 0")
        elif kind == "cylinder":
            self.validate_vec3_expr(op.get("center"), scope, file_label, f"{path}.center")
            r = op.get("radius")
            if is_real_num(r):
                if r <= 0:
                    self.err(file_label, f"{path}.radius", "Expected positive radius")
            elif isinstance(r, list) and len(r) == 2 and all(is_real_num(x) and x > 0 for x in r):
                pass
            else:
                self.err(file_label, f"{path}.radius", "Expected positive number or [rx, rz] pair")
            self.validate_int_expr(op.get("height"), scope, file_label, f"{path}.height")
            if "axis" in op:
                self.validate_enum(op["axis"], AXES, file_label, f"{path}.axis", "axis")
            if "thickness" in op and (not is_real_num(op["thickness"]) or op["thickness"] < 0.5):
                self.err(file_label, f"{path}.thickness", "Expected number >= 0.5")
            self.validate_block_spec(op.get("block"), palettes, file_label, f"{path}.block")
        elif kind in ("sphere", "dome"):
            self.validate_vec3_expr(op.get("center"), scope, file_label, f"{path}.center")
            r = op.get("radius")
            if is_real_num(r):
                if r <= 0:
                    self.err(file_label, f"{path}.radius", "Expected positive radius")
            elif isinstance(r, list) and len(r) == 3 and all(is_real_num(x) and x > 0 for x in r):
                pass
            else:
                self.err(file_label, f"{path}.radius", "Expected positive number or [rx, ry, rz] tuple")
            if "hemisphere" in op:
                self.validate_enum(op["hemisphere"], {"full", "top", "bottom"}, file_label, f"{path}.hemisphere", "hemisphere")
            self.validate_block_spec(op.get("block"), palettes, file_label, f"{path}.block")
        elif kind in ("cone", "pyramid"):
            self.validate_vec3_expr(op.get("baseCenter"), scope, file_label, f"{path}.baseCenter")
            if not is_real_num(op.get("radius")) or op["radius"] <= 0:
                self.err(file_label, f"{path}.radius", "Expected positive radius")
            self.validate_int_expr(op.get("height"), scope, file_label, f"{path}.height")
            if "curve" in op and (not is_real_num(op["curve"]) or op["curve"] <= 0):
                self.err(file_label, f"{path}.curve", "Expected positive curve number")
            self.validate_block_spec(op.get("block"), palettes, file_label, f"{path}.block")
        elif kind == "bezier_tube":
            pts = op.get("points")
            if not isinstance(pts, list) or len(pts) < 2:
                self.err(file_label, f"{path}.points", "Expected array of at least 2 [x, y, z] control points")
            else:
                for i, pt in enumerate(pts):
                    self.validate_vec3_expr(pt, scope, file_label, f"{path}.points.{i}")
            self.validate_block_spec(op.get("block"), palettes, file_label, f"{path}.block")
        elif kind == "gable_roof":
            self.validate_vec3_expr(op.get("from"), scope, file_label, f"{path}.from")
            self.validate_vec3_expr(op.get("to"), scope, file_label, f"{path}.to")
            self.validate_enum(op.get("ridgeAxis"), {"x", "z"}, file_label, f"{path}.ridgeAxis", "ridgeAxis")
            if "pitch" in op:
                self.validate_enum(op["pitch"], {"normal", "steep", "shallow"}, file_label, f"{path}.pitch", "pitch")
            if "overhang" in op and (not is_real_int(op["overhang"]) or not (0 <= op["overhang"] <= 3)):
                self.err(file_label, f"{path}.overhang", "Expected integer 0..3")
            self.validate_block_spec(op.get("stairsBlock"), palettes, file_label, f"{path}.stairsBlock")
            self.validate_block_spec(op.get("slabBlock"), palettes, file_label, f"{path}.slabBlock")
            for opt_b in ("gableWallBlock", "soffitTrimBlock", "backingBlock"):
                if opt_b in op:
                    self.validate_block_spec(op[opt_b], palettes, file_label, f"{path}.{opt_b}")
            if "openGables" in op:
                og = op["openGables"]
                if not isinstance(og, list):
                    self.err(file_label, f"{path}.openGables", "Expected list of horizontal directions")
                else:
                    for i, d in enumerate(og):
                        self.validate_enum(d, HORIZONTAL_DIRS, file_label, f"{path}.openGables.{i}", "direction")
        elif kind == "hip_roof":
            self.validate_vec3_expr(op.get("from"), scope, file_label, f"{path}.from")
            self.validate_vec3_expr(op.get("to"), scope, file_label, f"{path}.to")
            if "overhang" in op and (not is_real_int(op["overhang"]) or not (0 <= op["overhang"] <= 3)):
                self.err(file_label, f"{path}.overhang", "Expected integer 0..3")
            self.validate_block_spec(op.get("stairsBlock"), palettes, file_label, f"{path}.stairsBlock")
            self.validate_block_spec(op.get("slabBlock"), palettes, file_label, f"{path}.slabBlock")
            if "backingBlock" in op:
                self.validate_block_spec(op["backingBlock"], palettes, file_label, f"{path}.backingBlock")
        elif kind == "compound_roof":
            secs = op.get("sections")
            if not isinstance(secs, list) or len(secs) == 0:
                self.err(file_label, f"{path}.sections", "Expected non-empty array of roof sections")
            else:
                for i, sec in enumerate(secs):
                    sp = f"{path}.sections.{i}"
                    if not isinstance(sec, dict):
                        self.err(file_label, sp, "Expected section object")
                        continue
                    self.validate_vec3_expr(sec.get("from"), scope, file_label, f"{sp}.from")
                    self.validate_vec3_expr(sec.get("to"), scope, file_label, f"{sp}.to")
                    if "style" in sec:
                        self.validate_enum(sec["style"], {"gable", "hip"}, file_label, f"{sp}.style", "roof style")
                    if "ridgeAxis" in sec:
                        self.validate_enum(sec["ridgeAxis"], {"x", "z"}, file_label, f"{sp}.ridgeAxis", "ridgeAxis")
                    if "pitch" in sec:
                        self.validate_enum(sec["pitch"], {"normal", "steep", "shallow"}, file_label, f"{sp}.pitch", "pitch")
                    if "overhang" in sec and (not is_real_int(sec["overhang"]) or not (0 <= sec["overhang"] <= 3)):
                        self.err(file_label, f"{sp}.overhang", "Expected integer 0..3")
                    if "openGables" in sec:
                        og = sec["openGables"]
                        if not isinstance(og, list):
                            self.err(file_label, f"{sp}.openGables", "Expected list of horizontal directions")
                        else:
                            for j, d in enumerate(og):
                                self.validate_enum(d, HORIZONTAL_DIRS, file_label, f"{sp}.openGables.{j}", "direction")
            self.validate_block_spec(op.get("stairsBlock"), palettes, file_label, f"{path}.stairsBlock")
            self.validate_block_spec(op.get("slabBlock"), palettes, file_label, f"{path}.slabBlock")
            for opt_b in ("gableWallBlock", "backingBlock", "soffitTrimBlock"):
                if opt_b in op:
                    self.validate_block_spec(op[opt_b], palettes, file_label, f"{path}.{opt_b}")
        elif kind == "arch":
            self.validate_vec3_expr(op.get("from"), scope, file_label, f"{path}.from")
            self.validate_vec3_expr(op.get("to"), scope, file_label, f"{path}.to")
            if "style" in op:
                self.validate_enum(op["style"], {"round", "pointed_gothic", "segmental"}, file_label, f"{path}.style", "arch style")
            self.validate_block_spec(op.get("block"), palettes, file_label, f"{path}.block")
            if "trimStairs" in op:
                self.validate_block_spec(op["trimStairs"], palettes, file_label, f"{path}.trimStairs")
        elif kind == "stairs_run":
            self.validate_vec3_expr(op.get("from"), scope, file_label, f"{path}.from")
            self.validate_enum(op.get("direction"), HORIZONTAL_DIRS, file_label, f"{path}.direction", "direction")
            self.validate_int_expr(op.get("steps"), scope, file_label, f"{path}.steps")
            if "width" in op and (not is_real_int(op["width"]) or op["width"] < 1):
                self.err(file_label, f"{path}.width", "Expected integer >= 1")
            self.validate_block_spec(op.get("stairsBlock"), palettes, file_label, f"{path}.stairsBlock")
            for opt_b in ("supportBlock", "railingBlock"):
                if opt_b in op:
                    self.validate_block_spec(op[opt_b], palettes, file_label, f"{path}.{opt_b}")
            for opt_l in ("landingStart", "landingEnd"):
                if opt_l in op and (not is_real_int(op[opt_l]) or not (0 <= op[opt_l] <= 3)):
                    self.err(file_label, f"{path}.{opt_l}", "Expected integer 0..3")
        elif kind == "spiral_stairs":
            self.validate_vec3_expr(op.get("center"), scope, file_label, f"{path}.center")
            self.validate_int_expr(op.get("height"), scope, file_label, f"{path}.height")
            if "radius" in op and (not is_real_int(op["radius"]) or not (2 <= op["radius"] <= 8)):
                self.err(file_label, f"{path}.radius", "Expected integer 2..8")
            self.validate_block_spec(op.get("pillarBlock"), palettes, file_label, f"{path}.pillarBlock")
            self.validate_block_spec(op.get("stairsBlock"), palettes, file_label, f"{path}.stairsBlock")
            for opt_b in ("slabBlock", "railingBlock"):
                if opt_b in op:
                    self.validate_block_spec(op[opt_b], palettes, file_label, f"{path}.{opt_b}")
        elif kind == "door":
            self.validate_vec3_expr(op.get("pos"), scope, file_label, f"{path}.pos")
            if not isinstance(op.get("block"), str) or not op["block"].strip():
                self.err(file_label, f"{path}.block", "Expected non-empty door block string")
            else:
                self.validate_block_spec(op["block"], palettes, file_label, f"{path}.block")
            self.validate_enum(op.get("facing"), HORIZONTAL_DIRS, file_label, f"{path}.facing", "facing")
            if "hinge" in op:
                self.validate_enum(op["hinge"], {"left", "right"}, file_label, f"{path}.hinge", "hinge")
            if "lintelBlock" in op:
                self.validate_block_spec(op["lintelBlock"], palettes, file_label, f"{path}.lintelBlock")
        elif kind == "bed":
            self.validate_vec3_expr(op.get("footPos"), scope, file_label, f"{path}.footPos")
            self.validate_enum(op.get("facing"), HORIZONTAL_DIRS, file_label, f"{path}.facing", "facing")
            color = op.get("color", "red")
            if not isinstance(color, str) or not color.strip():
                self.err(file_label, f"{path}.color", "Expected non-empty bed color")
            else:
                self.validate_block_string(f"{color}_bed", file_label, f"{path}.color")
        elif kind == "double_chest":
            self.validate_vec3_expr(op.get("leftPos"), scope, file_label, f"{path}.leftPos")
            self.validate_enum(op.get("facing"), HORIZONTAL_DIRS, file_label, f"{path}.facing", "facing")
            if "items" in op:
                if not isinstance(op["items"], list):
                    self.err(file_label, f"{path}.items", "Expected array of item stacks")
                else:
                    for i, st in enumerate(op["items"]):
                        self.validate_item_stack(st, file_label, f"{path}.items.{i}")
        elif kind == "sign":
            self.validate_vec3_expr(op.get("pos"), scope, file_label, f"{path}.pos")
            blk = op.get("block", "oak_sign")
            if not isinstance(blk, str) or not blk.strip():
                self.err(file_label, f"{path}.block", "Expected sign block string")
            else:
                self.validate_block_string(blk, file_label, f"{path}.block")
            if "facing" in op:
                self.validate_enum(op["facing"], HORIZONTAL_DIRS, file_label, f"{path}.facing", "facing")
            if "rotation" in op and (not is_real_int(op["rotation"]) or not (0 <= op["rotation"] <= 15)):
                self.err(file_label, f"{path}.rotation", "Expected integer 0..15")
            lines = op.get("lines")
            if not isinstance(lines, list) or len(lines) > 4 or not all(isinstance(x, str) for x in lines):
                self.err(file_label, f"{path}.lines", "Expected array of up to 4 strings")
        elif kind == "container":
            self.validate_vec3_expr(op.get("pos"), scope, file_label, f"{path}.pos")
            if not isinstance(op.get("block"), str) or not op["block"].strip():
                self.err(file_label, f"{path}.block", "Expected non-empty container block string")
            else:
                self.validate_block_spec(op["block"], palettes, file_label, f"{path}.block")
            if "facing" in op:
                self.validate_enum(op["facing"], DIRS_6, file_label, f"{path}.facing", "facing")
            items = op.get("items")
            if not isinstance(items, list):
                self.err(file_label, f"{path}.items", "Expected array of item stacks")
            else:
                for i, st in enumerate(items):
                    self.validate_item_stack(st, file_label, f"{path}.items.{i}")
        elif kind == "redstone_component":
            self.validate_enum(op.get("kind"), REDSTONE_COMPONENT_KINDS, file_label, f"{path}.kind", "redstone_component kind")
            self.validate_vec3_expr(op.get("pos"), scope, file_label, f"{path}.pos")
            if "signalDir" in op:
                self.validate_enum(op["signalDir"], HORIZONTAL_DIRS, file_label, f"{path}.signalDir", "signalDir")
            if "delay" in op and (not is_real_int(op["delay"]) or op["delay"] not in (1, 2, 3, 4)):
                self.err(file_label, f"{path}.delay", "Expected delay 1 | 2 | 3 | 4")
            if "readsFrom" in op:
                self.validate_enum(op["readsFrom"], HORIZONTAL_DIRS, file_label, f"{path}.readsFrom", "readsFrom")
            if "mode" in op:
                self.validate_enum(op["mode"], {"compare", "subtract"}, file_label, f"{path}.mode", "comparator mode")
            if "watches" in op:
                self.validate_enum(op["watches"], DIRS_6, file_label, f"{path}.watches", "watches")
            if "pushesTo" in op:
                self.validate_enum(op["pushesTo"], DIRS_6, file_label, f"{path}.pushesTo", "pushesTo")
            if "firesTo" in op:
                self.validate_enum(op["firesTo"], DIRS_6, file_label, f"{path}.firesTo", "firesTo")
            if "outputsTo" in op:
                self.validate_enum(op["outputsTo"], {"down", "north", "south", "east", "west"}, file_label, f"{path}.outputsTo", "outputsTo")
            if "items" in op:
                if not isinstance(op["items"], list):
                    self.err(file_label, f"{path}.items", "Expected array of item stacks")
                else:
                    for i, st in enumerate(op["items"]):
                        self.validate_item_stack(st, file_label, f"{path}.items.{i}")
            if "disabledSlots" in op:
                ds = op["disabledSlots"]
                if not isinstance(ds, list) or not all(is_real_int(x) and 0 <= x <= 8 for x in ds):
                    self.err(file_label, f"{path}.disabledSlots", "Expected array of integers 0..8")
        elif kind == "rail_track":
            rpath = op.get("path")
            if not isinstance(rpath, list) or len(rpath) < 1:
                self.err(file_label, f"{path}.path", "Expected non-empty array of [x, y, z] rail points")
            else:
                for i, pt in enumerate(rpath):
                    self.validate_vec3_expr(pt, scope, file_label, f"{path}.path.{i}")
            for idx_field in ("poweredIndices", "detectorIndices", "activatorIndices"):
                if idx_field in op:
                    arr = op[idx_field]
                    if not isinstance(arr, list) or not all(is_real_int(x) and x >= 0 for x in arr):
                        self.err(file_label, f"{path}.{idx_field}", "Expected array of non-negative integers")
            if "supportBlock" in op:
                self.validate_block_spec(op["supportBlock"], palettes, file_label, f"{path}.supportBlock")
        elif kind == "hopper_chain":
            hpath = op.get("path")
            if not isinstance(hpath, list) or len(hpath) < 1:
                self.err(file_label, f"{path}.path", "Expected non-empty array of [x, y, z] hopper coordinates")
            else:
                for i, pt in enumerate(hpath):
                    self.validate_vec3_expr(pt, scope, file_label, f"{path}.path.{i}")
            self.validate_vec3_expr(op.get("into"), scope, file_label, f"{path}.into")
        elif kind == "water_stream":
            self.validate_vec3_expr(op.get("source"), scope, file_label, f"{path}.source")
            self.validate_enum(op.get("direction"), HORIZONTAL_DIRS, file_label, f"{path}.direction", "direction")
            if "length" in op and (not is_real_int(op["length"]) or not (1 <= op["length"] <= 8)):
                self.err(file_label, f"{path}.length", "Expected integer 1..8")
            if "channelBlock" in op:
                self.validate_block_spec(op["channelBlock"], palettes, file_label, f"{path}.channelBlock")
        elif kind == "place":
            cname = op.get("component")
            if not isinstance(cname, str) or not cname.strip():
                self.err(file_label, f"{path}.component", "Expected non-empty component name")
            elif cname not in components:
                avail = ", ".join(components.keys())
                self.err(file_label, f"{path}.component", f'Unknown component "{cname}". Defined components: [{avail}]')
            self.validate_vec3_expr(op.get("at"), scope, file_label, f"{path}.at")
            if "rotate" in op and (not is_real_int(op["rotate"]) or op["rotate"] not in ROTATIONS):
                self.err(file_label, f"{path}.rotate", "Expected rotation 0 | 90 | 180 | 270")
            if "mirror" in op:
                self.validate_enum(op["mirror"], MIRROR_AXES, file_label, f"{path}.mirror", "mirror")
        elif kind == "repeat":
            self.validate_vec3_expr(op.get("count"), scope, file_label, f"{path}.count")
            self.validate_vec3_expr(op.get("step"), scope, file_label, f"{path}.step")
            if "component" in op:
                cname = op["component"]
                if not isinstance(cname, str) or cname not in components:
                    avail = ", ".join(components.keys())
                    self.err(file_label, f"{path}.component", f'Unknown component "{cname}". Defined components: [{avail}]')
            if "at" in op:
                self.validate_vec3_expr(op["at"], scope, file_label, f"{path}.at")
            if "rotate" in op and (not is_real_int(op["rotate"]) or op["rotate"] not in ROTATIONS):
                self.err(file_label, f"{path}.rotate", "Expected rotation 0 | 90 | 180 | 270")
            if "mirror" in op:
                self.validate_enum(op["mirror"], MIRROR_AXES, file_label, f"{path}.mirror", "mirror")
            if "template" in op:
                self.validate_op(op["template"], scope, palettes, components, zones, file_label, f"{path}.template")
            if "ops" in op:
                subops = op["ops"]
                if not isinstance(subops, list):
                    self.err(file_label, f"{path}.ops", "Expected array of build ops")
                else:
                    for i, sub in enumerate(subops):
                        self.validate_op(sub, scope, palettes, components, zones, file_label, f"{path}.ops.{i}")
        elif kind == "in_zone":
            zname = op.get("zone")
            if not isinstance(zname, str) or not zname.strip():
                self.err(file_label, f"{path}.zone", "Expected non-empty zone name")
                zscope = dict(scope)
            elif zname not in zones:
                avail = ", ".join(zones.keys())
                self.err(file_label, f"{path}.zone", f'Unknown zone "{zname}". Defined zones: [{avail}]')
                zscope = dict(scope)
            else:
                z = zones[zname]
                zw = abs(z["to"][0] - z["from"][0]) + 1
                zh = abs(z["to"][1] - z["from"][1]) + 1
                zd = abs(z["to"][2] - z["from"][2]) + 1
                zscope = {
                    **scope,
                    "zw": float(zw),
                    "zh": float(zh),
                    "zd": float(zd),
                    "zcx": float((zw - 1) // 2),
                    "zcz": float((zd - 1) // 2),
                }
            if "clip" in op:
                self.validate_enum(op["clip"], {"none", "bounds", "interior"}, file_label, f"{path}.clip", "clip")
            subops = op.get("ops")
            if not isinstance(subops, list):
                self.err(file_label, f"{path}.ops", "Expected array of build ops")
            else:
                for i, sub in enumerate(subops):
                    self.validate_op(sub, zscope, palettes, components, zones, file_label, f"{path}.ops.{i}")
        elif kind == "polar_repeat":
            cname = op.get("component")
            if not isinstance(cname, str) or cname not in components:
                avail = ", ".join(components.keys())
                self.err(file_label, f"{path}.component", f'Unknown component "{cname}". Defined components: [{avail}]')
            self.validate_vec3_expr(op.get("center"), scope, file_label, f"{path}.center")
            if not is_real_int(op.get("radius")) or op["radius"] < 0:
                self.err(file_label, f"{path}.radius", "Expected non-negative integer radius")
            if "count" in op and (not is_real_int(op["count"]) or op["count"] not in (4, 8)):
                self.err(file_label, f"{path}.count", "Expected count 4 | 8")
            if "baseRotate" in op and (not is_real_int(op["baseRotate"]) or op["baseRotate"] not in ROTATIONS):
                self.err(file_label, f"{path}.baseRotate", "Expected baseRotate 0 | 90 | 180 | 270")
        elif kind == "mirror":
            box = op.get("box")
            if not isinstance(box, dict):
                self.err(file_label, f"{path}.box", "Expected { from, to } object")
            else:
                self.validate_vec3_expr(box.get("from"), scope, file_label, f"{path}.box.from")
                self.validate_vec3_expr(box.get("to"), scope, file_label, f"{path}.box.to")
            self.validate_enum(op.get("axis"), {"x", "z"}, file_label, f"{path}.axis", "mirror axis")
            self.validate_int_expr(op.get("planeCoord"), scope, file_label, f"{path}.planeCoord")
        elif kind == "replace":
            self.validate_vec3_expr(op.get("from"), scope, file_label, f"{path}.from")
            self.validate_vec3_expr(op.get("to"), scope, file_label, f"{path}.to")
            tgt = op.get("target")
            if isinstance(tgt, str):
                self.validate_block_spec(tgt, palettes, file_label, f"{path}.target")
            elif isinstance(tgt, list) and len(tgt) > 0:
                for i, t in enumerate(tgt):
                    if not isinstance(t, str) or not t.strip():
                        self.err(file_label, f"{path}.target.{i}", "Expected non-empty block string")
                    else:
                        self.validate_block_spec(t, palettes, file_label, f"{path}.target.{i}")
            else:
                self.err(file_label, f"{path}.target", "Expected non-empty block string or array of block strings")
            self.validate_block_spec(op.get("with"), palettes, file_label, f"{path}.with")
            if "chance" in op and (not is_real_num(op["chance"]) or not (0 <= op["chance"] <= 1)):
                self.err(file_label, f"{path}.chance", "Expected chance 0..1")
        elif kind == "scatter":
            self.validate_vec3_expr(op.get("from"), scope, file_label, f"{path}.from")
            self.validate_vec3_expr(op.get("to"), scope, file_label, f"{path}.to")
            ontop = op.get("onTopOf")
            if not isinstance(ontop, list) or len(ontop) == 0:
                self.err(file_label, f"{path}.onTopOf", "Expected non-empty array of block strings")
            else:
                for i, b in enumerate(ontop):
                    if not isinstance(b, str) or not b.strip():
                        self.err(file_label, f"{path}.onTopOf.{i}", "Expected non-empty block string")
                    else:
                        self.validate_block_spec(b, palettes, file_label, f"{path}.onTopOf.{i}")
            self.validate_block_spec(op.get("block"), palettes, file_label, f"{path}.block")
            if "density" in op and (not is_real_num(op["density"]) or not (0 <= op["density"] <= 1)):
                self.err(file_label, f"{path}.density", "Expected density 0..1")
        elif kind == "clearance":
            self.validate_vec3_expr(op.get("from"), scope, file_label, f"{path}.from")
            self.validate_vec3_expr(op.get("to"), scope, file_label, f"{path}.to")
            if "enforce" in op:
                self.validate_enum(op["enforce"], {"block", "warn"}, file_label, f"{path}.enforce", "enforce")
        elif kind == "layers":
            self.validate_vec3_expr(op.get("at"), scope, file_label, f"{path}.at")
            if "rotate" in op and (not is_real_int(op["rotate"]) or op["rotate"] not in ROTATIONS):
                self.err(file_label, f"{path}.rotate", "Expected rotation 0 | 90 | 180 | 270")
            if "mirror" in op:
                self.validate_enum(op["mirror"], MIRROR_AXES, file_label, f"{path}.mirror", "mirror")
            self._validate_layers_and_key(op.get("key"), op.get("layers"), palettes, file_label, path)
        elif kind == "place_in_zone":
            cname = op.get("component")
            if not isinstance(cname, str) or not cname.strip():
                self.err(file_label, f"{path}.component", "Expected non-empty component name")
            elif cname not in components:
                avail = ", ".join(components.keys())
                self.err(file_label, f"{path}.component", f'Unknown component "{cname}". Defined components: [{avail}]')
            if "zone" in op:
                zname = op["zone"]
                if not isinstance(zname, str) or zname not in zones:
                    avail = ", ".join(zones.keys())
                    self.err(file_label, f"{path}.zone", f'Unknown zone "{zname}". Defined zones: [{avail}]')
            self.validate_enum(op.get("anchor"), ZONE_ANCHORS, file_label, f"{path}.anchor", "anchor")
            if "align" in op:
                self.validate_enum(op["align"], {"start", "center", "end"}, file_label, f"{path}.align", "align")
            if "offsetAlong" in op:
                self.validate_int_expr(op["offsetAlong"], scope, file_label, f"{path}.offsetAlong")
            if "inset" in op:
                self.validate_int_expr(op["inset"], scope, file_label, f"{path}.inset")
            if "yOffset" in op:
                self.validate_int_expr(op["yOffset"], scope, file_label, f"{path}.yOffset")
            if "front" in op:
                self.validate_enum(op["front"], HORIZONTAL_DIRS, file_label, f"{path}.front", "front")
            if "mirror" in op:
                self.validate_enum(op["mirror"], MIRROR_AXES, file_label, f"{path}.mirror", "mirror")
        elif kind == "room_trim":
            if "zone" in op:
                zname = op["zone"]
                if not isinstance(zname, str) or zname not in zones:
                    avail = ", ".join(zones.keys())
                    self.err(file_label, f"{path}.zone", f'Unknown zone "{zname}". Defined zones: [{avail}]')
            for blk_field in (
                "floorBorderBlock",
                "baseboardBlock",
                "wainscotBlock",
                "cornerPillarBlock",
                "ceilingBeamBlock",
                "corniceStairsBlock",
            ):
                if blk_field in op:
                    self.validate_block_spec(op[blk_field], palettes, file_label, f"{path}.{blk_field}")
            if "wainscotHeight" in op and (not is_real_int(op["wainscotHeight"]) or not (1 <= op["wainscotHeight"] <= 3)):
                self.err(file_label, f"{path}.wainscotHeight", "Expected integer 1..3")
            if "beamAxis" in op:
                self.validate_enum(op["beamAxis"], {"x", "z", "auto"}, file_label, f"{path}.beamAxis", "beamAxis")
            if "beamSpacing" in op and (not is_real_int(op["beamSpacing"]) or not (2 <= op["beamSpacing"] <= 8)):
                self.err(file_label, f"{path}.beamSpacing", "Expected integer 2..8")

    def _validate_layers_and_key(
        self,
        key_obj: Any,
        layers_obj: Any,
        palettes: dict[str, Any],
        file_label: str,
        path: str,
    ) -> None:
        valid_keys: set[str] = set()
        if not isinstance(key_obj, dict):
            self.err(file_label, f"{path}.key", "Expected object mapping 1-char symbol -> block spec")
        else:
            for k, v in key_obj.items():
                if not isinstance(k, str) or len(k) != 1:
                    self.err(file_label, f"{path}.key.{k}", "Layer key symbol must be a single character")
                else:
                    valid_keys.add(k)
                self.validate_block_spec(v, palettes, file_label, f"{path}.key.{k}")
        if not isinstance(layers_obj, list) or len(layers_obj) == 0:
            self.err(file_label, f"{path}.layers", "Expected non-empty array of 2D string slices (layers[dy][dz][dx])")
        else:
            for dy, slc in enumerate(layers_obj):
                if not isinstance(slc, list):
                    self.err(file_label, f"{path}.layers.{dy}", "Expected array of row strings")
                    continue
                for dz, row in enumerate(slc):
                    if not isinstance(row, str):
                        self.err(file_label, f"{path}.layers.{dy}.{dz}", "Expected row string")
                        continue
                    for dx, ch in enumerate(row):
                        if ch in (".", " ", "_"):
                            continue
                        if ch not in valid_keys:
                            self.err(
                                file_label,
                                f"{path}.layers.{dy}.{dz}",
                                f'Unknown symbol "{ch}" in layers at (layer {dy}, row {dz}, col {dx})',
                            )

    def validate_area_blueprint(
        self,
        obj: Any,
        master_zones: dict[str, dict[str, Any]],
        master_palettes: dict[str, Any],
        master_scope: dict[str, float],
        file_label: str,
    ) -> None:
        if not isinstance(obj, dict):
            self.err(file_label, "<root>", "Area blueprint must be a JSON object")
            return
        if "version" in obj and obj["version"] != "1.0":
            self.err(file_label, "version", f'Expected "1.0", got {obj["version"]!r}')
        zname = obj.get("zone")
        if not isinstance(zname, str) or not zname.strip():
            self.err(file_label, "zone", "Required non-empty zone name")
            zscope = dict(master_scope)
        elif zname not in master_zones:
            avail = ", ".join(master_zones.keys())
            self.err(file_label, "zone", f'Area zone "{zname}" is not defined in parent zones: [{avail}]')
            zscope = dict(master_scope)
        else:
            z = master_zones[zname]
            zw = abs(z["to"][0] - z["from"][0]) + 1
            zh = abs(z["to"][1] - z["from"][1]) + 1
            zd = abs(z["to"][2] - z["from"][2]) + 1
            zscope = {
                **master_scope,
                "zw": float(zw),
                "zh": float(zh),
                "zd": float(zd),
                "zcx": float((zw - 1) // 2),
                "zcz": float((zd - 1) // 2),
            }
        if "clip" in obj:
            self.validate_enum(obj["clip"], {"bounds", "interior"}, file_label, "clip", "clip")
        raw_vars = obj.get("vars", {})
        if isinstance(raw_vars, dict):
            for k, v in raw_vars.items():
                ck = k[1:] if k.startswith("$") else k
                val = self.validate_num_expr(v, zscope, file_label, f"vars.{k}")
                if val is not None:
                    zscope[ck] = val
        palettes = dict(master_palettes)
        raw_pals = obj.get("palettes", {})
        if isinstance(raw_pals, dict):
            palettes.update(raw_pals)
            for pk, pv in raw_pals.items():
                self.validate_block_spec(pv, palettes, file_label, f"palettes.{pk}")
        comps = obj.get("components", {})
        if not isinstance(comps, dict):
            self.err(file_label, "components", "Expected object")
            comps = {}
        passes = obj.get("passes")
        if not isinstance(passes, list) or len(passes) == 0:
            self.err(file_label, "passes", "Expected non-empty array of passes")
            return
        for pi, p in enumerate(passes):
            if not isinstance(p, dict) or not isinstance(p.get("id"), str) or not p["id"].strip():
                self.err(file_label, f"passes.{pi}.id", "Expected non-empty pass id")
                continue
            ops = p.get("ops")
            if not isinstance(ops, list):
                self.err(file_label, f"passes.{pi}.ops", "Expected array of ops")
                continue
            for oi, op in enumerate(ops):
                self.validate_op(op, zscope, palettes, comps, master_zones, file_label, f"passes.{pi}.ops.{oi}")

    def validate_single_blueprint(
        self,
        obj: Any,
        file_label: str,
        linked_files: dict[str, Any] | None = None,
        shared_vars: dict[str, float] | None = None,
        shared_palettes: dict[str, Any] | None = None,
    ) -> None:
        if not isinstance(obj, dict):
            self.err(file_label, "<root>", "Blueprint must be a JSON object")
            return

        if "version" in obj and obj["version"] not in ("1.0", "1.1", "1.2"):
            self.err(file_label, "version", f'Invalid version {obj["version"]!r}. Expected "1.0" | "1.1" | "1.2"')

        meta = obj.get("meta")
        if not isinstance(meta, dict):
            self.err(file_label, "meta", "Required object 'meta' is missing")
        else:
            if not isinstance(meta.get("name"), str) or not meta["name"].strip():
                self.err(file_label, "meta.name", "Required non-empty string")
            if "mode" in meta:
                self.validate_enum(meta["mode"], MODES, file_label, "meta.mode", "mode")
            if "front" in meta:
                self.validate_enum(meta["front"], HORIZONTAL_DIRS, file_label, "meta.front", "front")
            sz = meta.get("size")
            if (
                not isinstance(sz, list)
                or len(sz) != 3
                or not all(is_real_int(x) and 1 <= x <= 256 for x in sz)
            ):
                self.err(file_label, "meta.size", "Expected [W, H, D] integer tuple with each dimension 1..256")
            if "mcDataVersion" in meta and not is_real_int(meta["mcDataVersion"]):
                self.err(file_label, "meta.mcDataVersion", "Expected integer")

        # Vars
        scope: dict[str, float] = dict(shared_vars or {})
        raw_vars = obj.get("vars", {})
        if not isinstance(raw_vars, dict):
            self.err(file_label, "vars", "Expected object mapping var name -> number or expression string")
        else:
            for k, v in raw_vars.items():
                ck = k[1:] if k.startswith("$") else k
                val = self.validate_num_expr(v, scope, file_label, f"vars.{k}")
                if val is not None:
                    scope[ck] = val

        # Palettes
        palettes: dict[str, Any] = dict(shared_palettes or {})
        raw_palettes = obj.get("palettes", {})
        if not isinstance(raw_palettes, dict):
            self.err(file_label, "palettes", "Expected object")
        else:
            palettes.update(raw_palettes)
            for pk, pv in raw_palettes.items():
                self.validate_block_spec(pv, palettes, file_label, f"palettes.{pk}")

        # Zones
        resolved_zones: dict[str, dict[str, Any]] = {}
        raw_zones = obj.get("zones", {})
        if not isinstance(raw_zones, dict):
            self.err(file_label, "zones", "Expected object")
        else:
            for zname, zdef in raw_zones.items():
                zp = f"zones.{zname}"
                if not isinstance(zdef, dict):
                    self.err(file_label, zp, "Expected zone object")
                    continue
                zf = self.validate_vec3_expr(zdef.get("from"), scope, file_label, f"{zp}.from")
                zt = self.validate_vec3_expr(zdef.get("to"), scope, file_label, f"{zp}.to")
                if "kind" in zdef:
                    zk = zdef["kind"]
                    if not isinstance(zk, str) or zk.strip().lower() not in ZONE_KIND_SYNONYMS:
                        self.err(
                            file_label,
                            f"{zp}.kind",
                            f'Invalid zone kind {zk!r}. Expected: room | hallway | stairwell | farm_bay | exterior',
                        )
                if "floorY" in zdef:
                    self.validate_int_expr(zdef["floorY"], scope, file_label, f"{zp}.floorY")
                if "openings" in zdef:
                    opns = zdef["openings"]
                    if not isinstance(opns, list):
                        self.err(file_label, f"{zp}.openings", "Expected array of opening objects")
                    else:
                        for oi, opn in enumerate(opns):
                            op_p = f"{zp}.openings.{oi}"
                            if not isinstance(opn, dict):
                                self.err(file_label, op_p, "Expected opening object")
                                continue
                            self.validate_vec3_expr(opn.get("pos"), scope, file_label, f"{op_p}.pos")
                            if "facing" in opn:
                                self.validate_enum(opn["facing"], HORIZONTAL_DIRS, file_label, f"{op_p}.facing", "facing")
                            if "width" in opn and (not is_real_int(opn["width"]) or not (1 <= opn["width"] <= 8)):
                                self.err(file_label, f"{op_p}.width", "Expected integer 1..8")
                            if "height" in opn and (not is_real_int(opn["height"]) or not (2 <= opn["height"] <= 8)):
                                self.err(file_label, f"{op_p}.height", "Expected integer 2..8")
                            if "kind" in opn:
                                ok = opn["kind"]
                                if not isinstance(ok, str) or ok.strip().lower() not in OPENING_KIND_SYNONYMS:
                                    self.err(
                                        file_label,
                                        f"{op_p}.kind",
                                        f'Invalid opening kind {ok!r}. Expected: door | archway | stair_entry | stair_exit | window',
                                    )
                if zf is not None and zt is not None:
                    resolved_zones[zname] = {"from": zf, "to": zt}

        # Components
        raw_comps = obj.get("components", {})
        if not isinstance(raw_comps, dict):
            self.err(file_label, "components", "Expected object")
            raw_comps = {}
        else:
            for cname, cdef in raw_comps.items():
                cp = f"components.{cname}"
                if not isinstance(cdef, dict):
                    self.err(file_label, cp, "Expected component object { size, ops } or { key, layers }")
                    continue
                if "front" in cdef:
                    self.validate_enum(cdef["front"], HORIZONTAL_DIRS, file_label, f"{cp}.front", "front")
                has_layers = "layers" in cdef or "key" in cdef
                has_ops = "ops" in cdef or "size" in cdef
                if not has_layers and not has_ops:
                    self.err(file_label, cp, "Component must specify either { size, ops } or { key, layers }")
                    continue
                if "size" in cdef:
                    csz = cdef.get("size")
                    if not isinstance(csz, list) or len(csz) != 3 or not all(is_real_int(x) for x in csz):
                        self.err(file_label, f"{cp}.size", "Expected integer 3-tuple [w, h, d]")
                elif not has_layers:
                    self.err(file_label, f"{cp}.size", "Expected integer 3-tuple [w, h, d]")
                if has_layers:
                    self._validate_layers_and_key(cdef.get("key"), cdef.get("layers"), palettes, file_label, cp)
                if "ops" in cdef:
                    cops = cdef.get("ops")
                    if not isinstance(cops, list):
                        self.err(file_label, f"{cp}.ops", "Expected array of build ops")
                    else:
                        for oi, cop in enumerate(cops):
                            self.validate_op(cop, scope, palettes, raw_comps, resolved_zones, file_label, f"{cp}.ops.{oi}")
                elif not has_layers:
                    self.err(file_label, f"{cp}.ops", "Expected array of build ops")

        # Passes
        passes = obj.get("passes")
        if not isinstance(passes, list) or len(passes) == 0:
            self.err(file_label, "passes", "Required non-empty array of build passes")
        else:
            for pi, p in enumerate(passes):
                pp = f"passes.{pi}"
                if not isinstance(p, dict):
                    self.err(file_label, pp, "Expected pass object { id, ops }")
                    continue
                if not isinstance(p.get("id"), str) or not p["id"].strip():
                    self.err(file_label, f"{pp}.id", "Required non-empty string pass id")
                ops = p.get("ops")
                if not isinstance(ops, list):
                    self.err(file_label, f"{pp}.ops", "Required array of build ops")
                else:
                    for oi, op in enumerate(ops):
                        self.validate_op(op, scope, palettes, raw_comps, resolved_zones, file_label, f"{pp}.ops.{oi}")

        # AreaFiles
        area_files = obj.get("areaFiles")
        if area_files is not None:
            if not isinstance(area_files, dict):
                self.err(file_label, "areaFiles", "Expected object mapping zoneName -> relative file path")
            elif linked_files is not None:
                for zkey, rel in area_files.items():
                    if zkey not in resolved_zones:
                        self.err(file_label, f"areaFiles.{zkey}", f'Zone "{zkey}" is not defined in top-level zones')
                    if isinstance(rel, str):
                        norm = rel.replace("\\", "/").strip()
                        area_obj = linked_files.get(norm) or linked_files.get(norm.lstrip("./"))
                        if area_obj is not None:
                            self.validate_area_blueprint(area_obj, resolved_zones, palettes, scope, norm)

        # blockEntities & containers
        for be_field in ("blockEntities", "containers"):
            be_list = obj.get(be_field)
            if be_list is None:
                continue
            if not isinstance(be_list, list):
                self.err(file_label, be_field, "Expected array of block entity entries")
                continue
            for i, be in enumerate(be_list):
                bp = f"{be_field}.{i}"
                if not isinstance(be, dict):
                    self.err(file_label, bp, "Expected block entity object")
                    continue
                self.validate_vec3_expr(be.get("pos"), scope, file_label, f"{bp}.pos")
                if "items" in be:
                    if not isinstance(be["items"], list):
                        self.err(file_label, f"{bp}.items", "Expected array of item stacks")
                    else:
                        for j, st in enumerate(be["items"]):
                            self.validate_item_stack(st, file_label, f"{bp}.items.{j}")
                for sf in ("signLines", "signText"):
                    if sf in be:
                        sl = be[sf]
                        if not isinstance(sl, list) or len(sl) > 4 or not all(isinstance(x, str) for x in sl):
                            self.err(file_label, f"{bp}.{sf}", "Expected array of up to 4 strings")
                if "crafterDisabledSlots" in be:
                    ds = be["crafterDisabledSlots"]
                    if not isinstance(ds, list) or not all(is_real_int(x) and 0 <= x <= 8 for x in ds):
                        self.err(file_label, f"{bp}.crafterDisabledSlots", "Expected array of integers 0..8")
                if "comparatorSignal" in be:
                    cs = be["comparatorSignal"]
                    if not is_real_int(cs) or not (0 <= cs <= 15):
                        self.err(file_label, f"{bp}.comparatorSignal", "Expected integer 0..15")

        # simulation
        sim = obj.get("simulation")
        if sim is not None:
            if not isinstance(sim, dict):
                self.err(file_label, "simulation", "Expected object")
            else:
                if "dimension" in sim:
                    self.validate_enum(sim["dimension"], {"overworld", "nether", "end"}, file_label, "simulation.dimension", "dimension")
                if "tickRate" in sim and (not is_real_num(sim["tickRate"]) or not (1 <= sim["tickRate"] <= 100)):
                    self.err(file_label, "simulation.tickRate", "Expected number 1..100")
                if "randomTickSpeed" in sim and (not is_real_int(sim["randomTickSpeed"]) or not (0 <= sim["randomTickSpeed"] <= 300)):
                    self.err(file_label, "simulation.randomTickSpeed", "Expected integer 0..300")
                if "maxEntities" in sim and (not is_real_int(sim["maxEntities"]) or not (1 <= sim["maxEntities"] <= 500)):
                    self.err(file_label, "simulation.maxEntities", "Expected integer 1..500")
                if "spawners" in sim:
                    sps = sim["spawners"]
                    if not isinstance(sps, list):
                        self.err(file_label, "simulation.spawners", "Expected array of spawners")
                    else:
                        for i, sp in enumerate(sps):
                            spp = f"simulation.spawners.{i}"
                            if not isinstance(sp, dict):
                                self.err(file_label, spp, "Expected spawner object")
                                continue
                            if not isinstance(sp.get("id"), str) or not sp["id"].strip():
                                self.err(file_label, f"{spp}.id", "Required non-empty spawner id")
                            if "type" in sp:
                                self.validate_enum(sp["type"], SIM_SPAWNER_TYPES, file_label, f"{spp}.type", "spawner type")
                            if "mob" in sp:
                                m = sp["mob"]
                                if isinstance(m, str):
                                    self.validate_enum(m, SIM_MOB_TYPES, file_label, f"{spp}.mob", "mob type")
                                elif isinstance(m, list) and len(m) > 0:
                                    for j, mi in enumerate(m):
                                        self.validate_enum(mi, SIM_MOB_TYPES, file_label, f"{spp}.mob.{j}", "mob type")
                                else:
                                    self.err(file_label, f"{spp}.mob", "Expected mob type string or non-empty array")
                            if "pos" in sp:
                                self.validate_vec3_expr(sp["pos"], scope, file_label, f"{spp}.pos")
                            if "from" in sp:
                                self.validate_vec3_expr(sp["from"], scope, file_label, f"{spp}.from")
                            if "to" in sp:
                                self.validate_vec3_expr(sp["to"], scope, file_label, f"{spp}.to")
                            if "intervalTicks" in sp and (not is_real_int(sp["intervalTicks"]) or not (1 <= sp["intervalTicks"] <= 24000)):
                                self.err(file_label, f"{spp}.intervalTicks", "Expected integer 1..24000")
                            if "count" in sp and (not is_real_int(sp["count"]) or not (1 <= sp["count"] <= 16)):
                                self.err(file_label, f"{spp}.count", "Expected integer 1..16")
                if "entities" in sim:
                    ents = sim["entities"]
                    if not isinstance(ents, list):
                        self.err(file_label, "simulation.entities", "Expected array of initial entities")
                    else:
                        for i, e in enumerate(ents):
                            ep = f"simulation.entities.{i}"
                            if not isinstance(e, dict):
                                self.err(file_label, ep, "Expected entity object")
                                continue
                            self.validate_enum(e.get("type"), SIM_ENTITY_TYPES, file_label, f"{ep}.type", "entity type")
                            epos = e.get("pos")
                            if not isinstance(epos, list) or len(epos) != 3:
                                self.err(file_label, f"{ep}.pos", "Expected 3-element [x, y, z] position")
                            else:
                                for c in range(3):
                                    self.validate_num_expr(epos[c], scope, file_label, f"{ep}.pos.{c}")
                            if "facing" in e:
                                self.validate_enum(e["facing"], HORIZONTAL_DIRS, file_label, f"{ep}.facing", "facing")
                            if "velocity" in e:
                                vel = e["velocity"]
                                if not isinstance(vel, list) or len(vel) != 3 or not all(is_real_num(x) for x in vel):
                                    self.err(file_label, f"{ep}.velocity", "Expected [vx, vy, vz] numeric 3-tuple")
                            if "items" in e:
                                if not isinstance(e["items"], list):
                                    self.err(file_label, f"{ep}.items", "Expected array of item stacks")
                                else:
                                    for j, st in enumerate(e["items"]):
                                        self.validate_item_stack(st, file_label, f"{ep}.items.{j}")
                if "triggers" in sim:
                    trigs = sim["triggers"]
                    if not isinstance(trigs, list):
                        self.err(file_label, "simulation.triggers", "Expected array of triggers")
                    else:
                        for i, tr in enumerate(trigs):
                            tp = f"simulation.triggers.{i}"
                            if not isinstance(tr, dict):
                                self.err(file_label, tp, "Expected trigger object")
                                continue
                            if not isinstance(tr.get("id"), str) or not tr["id"].strip():
                                self.err(file_label, f"{tp}.id", "Required non-empty trigger id")
                            if not isinstance(tr.get("label"), str) or not tr["label"].strip():
                                self.err(file_label, f"{tp}.label", "Required non-empty trigger label")
                            self.validate_enum(tr.get("action"), SIM_TRIGGER_ACTIONS, file_label, f"{tp}.action", "trigger action")
                            if "pos" in tr:
                                self.validate_vec3_expr(tr["pos"], scope, file_label, f"{tp}.pos")
                            if "items" in tr:
                                if not isinstance(tr["items"], list):
                                    self.err(file_label, f"{tp}.items", "Expected array of item stacks")
                                else:
                                    for j, st in enumerate(tr["items"]):
                                        self.validate_item_stack(st, file_label, f"{tp}.items.{j}")

    def validate_assembly(
        self,
        obj: Any,
        file_label: str,
        linked_files: dict[str, Any],
    ) -> None:
        if not isinstance(obj, dict):
            self.err(file_label, "<root>", "Assembly blueprint must be a JSON object")
            return
        if "version" in obj and obj["version"] != "1.0":
            self.err(file_label, "version", f'Invalid assembly version {obj["version"]!r}. Expected "1.0"')

        meta = obj.get("meta")
        if not isinstance(meta, dict):
            self.err(file_label, "meta", "Required object 'meta' is missing")
        else:
            if not isinstance(meta.get("name"), str) or not meta["name"].strip():
                self.err(file_label, "meta.name", "Required non-empty string")
            if "mode" in meta:
                self.validate_enum(meta["mode"], MODES, file_label, "meta.mode", "mode")
            if "front" in meta:
                self.validate_enum(meta["front"], HORIZONTAL_DIRS, file_label, "meta.front", "front")
            sz = meta.get("size")
            if (
                not isinstance(sz, list)
                or len(sz) != 3
                or not (is_real_int(sz[0]) and 1 <= sz[0] <= 1024)
                or not (is_real_int(sz[1]) and 1 <= sz[1] <= 384)
                or not (is_real_int(sz[2]) and 1 <= sz[2] <= 1024)
            ):
                self.err(file_label, "meta.size", "Expected [W, H, D] integers within [1..1024, 1..384, 1..1024]")

        # Shared vars
        scope: dict[str, float] = {}
        raw_vars = obj.get("vars", {})
        if not isinstance(raw_vars, dict):
            self.err(file_label, "vars", "Expected object")
        else:
            for k, v in raw_vars.items():
                ck = k[1:] if k.startswith("$") else k
                val = self.validate_num_expr(v, scope, file_label, f"vars.{k}")
                if val is not None:
                    scope[ck] = val

        # Shared palettes
        palettes: dict[str, Any] = {}
        raw_palettes = obj.get("palettes", {})
        if not isinstance(raw_palettes, dict):
            self.err(file_label, "palettes", "Expected object")
        else:
            palettes.update(raw_palettes)
            for pk, pv in raw_palettes.items():
                self.validate_block_spec(pv, palettes, file_label, f"palettes.{pk}")

        # sitePasses
        site_passes = obj.get("sitePasses", [])
        if not isinstance(site_passes, list):
            self.err(file_label, "sitePasses", "Expected array of passes")
        else:
            for pi, p in enumerate(site_passes):
                pp = f"sitePasses.{pi}"
                if not isinstance(p, dict) or not isinstance(p.get("id"), str) or not p["id"].strip():
                    self.err(file_label, f"{pp}.id", "Required non-empty pass id")
                    continue
                ops = p.get("ops")
                if not isinstance(ops, list):
                    self.err(file_label, f"{pp}.ops", "Required array of ops")
                    continue
                for oi, op in enumerate(ops):
                    self.validate_op(op, scope, palettes, {}, {}, file_label, f"{pp}.ops.{oi}")

        # Modules
        modules = obj.get("modules")
        module_sockets: dict[str, set[str]] = {}
        if not isinstance(modules, dict):
            self.err(file_label, "modules", "Required object 'modules' is missing")
            modules = {}
        else:
            for mid, mdef in modules.items():
                mp = f"modules.{mid}"
                if not isinstance(mdef, dict):
                    self.err(file_label, mp, "Expected module definition object { file, sockets? }")
                    continue
                mfile = mdef.get("file")
                if not isinstance(mfile, str) or not mfile.strip():
                    self.err(file_label, f"{mp}.file", "Required non-empty module file path")
                else:
                    norm = mfile.replace("\\", "/").strip()
                    mod_obj = linked_files.get(norm) or linked_files.get(norm.lstrip("./"))
                    if mod_obj is not None:
                        self.validate_single_blueprint(
                            mod_obj,
                            file_label=norm,
                            linked_files=linked_files,
                            shared_vars=scope,
                            shared_palettes=palettes,
                        )
                sids: set[str] = set()
                socks = mdef.get("sockets", [])
                if not isinstance(socks, list):
                    self.err(file_label, f"{mp}.sockets", "Expected array of socket objects")
                else:
                    for si, sk in enumerate(socks):
                        sp = f"{mp}.sockets.{si}"
                        if not isinstance(sk, dict):
                            self.err(file_label, sp, "Expected socket object")
                            continue
                        sid = sk.get("id")
                        if not isinstance(sid, str) or not sid.strip():
                            self.err(file_label, f"{sp}.id", "Required non-empty socket id")
                        else:
                            sids.add(sid)
                        self.validate_vec3_expr(sk.get("pos"), scope, file_label, f"{sp}.pos")
                        self.validate_enum(sk.get("facing"), HORIZONTAL_DIRS, file_label, f"{sp}.facing", "facing")
                        if "width" in sk and (not is_real_int(sk["width"]) or not (1 <= sk["width"] <= 16)):
                            self.err(file_label, f"{sp}.width", "Expected integer 1..16")
                        if "height" in sk and (not is_real_int(sk["height"]) or not (2 <= sk["height"] <= 16)):
                            self.err(file_label, f"{sp}.height", "Expected integer 2..16")
                        if "kind" in sk:
                            self.validate_enum(sk["kind"], SOCKET_KINDS, file_label, f"{sp}.kind", "socket kind")
                module_sockets[mid] = sids

        # Placements
        placements = obj.get("placements")
        placement_modules: dict[str, str] = {}
        if not isinstance(placements, list) or len(placements) == 0:
            self.err(file_label, "placements", "Required non-empty array of placements")
        else:
            for i, pl in enumerate(placements):
                pp = f"placements.{i}"
                if not isinstance(pl, dict):
                    self.err(file_label, pp, "Expected placement object")
                    continue
                pid = pl.get("id")
                pmod = pl.get("module")
                if not isinstance(pid, str) or not pid.strip():
                    self.err(file_label, f"{pp}.id", "Required non-empty placement id")
                if not isinstance(pmod, str) or not pmod.strip():
                    self.err(file_label, f"{pp}.module", "Required non-empty module name")
                elif pmod not in modules:
                    avail = ", ".join(modules.keys())
                    self.err(file_label, f"{pp}.module", f'Unknown module "{pmod}". Defined modules: [{avail}]')
                elif isinstance(pid, str) and pid.strip():
                    placement_modules[pid] = pmod
                self.validate_vec3_expr(pl.get("at"), scope, file_label, f"{pp}.at")
                if "rotate" in pl and (not is_real_int(pl["rotate"]) or pl["rotate"] not in ROTATIONS):
                    self.err(file_label, f"{pp}.rotate", "Expected rotation 0 | 90 | 180 | 270")
                if "mirror" in pl:
                    self.validate_enum(pl["mirror"], MIRROR_AXES, file_label, f"{pp}.mirror", "mirror")
                if "mask" in pl:
                    self.validate_enum(pl["mask"], {"replace_all", "only_air"}, file_label, f"{pp}.mask", "mask")
                if "repeat" in pl:
                    rep = pl["repeat"]
                    if not isinstance(rep, dict):
                        self.err(file_label, f"{pp}.repeat", "Expected { count, step } object")
                    else:
                        self.validate_vec3_expr(rep.get("count"), scope, file_label, f"{pp}.repeat.count")
                        self.validate_vec3_expr(rep.get("step"), scope, file_label, f"{pp}.repeat.step")

        # Connections
        conns = obj.get("connections", [])
        if not isinstance(conns, list):
            self.err(file_label, "connections", "Expected array")
        else:
            for i, cn in enumerate(conns):
                cp = f"connections.{i}"
                if not isinstance(cn, dict):
                    self.err(file_label, cp, "Expected connection object")
                    continue
                for end_key in ("from", "to"):
                    ref = cn.get(end_key)
                    if not isinstance(ref, str) or "." not in ref:
                        self.err(file_label, f"{cp}.{end_key}", 'Expected "placementId.socketId" string')
                if "maxGap" in cn and (not is_real_int(cn["maxGap"]) or not (0 <= cn["maxGap"] <= 8)):
                    self.err(file_label, f"{cp}.maxGap", "Expected integer 0..8")


# ---------------------------------------------------------------------------
# File discovery, bundling & Node CLI compile check
# ---------------------------------------------------------------------------

def clean_json_text(raw: str) -> str:
    """Strip UTF-8 BOM and accidental wrapping markdown ```json fences."""
    trimmed = raw.lstrip("\ufeff").strip()
    fence = re.match(r"^```(?:json)?\s*\r?\n([\s\S]*?)\r?\n```\s*$", trimmed, re.IGNORECASE)
    if fence:
        return fence.group(1).strip()
    if not trimmed.startswith("{"):
        inner = re.search(r"```(?:json)?\s*\r?\n(\{[\s\S]*?\})\s*\r?\n```", trimmed, re.IGNORECASE)
        if inner:
            return inner.group(1).strip()
    return trimmed


def load_json_file(path: Path) -> tuple[str, dict]:
    text = clean_json_text(path.read_text(encoding="utf-8"))
    try:
        data = json.loads(text)
    except json.JSONDecodeError as exc:
        raise ValueError(
            f"Invalid JSON syntax in {path.name} at line {exc.lineno}, column {exc.colno}: {exc.msg}"
        ) from exc
    if not isinstance(data, dict):
        raise ValueError(f"Expected a JSON object at root of {path.name}, got {type(data).__name__}")
    return json.dumps(data, ensure_ascii=False), data


def safe_slug(name: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", name.strip().lower()).strip("_")
    return slug or "build"


def resolve_referenced_file(master_dir: Path, declared_path: str) -> Path | None:
    """Resolve a module/area JSON path resiliently across nested or flattened AI sandboxes."""
    norm = declared_path.replace("\\", "/").strip()
    while norm.startswith("./"):
        norm = norm[2:]
    basename = Path(norm).name

    cand = (master_dir / norm).resolve()
    if cand.is_file():
        return cand

    for sub in ("modules", "areas", ""):
        c2 = (master_dir / sub / basename).resolve() if sub else (master_dir / basename).resolve()
        if c2.is_file():
            return c2

    skip_dirs = {".git", "node_modules", "__pycache__", "dist"}
    for root, dirs, files in os.walk(master_dir):
        rel_parts = Path(root).relative_to(master_dir).parts
        if len(rel_parts) >= 3:
            dirs[:] = []
            continue
        dirs[:] = [d for d in dirs if d not in skip_dirs]
        if basename in files:
            return Path(root) / basename

    return None


def discover_master_file(search_dir: Path) -> Path:
    assemblies = sorted(search_dir.glob("*.mcassembly.json"))
    if assemblies:
        return assemblies[0]
    nested_assemblies = sorted(search_dir.glob("*/*.mcassembly.json"))
    if nested_assemblies:
        return nested_assemblies[0]
    blueprints = sorted(search_dir.glob("*.mcbuild.json"))
    if len(blueprints) == 1:
        return blueprints[0]
    if len(blueprints) > 1:
        raise FileNotFoundError(
            f"Found multiple .mcbuild.json files in {search_dir} and no .mcassembly.json. "
            "Pass the master file path explicitly."
        )
    raise FileNotFoundError(
        f"No .mcassembly.json or .mcbuild.json found in {search_dir}. "
        "Pass the master file path explicitly."
    )


def find_or_download_template(explicit_template: str | None, script_dir: Path) -> tuple[str, str]:
    candidates: list[Path] = []
    if explicit_template:
        p = Path(explicit_template).expanduser().resolve()
        if not p.is_file():
            raise FileNotFoundError(f"Template file not found: {p}")
        return p.read_text(encoding="utf-8"), str(p)

    candidates.extend(
        [
            script_dir / "standalone-template.html",
            script_dir.parent / "tools" / "standalone-template.html",
            script_dir.parent / "dist" / "standalone-template.html",
            Path.cwd() / "standalone-template.html",
            Path.home() / ".mcbuild" / "standalone-template.html",
        ]
    )
    for c in candidates:
        if c.is_file():
            return c.read_text(encoding="utf-8"), str(c)

    print(f"Downloading viewer template from:\n  {GITHUB_RAW_TEMPLATE_URL}")
    req = urllib.request.Request(
        GITHUB_RAW_TEMPLATE_URL,
        headers={"User-Agent": "mcbuild-stitch-to-html/1.1"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            text = resp.read().decode("utf-8")
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise RuntimeError(
            "Could not find standalone-template.html locally and downloading from GitHub failed.\n"
            f"Reason: {exc}\n"
            "If this environment blocks internet access, download or upload:\n"
            f"  {GITHUB_RAW_TEMPLATE_URL}\n"
            "next to stitch_to_html.py (or pass --template <path>) and re-run."
        ) from exc

    if TEMPLATE_MARKER not in text:
        raise RuntimeError(
            "Downloaded standalone-template.html is missing the embedded build marker."
        )

    for cache_path in (script_dir / "standalone-template.html", Path.home() / ".mcbuild" / "standalone-template.html"):
        try:
            cache_path.parent.mkdir(parents=True, exist_ok=True)
            cache_path.write_text(text, encoding="utf-8")
            break
        except OSError:
            continue

    return text, GITHUB_RAW_TEMPLATE_URL


def find_node_cli(script_dir: Path) -> tuple[str, Path] | None:
    node_bin = shutil.which("node")
    if not node_bin:
        return None
    cli_candidates = [
        script_dir.parent / "scripts" / "mcbuild.mjs",
        script_dir / "scripts" / "mcbuild.mjs",
        Path.cwd() / "scripts" / "mcbuild.mjs",
    ]
    for c in cli_candidates:
        if c.is_file():
            return node_bin, c
    return None


def run_node_validate(node_bin: str, cli_path: Path, master_path: Path, compile_only: bool = False) -> tuple[bool, str]:
    cmd = [node_bin, str(cli_path), "validate", str(master_path)]
    if compile_only:
        cmd.append("--compile-only")
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    combined = "\n".join(p.strip() for p in (proc.stderr, proc.stdout) if p and p.strip())
    return proc.returncode == 0, combined


def collect_assembly_bundle(master_path: Path) -> tuple[dict, dict, list[str], list[str], list[str]]:
    master_dir = master_path.parent.resolve()
    master_text, master_obj = load_json_file(master_path)
    linked: dict[str, object] = {}
    warnings: list[str] = []
    missing: list[str] = []
    json_errors: list[str] = []

    is_assembly = (
        master_path.name.lower().endswith(".mcassembly.json")
        or ("modules" in master_obj and "placements" in master_obj)
    )

    if is_assembly:
        modules = master_obj.get("modules")
        if not isinstance(modules, dict):
            json_errors.append(f"{master_path.name} [modules] Master assembly is missing a 'modules' object.")
        else:
            for mod_id, mod_def in modules.items():
                if not isinstance(mod_def, dict) or not isinstance(mod_def.get("file"), str):
                    missing.append(f"module '{mod_id}': missing 'file' string")
                    continue
                declared = mod_def["file"].replace("\\", "/").strip()
                found = resolve_referenced_file(master_dir, declared)
                if not found:
                    missing.append(f"module '{mod_id}' -> {declared}")
                    continue
                if found.resolve() != (master_dir / declared).resolve():
                    warnings.append(f"Resolved '{declared}' via fallback -> {found}")
                try:
                    _, mod_obj = load_json_file(found)
                except ValueError as exc:
                    json_errors.append(str(exc))
                    continue
                linked[declared] = mod_obj
                linked[declared.lstrip("./")] = mod_obj

                area_files = mod_obj.get("areaFiles")
                if isinstance(area_files, dict):
                    for zone_name, area_rel in area_files.items():
                        if not isinstance(area_rel, str):
                            continue
                        norm_area = area_rel.replace("\\", "/").strip()
                        area_found = resolve_referenced_file(found.parent, norm_area) or resolve_referenced_file(master_dir, norm_area)
                        if not area_found:
                            missing.append(f"areaFile '{zone_name}' (in {mod_id}) -> {norm_area}")
                            continue
                        try:
                            _, area_obj = load_json_file(area_found)
                        except ValueError as exc:
                            json_errors.append(str(exc))
                            continue
                        linked[norm_area] = area_obj
                        linked[norm_area.lstrip("./")] = area_obj
                        mod_rel = f"{Path(declared).parent.as_posix()}/{norm_area}".lstrip("./")
                        if not mod_rel.startswith("."):
                            linked[mod_rel] = area_obj

        payload = {
            "filename": master_path.name,
            "kind": "assembly",
            "content": master_text,
            "linkedFiles": linked,
        }
    else:
        area_files = master_obj.get("areaFiles")
        if isinstance(area_files, dict):
            for zone_name, area_rel in area_files.items():
                if not isinstance(area_rel, str):
                    continue
                norm_area = area_rel.replace("\\", "/").strip()
                area_found = resolve_referenced_file(master_dir, norm_area)
                if not area_found:
                    missing.append(f"areaFile '{zone_name}' -> {norm_area}")
                    continue
                try:
                    _, area_obj = load_json_file(area_found)
                except ValueError as exc:
                    json_errors.append(str(exc))
                    continue
                linked[norm_area] = area_obj
                linked[norm_area.lstrip("./")] = area_obj
        payload = {
            "filename": master_path.name,
            "kind": "json",
            "content": master_text,
            "linkedFiles": linked,
        }

    return payload, master_obj, missing, warnings, json_errors


def build_html(template_html: str, payload: dict) -> str:
    if TEMPLATE_MARKER not in template_html:
        raise ValueError("Template HTML is missing /*__MCBUILD_EMBEDDED_BUILD_JSON__*/null marker.")
    payload_json = (
        json.dumps(payload, ensure_ascii=False)
        .replace("<", "\\u003c")
        .replace("\u2028", "\\u2028")
        .replace("\u2029", "\\u2029")
    )
    meta_name = ""
    try:
        meta_obj = json.loads(payload["content"]).get("meta", {})
        if isinstance(meta_obj, dict):
            meta_name = str(meta_obj.get("name") or "")
    except Exception:
        pass
    title = html.escape(meta_name or payload["filename"])
    out_html = template_html.replace(TEMPLATE_MARKER, payload_json, 1)
    out_html = out_html.replace(
        "<title>MCBuild 3D Studio</title>",
        f"<title>MCBuild 3D Studio - {title}</title>",
        1,
    )
    return out_html


def fail_without_html(errors: list[str], extra_block: str = "") -> int:
    print("COMPILATION FAILED — NO HTML FILE WAS CREATED.", file=sys.stderr)
    if errors:
        print(f"Found {len(errors)} error(s) that would fail to compile in the HTML viewer:", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
    if extra_block:
        print(extra_block, file=sys.stderr)
    print(
        "\nFix the error(s) above in the JSON file(s) and re-run stitch_to_html.py.",
        file=sys.stderr,
    )
    return 1


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Validate & compile master .mcassembly.json / .mcbuild.json and stitch into one offline view_<slug>.html (writes NO HTML on compile errors)."
    )
    parser.add_argument(
        "master",
        nargs="?",
        help="Path to master .mcassembly.json (or single .mcbuild.json). Auto-discovers in --dir if omitted.",
    )
    parser.add_argument(
        "--dir",
        default=".",
        help="Directory to search when master path is omitted (default: current directory).",
    )
    parser.add_argument(
        "-o",
        "--out",
        help="Output HTML file path (default: <master-dir>/view_<slug>.html).",
    )
    parser.add_argument(
        "--template",
        help="Optional local path to standalone-template.html (skips auto-search/download).",
    )
    parser.add_argument(
        "--check-only",
        action="store_true",
        help="Validate and compile only; do not write an HTML file.",
    )
    parser.add_argument(
        "--strict-lint",
        action="store_true",
        help="(Default when Node CLI is available) Fail on physics/redstone/spatial lint errors.",
    )
    parser.add_argument(
        "--compile-only",
        action="store_true",
        help="Only check JSON schema & compilation without physics/spatial lint checks.",
    )
    parser.add_argument(
        "--python-only",
        action="store_true",
        help="Force the built-in pure-Python validator instead of invoking Node mcbuild.mjs.",
    )
    parser.add_argument(
        "--allow-missing",
        action="store_true",
        help="Continue even if some referenced module/area files are missing (not recommended).",
    )
    parser.add_argument(
        "--skip-validation",
        action="store_true",
        help="Skip pre-flight compilation validation and write HTML unconditionally (debug only).",
    )
    args = parser.parse_args()

    script_dir = Path(__file__).resolve().parent
    search_dir = Path(args.dir).expanduser().resolve()
    try:
        master_path = Path(args.master).expanduser().resolve() if args.master else discover_master_file(search_dir)
    except FileNotFoundError as exc:
        return fail_without_html([str(exc)])

    if not master_path.is_file():
        return fail_without_html([f"Master file not found: {master_path}"])

    try:
        payload, master_obj, missing, warnings, json_errors = collect_assembly_bundle(master_path)
    except ValueError as exc:
        return fail_without_html([str(exc)])

    for w in warnings:
        print(f"NOTE: {w}")

    pre_errors: list[str] = list(json_errors)
    if missing and not args.allow_missing:
        for m in missing:
            pre_errors.append(f"Missing referenced file: {m}")
    if pre_errors:
        return fail_without_html(pre_errors)

    # Acquire template only when writing HTML (or lazily when disk blocks.json is absent)
    template_html: str | None = None
    template_src = ""
    if not args.check_only:
        try:
            template_html, template_src = find_or_download_template(args.template, script_dir)
        except Exception as exc:
            return fail_without_html([str(exc)])

    # Pre-flight Compilation Gate — refuses to write HTML if ANY compile error exists!
    validator_used = "skipped"
    if not args.skip_validation:
        node_cli = None if args.python_only else find_node_cli(script_dir)
        # Note: if files were resolved via fallback paths outside declared relative paths,
        # Node CLI resolves strictly relative to master_path, so fall back to Python validator if fallback warning occurred.
        use_node = node_cli is not None and not warnings
        if use_node and node_cli is not None:
            node_bin, cli_path = node_cli
            ok, output = run_node_validate(node_bin, cli_path, master_path, compile_only=args.compile_only)
            if not ok:
                return fail_without_html([], extra_block=output)
            validator_used = f"node ({cli_path.name})"
        else:
            blocks_reg = load_block_registry(script_dir, template_html)
            if blocks_reg is None and template_html is None:
                try:
                    template_html, template_src = find_or_download_template(args.template, script_dir)
                    blocks_reg = load_block_registry(script_dir, template_html)
                except Exception:
                    pass
            v = PurePythonBlueprintValidator(blocks_reg)
            if payload["kind"] == "assembly":
                v.validate_assembly(master_obj, master_path.name, payload.get("linkedFiles", {}))
            else:
                v.validate_single_blueprint(master_obj, master_path.name, payload.get("linkedFiles", {}))
            if v.errors:
                return fail_without_html(v.errors)
            block_note = f"{len(blocks_reg)} Mojang 1.21.4 blocks" if blocks_reg else "schema-only"
            validator_used = f"python ({block_note})"

    if args.check_only:
        print(f"OK: {master_path.name} passed compilation check ({validator_used}).")
        return 0

    assert template_html is not None
    out_html = build_html(template_html, payload)

    stem = master_path.name
    for suf in (".mcassembly.json", ".mcbuild.json", ".json"):
        if stem.lower().endswith(suf):
            stem = stem[: -len(suf)]
            break
    out_path = (
        Path(args.out).expanduser().resolve()
        if args.out
        else master_path.parent / f"view_{safe_slug(stem)}.html"
    )
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(out_html, encoding="utf-8")

    linked_count = len(payload.get("linkedFiles", {}))
    print(f"Validated: {validator_used}")
    print(f"Master:    {master_path}")
    print(f"Kind:      {payload['kind']} ({linked_count} linked key(s))")
    print(f"Template:  {template_src}")
    print(f"Output:    {out_path} ({round(len(out_html.encode('utf-8')) / 1024)} KB)")
    print("Open the HTML file directly in any browser (works offline with Shaders + Sim + Walk + Export).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
