#!/usr/bin/env python3
"""
AI Asset Generator for 雪中悍刀行：天命之局
Generates ink-wash style game assets using OpenAI DALL-E 3

Usage:
    python generate.py --type character --id laohuang
    python generate.py --type character --batch
    python generate.py --type character --ids laohuang,jiangni,xuzhihu
    python generate.py --type background --id beilian_border --season winter
    python generate.py --type event --id event_001
"""

import argparse
import json
import os
import re
import sys
import time
import io
from datetime import datetime
from pathlib import Path
from typing import Optional

import yaml
from jinja2 import Environment, FileSystemLoader
from openai import OpenAI
import requests
from PIL import Image


# ── Paths ────────────────────────────────────────────────────────────────────
SCRIPT_DIR = Path(__file__).parent
PROJECT_ROOT = SCRIPT_DIR.parent.parent
CONFIG_PATH = SCRIPT_DIR / "config.yaml"
LOG_PATH = SCRIPT_DIR / "generation_log.json"
TEMPLATES_DIR = SCRIPT_DIR / "prompts"


# ── Config loading ────────────────────────────────────────────────────────────
def load_config() -> dict:
    with open(CONFIG_PATH) as f:
        return yaml.safe_load(f)


# ── Character data parsing ────────────────────────────────────────────────────
def parse_characters_ts(ts_file: Path) -> dict:
    """
    Parse TypeScript characters.ts to extract character data using regex.
    Returns dict mapping character id -> character info dict.
    """
    content = ts_file.read_text(encoding="utf-8")
    characters = {}

    # Extract each character block
    # Pattern: id_key: { ... properties ... }
    # We look for id: 'xxx' first, then extract surrounding block
    
    # Find all character IDs
    id_pattern = re.compile(r"^\s{2}(\w+):\s*\{", re.MULTILINE)
    id_matches = list(id_pattern.finditer(content))
    
    for i, m in enumerate(id_matches):
        char_id = m.group(1)
        # Find the content between this match and the next (or end)
        start = m.start()
        end = id_matches[i + 1].start() if i + 1 < len(id_matches) else len(content)
        block = content[start:end]

        # Extract fields using regex
        def extract_string(field: str, text: str) -> Optional[str]:
            # handles both single and double quotes
            m = re.search(rf"{field}:\s*['\"](.+?)['\"]", text)
            return m.group(1) if m else None

        def extract_list(field: str, text: str) -> list:
            m = re.search(rf"{field}:\s*\[(.+?)\]", text, re.DOTALL)
            if not m:
                return []
            raw = m.group(1)
            return [s.strip().strip("'\"") for s in raw.split(",") if s.strip().strip("'\"")]

        name = extract_string("name", block)
        tier = extract_string("tier", block)
        description = extract_string("description", block)
        special_ability = extract_string("specialAbility", block)
        tags = extract_list("tags", block)

        if name and tier:
            characters[char_id] = {
                "id": char_id,
                "name": name,
                "tier": tier,
                "description": description or "",
                "tags": tags,
                "specialAbility": special_ability or "",
            }

    return characters


# ── Prompt building ───────────────────────────────────────────────────────────
def build_prompt(template_name: str, context: dict, config: dict) -> str:
    """Render a Jinja2 template with the given context."""
    env = Environment(
        loader=FileSystemLoader(str(TEMPLATES_DIR)),
        trim_blocks=True,
        lstrip_blocks=True,
    )
    template = env.get_template(template_name)
    
    # Inject global config values
    context.setdefault("style_anchor", config["style_anchor"].strip())
    context.setdefault("style_negative", config["style_negative"].strip())
    
    return template.render(**context).strip()


# ── Character-specific appearance data ───────────────────────────────────────
CHARACTER_APPEARANCES = {
    "laohuang": {
        "appearance": "elderly man in his sixties with white hair and long white beard, weathered face showing decades of hardship yet radiating quiet overwhelming power",
        "costume": "tattered dark gray northern Liang long robe, worn and patched but dignified",
        "weapon": "ancient longsword at waist in worn scabbard, hand resting naturally near hilt",
    },
    "jiangni": {
        "appearance": "young woman around age 20, piercing determined eyes showing iron will and royal bearing, delicate but resolute features of a displaced princess",
        "costume": "dark warrior attire in Western Chu style, practical but with royal bearing, intricate patterns on sleeve borders",
        "weapon": "twin curved blades (龙雀双刀) at hips with crimson-wrapped handles",
    },
    "xuzhihu": {
        "appearance": "dignified woman in her early thirties with mature intelligent features, high cheekbones, composed expression showing inner strength and authority, hair styled in a practical but elegant updo with a jade hairpin",
        "costume": "dark layered official Northern Liang robes with subtle brocade texture at collar, sash tied at waist showing her administrative rank",
        "weapon": None,
    },
    "lichungang": {
        "appearance": "ethereal transcendent middle-aged man with long flowing dark hair streaming behind him, thin goatee, eyes half-closed in serene knowing smile, the bearing of the greatest swordsman alive who no longer needs to prove anything",
        "costume": "loose flowing scholar robes in pale gray ink-wash tones, wide sleeves billowing as if in wind, robes rendered in expressive sweeping ink strokes",
        "weapon": "a single elegant sword held loosely in one hand, blade suggested by a few silver ink lines",
    },
    "wenhua": {
        "appearance": "ordinary-looking young man in his early twenties, plain honest face, earnest sincere eyes",
        "costume": "simple traveler cloth garments, slightly worn",
        "weapon": "short dao at waist, modest quality",
    },
    "wangzhonglou": {
        "appearance": "venerable elder with dignified white beard, profound scholarly bearing of a Wudang grandmaster",
        "costume": "Wudang Taoist robes in gray-white, formal sect regalia",
        "weapon": None,
    },
    "dengtaia": {
        "appearance": "imposing tall man in his forties, heroic bearing, righteous warrior energy",
        "costume": "dark traveling robe, road-worn",
        "weapon": "signature dao at hip",
    },
    "zhangjulu": {
        "appearance": "middle-aged Confucian scholar official, refined intelligent face with tired eyes carrying the weight of empire",
        "costume": "high-ranking official court robes with jade pendant",
        "weapon": None,
    },
    "tuobapusa": {
        "appearance": "imposing northern steppe warrior, powerful physique, fierce eyes showing absolute confidence",
        "costume": "northern Mang tribal battle armor with fur trim",
        "weapon": "massive northern spear or dao",
    },
    "yuyouwei": {
        "appearance": "strikingly beautiful woman with complex sorrowful eyes, sword-calloused hands betraying her martial mastery",
        "costume": "wandering swordswomen attire, simple but elegant",
        "weapon": "longsword",
    },
    "handiaosi": {
        "appearance": "SINGLE FIGURE ONLY: imposing court official in his fifties, cold calculating eyes, powerful bearing of a feared imperial enforcer, stern authoritative expression — BACKGROUND MUST BE PLAIN NEAR-WHITE IVORY RICE PAPER ONLY, NO golden halo, NO amber background, NO warm colored circle behind head, loose xieyi expressive brushwork NOT photorealism",
        "costume": "dark gray-black court official robes rendered in broad expressive wet ink strokes, minimal ornamentation",
        "weapon": None,
    },
    "baihuerilian": {
        "appearance": "mysterious beautiful young woman with an enigmatic half-smile, slightly exotic features, long dark hair — rendered in pure monochrome xieyi ink wash, NOT gongbi decorative style, background is plain near-white ivory rice paper",
        "costume": "simple flowing robes rendered in broad expressive wet ink strokes — monochrome ink only, NO decorative patterns, NO embroidery, NO saturated colors, NO teal or green",
        "weapon": None,
    },
    "luoyang": {
        "appearance": "ONE SINGLE FIGURE: beautiful young northern princess in her twenties, elegant composed bearing, serene intelligent eyes — BACKGROUND MUST BE PLAIN NEAR-WHITE IVORY RICE PAPER, not amber, not flat warm color — xieyi ink wash style with loose brushwork, NO saturated colors on robe or accessories",
        "costume": "northern-style layered robes in monochrome ink tones, minimal color accents only, predominantly black and gray ink",
        "weapon": None,
    },
}

# Default appearance builder for characters without specific entries
def get_character_appearance(char_id: str, char_data: dict) -> dict:
    if char_id in CHARACTER_APPEARANCES:
        return CHARACTER_APPEARANCES[char_id]
    tags = char_data.get("tags", [])
    combat_tags = {"剑客", "刀客", "护卫", "刺客", "猛将", "侠女", "双刀"}
    has_weapon = bool(set(tags) & combat_tags)
    return {
        "appearance": f"Chinese martial arts character, {char_data['description']}",
        "costume": "period-appropriate Chinese martial attire",
        "weapon": "martial weapon appropriate to their skills" if has_weapon else None,
    }


def sanitize_for_prompt(text: str) -> str:
    """Remove game-mechanic keywords that may trigger content safety filters."""
    replacements = {
        "暗杀": "blade techniques",
        "刺杀": "swift strike techniques",
        "杀母仇人": "adversary from the past",
        "仇人": "rival from the past",
        "杀": "defeat",
        "死": "overcome",
        "仇敌": "rival",
        "鹰犬": "enforcer",
        "复仇": "resolution",
    }
    for old, new in replacements.items():
        text = text.replace(old, new)
    return text


# ── Core generation function ─────────────────────────────────────────────────
def download_and_convert(url: str, output_path: Path, quality: int = 90):
    """Download image from URL and save as WebP."""
    response = requests.get(url, timeout=60)
    response.raise_for_status()
    
    img = Image.open(io.BytesIO(response.content))
    
    # Convert to RGB (needed for WebP)
    if img.mode in ("RGBA", "P"):
        img = img.convert("RGB")
    
    output_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(output_path, "WEBP", quality=quality)
    print(f"  Saved: {output_path} ({output_path.stat().st_size // 1024}KB)")


# ── Log management ────────────────────────────────────────────────────────────
def load_log() -> dict:
    if LOG_PATH.exists():
        with open(LOG_PATH) as f:
            return json.load(f)
    return {"generations": [], "total_cost_usd": 0.0, "total_images": 0}


def save_log(log: dict):
    with open(LOG_PATH, "w") as f:
        json.dump(log, f, indent=2, ensure_ascii=False)


def add_log_entry(log: dict, entry: dict):
    log["generations"].append(entry)
    log["total_images"] += 1
    # DALL-E 3 HD 1024x1024: $0.080/image, landscape: $0.120/image
    cost = 0.080 if entry.get("size") == "1024x1024" else 0.120
    log["total_cost_usd"] = round(log.get("total_cost_usd", 0) + cost, 4)
    save_log(log)


# ── Core generation function ─────────────────────────────────────────────────
def generate_image(
    client: OpenAI,
    prompt: str,
    size: str,
    quality: str,
    asset_type: str,
    asset_id: str,
    output_path: Path,
    config: dict,
    force: bool = False,
) -> bool:
    """Generate a single image and save it. Returns True if generated."""
    
    if output_path.exists() and not force:
        print(f"  Skipping {asset_id} — already exists (use --force to regenerate)")
        return False
    
    print(f"\n  Generating {asset_type} '{asset_id}'...")
    print(f"  Prompt preview: {prompt[:120]}...")
    
    try:
        response = client.images.generate(
            model=config["openai"]["model"],
            prompt=prompt,
            size=size,
            quality=quality,
            style=config["generation"]["style"],
            n=1,
        )
        
        image_url = response.data[0].url
        revised_prompt = getattr(response.data[0], "revised_prompt", prompt)
        
        # Download and convert to WebP
        download_and_convert(image_url, output_path, quality=config["output"]["webp_quality"])
        
        return {
            "url": image_url,
            "revised_prompt": revised_prompt,
        }
        
    except Exception as e:
        print(f"  ERROR generating {asset_id}: {e}")
        raise


# ── Character generation ─────────────────────────────────────────────────────
def generate_character(
    client: OpenAI,
    char_id: str,
    characters: dict,
    config: dict,
    force: bool = False,
) -> bool:
    
    if char_id not in characters:
        print(f"ERROR: Character '{char_id}' not found in characters.ts")
        print(f"Available IDs: {', '.join(sorted(characters.keys()))}")
        return False
    
    char = characters[char_id]
    tier = char["tier"]
    tier_mods = config["tier_modifiers"].get(tier, config["tier_modifiers"]["bronze"])
    appearance = get_character_appearance(char_id, char)
    
    # Override tier modifiers for specific problematic characters
    # to avoid unwanted warm/golden background artifacts from gold tier
    NEUTRAL_TIER_CHARS = {"handiaosi"}
    if char_id in NEUTRAL_TIER_CHARS:
        tier_mods = {
            "aura": "cold neutral atmosphere, no halo, no warm glow",
            "background": "almost entirely blank near-white rice paper",
            "style_prefix": "imposing stern figure,",
        }
    
    # Build prompt context
    context = {
        "character_name": char_id,
        "character_name_cn": char["name"],
        "tier": tier,
        "tier_modifier": tier_mods,
        "description": sanitize_for_prompt(char["description"]),
        "tags": char["tags"],
        "special_ability": sanitize_for_prompt(char["specialAbility"]),
        "appearance": appearance.get("appearance", ""),
        "weapon": appearance.get("weapon", ""),
        "costume": appearance.get("costume", ""),
    }
    
    prompt = build_prompt("character_portrait.j2", context, config)
    
    size = config["generation"]["sizes"]["character"]
    output_dir = PROJECT_ROOT / config["output"]["base_dir"] / config["output"]["types"]["character"]
    output_path = output_dir / f"{char_id}.webp"
    
    log = load_log()
    
    result = generate_image(
        client=client,
        prompt=prompt,
        size=size,
        quality=config["generation"]["quality"],
        asset_type="character",
        asset_id=char_id,
        output_path=output_path,
        config=config,
        force=force,
    )
    
    if result:
        entry = {
            "timestamp": datetime.now().isoformat(),
            "type": "character",
            "id": char_id,
            "name": char["name"],
            "tier": tier,
            "prompt": prompt,
            "revised_prompt": result.get("revised_prompt", ""),
            "size": size,
            "output_path": str(output_path.relative_to(PROJECT_ROOT)),
            "url": result.get("url", ""),
        }
        add_log_entry(log, entry)
        print(f"  Logged entry for '{char_id}'")
    
    return bool(result)


# ── Rate limiting ─────────────────────────────────────────────────────────────
def rate_limited_sleep(config: dict, is_first: bool = False):
    if not is_first:
        delay = config["generation"]["rate_limit_delay"]
        print(f"  Rate limit: waiting {delay}s...")
        time.sleep(delay)


# ── Main CLI ─────────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(
        description="AI Asset Generator for 雪中悍刀行：天命之局"
    )
    parser.add_argument(
        "--type",
        required=True,
        choices=["character", "event", "background"],
        help="Type of asset to generate",
    )
    parser.add_argument("--id", help="Single asset ID to generate")
    parser.add_argument(
        "--ids", help="Comma-separated list of asset IDs to generate"
    )
    parser.add_argument("--batch", action="store_true", help="Generate all assets of this type")
    parser.add_argument(
        "--force", action="store_true", help="Force regeneration even if file exists"
    )
    parser.add_argument(
        "--api-key",
        default=os.environ.get("OPENAI_API_KEY"),
        help="OpenAI API key (or set OPENAI_API_KEY env var)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Print prompts without making API calls",
    )

    args = parser.parse_args()

    # Validate args
    if not (args.id or args.ids or args.batch):
        parser.error("Must specify one of: --id, --ids, or --batch")

    if not args.api_key and not args.dry_run:
        parser.error("OpenAI API key required. Use --api-key or set OPENAI_API_KEY env var")

    # Load config
    config = load_config()

    # Init OpenAI client
    client = None
    if not args.dry_run:
        client = OpenAI(api_key=args.api_key)

    # Load character data
    chars_ts = PROJECT_ROOT / config["paths"]["characters_data"].lstrip("../")
    # Handle relative path
    chars_ts = (SCRIPT_DIR / config["paths"]["characters_data"]).resolve()
    characters = parse_characters_ts(chars_ts)
    print(f"Loaded {len(characters)} characters from characters.ts")

    # Determine which IDs to process
    if args.batch:
        ids_to_process = sorted(characters.keys()) if args.type == "character" else []
    elif args.ids:
        ids_to_process = [i.strip() for i in args.ids.split(",")]
    else:
        ids_to_process = [args.id]

    print(f"\nGenerating {len(ids_to_process)} {args.type}(s): {', '.join(ids_to_process)}")

    generated = 0
    skipped = 0
    failed = 0

    for i, asset_id in enumerate(ids_to_process):
        is_first = i == 0

        if args.dry_run:
            print(f"\n--- DRY RUN: {args.type} '{asset_id}' ---")
            if args.type == "character" and asset_id in characters:
                char = characters[asset_id]
                tier_mods = config["tier_modifiers"].get(char["tier"], config["tier_modifiers"]["bronze"])
                appearance = get_character_appearance(asset_id, char)
                context = {
                    "character_name": asset_id,
                    "character_name_cn": char["name"],
                    "tier": char["tier"],
                    "tier_modifier": tier_mods,
                    "description": char["description"],
                    "tags": char["tags"],
                    "special_ability": char["specialAbility"],
                    "appearance": appearance.get("appearance", ""),
                    "weapon": appearance.get("weapon", ""),
                    "costume": appearance.get("costume", ""),
                }
                prompt = build_prompt("character_portrait.j2", context, config)
                print(prompt)
            continue

        try:
            if not is_first:
                rate_limited_sleep(config)

            if args.type == "character":
                result = generate_character(client, asset_id, characters, config, force=args.force)
                if result:
                    generated += 1
                else:
                    skipped += 1
            else:
                print(f"  Type '{args.type}' generation not yet implemented for id-based generation")
                print(f"  Please add template context building for {args.type}")
                skipped += 1

        except KeyboardInterrupt:
            print("\nInterrupted by user")
            break
        except Exception as e:
            print(f"  FAILED: {asset_id} — {e}")
            failed += 1

    # Summary
    print(f"\n{'='*50}")
    print(f"Summary: {generated} generated, {skipped} skipped, {failed} failed")
    if not args.dry_run:
        log = load_log()
        print(f"Total images in log: {log['total_images']}")
        print(f"Estimated total cost: ${log['total_cost_usd']:.4f} USD")


if __name__ == "__main__":
    main()
