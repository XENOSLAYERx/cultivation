// The Nine Great Regions. Overworld regions are real biomes (see biomes/), the last three are custom dimensions.
export const REGIONS = [
  { id: "mortal", name: "Mortal Territories", color: "§a", dim: "minecraft:overworld", biome: null, realm: 0, density: 0.8, el: [], guardian: "iron_saber_king",
    text: "Smoke from cooking fires, roads between villages, and people who still believe the mountains end somewhere.", spawns: [["bandit", 5], ["bandit_archer", 3], ["rogue_cultivator", 1]] },
  { id: "azure", name: "Azure Mountain Range", color: "§b", dim: "minecraft:overworld", biome: "poti:azure_mountains", realm: 1, density: 1.6, el: ["wind", "lightning"], guardian: "azure_roc",
    text: "Peaks so tall that the clouds use them for resting. The air tastes of stone and thunder.", spawns: [["cloud_wolf", 6], ["golden_eagle", 3], ["thunder_serpent", 3], ["rogue_cultivator", 1]] },
  { id: "beast", name: "Thousand Beast Forest", color: "§2", dim: "minecraft:overworld", biome: "poti:beast_forest", realm: 2, density: 1.7, el: ["wood", "earth"], guardian: "ironback_sovereign",
    text: "Every tree is somebody's territory. Every silence is somebody's decision.", spawns: [["flamehorn_deer", 5], ["shadow_panther", 3], ["jade_tortoise", 3], ["cloud_wolf", 2]] },
  { id: "crimson", name: "Crimson Desert", color: "§c", dim: "minecraft:overworld", biome: "poti:crimson_desert", realm: 3, density: 1.5, el: ["fire", "yang"], guardian: "scorpion_empress",
    text: "A sea of red glass and patience. The sun here has a personal grudge.", spawns: [["crimson_scorpion", 6], ["rogue_cultivator", 3], ["bandit", 2]] },
  { id: "frozen", name: "Frozen Northern Expanse", color: "§f", dim: "minecraft:overworld", biome: "poti:frozen_expanse", realm: 4, density: 2.0, el: ["ice", "yin", "water"], guardian: "frost_matriarch",
    text: "White above, white below, and in between something that hums an old lullaby.", spawns: [["moon_fox", 5], ["cloud_wolf", 3], ["demon_cultivator", 1]] },
  { id: "battlefield", name: "Ancient Battlefield", color: "§8", dim: "minecraft:overworld", biome: "poti:ancient_battlefield", realm: 5, density: 1.9, el: ["dark", "metal"], guardian: "oathbreaker_general",
    text: "Nobody remembers who won. The dead insist it is still undecided.", spawns: [["war_wraith", 6], ["demon_cultivator", 3], ["shadow_panther", 1]] },
  { id: "abyss", name: "The Forbidden Abyss", color: "§5", dim: "poti:abyss", biome: "poti:abyss", realm: 6, density: 2.8, el: ["space", "dark"], guardian: "abyssal_maw",
    text: "Islands of black stone in a darkness that leans closer when you speak.", spawns: [["abyss_crawler", 6], ["abyss_moth", 3], ["demon_cultivator", 2]] },
  { id: "heaven", name: "The Heavenly Continent", color: "§e", dim: "poti:heaven", biome: "poti:heaven", realm: 8, density: 3.6, el: ["light", "yang", "time"], guardian: "heavenly_magistrate",
    text: "White jade above a floor of cloud. Everything is beautiful and nothing is free.", spawns: [["heavenly_soldier", 6], ["jade_qilin", 1], ["golden_eagle", 2]] },
  { id: "immortal", name: "The Immortal Territories", color: "§6", dim: "poti:immortal", biome: "poti:immortal", realm: 10, density: 5.0, el: ["chaos", "light", "sword"], guardian: "hollow_emperor",
    text: "A sunset that has lasted nine thousand years over the ruins of a perfect empire.", spawns: [["corrupted_immortal", 6], ["heavenly_soldier", 2], ["jade_qilin", 1]] },
];
export const REGION = Object.fromEntries(REGIONS.map((r) => [r.id, r]));
export const REGION_BY_BIOME = Object.fromEntries(REGIONS.filter((r) => r.biome).map((r) => [r.biome, r]));
export const TRIAL_DIM = "poti:trial";
