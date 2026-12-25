// Cultivation realms: the spine of the whole progression system.
// All combat maths is a ratio of "power" values, so numbers stay readable from Mortal to Immortal Emperor.

/** Multiplicative power growth between two neighbouring realms. */
export const REALM_GROWTH = 1.55;

/**
 * stageTime : seconds of baseline meditation (density 1.0, no bonuses) one stage needs.
 * qi        : base Qi capacity at stage 1.
 * chance    : base success chance of breaking INTO this realm (before modifiers).
 * trib      : tribulation triggered when breaking INTO this realm.
 * needs     : milestone requirements for breaking INTO this realm (see systems/breakthrough.js).
 * unlock    : player facing text; every entry is backed by a gate somewhere in the code.
 */
export const REALMS = [
  { id: "mortal", name: "Mortal", color: "§7", glow: [0.75, 0.75, 0.75], stages: 3, stageTime: 24, qi: 40, trib: null, chance: 1, needs: [],
    unlock: ["The road ahead"] },
  { id: "qi_gathering", name: "Qi Gathering", color: "§f", glow: [0.80, 0.95, 1.0], stages: 9, stageTime: 55, qi: 100, trib: null, chance: 1,
    needs: [{ k: "examined" }, { k: "method" }, { k: "pulses", n: 6 }],
    unlock: ["Techniques", "Azure Mountain Range", "Alchemy", "Sect membership", "Spirit beast contracts", "Formation arrays", "The Seven-Day Tournament"] },
  { id: "foundation", name: "Foundation Establishment", color: "§b", glow: [0.35, 0.85, 1.0], stages: 9, stageTime: 85, qi: 190, trib: null, chance: 0.85,
    needs: [{ k: "item", id: "poti:foundation_pill", n: 1 }, { k: "techniques", n: 3 }, { k: "density", n: 1.5 }],
    unlock: ["Sword flight", "Thousand Beast Forest", "Third technique slot"] },
  { id: "core", name: "Core Formation", color: "§e", glow: [1.0, 0.85, 0.30], stages: 9, stageTime: 115, qi: 340, trib: "lightning", chance: 0.75,
    needs: [{ k: "item", id: "poti:golden_core_pill", n: 1 }, { k: "boss", id: "poti:iron_saber_king" }],
    unlock: ["Crimson Desert", "Fourth technique slot", "The first tribulation"] },
  { id: "nascent", name: "Nascent Soul", color: "§d", glow: [0.95, 0.55, 1.0], stages: 9, stageTime: 145, qi: 600, trib: "soul", chance: 0.70,
    needs: [{ k: "item", id: "poti:nascent_soul_pill", n: 1 }, { k: "regions", n: 3 }, { k: "mastery", rank: 2, n: 1 }],
    unlock: ["Frozen Northern Expanse", "Soul techniques at full strength", "Found your own sect"] },
  { id: "soul", name: "Soul Transformation", color: "§5", glow: [0.65, 0.35, 1.0], stages: 9, stageTime: 175, qi: 1050, trib: "heart_demon", chance: 0.65,
    needs: [{ k: "item", id: "poti:soul_nourishment_pill", n: 1 }, { k: "path", n: 1 }],
    unlock: ["Ancient Battlefield", "Fifth technique slot", "Sword domains"] },
  { id: "void", name: "Void Refinement", color: "§9", glow: [0.35, 0.40, 1.0], stages: 9, stageTime: 205, qi: 1800, trib: "void", chance: 0.60,
    needs: [{ k: "item", id: "poti:void_piercing_pill", n: 1 }, { k: "boss", id: "poti:oathbreaker_general" }],
    unlock: ["The Forbidden Abyss", "Spatial storage of treasures (2nd artifact slot)"] },
  { id: "integration", name: "Body Integration", color: "§6", glow: [1.0, 0.60, 0.20], stages: 9, stageTime: 235, qi: 3000, trib: "fire", chance: 0.58,
    needs: [{ k: "item", id: "poti:dao_body_pill", n: 1 }, { k: "body", n: 4 }],
    unlock: ["Sixth technique slot", "Elder rank trials"] },
  { id: "mahayana", name: "Mahayana", color: "§a", glow: [0.45, 1.0, 0.55], stages: 9, stageTime: 265, qi: 5000, trib: "fire", chance: 0.55,
    needs: [{ k: "item", id: "poti:mahayana_pill", n: 1 }, { k: "boss", id: "poti:abyssal_maw" }],
    unlock: ["The Heavenly Continent", "Sect Master duels"] },
  { id: "tribulation", name: "Tribulation Transcendence", color: "§c", glow: [1.0, 0.35, 0.35], stages: 9, stageTime: 300, qi: 8200, trib: "soul", chance: 0.52,
    needs: [{ k: "item", id: "poti:tribulation_resistance_pill", n: 1 }, { k: "mastery", rank: 3, n: 2 }],
    unlock: ["Heavenly beings take notice of you"] },
  { id: "immortal", name: "Immortal", color: "§f", glow: [1.0, 1.0, 0.85], stages: 9, stageTime: 335, qi: 13500, trib: "ninefold", chance: 0.50,
    needs: [{ k: "item", id: "poti:immortal_ascension_pill", n: 1 }, { k: "boss", id: "poti:heavenly_magistrate" }],
    unlock: ["The Immortal Territories", "Immortal and Divine grade techniques"] },
  { id: "true_immortal", name: "True Immortal", color: "§b", glow: [0.60, 1.0, 1.0], stages: 9, stageTime: 370, qi: 22000, trib: "void", chance: 0.50,
    needs: [{ k: "item", id: "poti:immortal_essence", n: 6 }, { k: "inheritance", n: 1 }],
    unlock: ["Immortal weapon refinement"] },
  { id: "immortal_king", name: "Immortal King", color: "§6", glow: [1.0, 0.75, 0.20], stages: 9, stageTime: 410, qi: 36000, trib: "heart_demon", chance: 0.48,
    needs: [{ k: "item", id: "poti:immortal_essence", n: 14 }, { k: "inheritance", n: 2 }],
    unlock: ["The Hollow Throne can be challenged"] },
  { id: "immortal_emperor", name: "Immortal Emperor", color: "§g", glow: [1.0, 0.90, 0.45], stages: 9, stageTime: 460, qi: 60000, trib: "ninefold", chance: 0.45,
    needs: [{ k: "item", id: "poti:emperor_seal_fragment", n: 3 }, { k: "boss", id: "poti:hollow_emperor" }],
    unlock: ["Endless Tribulation trials", "Your will becomes heavenly law"] },
];

export const MAX_REALM = REALMS.length - 1;

/** Combat power of a cultivator at realm r (0-based) and stage s (1-based). */
export function powerOf(r, s = 1) {
  return Math.pow(REALM_GROWTH, r + Math.min(8, Math.max(0, s - 1)) / 10);
}

/** Cultivation needed to fill the given stage. One unit is one second of baseline meditation. */
export function stageCost(r, s) {
  const realm = REALMS[r];
  return Math.round(realm.stageTime * (0.72 + 0.07 * s));
}

export function qiCapacity(r, s) {
  const a = REALMS[r].qi;
  const b = r < MAX_REALM ? REALMS[r + 1].qi : a * 1.7;
  return Math.round(a + (b - a) * 0.85 * ((s - 1) / REALMS[r].stages));
}

/** Technique slots open to the player. */
export function slotCount(r) {
  if (r >= 7) return 6;
  if (r >= 5) return 5;
  if (r >= 3) return 4;
  if (r >= 2) return 3;
  return 2;
}

export const STAGE_NAMES = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
export function realmLabel(r, s) {
  const R = REALMS[Math.max(0, Math.min(MAX_REALM, r))];
  return `${R.color}${R.name}§r §7${STAGE_NAMES[s] ?? s}`;
}
