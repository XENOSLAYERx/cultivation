// Every named place. Overworld sites are placed once per world, inside the biome of their region; the other worlds use fixed positions.
/** @returns {any} */
const S = (id, name, region, kind, text, o = {}) => ({ id, name, region, kind, text, struct: id, dim: "minecraft:overworld", safe: false, ...o });
export const SITES = [
  S("clearwater", "Clearwater Village", "mortal", "village", "Forty houses, one well, one bridge.", { safe: true, track: "village", at: "spawn" }),
  S("bandit_fort", "Iron Saber Fort", "mortal", "guardian", "Somebody has sharpened every log.", { boss: "iron_saber_king", track: "dread", at: "near" }),
  S("sect_azure", "Azure Cloud Sect", "azure", "sect", "A stair, a sword, and three hundred footnotes.", { safe: true, sect: "azure", track: "sect", density: 0.5 }),
  S("azure_ruins", "Ruined Azure Academy", "azure", "ruin", "Four hundred years of rain on unfinished sentences.", { track: "wild" }),
  S("thunder_pagoda", "Thunder Pagoda", "azure", "hidden", "The lightning goes in and does not come out.", { track: "dread", density: 0.4 }),
  S("roc_aerie", "Aerie of the Storm Roc", "azure", "guardian", "Four weathervanes, slightly chewed.", { boss: "azure_roc", high: true }),
  S("sect_verdant", "Verdant Cauldron Valley", "beast", "sect", "It smells of bitterness and recovery.", { safe: true, sect: "verdant", track: "sect", density: 0.5 }),
  S("beast_shrine", "Shrine of the Beast Monarch", "beast", "hidden", "A hundred carved animals watch the door.", { track: "wild" }),
  S("twin_springs", "Twin Springs", "beast", "hidden", "One warms, one chills.", { density: 0.9, track: "wild" }),
  S("sleeping_hill", "The Sleeping Hill", "beast", "hidden", "The hill breathes out.", { track: "wild" }),
  S("ironback_hollow", "Ironback Hollow", "beast", "guardian", "Flowers beneath a tree. Broken trees around the flowers.", { boss: "ironback_sovereign" }),
  S("sect_crimson", "Crimson Furnace Palace", "crimson", "sect", "Something is on fire. This is considered normal.", { safe: true, sect: "crimson", track: "sect", density: 0.5 }),
  S("titan_footprint", "The Titan's Footprint", "crimson", "hidden", "A lake in the shape of a heel.", { density: 0.8, track: "dread" }),
  S("glass_court", "Court of the Glass Dunes", "crimson", "guardian", "The sand here has already been angry once.", { boss: "scorpion_empress" }),
  S("sect_frost", "Frostmoon Pavilion", "frozen", "sect", "Even the footsteps whisper.", { safe: true, sect: "frost", track: "sect", density: 0.5 }),
  S("winter_court", "The Winter Court", "frozen", "guardian", "The travellers are still standing where they stood when she asked.", { boss: "frost_matriarch" }),
  S("sect_umbral", "Umbral Lotus Hall", "battlefield", "sect", "Every debt in here is alphabetised.", { safe: true, sect: "umbral", track: "sect", density: 0.5 }),
  S("sword_tomb", "The Sword Tomb", "battlefield", "hidden", "Nine hundred swords stand with their backs to you.", { track: "dread" }),
  S("oath_field", "Field of Broken Oaths", "battlefield", "guardian", "He is still waiting for your report.", { boss: "oathbreaker_general" }),
  // ---- the other worlds: fixed centres
  S("abyss_arrival", "The Last Lamp", "abyss", "arrival", "Someone lit these lamps. Someone keeps them lit.", { dim: "poti:abyss", pos: [0, 100, 0], safe: true }),
  S("maw_pit", "The Maw Beneath", "abyss", "guardian", "The teeth are only the part that shows.", { dim: "poti:abyss", pos: [0, 92, -150], boss: "abyssal_maw", from: "abyss_arrival" }),
  S("void_mirror", "The Mirror With No Back", "abyss", "hidden", "It looks up a moment before you do.", { dim: "poti:abyss", pos: [160, 106, -30], from: "abyss_arrival" }),
  S("heaven_arrival", "The Heavenly Stair", "heaven", "arrival", "White jade, and the feeling of being announced.", { dim: "poti:heaven", pos: [0, 120, 0], safe: true }),
  S("ninth_gate", "The Ninth Gate", "heaven", "guardian", "Court is in session. It has always been in session.", { dim: "poti:heaven", pos: [0, 128, -160], boss: "heavenly_magistrate", from: "heaven_arrival" }),
  S("cloud_pier", "The Cloud Pier", "heaven", "hidden", "They're biting.", { dim: "poti:heaven", pos: [-150, 116, -20], safe: true, from: "heaven_arrival" }),
  S("immortal_arrival", "Gate of the Long Sunset", "immortal", "arrival", "It has been evening for nine thousand years.", { dim: "poti:immortal", pos: [0, 120, 0], safe: true }),
  S("qiu_hut", "Qiu Yan's Hut", "immortal", "hidden", "The tea is adequate.", { dim: "poti:immortal", pos: [140, 118, 30], safe: true, from: "immortal_arrival" }),
  S("hollow_palace", "The Hollow Palace", "immortal", "guardian", "Someone inside is standing very, very still.", { dim: "poti:immortal", pos: [0, 132, -170], boss: "hollow_emperor", from: "immortal_arrival" }),
];
export const SITE = Object.fromEntries(SITES.map((s) => [s.id, s]));

/** Doors between worlds: who may pass, and what they are told if they may not. */
export const GATES = {
  abyss: { name: "The Abyss Gate", to: "abyss_arrival", realm: 6, boss: "oathbreaker_general", shut: "The gate is a held breath. Its general still stands guard over it." },
  heaven: { name: "The Heavenly Stair", to: "heaven_arrival", realm: 8, boss: "abyssal_maw", shut: "The stair opens only for those who have seen the bottom." },
  immortal: { name: "The Ninth Gate", to: "immortal_arrival", realm: 10, boss: "heavenly_magistrate", shut: "Your case has not been heard. The gate does not open for the accused." },
};
/** Floating lands scattered through each world, beyond the fixed places. */
export const ISLES = { "poti:abyss": { list: ["abyss_isle_a", "abyss_isle_b"], y: [70, 128], stone: "poti:abyss_stone", trim: "minecraft:crying_obsidian" }, "poti:heaven": { list: ["heaven_isle_a", "heaven_isle_b"], y: [96, 150], stone: "poti:heaven_tiles", trim: "poti:cloud_block" }, "poti:immortal": { list: ["immortal_isle_a", "immortal_isle_b"], y: [92, 150], stone: "poti:heaven_tiles", trim: "poti:immortal_jade_block" } };

/** Small finds along the road. w: weight by region id; "*" is the fallback. */
export const WAYSIDES = [
  { id: "way_shrine", name: "Wayside Shrine", w: { "*": 3 }, text: "Somebody has left an orange. It is still fresh." },
  { id: "way_terrace", name: "Forgotten Herb Terrace", w: { "*": 3, beast: 5, crimson: 0, frozen: 0, battlefield: 0 }, text: "Nobody weeds it, and yet." },
  { id: "way_tower", name: "Ruined Watchtower", w: { "*": 3, mortal: 4 }, text: "The top floor left for a better position." },
  { id: "way_spring", name: "Spirit Spring", w: { "*": 2, azure: 4, beast: 4, crimson: 1, frozen: 1 }, text: "The water is warm on one side and thoughtful on the other." },
  { id: "way_stele", name: "Wordless Stele", w: { "*": 2, battlefield: 4 }, text: "The words are gone. The intention is not." },
  { id: "way_camp", name: "Traveller's Camp", w: { "*": 2, mortal: 4 }, text: "The fire is warm. The travellers are not here to explain." },
  { id: "way_graves", name: "Unmarked Graves", w: { "*": 1, battlefield: 6, mortal: 1 }, text: "Six swords, six names nobody wrote down." },
  { id: "way_hermitage", name: "Hermit's Boulder", w: { "*": 2, azure: 4, frozen: 3 }, text: "The furnace is still warm. The hermit is not at home, says a note." },
];
export const WAYSIDE = Object.fromEntries(WAYSIDES.map((w) => [w.id, w]));

/** What the first coffer opened in a place holds on top of its ordinary contents. */
export const FIRST_LOOT = {
  bandit_fort: { spirit_iron: 6, iron_spear: 1 }, azure_ruins: { memory_shard: 1, soul_bell: 1 }, thunder_pagoda: { thunder_root: 4, thunder_talisman: 3 }, roc_aerie: { golden_feather: 2 }, beast_shrine: { contract_talisman: 3 }, sleeping_hill: { dragon_scale: 1, bloodline_fragment: 1 }, ironback_hollow: { jade_ginseng: 5, tiger_gauntlet: 1 },
  titan_footprint: { titan_gauntlet: 1, marrow_lotus: 1 }, glass_court: { crimson_crystal: 5 }, winter_court: { frost_essence: 5, frostmoon_sword: 1 }, sword_tomb: { night_twin: 1 }, oath_field: { war_spirit_shard: 4, sky_spear: 1 }, maw_pit: { void_crystal: 5, void_ring: 1 }, void_mirror: { truth_mirror: 1 }, ninth_gate: { heaven_dew: 3, star_staff: 1 }, qiu_hut: { enlightenment_leaf: 1 }, hollow_palace: { immortal_essence: 5, hollow_crown: 1 },
  sect_azure: { azure_jade: 4 }, sect_verdant: { dragon_fern: 6, verdant_staff: 1 }, sect_crimson: { ember_blossom: 6 }, sect_frost: { frost_petal: 6 }, sect_umbral: { soul_flower: 6 }, clearwater: { healing_pill: 3, qi_recovery_pill: 3 },
};
