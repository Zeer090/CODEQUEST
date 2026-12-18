# Asset Naming, Layering & Map Plan

## Suggested folder structure
```text
logic_forest/
  tilesets/
    ground/
    water/
    cliffs/
    paths/
  objects/
    trees/
    flora/
    rocks/
    ruins/
    props/
    buildings/
    interactables/
  characters/
    npcs/
    creatures/
    enemies/
  animations/
    water/
    fire/
    crystals/
    vfx/
  maps/
    logic_forest/
```

## Naming convention
Use lowercase snake_case and include category + variant:
- `ground_grass_base_01.png`
- `ground_path_corner_ne_01.png`
- `water_river_horizontal_01.png`
- `tree_ancient_large_01.png`
- `prop_chest_locked_01.png`
- `ruin_pillar_broken_01.png`
- `landmark_ancient_shrine_01.png`
- `npc_forest_guide_walk_down.png`

## Suggested map layers (bottom to top)
1. `ground_base` — grass, dirt, soil.
2. `ground_detail` — flowers, leaves, pebbles, moss.
3. `water` — river, pond, waterfall.
4. `terrain_edges` — cliffs, banks, ledges.
5. `paths` — dirt paths, stone paths, bridges.
6. `objects_low` — small rocks, plants, low props.
7. `objects_high` — trees, pillars, buildings.
8. `overhead` — canopy tops, hanging vines, roof overlays.
9. `interactables` — chests, switches, shrines, quest objects.
10. `collision` — invisible collision shapes / blocked tiles.
11. `navigation` — spawn points, exits, quest triggers (not visible in game).

## Suggested map zones
- South-west: Forest Entrance and Ranger Hut.
- Center: Deep Forest crossroads and central clearing.
- North-west: waterfall, stream and hidden grove.
- North-east: Ancient Ruins and puzzle courtyard.
- East: Corrupted Grove, gated until later progression.
- South-east: explorer camp, pond and optional side quests.

## Gameplay-space rules
- Main walkable path: generally 2–3 tiles wide.
- Small side paths: 1–2 tiles wide.
- Keep at least one clear interaction tile in front of every NPC, chest, door, switch, or quest object.
- Keep building entrances unobstructed.
- Place collision on tree trunks, large rocks, cliff faces, walls, and solid props—not on canopy pixels.
- Separate decorative details from collision-bearing objects.
- Use map transitions or locked gates to control progression, not invisible walls without visual explanation.

## Important production note
AI-generated sprite sheets may contain inconsistent tile boundaries or accidental merged sprites. Inspect and clean every sheet before importing it. Verify tile dimensions, transparency, edge continuity, animation alignment, and collision manually.
