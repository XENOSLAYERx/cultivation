// Every custom item. Generators turn this table into item JSON, icons and language entries;
// the runtime reads the same table for behaviour, so the two can never drift apart.
// icon: [shape, palette, option]

export const RARITY = {
  1: { name: "Common", color: "§7" }, 2: { name: "Refined", color: "§a" }, 3: { name: "Rare", color: "§b" },
  4: { name: "Profound", color: "§5" }, 5: { name: "Heavenly", color: "§6" }, 6: { name: "Immortal", color: "§e" },
};

const items = [];
const add = (id, name, kind, rarity, icon, lore, extra = {}) => { items.push({ id, name, kind, rarity, icon, lore, stack: 64, ...extra }); };

// ---- Tools of the path
add("codex", "Cultivator's Codex", "tool", 2, ["book", "jade"], "Your whole journey in one book. Use to open.", { stack: 1, glint: false });
add("dao_seal", "Dao Seal", "tool", 2, ["seal", "azure"], "Use: cast the chosen technique. Sneak + use: next technique.", { stack: 1 });
["one", "two", "three", "four", "five", "six"].forEach((n, i) =>
  add(`slip_${i + 1}`, `Technique Slip ${["I", "II", "III", "IV", "V", "VI"][i]}`, "slip", 1, ["slip", "jade", i + 1], `Use: cast the technique in slot ${i + 1}.`, { stack: 1, slot: i }));

// ---- Currency and cores
add("spirit_stone", "Low Spirit Stone", "currency", 1, ["crystal", "azure"], "Condensed Qi. The coin of the cultivation world. Use to absorb.", { value: 1, qi: 6 });
add("spirit_stone_mid", "Middle Spirit Stone", "currency", 2, ["crystal", "jade"], "Worth ten low stones.", { value: 10, qi: 14 });
add("spirit_stone_high", "High Spirit Stone", "currency", 3, ["crystal", "violet"], "Worth a hundred low stones.", { value: 100, qi: 30 });
add("spirit_stone_supreme", "Supreme Spirit Stone", "currency", 5, ["crystal", "gold"], "Worth a thousand low stones. Sects go to war over less.", { value: 1000, qi: 60 });
add("beast_core_minor", "Minor Beast Core", "core", 1, ["orb", "amber"], "A thumb-sized knot of wild Qi.", { cp: 20 });
add("beast_core_fine", "Fine Beast Core", "core", 2, ["orb", "jade"], "It hums when storms approach.", { cp: 55 });
add("beast_core_grand", "Grand Beast Core", "core", 3, ["orb", "violet"], "A beast's whole life, folded small.", { cp: 140 });
add("beast_core_sovereign", "Sovereign Beast Core", "core", 5, ["orb", "crimson"], "Lesser beasts will not approach it.", { cp: 380 });

// ---- Materials
const M = [
  ["spirit_iron", "Spirit Iron Ingot", 1, ["ingot", "steel"], "Iron that has listened to a spirit vein for a century."],
  ["star_metal", "Star Metal Ingot", 4, ["ingot", "violet"], "It fell burning, and never entirely cooled."],
  ["immortal_jade", "Immortal Jade", 5, ["gem", "jade"], "Flawless. Your reflection in it looks wiser than you are."],
  ["azure_jade", "Azure Jade", 2, ["gem", "azure"], "Mined where clouds rub against stone."],
  ["crimson_crystal", "Crimson Crystal", 3, ["gem", "crimson"], "Desert heat, turned solid."],
  ["frost_essence", "Frost Essence", 3, ["droplet", "ice"], "Do not breathe on it. It breathes back."],
  ["war_spirit_shard", "War-Spirit Shard", 4, ["shard", "steel"], "Somebody's last order, still being given."],
  ["void_crystal", "Void Crystal", 4, ["crystal", "void"], "Heavier in the dark."],
  ["heaven_dew", "Heavenly Dew", 5, ["droplet", "gold"], "Gathered from the undersides of clouds."],
  ["immortal_essence", "Immortal Essence", 6, ["orb", "gold"], "What remains when everything mortal has been washed away."],
  ["emperor_seal_fragment", "Emperor Seal Fragment", 6, ["shard", "gold"], "One corner of an authority that once weighed on all heavens."],
  ["spirit_silk", "Spirit Silk", 2, ["cloth", "azure"], "Spun by moths that feed on starlight."],
  ["wolf_fang", "Cloud Wolf Fang", 1, ["fang", "bone"], "Still cold from the high wind."],
  ["flame_antler", "Flamehorn Antler", 2, ["antler", "ember"], "Warm to the touch, winter and summer."],
  ["serpent_scale", "Thunder Serpent Scale", 3, ["scale", "azure"], "It bites when stroked the wrong way."],
  ["golden_feather", "Golden Feather", 3, ["feather", "gold"], "It never quite settles on the ground."],
  ["fox_fur", "Moonfox Fur", 2, ["cloth", "ice"], "Soft as a promise and about as reliable."],
  ["scorpion_stinger", "Crimson Stinger", 3, ["fang", "crimson"], "The venom outlives the scorpion."],
  ["ape_heart", "Ironback Heartstone", 4, ["gem", "ember"], "It still beats, once a day."],
  ["tortoise_plate", "Jade Tortoise Plate", 3, ["scale", "jade"], "Older than the nearest three kingdoms."],
  ["dragon_scale", "Earth Dragon Scale", 5, ["scale", "amber"], "A mountain's memory of being alive."],
  ["demon_ash", "Demon Ash", 2, ["dust", "void"], "All that ambition leaves behind."],
  ["bandit_token", "Iron Saber Token", 1, ["token", "steel"], "Carried by those who take from travellers."],
  ["blank_talisman", "Blank Talisman", 1, ["talisman", "bone"], "Yellow paper waiting for an intention."],
  ["jade_key", "Jade Key Fragment", 4, ["key", "jade"], "Part of a door that is not here."],
  ["memory_shard", "Memory Shard", 4, ["shard", "ice"], "Hold it to your ear. Somebody is still laughing."],
  ["sect_founding_token", "Sect Founding Token", 5, ["token", "gold"], "Permission from the heavens to gather disciples beneath your name."],
];
for (const [id, name, r, icon, lore] of /** @type {any[]} */ (M)) add(id, name, "material", r, icon, lore);

// ---- Rare treasures of destiny
add("bloodline_fragment", "Bloodline Fragment", "destiny", 5, ["droplet", "crimson"], "Three drops wake an ancestor. More drops let the ancestor speak louder.", { stack: 16 });
add("root_dew", "Root-Washing Dew", "destiny", 5, ["droplet", "jade"], "Purifies the spiritual root you were born with. It never replaces it.", { stack: 16 });
add("marrow_lotus", "Marrow-Cleansing Lotus", "destiny", 5, ["flower", "bone"], "Reveals a hidden constitution, or deepens the one you know.", { stack: 16 });
add("enlightenment_leaf", "Leaf of Sudden Enlightenment", "destiny", 5, ["leaf", "gold"], "Raises comprehension. The tree it fell from does not exist yet.", { stack: 16 });

// ---- Technique manuals (the technique is stored on the item itself)
for (const [g, name, r, pal] of [["mortal", "Mortal", 1, "bone"], ["profound", "Profound", 2, "jade"], ["earth", "Earth", 3, "amber"], ["heaven", "Heaven", 3, "azure"],
  ["saint", "Saint", 4, "violet"], ["emperor", "Emperor", 5, "gold"], ["immortal", "Immortal", 6, "ice"], ["divine", "Divine", 6, "crimson"]])
  add(`manual_${g}`, `${name} Grade Manual`, "manual", r, ["scroll", pal], "Use to study the art within.", { stack: 1, grade: g });

// ---- Herbs. tier drives identification difficulty; region is where it grows wild.
export const HERBS = [
  ["spirit_grass", "Spirit Grass", 1, "mortal", ["grass", "jade"], "wood", "The first herb every apprentice learns, and the last every master forgets to thank."],
  ["jade_ginseng", "Jade Ginseng", 1, "beast", ["root", "jade"], "earth", "Pull gently. It has been known to run."],
  ["cloud_mushroom", "Cloud Mushroom", 1, "azure", ["mushroom", "azure"], "wind", "Lighter than the basket you carry it in."],
  ["moonflower", "Moonflower", 2, "mortal", ["flower", "ice"], "yin", "Opens only for those awake at the wrong hour."],
  ["dragon_fern", "Dragon-Tongue Fern", 2, "beast", ["leaf", "crimson"], "wood", "It tastes the air for rain and for lies."],
  ["ember_blossom", "Ember Blossom", 2, "crimson", ["flower", "ember"], "fire", "Blooms where lightning struck glass."],
  ["frost_petal", "Frost Petal Lotus", 3, "frozen", ["flower", "azure"], "ice", "Each petal is one winter."],
  ["thunder_root", "Thunder Root", 3, "azure", ["root", "violet"], "lightning", "Grows downward from the sky, if you trace it far enough."],
  ["soul_flower", "Soulwail Flower", 3, "battlefield", ["flower", "void"], "dark", "It leans toward the living."],
  ["void_orchid", "Void Orchid", 4, "abyss", ["flower", "violet"], "space", "Blossoms on the side you are not looking at."],
  ["golden_lotus", "Golden Heaven Lotus", 4, "heaven", ["flower", "gold"], "light", "Its roots drink from clouds."],
  ["immortal_peony", "Immortal Peony", 5, "immortal", ["flower", "crimson"], "yang", "It has watched eleven dynasties and approved of none."],
].map((/** @type {any[]} */ [id, name, tier, region, icon, el, lore]) => ({ id, name, tier, region, icon, el, lore }));
for (const h of HERBS) add(h.id, h.name, "herb", Math.min(6, h.tier + (h.tier > 3 ? 1 : 0)), h.icon, h.lore, { herb: true });

// ---- Pills: four qualities each. effect ids are handled in systems/items.js.
export const PILL_QUALITY = [
  { key: "", name: "Mortal", color: "§7", mult: 1.0, chance: 0.0 },
  { key: "_fine", name: "Fine", color: "§a", mult: 1.35, chance: 0.06 },
  { key: "_superior", name: "Superior", color: "§b", mult: 1.75, chance: 0.12 },
  { key: "_perfect", name: "Perfect", color: "§6", mult: 2.3, chance: 0.20 },
];
export const PILLS = [
  { id: "qi_recovery_pill", name: "Qi Recovery Pill", pal: "azure", r: 1, effect: "qi", v: 40, lore: "Restores Qi at once." },
  { id: "healing_pill", name: "Verdant Healing Pill", pal: "jade", r: 1, effect: "heal", v: 8, lore: "Mends flesh and closes wounds." },
  { id: "qi_gathering_pill", name: "Qi Gathering Pill", pal: "ice", r: 1, effect: "cp", v: 28, lore: "Weeks of breathing, swallowed whole. Strongest in the early realms." },
  { id: "body_tempering_pill", name: "Body Tempering Pill", pal: "ember", r: 2, effect: "body", v: 30, lore: "It hurts exactly as much as it helps." },
  { id: "clear_heart_pill", name: "Clear Heart Pill", pal: "bone", r: 2, effect: "calm", v: 25, lore: "Quiets heart demons and lowers deviation." },
  { id: "meridian_mending_pill", name: "Meridian Mending Pill", pal: "jade", r: 2, effect: "mend", v: 30, lore: "Heals spiritual injuries." },
  { id: "battle_fury_pill", name: "Battle Fury Pill", pal: "crimson", r: 3, effect: "fury", v: 20, lore: "Three minutes of burning strength." },
  { id: "dao_insight_pill", name: "Dao Comprehension Pill", pal: "gold", r: 3, effect: "insight", v: 18, lore: "For one breath, everything is obvious." },
  { id: "beast_growth_pill", name: "Beast Growth Pill", pal: "amber", r: 2, effect: "beast", v: 60, lore: "Feed to your companion through the Codex." },
  { id: "foundation_pill", name: "Foundation Pill", pal: "azure", r: 2, effect: "break", v: 0, lore: "Required to lay a foundation." },
  { id: "golden_core_pill", name: "Golden Core Pill", pal: "gold", r: 3, effect: "break", v: 0, lore: "Required to condense a core." },
  { id: "nascent_soul_pill", name: "Nascent Soul Pill", pal: "violet", r: 3, effect: "break", v: 0, lore: "Required to birth a nascent soul." },
  { id: "soul_nourishment_pill", name: "Soul Nourishment Pill", pal: "void", r: 4, effect: "break", v: 0, lore: "Required to transform the soul." },
  { id: "void_piercing_pill", name: "Void Piercing Pill", pal: "violet", r: 4, effect: "break", v: 0, lore: "Required to refine the void." },
  { id: "dao_body_pill", name: "Dao Body Pill", pal: "ember", r: 4, effect: "break", v: 0, lore: "Required to fuse body and Dao." },
  { id: "mahayana_pill", name: "Great Vehicle Pill", pal: "jade", r: 5, effect: "break", v: 0, lore: "Required to enter Mahayana." },
  { id: "tribulation_resistance_pill", name: "Tribulation Resistance Pill", pal: "steel", r: 5, effect: "break", v: 0, lore: "Softens the judgement of heaven." },
  { id: "immortal_ascension_pill", name: "Immortal Ascension Pill", pal: "gold", r: 6, effect: "break", v: 0, lore: "One pill. One gate. One chance to stop being mortal." },
];
for (const p of PILLS) PILL_QUALITY.forEach((q, qi) => add(p.id + q.key, qi ? `${q.name} ${p.name}` : p.name, "pill", p.r, ["pill", p.pal, qi], p.lore, { stack: 16, pill: p.id, q: qi }));

// ---- Weapons: atk is base damage at equal power; type decides which technique family it favours.
export const WEAPONS = [
  ["iron_spirit_sword", "Spirit Iron Sword", "sword", 1, 7, "none", ["sword", "steel"], "Plain, balanced, and entirely yours."],
  ["azure_cloud_sword", "Azure Cloud Sword", "sword", 2, 8.5, "wind", ["sword", "azure"], "Weighs less when you are telling the truth."],
  ["crimson_saber", "Crimson Dune Saber", "sword", 3, 9.5, "fire", ["saber", "crimson"], "Its edge glows at noon."],
  ["frostmoon_sword", "Frostmoon Sword", "sword", 3, 9.5, "ice", ["sword", "ice"], "Slows whatever it kisses."],
  ["thunder_judge", "Thunder Judge", "sword", 4, 11, "lightning", ["sword", "violet"], "Sentence first. Thunder afterwards."],
  ["night_twin", "Nightveil Twinblade", "sword", 4, 10.5, "dark", ["saber", "void"], "Throws two shadows."],
  ["void_edge", "Void Edge", "sword", 5, 12.5, "space", ["sword", "void"], "There is nothing where the blade should be."],
  ["dragon_king_sword", "Dragon King Greatsword", "sword", 5, 14, "earth", ["greatsword", "gold"], "Forged from one scale and one apology."],
  ["first_dawn_sword", "Sword of First Dawn", "sword", 6, 16, "light", ["greatsword", "bone"], "The night before it was drawn has never ended somewhere."],
  ["iron_spear", "Spirit Iron Spear", "spear", 1, 6.5, "none", ["spear", "steel"], "Keeps trouble at arm's length and a half."],
  ["river_spear", "River Dragon Spear", "spear", 3, 9, "water", ["spear", "azure"], "The tassel is always wet."],
  ["sky_spear", "Sky Pillar Spear", "spear", 5, 12.5, "yang", ["spear", "gold"], "Said to have held up a corner of heaven."],
  ["iron_gauntlet", "Iron Thread Gauntlet", "fist", 1, 6, "none", ["gauntlet", "steel"], "Every honest argument ends here."],
  ["tiger_gauntlet", "White Tiger Gauntlet", "fist", 3, 8.5, "metal", ["gauntlet", "bone"], "Growls when clenched."],
  ["titan_gauntlet", "Titan Vein Gauntlet", "fist", 5, 12, "earth", ["gauntlet", "ember"], "Too heavy for its size. Everything is, afterwards."],
  ["verdant_staff", "Verdant Heart Staff", "staff", 2, 5.5, "wood", ["staff", "jade"], "It still flowers in spring. +12% elemental and soul power."],
  ["moon_fan", "Moon Mirror Fan", "staff", 4, 8, "yin", ["fan", "ice"], "One side shows the moon, the other what it saw. +18% elemental and soul power."],
  ["star_staff", "Staff of Returning Stars", "staff", 5, 10, "space", ["staff", "violet"], "Points at a star that burned out before men had names. +24% elemental and soul power."],
].map(([id, name, type, r, atk, el, icon, lore]) => ({ id, name, type, r, atk, el, icon, lore, focus: type === "staff" ? { 2: 0.12, 4: 0.18, 5: 0.24 }[r] : 0 }));
for (const w of WEAPONS) add(w.id, w.name, "weapon", w.r, w.icon, w.lore, { stack: 1, weapon: w.type });

// ---- Robes: five sets. def is fraction of damage removed per piece; set bonuses in core/stats.js.
export const ARMOR_SETS = [
  { id: "wayfarer", name: "Wayfarer's", r: 1, def: 0.02, pal: "bone", set: { qiRegen: 0.10 }, setText: "+10% Qi recovery" },
  { id: "cloudsilk", name: "Cloudsilk", r: 2, def: 0.032, pal: "azure", set: { qiMax: 0.12, speed: 1 }, setText: "+12% Qi capacity, lighter steps" },
  { id: "flameguard", name: "Flameguard", r: 3, def: 0.045, pal: "crimson", set: { bodyDmg: 0.10, fireproof: 1 }, setText: "+10% body damage, fire cannot bite" },
  { id: "starwoven", name: "Starwoven", r: 4, def: 0.055, pal: "void", set: { techDmg: 0.10, crit: 0.05 }, setText: "+10% technique damage, +5% critical chance" },
  { id: "immortal", name: "Immortal", r: 6, def: 0.068, pal: "gold", set: { allDmg: 0.10, def: 0.06, cult: 0.10 }, setText: "+10% damage, +6% defence, +10% cultivation" },
];
export const ARMOR_PIECES = [["crown", "Crown", "head"], ["robe", "Robe", "chest"], ["sash", "Trousers", "legs"], ["boots", "Boots", "feet"]];
for (const s of ARMOR_SETS) for (const [p, pn, slot] of ARMOR_PIECES)
  add(`${s.id}_${p}`, `${s.name} ${pn}`, "armor", s.r, [p, s.pal], `Full set: ${s.setText}.`, { stack: 1, set: s.id, slot });

// ---- Artifacts: equipped from the Codex.
export const ARTIFACTS = [
  { id: "soul_bell", name: "Soul-Calming Bell", r: 3, icon: ["bell", "gold"], mods: { calm: 0.4 }, text: "Deviation builds 40% slower.", lore: "Rings only for the restless." },
  { id: "jade_gourd", name: "Bottomless Jade Gourd", r: 3, icon: ["gourd", "jade"], mods: { qiMax: 0.15, qiRegen: 0.15 }, text: "+15% Qi capacity and recovery.", lore: "Never full, never empty." },
  { id: "thunder_drum", name: "Kui Hide Thunder Drum", r: 4, icon: ["drum", "ember"], mods: { crit: 0.08 }, text: "+8% critical chance.", lore: "Beat it once and the sky checks its schedule." },
  { id: "truth_mirror", name: "Mirror of Plain Truth", r: 4, icon: ["mirror", "steel"], mods: { luck: 20, insight: 0.15 }, text: "+20 luck, +15% insight.", lore: "It has no opinion of you. That is the frightening part." },
  { id: "sand_hourglass", name: "Hourglass of Slow Sand", r: 5, icon: ["hourglass", "amber"], mods: { cdr: 0.12 }, text: "Techniques recover 12% faster.", lore: "The sand falls when it feels like it." },
  { id: "phoenix_plume", name: "Vermilion Plume", r: 5, icon: ["feather", "crimson"], mods: { undying: 1, fireDmg: 0.08 }, text: "Cheat death once every ten minutes. +8% fire damage.", lore: "Warm. Impatient." },
  { id: "tortoise_seal", name: "Black Tortoise Seal", r: 4, icon: ["seal", "steel"], mods: { def: 0.10 }, text: "+10% defence.", lore: "Stamp it on nothing you ever want moved." },
  { id: "blood_pearl", name: "Crimson Tide Pearl", r: 4, icon: ["orb", "crimson"], mods: { lifesteal: 0.05 }, text: "Heal for 5% of damage dealt.", lore: "It was white when it was found." },
  { id: "star_compass", name: "Wandering Star Compass", r: 3, icon: ["compass", "azure"], mods: { luck: 10, speed: 1, sense: 1 }, text: "+10 luck, swifter travel, hidden places shimmer from afar.", lore: "Points to where you are needed, which is seldom where you were going." },
  { id: "beast_flute", name: "Bone Flute of Ten Beasts", r: 4, icon: ["flute", "bone"], mods: { beastDmg: 0.25, tame: 0.15 }, text: "Companions deal 25% more damage; contracts succeed more often.", lore: "Nine notes are audible." },
  { id: "void_ring", name: "Ring of the Empty Palace", r: 5, icon: ["ring", "void"], mods: { techDmg: 0.10, qiMax: 0.08 }, text: "+10% technique damage, +8% Qi capacity.", lore: "An entire palace once stood inside. Mind the echo." },
  { id: "sword_case", name: "Coffin of a Hundred Swords", r: 5, icon: ["case", "steel"], mods: { swordDmg: 0.12, intent: 0.3 }, text: "+12% sword damage, sword intent grows 30% faster.", lore: "Ninety-nine are at rest." },
  { id: "cauldron_seal", name: "Nine Dragon Cauldron Seal", r: 4, icon: ["cauldron", "gold"], mods: { alchemy: 0.2 }, text: "Alchemy precision improves by 20%.", lore: "The dragons are arguing about seasoning." },
  { id: "hollow_crown", name: "Hollow Crown", r: 6, icon: ["crown", "gold"], mods: { allDmg: 0.12, cult: 0.12, luck: -10 }, text: "+12% damage and cultivation speed, -10 luck.", lore: "It fits everyone. It has always fit everyone." },
];
for (const a of ARTIFACTS) add(a.id, a.name, "artifact", a.r, a.icon, a.lore, { stack: 1 });

// ---- Talismans
export const TALISMANS = [
  { id: "fire_talisman", name: "Blazing Talisman", r: 1, pal: "ember", lore: "Throws a burst of flame ahead of you. Works for mortals too." },
  { id: "thunder_talisman", name: "Thunder Talisman", r: 3, pal: "violet", lore: "Calls a bolt upon the foe you behold." },
  { id: "shield_talisman", name: "Aegis Talisman", r: 2, pal: "azure", lore: "Wraps you in a brief shield." },
  { id: "escape_talisman", name: "Ten-Li Escape Talisman", r: 2, pal: "jade", lore: "Returns you to your sect, or to your bed, or to where the world began." },
  { id: "contract_talisman", name: "Beast Contract Talisman", r: 2, pal: "amber", lore: "Use on a weakened spirit beast to offer it a contract." },
  { id: "cleansing_talisman", name: "Cleansing Talisman", r: 2, pal: "ice", lore: "Burns away poison, weakness and a little deviation." },
];
for (const t of TALISMANS) add(t.id, t.name, "talisman", t.r, ["talisman", t.pal], t.lore, { stack: 16 });

export const ITEMS = items;
export const ITEM = Object.fromEntries(items.map((i) => [i.id, i]));
export const HERB = Object.fromEntries(HERBS.map((h) => [h.id, h]));
export const PILL = Object.fromEntries(PILLS.map((p) => [p.id, p]));
export const WEAPON = Object.fromEntries(WEAPONS.map((w) => [w.id, w]));
export const ARTIFACT = Object.fromEntries(ARTIFACTS.map((a) => [a.id, a]));
export const ARMOR_SET = Object.fromEntries(ARMOR_SETS.map((a) => [a.id, a]));
export const itemName = (id) => ITEM[id.replace("poti:", "")]?.name ?? id.replace(/^[a-z]+:/, "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

/** Pill recipes: herbs/materials, difficulty 1-10, needed alchemy rank. hidden ones must be discovered or taught. */
export const RECIPES = [
  { pill: "qi_recovery_pill", need: { spirit_grass: 2 }, diff: 1, rank: 0, yield: 3, known: true },
  { pill: "healing_pill", need: { spirit_grass: 1, jade_ginseng: 1 }, diff: 1, rank: 0, yield: 3, known: true },
  { pill: "qi_gathering_pill", need: { spirit_grass: 2, cloud_mushroom: 1 }, diff: 2, rank: 0, yield: 2, known: true },
  { pill: "foundation_pill", need: { spirit_grass: 3, jade_ginseng: 1, beast_core_minor: 1 }, diff: 3, rank: 0, yield: 1, known: true },
  { pill: "beast_growth_pill", need: { dragon_fern: 1, jade_ginseng: 1, beast_core_minor: 1 }, diff: 2, rank: 1, yield: 2 },
  { pill: "body_tempering_pill", need: { dragon_fern: 1, ember_blossom: 1 }, diff: 3, rank: 1, yield: 2 },
  { pill: "clear_heart_pill", need: { moonflower: 2, cloud_mushroom: 1 }, diff: 3, rank: 1, yield: 2 },
  { pill: "meridian_mending_pill", need: { jade_ginseng: 2, moonflower: 1 }, diff: 3, rank: 1, yield: 2 },
  { pill: "golden_core_pill", need: { ember_blossom: 1, dragon_fern: 1, moonflower: 1, beast_core_fine: 1 }, diff: 4, rank: 1, yield: 1 },
  { pill: "battle_fury_pill", need: { ember_blossom: 2, thunder_root: 1 }, diff: 5, rank: 2, yield: 2 },
  { pill: "dao_insight_pill", need: { moonflower: 1, thunder_root: 1, cloud_mushroom: 1 }, diff: 5, rank: 2, yield: 1 },
  { pill: "nascent_soul_pill", need: { moonflower: 2, thunder_root: 1, crimson_crystal: 1, beast_core_fine: 1 }, diff: 5, rank: 2, yield: 1 },
  { pill: "soul_nourishment_pill", need: { frost_petal: 2, moonflower: 1, frost_essence: 1, beast_core_grand: 1 }, diff: 6, rank: 2, yield: 1 },
  { pill: "void_piercing_pill", need: { soul_flower: 2, frost_petal: 1, war_spirit_shard: 1, beast_core_grand: 1 }, diff: 7, rank: 3, yield: 1 },
  { pill: "dao_body_pill", need: { void_orchid: 1, dragon_fern: 2, ape_heart: 1, void_crystal: 1 }, diff: 7, rank: 3, yield: 1 },
  { pill: "mahayana_pill", need: { void_orchid: 2, soul_flower: 1, void_crystal: 2, beast_core_grand: 1 }, diff: 8, rank: 3, yield: 1 },
  { pill: "tribulation_resistance_pill", need: { golden_lotus: 2, thunder_root: 2, heaven_dew: 1 }, diff: 8, rank: 4, yield: 1 },
  { pill: "immortal_ascension_pill", need: { golden_lotus: 3, void_orchid: 1, heaven_dew: 3, beast_core_sovereign: 1 }, diff: 9, rank: 4, yield: 1 },
];
export const RECIPE = Object.fromEntries(RECIPES.map((r) => [r.pill, r]));
export const ALCHEMY_RANKS = [
  { name: "Apprentice", xp: 0 }, { name: "Pill Attendant", xp: 60 }, { name: "Pill Adept", xp: 220 }, { name: "Pill Master", xp: 600 },
  { name: "Pill Grandmaster", xp: 1400 }, { name: "Pill Sovereign", xp: 3000 },
];

/** Forge recipes offered by blacksmiths and refining anvils. */
export const FORGE = [
  { out: "iron_spirit_sword", need: { spirit_iron: 3 }, realm: 0 }, { out: "iron_spear", need: { spirit_iron: 3 }, realm: 0 }, { out: "iron_gauntlet", need: { spirit_iron: 3 }, realm: 0 },
  { out: "verdant_staff", need: { azure_jade: 3, jade_ginseng: 2 }, realm: 1 },
  { out: "azure_cloud_sword", need: { spirit_iron: 4, azure_jade: 3, wolf_fang: 2 }, realm: 1 },
  { out: "crimson_saber", need: { spirit_iron: 6, crimson_crystal: 4, scorpion_stinger: 1 }, realm: 3 },
  { out: "tiger_gauntlet", need: { spirit_iron: 6, crimson_crystal: 2, wolf_fang: 6 }, realm: 3 },
  { out: "river_spear", need: { spirit_iron: 6, azure_jade: 4, serpent_scale: 2 }, realm: 3 },
  { out: "frostmoon_sword", need: { spirit_iron: 6, frost_essence: 4, fox_fur: 2 }, realm: 4 },
  { out: "moon_fan", need: { frost_essence: 4, fox_fur: 3, golden_feather: 2 }, realm: 4 },
  { out: "thunder_judge", need: { star_metal: 3, serpent_scale: 4, war_spirit_shard: 2 }, realm: 5 },
  { out: "night_twin", need: { star_metal: 3, demon_ash: 8, war_spirit_shard: 2 }, realm: 5 },
  { out: "void_edge", need: { star_metal: 5, void_crystal: 6 }, realm: 6 },
  { out: "sky_spear", need: { star_metal: 5, heaven_dew: 2, golden_feather: 6 }, realm: 8 },
  { out: "titan_gauntlet", need: { star_metal: 5, ape_heart: 1, dragon_scale: 2 }, realm: 7 },
  { out: "star_staff", need: { star_metal: 4, void_crystal: 4, heaven_dew: 2 }, realm: 8 },
  { out: "dragon_king_sword", need: { star_metal: 8, dragon_scale: 4, immortal_jade: 1 }, realm: 8 },
  { out: "first_dawn_sword", need: { immortal_jade: 6, immortal_essence: 8, emperor_seal_fragment: 1 }, realm: 11 },
  ...["crown", "robe", "sash", "boots"].flatMap((p, i) => [
    { out: `cloudsilk_${p}`, need: { spirit_silk: [2, 4, 3, 2][i], azure_jade: 1 }, realm: 1 },
    { out: `flameguard_${p}`, need: { spirit_silk: [2, 4, 3, 2][i], crimson_crystal: 2, flame_antler: 1 }, realm: 3 },
    { out: `starwoven_${p}`, need: { spirit_silk: [3, 5, 4, 3][i], void_crystal: 2, star_metal: 1 }, realm: 6 },
    { out: `immortal_${p}`, need: { spirit_silk: [4, 8, 6, 4][i], immortal_essence: 2, immortal_jade: 1 }, realm: 10 },
  ]),
];
