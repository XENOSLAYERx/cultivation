// Destiny: spiritual roots, constitutions, bloodlines and attributes.
// Rare roots start stronger but carry heavier tribulations; common roots own perks that rare roots can never copy.

export const ELEMENTS = {
  fire: { name: "Fire", color: "§c", rgb: [1.0, 0.42, 0.12] },
  water: { name: "Water", color: "§9", rgb: [0.25, 0.55, 1.0] },
  earth: { name: "Earth", color: "§6", rgb: [0.80, 0.60, 0.28] },
  wood: { name: "Wood", color: "§2", rgb: [0.35, 0.85, 0.35] },
  metal: { name: "Metal", color: "§f", rgb: [0.88, 0.90, 0.95] },
  lightning: { name: "Lightning", color: "§e", rgb: [0.70, 0.75, 1.0] },
  wind: { name: "Wind", color: "§a", rgb: [0.70, 1.0, 0.85] },
  ice: { name: "Ice", color: "§b", rgb: [0.62, 0.92, 1.0] },
  dark: { name: "Darkness", color: "§8", rgb: [0.38, 0.12, 0.50] },
  light: { name: "Light", color: "§g", rgb: [1.0, 0.95, 0.65] },
  space: { name: "Space", color: "§5", rgb: [0.55, 0.30, 1.0] },
  time: { name: "Time", color: "§3", rgb: [0.30, 0.90, 0.85] },
  yin: { name: "Yin", color: "§1", rgb: [0.35, 0.40, 0.90] },
  yang: { name: "Yang", color: "§6", rgb: [1.0, 0.75, 0.25] },
  chaos: { name: "Chaos", color: "§d", rgb: [0.85, 0.45, 0.85] },
  sword: { name: "Sword", color: "§f", rgb: [0.75, 0.92, 1.0] },
  none: { name: "Neutral", color: "§7", rgb: [0.85, 0.95, 1.0] },
};

/** Five-phase generating cycle, used by the Five Phases Root and by one inheritance puzzle. */
export const PHASE_CYCLE = ["wood", "fire", "earth", "metal", "water"];

/** a -> elements that a overcomes (20% extra damage). */
export const OVERCOMES = {
  fire: ["metal", "ice", "wood"], water: ["fire", "yang"], earth: ["water", "lightning"], wood: ["earth"], metal: ["wood", "wind"],
  lightning: ["water", "metal", "dark"], wind: ["earth"], ice: ["wind", "water"], dark: ["light", "time"], light: ["dark", "yin"],
  space: ["earth", "metal"], time: ["space"], yin: ["yang", "fire"], yang: ["yin", "ice", "dark"], chaos: [], sword: [], none: [],
};

export const GRADES = {
  common: { name: "Common", color: "§7" }, uncommon: { name: "Refined", color: "§a" }, rare: { name: "Rare", color: "§9" },
  epic: { name: "Profound", color: "§5" }, legendary: { name: "Heaven-Defying", color: "§6" }, mythic: { name: "Primordial", color: "§c" },
};

/**
 * weight  : roll weight. speed: cultivation speed. trib: tribulation severity multiplier.
 * affinity: bonus damage for matching elements. perk ids are implemented in core/stats.js and systems/combat.js.
 */
export const ROOTS = [
  // --- Common: 5 single roots. Modest speed, light tribulations, strong specialised perks.
  { id: "fire", name: "Ember Root", el: ["fire"], grade: "common", weight: 100, speed: 1.0, trib: 0.8, affinity: 0.18, perk: "ember",
    perkText: "Burning foes take 12% more damage from you and fire spreads on kill." },
  { id: "water", name: "Clear Spring Root", el: ["water"], grade: "common", weight: 100, speed: 1.0, trib: 0.8, affinity: 0.18, perk: "spring",
    perkText: "Techniques cost 15% less Qi and Qi returns 25% faster." },
  { id: "earth", name: "Steadfast Earth Root", el: ["earth"], grade: "common", weight: 100, speed: 1.0, trib: 0.8, affinity: 0.18, perk: "steadfast",
    perkText: "Take 12% less damage. Spiritual injuries are halved." },
  { id: "wood", name: "Verdant Root", el: ["wood"], grade: "common", weight: 100, speed: 1.0, trib: 0.8, affinity: 0.18, perk: "verdant",
    perkText: "Slowly mend wounds in combat. Alchemy yields and herb harvests improve." },
  { id: "metal", name: "Whetstone Root", el: ["metal"], grade: "common", weight: 100, speed: 1.0, trib: 0.8, affinity: 0.18, perk: "whetstone",
    perkText: "Weapon strikes gain 10% critical chance. Sword mastery grows 25% faster." },
  // --- Common: mixed roots. The true late bloomers.
  { id: "wood_fire", name: "Kindled Grove Root", el: ["wood", "fire"], grade: "common", weight: 60, speed: 0.95, trib: 0.75, affinity: 0.14, perk: "kindled",
    perkText: "Healing effects also empower your next technique by 25%." },
  { id: "metal_water", name: "Tempered Spring Root", el: ["metal", "water"], grade: "common", weight: 60, speed: 0.95, trib: 0.75, affinity: 0.14, perk: "tempered",
    perkText: "Every third weapon strike refunds Qi." },
  { id: "earth_metal", name: "Ore Vein Root", el: ["earth", "metal"], grade: "common", weight: 60, speed: 0.95, trib: 0.75, affinity: 0.14, perk: "orevein",
    perkText: "Shields and defensive techniques are 25% stronger." },
  { id: "five_phase", name: "Five Phases Root", el: ["wood", "fire", "earth", "metal", "water"], grade: "common", weight: 45, speed: 0.85, trib: 0.65, affinity: 0.10, perk: "phases",
    perkText: "Casting a different element each time builds Phase Harmony: up to 40% more damage at five stacks." },
  // --- Uncommon
  { id: "wind", name: "Drifting Gale Root", el: ["wind"], grade: "uncommon", weight: 42, speed: 1.1, trib: 0.95, affinity: 0.20, perk: "gale",
    perkText: "Move faster. Movement techniques recover 25% sooner." },
  { id: "lightning", name: "Storm Root", el: ["lightning"], grade: "uncommon", weight: 38, speed: 1.12, trib: 1.0, affinity: 0.20, perk: "storm",
    perkText: "Critical hits arc lightning to a second foe." },
  { id: "ice", name: "Rime Root", el: ["ice"], grade: "uncommon", weight: 40, speed: 1.1, trib: 0.95, affinity: 0.20, perk: "rime",
    perkText: "Ice techniques slow longer; slowed foes take 10% more damage." },
  { id: "yin", name: "Moonlit Yin Root", el: ["yin"], grade: "uncommon", weight: 30, speed: 1.12, trib: 1.0, affinity: 0.20, perk: "moonlit",
    perkText: "Cultivate 35% faster at night. Soul techniques gain 10% power." },
  { id: "yang", name: "Morning Yang Root", el: ["yang"], grade: "uncommon", weight: 30, speed: 1.12, trib: 1.0, affinity: 0.20, perk: "morning",
    perkText: "Cultivate 35% faster by day. Body techniques gain 10% power." },
  // --- Rare
  { id: "light", name: "Radiant Root", el: ["light"], grade: "rare", weight: 14, speed: 1.22, trib: 1.1, affinity: 0.22, perk: "radiant",
    perkText: "Healing is 20% stronger. Heart demons hold less sway." },
  { id: "dark", name: "Nightfall Root", el: ["dark"], grade: "rare", weight: 14, speed: 1.22, trib: 1.15, affinity: 0.22, perk: "nightfall",
    perkText: "Kills restore Qi. Forbidden arts exact half their price." },
  { id: "pure_yang", name: "Pure Yang Root", el: ["yang", "fire"], grade: "rare", weight: 9, speed: 1.28, trib: 1.2, affinity: 0.24, perk: "pureyang",
    perkText: "Your blood scorches attackers who strike you in melee." },
  { id: "nine_yin", name: "Nine Yin Root", el: ["yin", "ice"], grade: "rare", weight: 9, speed: 1.28, trib: 1.2, affinity: 0.24, perk: "nineyin",
    perkText: "Damaging techniques sap strength from their victims." },
  { id: "heavenly_lightning", name: "Heavenly Lightning Root", el: ["lightning", "light"], grade: "epic", weight: 5, speed: 1.35, trib: 1.3, affinity: 0.26, perk: "heavenbolt",
    perkText: "Lightning tribulations feed you: survived bolts restore Qi." },
  // --- Epic and beyond
  { id: "void_spirit", name: "Void Spirit Root", el: ["space"], grade: "epic", weight: 4, speed: 1.38, trib: 1.35, affinity: 0.26, perk: "voidstep",
    perkText: "8% chance to slip out of reality and ignore a blow." },
  { id: "river_time", name: "River of Time Root", el: ["time"], grade: "legendary", weight: 2, speed: 1.42, trib: 1.45, affinity: 0.28, perk: "timeriver",
    perkText: "All techniques recover 15% sooner." },
  { id: "primordial_sword", name: "Primordial Sword Root", el: ["sword", "metal"], grade: "legendary", weight: 2, speed: 1.42, trib: 1.45, affinity: 0.28, perk: "swordborn",
    perkText: "Sword intent grows twice as fast, though pills are 15% less effective." },
  { id: "chaos_origin", name: "Chaos Origin Root", el: ["chaos"], grade: "mythic", weight: 1, speed: 1.5, trib: 1.6, affinity: 0.16, perk: "origin",
    perkText: "Every element answers you faintly, but no element ever answers you fully." },
];

export const CONSTITUTIONS = [
  { id: "ordinary", name: "Ordinary Frame", weight: 100, text: "An honest body. Body tempering costs 20% less.", mods: { temperCost: 0.8 } },
  { id: "iron_bone", name: "Iron Bone Frame", weight: 40, text: "+10% defence.", mods: { def: 0.10 } },
  { id: "jade_meridian", name: "Jade Meridian Frame", weight: 36, text: "+15% Qi capacity.", mods: { qiMax: 0.15 } },
  { id: "evergreen", name: "Evergreen Frame", weight: 32, text: "Injuries fade twice as fast.", mods: { injuryHeal: 1.0 } },
  { id: "thunder_marrow", name: "Thunder Marrow Frame", weight: 18, text: "Tribulations strike 15% softer.", mods: { trib: -0.15 } },
  { id: "sunforged", name: "Sunforged Frame", weight: 14, text: "+10% body technique damage and fire immunity while channelling Qi.", mods: { bodyDmg: 0.10 } },
  { id: "hollow_vessel", name: "Hollow Vessel Frame", weight: 10, text: "+30% Qi capacity, -8% defence.", mods: { qiMax: 0.30, def: -0.08 } },
  { id: "sword_bone", name: "Sword Bone Frame", weight: 8, text: "+12% sword damage.", mods: { swordDmg: 0.12 } },
  { id: "star_vein", name: "Star Vein Frame", weight: 5, text: "+12% cultivation speed.", mods: { cult: 0.12 } },
  { id: "undying", name: "Undying Frame", weight: 2, text: "Once every ten minutes, survive a killing blow.", mods: { undying: 1 } },
];

/** Bloodlines sleep until awakened with Bloodline Fragments; potential decides which one answers. */
export const BLOODLINES = [
  { id: "none", name: "Dormant", weight: 0, text: "No ancestral power stirs yet.", mods: {} },
  { id: "human_sage", name: "Mortal Sage", weight: 50, text: "+10% insight from all sources.", mods: { insight: 0.10 } },
  { id: "black_tortoise", name: "Black Tortoise", weight: 24, text: "+12% defence, +4 hearts of vitality.", mods: { def: 0.12, hp: 8 } },
  { id: "white_tiger", name: "White Tiger", weight: 24, text: "+12% weapon and body damage.", mods: { meleeDmg: 0.12, bodyDmg: 0.12 } },
  { id: "vermilion_bird", name: "Vermilion Bird", weight: 18, text: "+15% fire and yang damage; techniques ignite.", mods: { fireDmg: 0.15 } },
  { id: "azure_dragon", name: "Azure Dragon", weight: 14, text: "+10% to all damage, +10% Qi capacity.", mods: { allDmg: 0.10, qiMax: 0.10 } },
  { id: "qilin", name: "Golden Qilin", weight: 8, text: "+25 luck, beasts trust you more easily.", mods: { luck: 25, tame: 0.2 } },
  { id: "fallen_immortal", name: "Fallen Immortal", weight: 4, text: "+15% cultivation speed, +8% to all damage.", mods: { cult: 0.15, allDmg: 0.08 } },
];

export const ATTRIBUTES = {
  constitution: { name: "Constitution", text: "Vitality, defence and body tempering speed." },
  soul: { name: "Soul Potential", text: "Qi capacity, soul techniques and resistance to heart demons." },
  comprehension: { name: "Comprehension", text: "Technique mastery and insight gained." },
  luck: { name: "Luck", text: "Rare finds, critical fortune and sudden enlightenment." },
  bloodline: { name: "Bloodline Potential", text: "Which ancestor answers when your blood awakens." },
  talent: { name: "Cultivation Talent", text: "Speed of Qi absorption." },
};

export function attributeGrade(v) {
  if (v >= 95) return "§6Heaven-Defying"; if (v >= 85) return "§5Exceptional"; if (v >= 70) return "§9Gifted";
  if (v >= 50) return "§aGood"; if (v >= 30) return "§fOrdinary"; return "§7Humble";
}

export const rootById = (id) => ROOTS.find((r) => r.id === id);
export const constitutionById = (id) => CONSTITUTIONS.find((r) => r.id === id) ?? CONSTITUTIONS[0];
export const bloodlineById = (id) => BLOODLINES.find((r) => r.id === id) ?? BLOODLINES[0];
