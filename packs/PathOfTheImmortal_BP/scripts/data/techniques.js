// The technique library. Behaviour lives in systems/techniques.js under the same id.
// cost : % of the caster's realm Qi capacity. cd: seconds. dmg: base damage (before the power ratio).
// realm: minimum realm to learn. src: where it can be found (drives shops, drops, inheritances and the codex).

export const TGRADES = {
  mortal: { name: "Mortal", color: "§7", rank: 0, insight: 0 },
  profound: { name: "Profound", color: "§a", rank: 1, insight: 12 },
  earth: { name: "Earth", color: "§b", rank: 2, insight: 30 },
  heaven: { name: "Heaven", color: "§9", rank: 3, insight: 60 },
  saint: { name: "Saint", color: "§5", rank: 4, insight: 110 },
  emperor: { name: "Emperor", color: "§6", rank: 5, insight: 180 },
  immortal: { name: "Immortal", color: "§e", rank: 6, insight: 260 },
  divine: { name: "Divine", color: "§c", rank: 7, insight: 400 },
};
export const CATEGORIES = {
  sword: "Sword", fist: "Fist", palm: "Palm", spear: "Spear", movement: "Movement", body: "Body", soul: "Soul",
  elemental: "Elemental", defensive: "Defensive", forbidden: "Forbidden",
};
/** Mastery ranks: uses needed (weighted by comprehension), damage and cost effects. */
export const MASTERY = [
  { name: "Initiate", xp: 0, dmg: 1.0, cost: 1.0 },
  { name: "Adept", xp: 40, dmg: 1.12, cost: 0.95 },
  { name: "Major Success", xp: 140, dmg: 1.25, cost: 0.9 },
  { name: "Perfection", xp: 360, dmg: 1.4, cost: 0.84 },
  { name: "Transcendent", xp: 800, dmg: 1.6, cost: 0.76 },
];

const T = (id, name, cat, grade, el, realm, cost, cd, dmg, src, desc, extra = {}) =>
  ({ id, name, cat, grade, el, realm, cost, cd, dmg, src, desc, ...extra });

export const TECHNIQUES = [
  // ---------------- Sword
  T("flowing_cloud_cuts", "Flowing Cloud Cuts", "sword", "mortal", "sword", 1, 7, 4, 5, "start",
    "Four quick arcs while drifting forward. Every arc that lands sharpens the next.", { sword: 1 }),
  T("azure_dragon_slash", "Azure Dragon Sword Art", "sword", "profound", "sword", 1, 11, 6, 17, "sect:azure:0",
    "Release a travelling crescent of sword energy that passes through every foe in its path.", { sword: 1 }),
  T("falling_star_thrust", "Falling Star Thrust", "sword", "earth", "metal", 2, 14, 8, 26, "sect:azure:1",
    "Become a streak of steel. Slaying a foe with the thrust readies it again at once.", { sword: 1 }),
  T("orbiting_blades", "Orbiting Sword Ward", "sword", "earth", "sword", 3, 18, 20, 5, "sect:azure:2",
    "Six swords of Qi circle you, cutting anything close and swatting arrows from the air.", { sword: 1 }),
  T("thousand_shadow", "Thousand Shadow Blades", "sword", "heaven", "dark", 4, 22, 14, 7, "inherit:sword_tomb",
    "Shadows of yourself strike one foe from every side. Shadows seek a new victim if the first one falls.", { sword: 1 }),
  T("seven_star_formation", "Seven Star Sword Formation", "sword", "heaven", "metal", 4, 25, 22, 12, "sect:azure:3",
    "Plant seven swords in the pattern of the Dipper, binding all within before the stars ignite.", { sword: 1 }),
  T("heavenly_execution", "Heavenly Execution", "sword", "heaven", "lightning", 5, 28, 20, 62, "boss:oathbreaker_general",
    "A judgement sword falls from the clouds. Foes below a fifth of their vitality are put to death.", { sword: 1 }),
  T("sword_domain", "Sword Domain", "sword", "saint", "sword", 5, 32, 40, 6, "sword:7",
    "Declare the ground yours. Inside, foes are slowed and cut, and your own blade bites 40% deeper.", { sword: 1 }),
  T("void_severance", "Void Severance", "sword", "saint", "space", 6, 30, 16, 40, "inherit:void_mirror",
    "Cut the space itself. The wound ignores all defence and keeps bleeding emptiness.", { sword: 1 }),
  T("ten_thousand_swords", "Ten Thousand Swords Return", "sword", "emperor", "sword", 8, 38, 32, 13, "inherit:sword_tomb2",
    "Call every sword that ever fell in battle. They answer for four long seconds.", { sword: 1 }),
  T("primordial_cleave", "Primordial Cleave", "sword", "immortal", "chaos", 10, 42, 26, 120, "drop:immortal",
    "Draw slowly, as the first sword was drawn. The earth ahead opens in a widening scar.", { sword: 1 }),
  // ---------------- Fist
  T("iron_fist_barrage", "Iron Fist Barrage", "fist", "mortal", "metal", 1, 7, 5, 4, "start",
    "Six punches in a breath; the last one sends the foe flying."),
  T("white_tiger_descends", "White Tiger Descends", "fist", "profound", "metal", 1, 12, 9, 20, "sect:crimson:0",
    "Leap high and crash down claws first, staggering everything around the landing."),
  T("dragon_elephant_fist", "Dragon-Elephant Fist", "fist", "earth", "earth", 3, 12, 5, 18, "sect:crimson:2",
    "A single honest blow. Each one landed within eight seconds adds a dragon and an elephant of strength, up to six."),
  T("star_shattering_fist", "Star-Shattering Fist", "fist", "heaven", "yang", 5, 24, 14, 55, "bounty:elite",
    "Launch one foe like a comet. If it strikes a wall, the wall wins twice."),
  // ---------------- Palm
  T("mountain_suppression", "Mountain Suppression Palm", "palm", "profound", "earth", 2, 15, 9, 24, "shop:wander",
    "A palm the size of a courtyard presses down, crushing and scattering all beneath."),
  T("cotton_cloud_palm", "Cotton Cloud Palm", "palm", "earth", "wind", 2, 13, 11, 28, "sect:verdant:1",
    "Yield for two heartbeats. The next blow against you is swallowed and returned doubled."),
  T("myriad_lotus_palm", "Myriad Lotus Palm", "palm", "earth", "wood", 3, 18, 14, 14, "sect:verdant:2",
    "Scatter five lotus seals. They burst beneath foes and mend allies who step upon them."),
  T("heaven_covering_hand", "Heaven-Covering Hand", "palm", "emperor", "earth", 8, 36, 28, 85, "sect:crimson:4",
    "A colossal hand gathers every foe before you into its grip, then closes."),
  // ---------------- Spear
  T("river_piercing_spear", "River-Piercing Spear", "spear", "profound", "water", 1, 10, 7, 19, "shop:wander",
    "One long thrust that pins the first foe in place and passes through the rest."),
  T("dragon_tail_sweep", "Sweeping Dragon Tail", "spear", "profound", "wind", 2, 12, 8, 15, "quest:bandits",
    "Spin low and wide. Foes are thrown upward and left helpless in the air."),
  T("hundred_birds", "Hundred Birds Pay Homage", "spear", "earth", "light", 3, 19, 13, 7, "bounty:hunter",
    "Eight birds of light wheel around you, then dive at whichever foes dare to stay."),
  T("sky_falling_spear", "Sky-Falling Spear", "spear", "heaven", "yang", 5, 26, 18, 58, "drop:battlefield",
    "Vanish into the sky, then return as the spear itself where your gaze rested."),
  // ---------------- Movement
  T("cloud_step", "Cloud-Treading Step", "movement", "mortal", "wind", 1, 5, 3, 0, "start",
    "Dash where you look. Clouds do not mind if there is ground below."),
  T("wind_riding", "Riding the Wind", "movement", "profound", "wind", 1, 12, 22, 0, "shop:wander",
    "For ten seconds the wind carries you: swift feet, high leaps and gentle landings."),
  T("lightning_step", "Heavenly Lightning Step", "movement", "earth", "lightning", 3, 13, 8, 14, "inherit:thunder_pagoda",
    "Three lightning bounds in one breath. Whatever stands in the path is struck."),
  T("moon_mirror_step", "Moon Mirror Step", "movement", "heaven", "yin", 4, 16, 12, 0, "sect:frost:2",
    "Trade places with the one you behold, then fade from sight for three seconds."),
  T("void_walk", "Void Walk", "movement", "saint", "space", 6, 18, 10, 30, "drop:abyss",
    "Step through the void to any place in sight. The hole you leave behind collapses."),
  // ---------------- Body
  T("iron_skin", "Iron Skin Mantra", "body", "mortal", "metal", 1, 9, 24, 0, "start",
    "Harden the skin for twelve seconds: 30% less damage taken."),
  T("immortal_body", "Immortal Body", "body", "heaven", "yang", 5, 26, 45, 0, "sect:crimson:3",
    "For ten seconds you cannot be moved, wounds close by themselves and blows lose half their force."),
  T("titan_vein_form", "Titan Vein Form", "body", "saint", "earth", 7, 34, 60, 16, "quest:titan",
    "Awaken the giant in your veins for fifteen seconds. Every stride shakes the ground."),
  // ---------------- Soul
  T("soul_lash", "Soul Lash", "soul", "profound", "yin", 2, 10, 5, 16, "sect:frost:1",
    "Whip the spirit rather than the flesh. Armour means nothing and the victim weakens."),
  T("soul_lantern", "Lantern of Returning Souls", "soul", "earth", "light", 3, 20, 30, 0, "sect:verdant:2",
    "Hang a lantern that mends every ally near it and quiets heart demons for twelve seconds."),
  T("severing_gaze", "Spirit-Severing Gaze", "soul", "earth", "yin", 4, 17, 16, 8, "drop:frost",
    "Mark a soul. When the mark breaks, 40% of all harm it suffered is suffered again."),
  T("soul_suppression", "Soul Suppression", "soul", "heaven", "dark", 5, 27, 26, 12, "sect:umbral:3",
    "Release the full pressure of your soul. Lesser wills falter, slow and forget to strike."),
  T("dream_butterfly", "Dream of the Butterfly", "soul", "saint", "time", 6, 30, 75, 0, "sect:frost:4",
    "For fifteen seconds, death is only a dream: a killing blow returns you to the moment of casting."),
  // ---------------- Elemental
  T("crimson_lotus_flame", "Crimson Lotus Flame", "elemental", "mortal", "fire", 1, 8, 5, 12, "start",
    "Toss a seed of flame that opens into a burning lotus on the ground."),
  T("thorn_prison", "Thorn Prison", "elemental", "profound", "wood", 1, 12, 11, 5, "sect:verdant:0",
    "Roots seize every foe around the target and feed upon them for five seconds."),
  T("umbral_chains", "Umbral Chains", "elemental", "profound", "dark", 2, 14, 12, 6, "sect:umbral:1",
    "Chain up to four foes to your shadow and drink their vitality until they break free."),
  T("rising_mountain_wall", "Rising Mountain Wall", "elemental", "profound", "earth", 2, 13, 14, 12, "quest:azure_ruins",
    "Stone bursts up under your foes and stands as a wall for six seconds. When it falls, it falls on them."),
  T("frozen_lotus", "Frozen Lotus Bloom", "elemental", "earth", "ice", 2, 17, 12, 20, "sect:frost:0",
    "Frost unfolds from your feet in three rings, each colder than the last."),
  T("returning_tide", "Returning Tide", "elemental", "earth", "water", 3, 16, 11, 14, "shop:wander",
    "Send out a great wave, then call it home. It strikes going and coming."),
  T("chain_verdict", "Chain Lightning Verdict", "elemental", "earth", "lightning", 3, 17, 9, 24, "inherit:thunder_pagoda",
    "One bolt, up to six sentences. Each leap strikes a different foe."),
  T("gale_spiral", "Gale Dragon Spiral", "elemental", "earth", "wind", 3, 18, 15, 6, "drop:azure",
    "Set loose a wandering whirlwind that swallows foes and carries them along."),
  T("yin_yang_millstone", "Yin-Yang Millstone", "elemental", "heaven", "yin", 5, 26, 20, 9, "quest:twin_springs",
    "Two orbs, one black and one white, grind foes between them and return what is taken as life."),
  T("radiant_judgement", "Radiant Judgement", "elemental", "heaven", "light", 5, 26, 18, 10, "drop:heaven",
    "Channel a beam of dawn for three seconds. The longer it rests upon a foe, the hotter it burns."),
  T("collapsing_star", "Collapsing Star", "elemental", "saint", "space", 6, 32, 24, 70, "drop:abyss",
    "Fold a star into a seed. It drags everything near it inward, and then it remembers its size."),
  T("nine_suns", "Nine Suns Incineration", "elemental", "emperor", "fire", 7, 38, 30, 16, "sect:crimson:4",
    "Nine suns rise around you one by one, fall one by one, and at last merge into a tenth."),
  T("frozen_instant", "Frozen Instant", "elemental", "emperor", "time", 9, 36, 45, 0, "drop:heaven",
    "Time forgets your enemies for four seconds. All harm done meanwhile arrives together."),
  // ---------------- Defensive
  T("golden_bell", "Golden Bell Shield", "defensive", "profound", "metal", 1, 13, 18, 0, "shop:wander",
    "A bell of golden Qi swallows harm until it cracks, ringing out against those who struck it."),
  T("water_mirror", "Water Mirror", "defensive", "earth", "water", 3, 15, 20, 0, "drop:frost",
    "For six seconds a still pond hangs before you. Arrows and bolts return to their senders."),
  T("tortoise_array", "Black Tortoise Array", "defensive", "heaven", "water", 4, 27, 40, 0, "sect:frost:3",
    "Draw a great shell upon the earth. All allies inside take half damage for ten seconds."),
  // ---------------- Forbidden
  T("boiling_blood", "Boiling Blood Art", "forbidden", "earth", "dark", 3, 6, 30, 0, "sect:umbral:2",
    "Burn a quarter of your vitality: 45% more damage and quicker strikes for twelve seconds. Deviation rises.", { deviation: 6 }),
  T("grave_banner", "Grave Banner", "forbidden", "heaven", "dark", 5, 28, 40, 8, "sect:umbral:4",
    "Plant a banner for the fallen. Three spectral soldiers rise to fight at your side. Deviation rises.", { deviation: 7 }),
  T("soul_burning_strike", "Soul-Burning Strike", "forbidden", "saint", "yin", 6, 15, 25, 105, "boss:oathbreaker_general2",
    "Set two fifths of your vitality alight and throw it. Deviation rises sharply.", { deviation: 12 }),
  T("heaven_devouring", "Heaven-Devouring Art", "forbidden", "emperor", "chaos", 8, 10, 35, 26, "drop:abyssking",
    "Open the inner abyss and devour vitality and Qi from everything nearby. Deviation rises sharply.", { deviation: 14 }),
  // ---------------- Divine
  T("first_dawn", "Decree of the First Dawn", "elemental", "divine", "light", 12, 55, 90, 170, "boss:hollow_emperor",
    "Speak the word that began the world. Every foe under your sky is written out of it."),
];
export const TECH = Object.fromEntries(TECHNIQUES.map((t) => [t.id, t]));

/** Cultivation methods: one equipped at a time; the engine of meditation. */
export const METHODS = [
  { id: "breath_of_dawn", name: "Breath of Dawn Manual", grade: "mortal", realm: 0, el: "none", speed: 1.0, src: "start", bonus: { insight: 0.05 },
    desc: "The first breathing method every village elder knows. Patient, forgiving and complete." },
  { id: "azure_cloud_sutra", name: "Azure Cloud Sutra", grade: "profound", realm: 1, el: "wind", speed: 1.2, src: "sect:azure:0", bonus: { swordDmg: 0.08 },
    desc: "Breathe as the clouds breathe around the peaks. Your blade grows lighter." },
  { id: "verdant_cauldron_canon", name: "Verdant Cauldron Canon", grade: "profound", realm: 1, el: "wood", speed: 1.18, src: "sect:verdant:0", bonus: { regen: 0.5, alchemy: 0.1 },
    desc: "The body is a cauldron, the breath its fire. Wounds mend and pills obey." },
  { id: "nine_furnace_method", name: "Nine Furnace Body Method", grade: "profound", realm: 1, el: "fire", speed: 1.18, src: "sect:crimson:0", bonus: { bodyDmg: 0.08, def: 0.05 },
    desc: "Nine furnaces along the spine, lit one after another. Painful and honest." },
  { id: "frostmoon_scripture", name: "Frostmoon Scripture", grade: "profound", realm: 1, el: "ice", speed: 1.2, src: "sect:frost:0", bonus: { soulDmg: 0.08, qiMax: 0.08 },
    desc: "Still the heart until it reflects the moon without a ripple." },
  { id: "umbral_lotus_sutra", name: "Umbral Lotus Sutra", grade: "profound", realm: 1, el: "dark", speed: 1.38, src: "sect:umbral:0", bonus: { lifesteal: 0.03 }, deviation: 1.6,
    desc: "The lotus that grows in darkness grows quickly. Deviation builds faster." },
  { id: "thunder_tempering", name: "Thunder Tempering Canon", grade: "earth", realm: 3, el: "lightning", speed: 1.38, src: "inherit:thunder_pagoda", bonus: { trib: -0.1, crit: 0.05 },
    desc: "Invite the storm in and it will learn your name." },
  { id: "devouring_wave", name: "Devouring Wave Method", grade: "earth", realm: 3, el: "water", speed: 1.32, src: "drop:frost", bonus: { qiRegen: 0.3 },
    desc: "A wave never rests; neither does the Qi that follows this method." },
  { id: "myriad_beast_oath", name: "Myriad Beast Oath", grade: "heaven", realm: 4, el: "earth", speed: 1.42, src: "inherit:beast_oath", bonus: { beastDmg: 0.25, hp: 4 },
    desc: "Breathe in step with your companions. Their strength becomes yours, and yours theirs." },
  { id: "hollow_star_art", name: "Hollow Star Art", grade: "saint", realm: 6, el: "space", speed: 1.62, src: "inherit:void_mirror", bonus: { qiMax: 0.15, allDmg: 0.05 },
    desc: "Empty yourself, and the stars will move in." },
  { id: "eternal_ember", name: "Eternal Ember Scripture", grade: "emperor", realm: 8, el: "yang", speed: 1.82, src: "drop:heaven", bonus: { allDmg: 0.08, regen: 0.6 },
    desc: "An ember carried since before the first dawn. Do not let it go out." },
  { id: "origin_scripture", name: "Origin Scripture", grade: "divine", realm: 10, el: "chaos", speed: 2.1, src: "inherit:fallen_memory", bonus: { allDmg: 0.1, qiMax: 0.15, def: 0.08 },
    desc: "It has no first page. Those who understand why do not need one." },
];
export const METHOD = Object.fromEntries(METHODS.map((m) => [m.id, m]));

/** Sword paths: chosen once sword intent reaches 3, may be changed at the Sword Tomb. */
export const SWORD_PATHS = [
  { id: "azure_cloud", name: "Azure Cloud Sword Path", color: "§b", text: "Every sword hit quickens you. At full flow, strikes loose Sword Qi.", style: "Tempo" },
  { id: "execution", name: "Heavenly Execution Sword Path", color: "§e", text: "Deal up to 45% more damage the closer a foe is to death.", style: "Finisher" },
  { id: "shadow", name: "Thousand Shadow Sword Path", color: "§8", text: "One strike in four is repeated by your shadow for 70% damage.", style: "Multi-hit" },
  { id: "void", name: "Void Sword Path", color: "§5", text: "Your swords ignore 35% of defence and reach three paces further.", style: "Penetration" },
  { id: "primordial", name: "Primordial Sword Path", color: "§6", text: "After three seconds without attacking, your next sword blow lands for triple damage.", style: "Single blow" },
];
export const INTENT_LEVELS = [
  { name: "No Intent", xp: 0, dmg: 0 }, { name: "Sword Familiarity", xp: 60, dmg: 0.04 }, { name: "Sword Qi", xp: 180, dmg: 0.08 },
  { name: "Sword Intent", xp: 420, dmg: 0.12 }, { name: "Sword Heart", xp: 850, dmg: 0.17 }, { name: "Sword Soul", xp: 1500, dmg: 0.22 },
  { name: "Sword Will", xp: 2500, dmg: 0.27 }, { name: "Sword Domain", xp: 4000, dmg: 0.32 }, { name: "Sword Dao", xp: 6500, dmg: 0.38 },
  { name: "Sword Origin", xp: 10000, dmg: 0.45 },
];
