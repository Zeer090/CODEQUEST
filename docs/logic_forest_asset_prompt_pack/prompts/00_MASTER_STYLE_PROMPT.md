# Master Style Prompt

Create production-ready 2D top-down pixel-art RPG assets for **CODEQUEST — Logic Forest**, the second explorable region after Starter Village.

The location is a vast, lush, ancient forest where nature has grown around forgotten structures built by an old civilization. The forest must feel dense, alive, inviting to explore, and slightly mysterious—not horror, not gloomy, and not sci-fi dominated. Add subtle magical/technological traces through small cyan-blue crystals, ancient runes, and dormant stone mechanisms.

## Visual rules
- True top-down / near top-down game perspective; consistent with classic 2D RPG overworld games.
- Crisp pixel clusters and deliberate pixel placement; no painterly blur, no vector look, no 3D render.
- Cohesive 16-bit palette: layered forest greens, warm earth browns, stone greys, river blues, restrained cyan magical accents, and rare purple corruption accents.
- Strong readable silhouettes at native game scale.
- Consistent light direction and shadow treatment across all assets.
- Natural irregularity: trees, rocks, grass, and paths should not look like repeated clones.
- Keep gameplay readability: walkable ground must be visually distinct from blocked terrain.
- Avoid text, labels, UI, watermarks, borders, characters, and unwanted decorative frames unless specifically requested.

## Technical rules
- Base tile size: 32 × 32 pixels.
- Tiles must align cleanly to a 32 px grid.
- Objects may occupy multiple tiles but must have dimensions that are multiples of 32 where practical.
- PNG output. Transparent background for isolated objects and object sheets.
- No perspective changes between assets.
- Do not bake shadows from neighboring objects into ground tiles.
- Do not merge separate objects into one inseparable illustration.
- For sprite sheets, arrange assets in a clean, evenly spaced grid and do not crop any sprite.

## Logic Forest identity
The forest has four connected zones:
1. Forest Entrance — welcoming trailhead, signposts, small camp, tutorial NPC area.
2. Deep Forest — dense trees, streams, waterfalls, bridges, clearings, hidden paths.
3. Ancient Ruins — moss-covered stone architecture, puzzle chambers, rune stones, old mechanisms.
4. Corrupted Grove — a contained late-game area with purple-glowing roots and corrupted trees.

All generated assets must look like they belong to the same game, same world, and same tileset family.
