from __future__ import annotations

import hashlib
import re
from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
BOSS_IDS = (
    "custodia", "sacristan", "monarca", "viuda", "escriba",
    "oraculo", "farolero", "reina-brasa", "vigilia-roja",
)
MULTI_PHASE_BOSSES = {"sacristan", "oraculo", "vigilia-roja"}
PALETTES = {
    "custodia": ("#293b27", "#729744", "#c4e47a", "#f4d57a"),
    "sacristan": ("#342846", "#795da2", "#c2a8e8", "#f4dcff"),
    "monarca": ("#493322", "#b26c35", "#f0b858", "#ffe6a3"),
    "viuda": ("#273b35", "#4b8e69", "#a8d775", "#f0e090"),
    "escriba": ("#403523", "#967247", "#e4c47d", "#fff1b2"),
    "oraculo": ("#343248", "#7775ac", "#d2d2ef", "#fff4b0"),
    "farolero": ("#20374b", "#4385aa", "#8ce3ed", "#e0ffff"),
    "reina-brasa": ("#4a2420", "#b7432e", "#f28a36", "#ffe27a"),
    "vigilia-roja": ("#401f2b", "#9c3547", "#ef7180", "#ffe0cf"),
    "tarrasque": ("#351f3d", "#8a3c8b", "#e56fc1", "#fff0d4"),
}
EMBLEMS = {
    "custodia": "tree",
    "sacristan": "bell",
    "monarca": "pick",
    "viuda": "spider",
    "escriba": "quill",
    "oraculo": "eye",
    "farolero": "lantern",
    "reina-brasa": "sun",
    "vigilia-roja": "sword",
    "tarrasque": "beast",
}
BASE_ATTACK_OWNERS = {
    "root-snare": "custodia", "sap-lantern": "custodia",
    "drowned-toll": "sacristan", "chain-requiem": "sacristan",
    "threefold-toll": "sacristan", "badajo-del-pozo": "sacristan",
    "seam-splitter": "monarca", "orequake": "monarca",
    "reed-lash": "viuda", "mire-lullaby": "viuda",
    "ink-edict": "escriba", "last-quill": "escriba",
    "stitched-gaze": "oraculo", "nail-rain": "oraculo",
    "unthreaded-future": "oraculo", "futureless-sun": "oraculo",
    "wick-of-the-drowned": "farolero", "snow-of-faces": "farolero",
    "eclipse-cleave": "reina-brasa", "noon-crown": "reina-brasa",
    "red-oath": "vigilia-roja", "cloak-witness": "vigilia-roja",
    "thousand-gazes": "vigilia-roja", "unavoidable-vow": "vigilia-roja",
}


def attack_ids() -> tuple[list[str], list[str]]:
    source = (ROOT / "js/data/stage-bosses.js").read_text()
    before_templates = source.split("const BOSS_ATTACK_SUBJECTS", 1)[0]
    template_block = source.split("const BOSS_ATTACK_TEMPLATES", 1)[1].split(
        "function createSupplementalAttacks", 1
    )[0]
    boss_set = set(BOSS_IDS)
    ignore = {"bleed", "poison"}
    original = [
        value for value in re.findall(r"\bid:\s*'([^']+)'", before_templates)
        if value not in boss_set | ignore
    ]
    templates = [
        value for value in re.findall(r"\bid:\s*'([^']+)'", template_block)
        if value not in ignore
    ]
    if len(original) != 24 or len(templates) != 10:
        raise RuntimeError(f"Unexpected boss attack IDs: {len(original)} originals, {len(templates)} templates")

    assets = set(original)
    for boss_id in BOSS_IDS:
        if boss_id in MULTI_PHASE_BOSSES:
            assets.update(f"{boss_id}-{templates[index]}" for index in (0, 1, 2, 4))
            assets.update(f"{boss_id}-phase-two-{templates[index]}" for index in (5, 6, 8, 9))
        else:
            assets.update(f"{boss_id}-{template}" for template in templates)
    assets.update(f"tarrasque-{templates[index]}" for index in range(6))
    assets.update(f"tarrasque-phase-two-{templates[index]}" for index in range(4, 10))
    if len(assets) != 120:
        raise RuntimeError(f"Expected 120 boss attack sprites, generated {len(assets)} IDs")
    return sorted(assets), templates


def boss_for(attack_id: str) -> str:
    if attack_id in BASE_ATTACK_OWNERS:
        return BASE_ATTACK_OWNERS[attack_id]
    return next(boss_id for boss_id in PALETTES if attack_id.startswith(f"{boss_id}-"))


def draw_emblem(draw: ImageDraw.ImageDraw, boss_id: str, colors: tuple[str, ...]) -> None:
    dark, mid, light, glow = colors
    if boss_id == "custodia":
        draw.line([(5, 27), (7, 23), (7, 20), (10, 17)], fill=glow, width=2)
        for box, color in [((4, 19, 6, 21), mid), ((9, 16, 11, 18), light), ((10, 22, 12, 24), glow)]:
            draw.rectangle(box, fill=color)
    elif boss_id == "sacristan":
        draw.polygon([(4, 20), (8, 16), (13, 20)], fill=light)
        draw.rectangle((5, 20, 12, 26), fill=mid)
        draw.rectangle((7, 26, 10, 28), fill=glow)
    elif boss_id == "monarca":
        draw.line([(4, 27), (12, 17)], fill=light, width=2)
        draw.line([(5, 18), (12, 25)], fill=glow, width=2)
        draw.polygon([(8, 19), (11, 22), (8, 25), (5, 22)], fill=mid)
    elif boss_id == "viuda":
        draw.ellipse((6, 20, 10, 24), fill=light)
        for x, y in [(4, 18), (3, 22), (4, 27), (13, 18), (14, 22), (13, 27)]:
            draw.line([(8, 22), (x, y)], fill=mid, width=1)
    elif boss_id == "escriba":
        draw.polygon([(5, 27), (8, 18), (11, 16), (9, 23)], fill=light)
        draw.line([(5, 27), (11, 17)], fill=glow, width=1)
        draw.rectangle((4, 27, 8, 28), fill=mid)
    elif boss_id == "oraculo":
        draw.ellipse((4, 19, 13, 25), fill=light)
        draw.ellipse((7, 20, 10, 24), fill=dark)
        draw.point((8, 22), fill=glow)
        draw.line([(4, 18), (6, 20), (8, 18), (10, 20), (13, 18)], fill=mid)
    elif boss_id == "farolero":
        draw.rectangle((5, 19, 12, 26), fill=mid)
        draw.rectangle((7, 21, 10, 24), fill=glow)
        draw.line([(6, 18), (11, 18)], fill=light)
        draw.line([(8, 16), (8, 18)], fill=light)
    elif boss_id == "reina-brasa":
        draw.ellipse((5, 19, 12, 26), outline=glow, width=2)
        draw.polygon([(8, 20), (10, 22), (8, 24), (6, 22)], fill=light)
        draw.line([(3, 18), (5, 16)], fill=mid)
    elif boss_id == "vigilia-roja":
        draw.line([(5, 28), (11, 16)], fill=light, width=2)
        draw.line([(4, 22), (11, 22)], fill=glow, width=2)
        draw.rectangle((10, 17, 12, 19), fill=mid)
    else:
        draw.polygon([(4, 27), (5, 21), (8, 18), (11, 20), (13, 27)], fill=mid)
        draw.polygon([(8, 20), (7, 16), (10, 19)], fill=light)
        draw.point((11, 22), fill=glow)


def draw_attack(attack_id: str, boss_id: str, kind: int) -> Image.Image:
    seed = int.from_bytes(hashlib.sha256(attack_id.encode()).digest()[:4], "big")
    dark, mid, light, glow = PALETTES[boss_id]
    image = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw_emblem(draw, boss_id, PALETTES[boss_id])
    for index in range(8):
        x = 14 + (seed >> (index % 4 * 5) & 15)
        y = 4 + (seed >> (index % 3 * 7) & 15)
        if x < 30 and y < 28:
            draw.rectangle((x, y, x + (seed & 1), y + (seed & 1)), fill=(220, 240, 255, 115))

    kind %= 10
    if kind == 0:
        draw.line([(14, 23), (19, 18), (24, 13), (28, 8)], fill=dark, width=6)
        draw.line([(14, 22), (19, 17), (24, 12), (28, 8)], fill=mid, width=3)
        draw.line([(17, 20), (22, 15), (26, 11)], fill=glow)
        draw.polygon([(28, 5), (31, 8), (28, 11), (25, 8)], fill=light)
    elif kind == 1:
        draw.line([(14, 8), (18, 12), (21, 16), (23, 21), (22, 26)], fill=dark, width=6)
        draw.line([(14, 8), (18, 12), (21, 16), (23, 21), (22, 26)], fill=mid, width=3)
        draw.line([(14, 8), (18, 12), (21, 16)], fill=glow)
        for x, y in [(25, 16), (26, 20), (24, 25)]:
            draw.point((x, y), fill=light)
    elif kind == 2:
        draw.rectangle((17, 9, 26, 18), fill=dark)
        draw.rectangle((19, 7, 24, 20), fill=mid)
        draw.rectangle((18, 10, 25, 17), fill=light)
        draw.rectangle((20, 12, 23, 15), fill=glow)
        for x, y in [(16, 11), (27, 13), (18, 21), (25, 6)]:
            draw.polygon([(x, y-2), (x+2, y), (x, y+2), (x-2, y)], fill=glow)
    elif kind == 3:
        for x, y, size in [(18, 10, 2), (25, 8, 3), (22, 16, 2), (28, 19, 2), (17, 23, 3), (26, 27, 2)]:
            draw.polygon([(x, y-size), (x+size, y), (x, y+size), (x-size, y)], fill=light if size == 2 else mid)
        draw.line([(13, 16), (17, 14), (19, 13)], fill=glow)
    elif kind == 4:
        draw.polygon([(20, 8), (27, 13), (24, 19), (28, 24), (20, 28), (15, 23), (18, 17)], fill=dark)
        draw.polygon([(21, 10), (25, 14), (22, 19), (26, 23), (20, 26), (17, 22), (20, 17)], fill=mid)
        draw.polygon([(21, 15), (24, 18), (21, 21), (18, 18)], fill=glow)
        for x, y in [(14, 12), (28, 10), (14, 27)]:
            draw.rectangle((x, y, x+1, y+1), fill=light)
    elif kind == 5:
        for row, color in [(11, light), (15, mid), (19, glow), (23, light)]:
            draw.line([(14, row), (17, row-2), (20, row), (23, row-2), (27, row)], fill=color, width=2)
        for x, y in [(17, 8), (25, 27), (29, 15)]:
            draw.rectangle((x, y, x+1, y+1), fill=glow)
    elif kind == 6:
        draw.line([(14, 27), (18, 22), (22, 17), (26, 12), (29, 8)], fill=dark, width=7)
        draw.line([(14, 27), (18, 22), (22, 17), (26, 12), (29, 8)], fill=light, width=3)
        draw.line([(14, 27), (18, 22), (22, 17)], fill=glow)
        draw.polygon([(29, 5), (32, 8), (29, 11), (26, 8)], fill=mid)
    elif kind == 7:
        for offset, color in [(0, dark), (3, mid), (6, light)]:
            draw.arc((15+offset//2, 7+offset//2, 29-offset//2, 22+offset//2), 190, 515, fill=color, width=2)
        draw.polygon([(22, 12), (25, 15), (22, 18), (19, 15)], fill=glow)
    elif kind == 8:
        for x in [17, 22, 27]:
            draw.line([(x-3, 8), (x, 13), (x-2, 17), (x+2, 21), (x, 27)], fill=dark, width=4)
            draw.line([(x-3, 8), (x, 13), (x-2, 17), (x+2, 21), (x, 27)], fill=mid, width=2)
        draw.line([(14, 20), (18, 19), (22, 21), (27, 19)], fill=glow)
    else:
        cx, cy = 22, 16
        for dx, dy in [(-8,-5),(-7,0),(-6,6),(0,-9),(1,8),(7,-6),(8,1),(6,7)]:
            draw.line([(cx+dx//2, cy+dy//2), (cx+dx, cy+dy)], fill=glow, width=2)
        for radius, color in [(7, dark), (5, mid), (2, light)]:
            draw.polygon([(cx,cy-radius),(cx+radius,cy),(cx,cy+radius),(cx-radius,cy)], fill=color)
        draw.rectangle((cx, cy, cx+1, cy+1), fill=glow)
    return image.resize((128, 128), Image.Resampling.NEAREST)


def shooter_icon(name: str) -> Image.Image:
    image = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    dark, brass, metal, glow = ("#241f28", "#8e5936", "#d29b53", "#f5d17d")
    draw.line([(5, 23), (12, 18), (18, 12), (25, 8)], fill=dark, width=7)
    draw.line([(5, 22), (12, 17), (18, 11), (25, 7)], fill=metal, width=3)
    draw.line([(7, 24), (12, 20), (15, 23), (12, 27)], fill=dark, width=3)
    draw.rectangle((21, 8, 28, 10), fill=brass)
    draw.rectangle((24, 6, 28, 7), fill=glow)
    if name == "aimed_shot":
        draw.ellipse((17, 5, 30, 18), outline=glow, width=1)
        draw.line([(17, 11), (30, 11)], fill=glow)
        draw.line([(23, 5), (23, 18)], fill=glow)
        draw.polygon([(24, 8), (26, 10), (24, 12), (22, 10)], fill="#fff3bb")
    elif name == "buttstroke":
        draw.line([(9, 19), (5, 16), (4, 12)], fill=glow, width=2)
        for x, y in [(3,9),(7,8),(2,20),(11,27)]:
            draw.rectangle((x, y, x+1, y+1), fill=metal)
        draw.polygon([(4, 11), (8, 9), (8, 14), (5, 15)], fill=glow)
    elif name == "arcane_round":
        draw.ellipse((17, 4, 30, 17), outline="#b887ff", width=2)
        draw.ellipse((20, 7, 27, 14), outline=glow, width=1)
        draw.polygon([(24, 7), (27, 10), (24, 13), (21, 10)], fill="#d7b6ff")
    else:
        for x, y in [(27,5),(29,10),(28,15),(23,3),(30,2)]:
            draw.polygon([(x,y-1),(x+1,y),(x,y+1),(x-1,y)], fill=glow)
        draw.line([(24, 8), (28, 4)], fill="#fff3bb")
        draw.rectangle((16, 5, 18, 7), fill=brass)
    return image.resize((128, 128), Image.Resampling.NEAREST)


def main() -> None:
    sprites, templates = attack_ids()
    output = ROOT / "sprites/boss-attacks"
    output.mkdir(parents=True, exist_ok=True)
    for attack_id in sprites:
        boss_id = boss_for(attack_id)
        kind = next(
            (index for index, template in enumerate(templates) if attack_id.endswith(template)),
            int.from_bytes(hashlib.sha256(attack_id.encode()).digest()[:2], "big") % 10,
        )
        draw_attack(attack_id, boss_id, kind).save(output / f"{attack_id}.png", optimize=True)
    shooter_output = ROOT / "sprites/skills/shooter"
    shooter_output.mkdir(parents=True, exist_ok=True)
    for name in ("aimed_shot", "buttstroke", "arcane_round", "scattershot"):
        shooter_icon(name).save(shooter_output / f"{name}.png", optimize=True)
    print(f"Generated {len(sprites)} boss pixel-art sprites and 4 Tirador skill icons.")


if __name__ == "__main__":
    main()
