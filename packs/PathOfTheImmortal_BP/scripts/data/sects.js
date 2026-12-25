// Five sects, their ranks, benefits, libraries and mission boards.
export const RANKS = [
  { name: "Outer Disciple", need: 0, realm: 1, stipend: 8, cult: 0.05 },
  { name: "Inner Disciple", need: 120, realm: 2, stipend: 16, cult: 0.08 },
  { name: "Core Disciple", need: 360, realm: 3, stipend: 30, cult: 0.11 },
  { name: "Personal Disciple", need: 900, realm: 4, stipend: 55, cult: 0.14 },
  { name: "Elder", need: 2000, realm: 7, stipend: 110, cult: 0.17, trial: true },
  { name: "Sect Master", need: 4200, realm: 8, stipend: 240, cult: 0.20, trial: true },
];

// library entries: [technique or method id, rank needed, contribution price]
export const SECTS = [
  { id: "azure", name: "Azure Cloud Sect", color: "§b", region: "azure", el: "wind", site: "sect_azure", karma: [-20, 999], master: "bai_yunhe",
    motto: "Draw late. Finish early.", style: "Swordsmanship and movement",
    benefit: "+8% sword damage. Free lessons from the sword instructor each day.", mods: { swordDmg: 0.08 }, daily: "sword",
    library: [["azure_cloud_sutra", 0, 40], ["azure_dragon_slash", 0, 60], ["falling_star_thrust", 1, 150], ["orbiting_blades", 2, 300], ["seven_star_formation", 3, 620]],
    stock: [["azure_cloud_sword", 90, 0], ["cloudsilk_robe", 60, 0], ["qi_recovery_pill", 6, 0], ["thunder_root", 14, 1], ["azure_jade", 8, 0], ["golden_core_pill", 160, 2]],
    text: "Eight hundred years on the same peak, and every generation has complained about the stairs. They teach the sword because the sword cannot lie about how much you practised." },
  { id: "verdant", name: "Verdant Cauldron Valley", color: "§2", region: "beast", el: "wood", site: "sect_verdant", karma: [-10, 999], master: "hua_ruoshui",
    motto: "First, the patient.", style: "Alchemy, healing and wood arts",
    benefit: "+15% alchemy precision. Identify herbs for free.", mods: { alchemy: 0.15, regen: 0.3 }, daily: "herbs",
    library: [["verdant_cauldron_canon", 0, 40], ["thorn_prison", 0, 55], ["cotton_cloud_palm", 1, 150], ["myriad_lotus_palm", 2, 280], ["soul_lantern", 2, 300]],
    stock: [["jade_ginseng", 5, 0], ["dragon_fern", 9, 0], ["moonflower", 9, 0], ["healing_pill", 6, 0], ["meridian_mending_pill", 14, 1], ["foundation_pill", 45, 0], ["nascent_soul_pill", 320, 3]],
    text: "The valley smells of rain and bitter medicine. They have treated kings, bandits and tigers, and send every one of them the same bill." },
  { id: "crimson", name: "Crimson Furnace Palace", color: "§c", region: "crimson", el: "fire", site: "sect_crimson", karma: [-60, 999], master: "yan_liefeng",
    motto: "If it does not break, hit it again.", style: "Body cultivation, fists and fire",
    benefit: "+10% body tempering and +6% defence.", mods: { def: 0.06, temper: 0.10 }, daily: "temper",
    library: [["nine_furnace_method", 0, 40], ["white_tiger_descends", 0, 60], ["dragon_elephant_fist", 2, 260], ["immortal_body", 3, 600], ["nine_suns", 4, 1400], ["heaven_covering_hand", 4, 1500]],
    stock: [["iron_gauntlet", 30, 0], ["tiger_gauntlet", 170, 2], ["body_tempering_pill", 12, 0], ["ember_blossom", 9, 0], ["crimson_crystal", 16, 1], ["battle_fury_pill", 22, 1]],
    text: "Founded by a blacksmith who lost an argument with a volcano and came back the next day. Their greetings leave bruises. So do their apologies." },
  { id: "frost", name: "Frostmoon Pavilion", color: "§f", region: "frozen", el: "ice", site: "sect_frost", karma: [-30, 999], master: "leng_qiuyue",
    motto: "Stillness is also a verb.", style: "Ice, soul arts and formations",
    benefit: "+10% soul power. Formation arrays reach further and last longer.", mods: { soulDmg: 0.10, formation: 0.5 }, daily: "stillness",
    library: [["frostmoon_scripture", 0, 40], ["frozen_lotus", 0, 90], ["soul_lash", 1, 120], ["moon_mirror_step", 2, 320], ["tortoise_array", 3, 600], ["dream_butterfly", 4, 1500]],
    stock: [["frost_petal", 14, 0], ["frost_essence", 18, 1], ["clear_heart_pill", 12, 0], ["formation_flag", 10, 0], ["frostmoon_sword", 190, 2], ["soul_nourishment_pill", 360, 3]],
    text: "Nobody raises their voice in the Pavilion. It is not a rule. It is simply that the ice remembers every word, and repeats the embarrassing ones." },
  { id: "umbral", name: "Umbral Lotus Hall", color: "§5", region: "battlefield", el: "dark", site: "sect_umbral", karma: [-999, 60], master: "ye_wuhen",
    motto: "Everything has a price. We write ours down.", style: "Forbidden arts and shadows",
    benefit: "Forbidden arts cost 30% less vitality. 3% of damage dealt returns as life.", mods: { lifesteal: 0.03, forbidden: 0.3 }, daily: "ledger",
    library: [["umbral_lotus_sutra", 0, 40], ["umbral_chains", 1, 120], ["boiling_blood", 2, 240], ["soul_suppression", 3, 580], ["grave_banner", 4, 1300]],
    stock: [["demon_ash", 6, 0], ["soul_flower", 14, 0], ["war_spirit_shard", 26, 1], ["night_twin", 260, 3], ["void_piercing_pill", 420, 3], ["cleansing_talisman", 10, 0]],
    text: "The righteous call them demons and visit after dark to buy things. The Hall keeps a ledger of every visit, bound in very expensive leather." },
];
export const SECT = Object.fromEntries(SECTS.map((s) => [s.id, s]));

/** Mission templates: the board rolls three each day. Every template changes how you play, not merely how much. */
export const MISSIONS = [
  { id: "cull", w: 3, title: "Trouble in {region}", text: "{enemy} have been seen near the paths of {region}. Thin their numbers, and note which of them led.", kind: "kill", n: [5, 9], pay: 30 },
  { id: "sovereign", w: 1, title: "A Crown in the Wild", text: "Scouts report a sovereign among the beasts of {region}. One such beast can turn a forest into an army.", kind: "killVariant", n: [1, 1], pay: 70 },
  { id: "herbs", w: 3, title: "Empty Drawers", text: "The apothecary has more patients than petals. Bring {herb}.", kind: "collect", n: [4, 8], pay: 28 },
  { id: "pills", w: 2, title: "Commission: {pill}", text: "A client with cold hands and warm money requests {pill}. Quality Fine or better will be remembered.", kind: "deliverPill", n: [2, 3], pay: 45 },
  { id: "vein", w: 2, title: "Listen to the Vein", text: "Meditate inside {region} until its breathing becomes familiar. Write down anything that breathes back.", kind: "meditate", n: [90, 150], pay: 32 },
  { id: "restraint", w: 1, title: "One Style Only", text: "To prove a point to a rival school, defeat foes using only {cat} techniques.", kind: "killWith", n: [5, 7], pay: 48 },
  { id: "patrol", w: 2, title: "The Long Patrol", text: "Walk the borders. Set foot in {region} and in {region2} before the day turns.", kind: "patrol", n: [2, 2], pay: 36 },
  { id: "spar", w: 1, title: "Someone to Lose To", text: "The junior disciples need an opponent who will teach them something. Win a spar in the training yard.", kind: "spar", n: [1, 1], pay: 40 },
];

/** Bounties from the wandering bounty clerk: elite targets with a story, spawned when you reach the region. */
export const BOUNTIES = [
  { id: "b_smile", region: "mortal", base: "rogue_cultivator", name: "Smiling Shen", text: "Sells the same antidote in every village, one day after the wells turn. Pays his taxes. Smile included.", twist: "poison" },
  { id: "b_twins", region: "azure", base: "cloud_wolf", name: "The Bereaved Twin", text: "Two wolves held the pass. A merchant's guard killed one. Nobody has crossed since, and nobody has been robbed either.", twist: "enrage" },
  { id: "b_lantern", region: "beast", base: "shadow_panther", name: "Lantern-Eyes", text: "Hunters follow the lights thinking they are the camp. The camp has had its lights out for a week.", twist: "vanish" },
  { id: "b_toll", region: "crimson", base: "crimson_scorpion", name: "The Toll Collector", text: "Sits on the only well for nine li. Accepts any currency, provided it is still warm.", twist: "summon" },
  { id: "b_bride", region: "frozen", base: "moon_fox", name: "The Bride in White", text: "Four weddings, four frozen grooms, and one very well-fed fox.", twist: "clone" },
  { id: "b_captain", region: "battlefield", base: "war_wraith", name: "The Captain Who Counts", text: "Every night he counts his men and comes up one short. Last week it was a grave robber. This week, who knows.", twist: "summon" },
  { id: "b_reader", region: "abyss", base: "demon_cultivator", name: "The Reader of Last Pages", text: "Collects diaries. Prefers them finished.", twist: "drain" },
  { id: "b_clerk", region: "heaven", base: "heavenly_soldier", name: "Clerk Under Heaven", text: "Struck three villages from the register for a spelling error. They are, legally, no longer there.", twist: "shield" },
];
