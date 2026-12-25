// Creatures: enemies, contractable spirit beasts and bosses.
// Base HP / attack are written for "equal power". Realm differences are applied by the power ratio in systems/combat.js,
// so one entity file can serve a Qi Gathering wolf and a Nascent Soul wolf king.
// abilities refer to systems/enemies.js, boss scripts live in systems/bosses.js.

export const ENEMIES = [
  { id: "bandit", name: "Iron Saber Bandit", model: "bandit", cat: "Mortal bandit", realm: [0, 1], hp: 22, atk: 3, speed: 0.26, abilities: [], drops: [["bandit_token", 0.5, 1, 1], ["spirit_stone", 0.6, 1, 3], ["blank_talisman", 0.15, 1, 1]], cp: 4 },
  { id: "bandit_archer", name: "Iron Saber Archer", model: "bandit_archer", cat: "Mortal bandit", realm: [0, 1], hp: 18, atk: 3, speed: 0.25, ranged: true, abilities: [], drops: [["bandit_token", 0.5, 1, 1], ["spirit_stone", 0.6, 1, 3]], cp: 4 },
  { id: "rogue_cultivator", name: "Rogue Cultivator", model: "rogue", cat: "Rogue cultivator", realm: [1, 3], hp: 40, atk: 5, speed: 0.29, abilities: ["sword_wave", "blink"], drops: [["spirit_stone", 0.9, 2, 6], ["qi_recovery_pill", 0.3, 1, 2], ["manual", 0.07, 1, 1, "wander"]], cp: 12 },
  { id: "demon_cultivator", name: "Demon Cultivator", model: "demon", cat: "Demon cultivator", realm: [4, 7], hp: 52, atk: 6, speed: 0.30, abilities: ["shadow_bolt", "blood_drain", "blink"], drops: [["demon_ash", 0.8, 1, 3], ["spirit_stone_mid", 0.5, 1, 2], ["manual", 0.05, 1, 1, "battlefield"]], cp: 26 },
  { id: "war_wraith", name: "War Wraith", model: "wraith", cat: "Ancient guardian", realm: [4, 6], hp: 46, atk: 6, speed: 0.27, abilities: ["charge", "war_cry"], undead: true, drops: [["war_spirit_shard", 0.3, 1, 1], ["demon_ash", 0.3, 1, 1], ["spirit_stone_mid", 0.4, 1, 2]], cp: 24 },
  { id: "abyss_crawler", name: "Abyss Crawler", model: "crawler", cat: "Corrupted beast", realm: [6, 8], hp: 50, atk: 7, speed: 0.33, abilities: ["leap", "void_spit"], drops: [["void_crystal", 0.3, 1, 2], ["demon_ash", 0.5, 1, 2], ["beast_core_grand", 0.18, 1, 1]], cp: 34 },
  { id: "heavenly_soldier", name: "Heavenly Soldier", model: "heaven_soldier", cat: "Heavenly being", realm: [8, 10], hp: 62, atk: 7, speed: 0.30, abilities: ["spear_charge", "light_bolt", "guard"], drops: [["heaven_dew", 0.22, 1, 1], ["spirit_stone_high", 0.4, 1, 2], ["golden_feather", 0.3, 1, 2], ["manual", 0.05, 1, 1, "heaven"]], cp: 48 },
  { id: "corrupted_immortal", name: "Corrupted Immortal", model: "corrupted", cat: "Corrupted immortal", realm: [10, 12], hp: 74, atk: 8, speed: 0.32, abilities: ["sword_wave", "blink", "soul_wail", "light_bolt"], drops: [["immortal_peony", 0.25, 1, 1], ["immortal_essence", 0.45, 1, 2], ["spirit_stone_supreme", 0.12, 1, 1], ["manual", 0.06, 1, 1, "immortal"]], cp: 70 },
  { id: "spectral_soldier", name: "Spectral Soldier", model: "wraith", cat: "Summoned", realm: [5, 5], hp: 30, atk: 5, speed: 0.32, abilities: [], ally: true, drops: [], cp: 0 },
  { id: "tomb_sentinel", name: "Tomb Sentinel", model: "sentinel", cat: "Ancient guardian", realm: [3, 6], hp: 90, atk: 7, speed: 0.22, abilities: ["ground_slam", "charge"], heavy: true, drops: [["spirit_iron", 0.8, 1, 3], ["jade_key", 0.12, 1, 1], ["spirit_stone_mid", 0.6, 1, 3]], cp: 30 },
];

/**
 * Spirit beasts. evo: names of three growth stages. contract: base chance with a talisman at 0 % health.
 * skill lists: [stage1, stage2, stage3] companion abilities, implemented in systems/beasts.js.
 */
export const BEASTS = [
  { id: "cloud_wolf", name: "Azure Cloud Wolf", model: "wolf", realm: [1, 3], hp: 30, atk: 4, speed: 0.34, el: "wind", rarity: 1, contract: 0.55, evo: ["Cloud Wolf", "Azure Gale Wolf", "Sky-Treading Wolf King"], skills: ["pounce", "gale_howl", "cloud_pack"],
    text: "Hunts in the seam between cloud and cliff.", abilities: ["leap"], drops: [["wolf_fang", 0.7, 1, 2], ["beast_core_minor", 0.35, 1, 1]], cp: 10, size: [0.8, 0.9] },
  { id: "flamehorn_deer", name: "Flamehorn Deer", model: "deer", realm: [2, 4], hp: 34, atk: 4, speed: 0.33, el: "fire", rarity: 2, contract: 0.5, evo: ["Flamehorn Fawn", "Flamehorn Stag", "Sunlit Ember Stag"], skills: ["ember_gore", "warm_grove", "sun_antlers"], neutral: true,
    text: "The forest lets it burn because it never burns the forest.", abilities: ["charge", "ember_ring"], drops: [["flame_antler", 0.6, 1, 1], ["beast_core_minor", 0.5, 1, 1]], cp: 14, size: [1.0, 1.6] },
  { id: "thunder_serpent", name: "Thunder Serpent", model: "serpent", realm: [2, 4], hp: 32, atk: 5, speed: 0.30, el: "lightning", rarity: 2, contract: 0.42, evo: ["Spark Serpent", "Thunder Serpent", "Storm Jiao"], skills: ["shock_bite", "static_coil", "storm_breath"],
    text: "Sheds its skin in storms. The skins hold a charge for years.", abilities: ["lightning_spit", "coil"], drops: [["thunder_drum", 0.012, 1, 1], ["serpent_scale", 0.55, 1, 2], ["beast_core_fine", 0.3, 1, 1]], cp: 16, size: [0.9, 0.8] },
  { id: "golden_eagle", name: "Golden Feather Eagle", model: "eagle", realm: [2, 5], hp: 26, atk: 5, speed: 0.36, el: "light", rarity: 2, contract: 0.4, evo: ["Golden Eaglet", "Golden Feather Eagle", "Sun-Piercing Roc"], skills: ["dive", "feather_storm", "sunstrike"], flying: true, neutral: true,
    text: "It has never once looked down on anyone. It merely looks down.", abilities: ["dive"], drops: [["golden_feather", 0.6, 1, 2], ["beast_core_fine", 0.25, 1, 1]], cp: 16, size: [0.9, 0.9] },
  { id: "jade_tortoise", name: "Jade Tortoise", model: "tortoise", realm: [2, 5], hp: 60, atk: 3, speed: 0.17, el: "water", rarity: 2, contract: 0.5, evo: ["Jade Hatchling", "Jade Tortoise", "Black Tortoise Heir"], skills: ["shell_bash", "jade_aegis", "still_water"], neutral: true, heavy: true,
    text: "Moss on its shell grows in the shape of old maps.", abilities: ["shell_guard"], drops: [["tortoise_seal", 0.015, 1, 1], ["tortoise_plate", 0.6, 1, 1], ["beast_core_fine", 0.3, 1, 1]], cp: 16, size: [1.2, 1.0] },
  { id: "shadow_panther", name: "Shadow Panther", model: "panther", realm: [3, 5], hp: 34, atk: 6, speed: 0.37, el: "dark", rarity: 3, contract: 0.36, evo: ["Dusk Kitten", "Shadow Panther", "Nightless Devourer"], skills: ["ambush", "shadow_step", "devour_shadow"],
    text: "Count the shadows in the grove. Then count the trees.", abilities: ["leap", "vanish"], drops: [["demon_ash", 0.4, 1, 1], ["beast_core_fine", 0.45, 1, 1]], cp: 20, size: [0.9, 0.9] },
  { id: "crimson_scorpion", name: "Crimson Scorpion", model: "scorpion", realm: [3, 5], hp: 42, atk: 5, speed: 0.28, el: "fire", rarity: 2, contract: 0.38, evo: ["Dune Scorpling", "Crimson Scorpion", "Sunscale Tyrant"], skills: ["venom_sting", "sand_veil", "glass_storm"],
    text: "Drinks heat. The sand around its burrow is cold at noon.", abilities: ["venom", "burrow"], drops: [["scorpion_stinger", 0.5, 1, 1], ["crimson_crystal", 0.25, 1, 1], ["beast_core_fine", 0.35, 1, 1]], cp: 20, size: [1.4, 0.8] },
  { id: "moon_fox", name: "Moonfox", model: "fox", realm: [4, 6], hp: 34, atk: 5, speed: 0.36, el: "ice", rarity: 3, contract: 0.36, evo: ["Moonfox Kit", "Three-Tailed Moonfox", "Nine-Tailed Moonfox"], skills: ["frost_nip", "foxfire", "nine_tails_dream"], neutral: true,
    text: "Every tail is a century, and a story it will not finish telling you.", abilities: ["frost_bolt", "blink"], drops: [["fox_fur", 0.6, 1, 2], ["frost_essence", 0.35, 1, 1], ["beast_core_fine", 0.4, 1, 1]], cp: 24, size: [0.8, 0.8] },
  { id: "abyss_moth", name: "Lantern Moth", model: "moth", realm: [6, 9], hp: 30, atk: 5, speed: 0.30, el: "space", rarity: 4, contract: 0.30, evo: ["Dim Moth", "Lantern Moth", "Star-Eater Moth"], skills: ["dust_veil", "lantern_glow", "star_eater"], flying: true, neutral: true,
    text: "The only honest light in the Abyss.", abilities: ["dust"], drops: [["spirit_silk", 0.8, 1, 3], ["beast_core_grand", 0.3, 1, 1]], cp: 30, size: [0.8, 0.8] },
  { id: "jade_qilin", name: "Jade Qilin", model: "qilin", realm: [8, 11], hp: 70, atk: 7, speed: 0.36, el: "yang", rarity: 5, contract: 0.18, evo: ["Qilin Foal", "Jade Qilin", "Nine Heavens Qilin"], skills: ["auspicious_charge", "blessing", "heaven_hooves"], neutral: true,
    text: "Grass does not bend beneath it. Tyrants do.", abilities: ["charge", "light_bolt"], drops: [["immortal_peony", 0.35, 1, 2], ["beast_core_sovereign", 0.4, 1, 1], ["heaven_dew", 0.5, 1, 1]], cp: 60, size: [1.3, 1.7] },
  { id: "earth_dragon", name: "Ancient Earth Dragon", model: "dragon", realm: [6, 9], hp: 160, atk: 8, speed: 0.25, el: "earth", rarity: 5, contract: 0.12, evo: ["Stone Wyrmling", "Earth Dragon", "Ancient Earth Dragon"], skills: ["quake_stomp", "stone_hide", "dragon_breath"], heavy: true, neutral: true,
    text: "The hill breathed out. That is how they found it.", abilities: ["ground_slam", "stone_breath"], drops: [["dragon_scale", 0.9, 1, 2], ["beast_core_sovereign", 0.35, 1, 1]], cp: 70, size: [2.4, 2.2] },
];

/** Rare variants shared by all beasts: 0 normal, 1 rare (glowing), 2 king. */
export const VARIANTS = [
  { name: "", chance: 1, hp: 1, atk: 1, scale: 1 },
  { name: "Radiant ", chance: 0.07, hp: 1.5, atk: 1.2, scale: 1.12 },
  { name: "Sovereign ", chance: 0.02, hp: 2.6, atk: 1.45, scale: 1.45 },
];

export const BOSSES = [
  { id: "iron_saber_king", name: "Tu Gang, the Iron Saber King", model: "bandit_king", region: "mortal", realm: 2, stage: 1, hp: 340, atk: 6, tough: 5, bite: 0.3, speed: 0.28, size: [0.9, 2.3], color: "red",
    intro: "§6Tu Gang§r: You walked past forty dead men to reach me. Good. I dislike explaining myself to cowards.", mid: "§6Tu Gang§r: Hah! My old master hit softer than that!", death: "§6Tu Gang§r: ...the letter... give it... to the examiner. He will know the hand.",
    loot: [["spirit_iron", 1, 4, 8], ["spirit_stone", 1, 20, 35], ["manual", 1, 1, 1, "bandits"], ["blood_pearl", 0.12, 1, 1], ["golden_core_pill", 0.35, 1, 1]] },
  { id: "azure_roc", name: "Storm-Feathered Roc", model: "roc", region: "azure", realm: 2, stage: 6, hp: 360, atk: 6, tough: 4.8, bite: 0.33, speed: 0.30, size: [2.2, 2.0], color: "blue", flying: true,
    intro: "§bThe wind stops. Then it remembers whose wind it is.", mid: "§bThe Roc folds its wings around the storm and drinks it.", death: "§bFeathers fall for a long time.",
    loot: [["thunder_drum", 0.14, 1, 1], ["golden_feather", 1, 4, 8], ["serpent_scale", 0.6, 1, 3], ["spirit_stone_mid", 1, 3, 6], ["manual", 1, 1, 1, "azure"], ["star_compass", 0.18, 1, 1], ["beast_core_grand", 0.5, 1, 1]] },
  { id: "ironback_sovereign", name: "Ironback Sovereign", model: "ape", region: "beast", realm: 3, stage: 4, hp: 460, atk: 7, tough: 5, bite: 0.37, speed: 0.27, size: [2.0, 2.8], color: "green",
    intro: "§2The forest goes quiet the way a room goes quiet when the owner comes home.", mid: "§2It tears the plates from its own back and laughs.", death: "§2The great ape sits down, as if tired, and does not get up.",
    loot: [["tortoise_seal", 0.14, 1, 1], ["ape_heart", 1, 1, 2], ["beast_core_grand", 1, 1, 2], ["spirit_stone_mid", 1, 5, 9], ["manual", 1, 1, 1, "beast"], ["beast_flute", 0.2, 1, 1], ["bloodline_fragment", 0.5, 1, 2]] },
  { id: "scorpion_empress", name: "Empress of the Glass Dunes", model: "scorpion_empress", region: "crimson", realm: 4, stage: 3, hp: 480, atk: 7, tough: 5.2, bite: 0.32, speed: 0.27, size: [2.6, 2.0], color: "red",
    intro: "§cThe dune you are standing on opens eight eyes.", mid: "§cHer shell cracks. Something brighter is underneath.", death: "§cThe sand rushes in to cover her, like courtiers.",
    loot: [["scorpion_stinger", 1, 2, 4], ["crimson_crystal", 1, 4, 8], ["spirit_stone_mid", 1, 8, 14], ["manual", 1, 1, 1, "crimson"], ["sand_hourglass", 0.16, 1, 1], ["root_dew", 0.5, 1, 1]] },
  { id: "frost_matriarch", name: "Matriarch of Nine Winters", model: "matriarch", region: "frozen", realm: 5, stage: 3, hp: 460, atk: 7, tough: 6.2, bite: 0.4, speed: 0.33, size: [1.4, 1.8], color: "white",
    intro: "§bMatriarch§r: Nine winters I have asked travellers one question. None stayed warm long enough to answer.", mid: "§bMatriarch§r: Oh. You are still here. How lovely. How terrible.", death: "§bMatriarch§r: The answer... was 'yes'. Thank you.",
    loot: [["fox_fur", 1, 3, 6], ["frost_essence", 1, 4, 8], ["spirit_stone_high", 1, 1, 3], ["manual", 1, 1, 1, "frost"], ["truth_mirror", 0.2, 1, 1], ["marrow_lotus", 0.5, 1, 1]] },
  { id: "oathbreaker_general", name: "Wei Zhao, General of Broken Oaths", model: "general", region: "battlefield", realm: 5, stage: 7, hp: 560, atk: 8, tough: 4, bite: 0.38, speed: 0.30, size: [1.1, 2.6], color: "purple",
    intro: "§5Wei Zhao§r: Ten thousand swore to die beside me. They kept their word. I am still working on mine.", mid: "§5Wei Zhao§r: Rise! RISE! The banner has not fallen!", death: "§5Wei Zhao§r: At ease... all of you... at ease.",
    loot: [["war_spirit_shard", 1, 4, 8], ["star_metal", 1, 2, 4], ["spirit_stone_high", 1, 2, 5], ["manual", 1, 1, 1, "general"], ["sword_case", 0.18, 1, 1], ["enlightenment_leaf", 0.5, 1, 1]] },
  { id: "abyssal_maw", name: "The Maw Beneath", model: "maw", region: "abyss", realm: 7, stage: 3, hp: 620, atk: 8, tough: 5.5, bite: 0.6, speed: 0.22, size: [2.8, 2.8], color: "purple",
    intro: "§5It has been listening to your footsteps for three days. It has learned to walk like you.", mid: "§5The eye opens. It is your eye.", death: "§5For one moment the Abyss has a floor.",
    loot: [["void_crystal", 1, 5, 10], ["beast_core_sovereign", 0.8, 1, 1], ["spirit_stone_high", 1, 4, 8], ["manual", 1, 1, 1, "abyss"], ["void_ring", 0.2, 1, 1], ["bloodline_fragment", 1, 1, 3]] },
  { id: "heavenly_magistrate", name: "Magistrate of the Ninth Gate", model: "magistrate", region: "heaven", realm: 9, stage: 2, hp: 680, atk: 8, tough: 8.5, bite: 1.9, speed: 0.28, size: [1.4, 3.2], color: "yellow",
    intro: "§eMagistrate§r: Case the eleventh thousandth: a mortal, climbing. The sentence was written before you were born. Kneel for the reading.", mid: "§eMagistrate§r: Contempt of heaven. Noted. Amended.", death: "§eMagistrate§r: ...appeal... granted.",
    loot: [["heaven_dew", 1, 4, 8], ["immortal_jade", 1, 1, 2], ["spirit_stone_supreme", 1, 1, 2], ["manual", 1, 1, 1, "heaven"], ["phoenix_plume", 0.2, 1, 1], ["enlightenment_leaf", 1, 1, 2]] },
  { id: "hollow_emperor", name: "The Hollow Emperor", model: "emperor", region: "immortal", realm: 12, stage: 5, hp: 900, atk: 9, tough: 6.5, bite: 1.3, speed: 0.30, size: [1.3, 3.0], color: "white",
    intro: "§6The Hollow Emperor§r: They told you I stole the sky. Child, I have been holding it up. Come, then. Let us see whether you can lift.", mid: "§6The Hollow Emperor§r: Yes. YES. Somebody strong enough. At last!", death: "§6The Hollow Emperor§r: ...it is heavier than it looks. Do not lock your knees.",
    loot: [["emperor_seal_fragment", 1, 3, 4], ["immortal_essence", 1, 8, 14], ["spirit_stone_supreme", 1, 4, 8], ["manual", 1, 1, 1, "emperor"], ["hollow_crown", 1, 1, 1]] },
  // Wandering ancient and instanced foes
  { id: "heart_demon", name: "Heart Demon", model: "heart_demon", region: null, realm: 0, stage: 1, hp: 150, atk: 5, bite: 0.6, speed: 0.32, size: [0.7, 1.9], color: "purple", dynamic: true,
    intro: "", mid: "", death: "", loot: [] },
  { id: "tomb_guardian", name: "Guardian of the Sealed Hall", model: "sentinel", region: null, realm: 3, stage: 5, hp: 380, atk: 7, tough: 4, bite: 0.4, speed: 0.24, size: [1.6, 3.0], color: "yellow", dynamic: true, heavy: true,
    intro: "§eStone grinds. Something that was a statue has decided otherwise.", mid: "§eThe seal upon its chest burns white.", death: "§eIt bows, and is a statue again.",
    loot: [["jade_key", 1, 1, 2], ["spirit_stone_mid", 1, 4, 8]] },
];

/** Technique pools that manuals dropped from each source roll from ("drop:" / "boss:" sources). */
export const MANUAL_POOLS = {
  wander: ["wind_riding", "river_piercing_spear", "golden_bell", "mountain_suppression", "returning_tide"],
  bandits: ["dragon_tail_sweep", "river_piercing_spear", "golden_bell", "wind_riding"],
  azure: ["gale_spiral", "wind_riding"], beast: ["mountain_suppression", "returning_tide", "gale_spiral"], crimson: ["mountain_suppression", "star_shattering_fist"],
  frost: ["severing_gaze", "water_mirror", "method:devouring_wave"], battlefield: ["sky_falling_spear"], general: ["heavenly_execution", "soul_burning_strike", "sky_falling_spear"],
  abyss: ["void_walk", "collapsing_star", "heaven_devouring"], heaven: ["radiant_judgement", "frozen_instant", "method:eternal_ember"],
  immortal: ["primordial_cleave"], emperor: ["first_dawn"],
};

export const CREATURE = {};
for (const e of ENEMIES) CREATURE[`poti:${e.id}`] = { ...e, type: "enemy" };
for (const b of BEASTS) CREATURE[`poti:${b.id}`] = { ...b, type: "beast" };
for (const b of BOSSES) CREATURE[`poti:${b.id}`] = { ...b, type: "boss" };
export const BEAST = Object.fromEntries(BEASTS.map((b) => [b.id, b]));
export const BOSS = Object.fromEntries(BOSSES.map((b) => [b.id, b]));
