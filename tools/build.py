#!/usr/bin/env python3
"""Builds every generated file of both packs from scripts/data/*.js and the art generators.
usage: python3 tools/build.py [--no-audio]     Hand written: scripts/**. Everything else in packs/ is produced here."""
import sys, os, json, math, shutil, subprocess, textwrap, uuid
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path[:0] = [ROOT + '/tools', ROOT + '/tools/art']
from PIL import Image
from art import icons, anims, particles, glyphs, blocks_art
import build_blocks as BB, build_entities as BE
VERSION = [1, 0, 0]; BP, RP = ROOT + '/packs/PathOfTheImmortal_BP', ROOT + '/packs/PathOfTheImmortal_RP'
U = lambda s: str(uuid.uuid5(uuid.NAMESPACE_URL, 'path-of-the-immortal/' + s))
class W:
    def j(s, p, d): os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) if len(json.dumps(d)) > 9000 else json.dumps(d, ensure_ascii=False, indent=1))
    def bp(s, p, d): s.j(f'{BP}/{p}', d)
    def rp(s, p, d): s.j(f'{RP}/{p}', d)
    def img(s, p, im): p = f'{RP}/{p}'; os.makedirs(os.path.dirname(p), exist_ok=True); im.save(p, optimize=True)
w = W()
def clean():
    for d in ('blocks', 'items', 'entities', 'loot_tables', 'recipes', 'biomes', 'dimensions', 'features', 'feature_rules', 'texts', 'item_catalog'): shutil.rmtree(f'{BP}/{d}', ignore_errors=True)
    for d in os.listdir(RP) if os.path.isdir(RP) else []:
        if d != 'sounds': shutil.rmtree(f'{RP}/{d}', ignore_errors=True) if os.path.isdir(f'{RP}/{d}') else os.remove(f'{RP}/{d}')
subprocess.run(['node', ROOT + '/tools/dump-data.mjs'], check=True); D = json.load(open(ROOT + '/build/data.json')); clean(); LANG = {}
wrap = lambda t, n=38: '\\n'.join('§7§o' + l for l in textwrap.wrap(t, n))

# ================================================================== manifests
def manifests():
    desc = 'Awaken a spiritual root, cultivate through fourteen realms, join a sect, bind spirit beasts and hold up the sky.'
    w.bp('manifest.json', {'format_version': 2, 'header': {'name': '§bPath of the Immortal §7[BP]', 'description': desc, 'uuid': U('bp'), 'version': VERSION, 'min_engine_version': [1, 26, 50]}, 'modules': [{'type': 'data', 'uuid': U('bp-data'), 'version': VERSION}, {'type': 'script', 'language': 'javascript', 'entry': 'scripts/main.js', 'uuid': U('bp-script'), 'version': VERSION}], 'dependencies': [{'uuid': U('rp'), 'version': VERSION}, {'module_name': '@minecraft/server', 'version': '2.10.0'}, {'module_name': '@minecraft/server-ui', 'version': '2.0.0'}], 'metadata': {'authors': ['Path of the Immortal'], 'license': 'MIT', 'product_type': 'addon'}})
    w.rp('manifest.json', {'format_version': 2, 'header': {'name': '§bPath of the Immortal §7[RP]', 'description': desc, 'uuid': U('rp'), 'version': VERSION, 'min_engine_version': [1, 26, 50]}, 'modules': [{'type': 'resources', 'uuid': U('rp-res'), 'version': VERSION}], 'metadata': {'authors': ['Path of the Immortal'], 'license': 'MIT', 'product_type': 'addon'}})
    import art.pack_icon as pi; im = pi.icon(); w.img('pack_icon.png', im); im.save(BP + '/pack_icon.png', optimize=True)

# ================================================================== items
GROUPS = {}
def group(cat, key, name, icon, it): GROUPS.setdefault((cat, key), dict(name=name, icon=icon, items=[]))['items'].append(it)
GN = dict(tool='Tools of the Path', slip='Technique Slips', currency='Spirit Stones', core='Beast Cores', material='Cultivation Materials', destiny='Treasures of Destiny', manual='Technique Manuals', herb='Spirit Herbs', pill='Pills', weapon='Spirit Weapons', armor='Daoist Robes', artifact='Artifacts', talisman='Talismans')
def items(eggs):
    tex = {}; rar = D['RARITY']; W_ = {x['id']: x for x in D['WEAPONS']}; A_ = {x['id']: x for x in D['ARTIFACTS']}
    for it in D['ITEMS']:
        i, k = it['id'], it['kind']; full = 'poti:' + i; sh, pal, *opt = it['icon']; w.img(f'textures/items/poti/{i}.png', icons.icon(sh, pal, opt[0] if opt else None)); tex['poti_' + i] = {'textures': f'textures/items/poti/{i}'}
        r = rar[str(it['rarity'])]; c = {'minecraft:icon': {'textures': {'default': 'poti_' + i}}, 'minecraft:display_name': {'value': f'item.{full}.name'}, 'minecraft:max_stack_size': it['stack']}
        note = wrap(it['lore'])
        if k == 'weapon': x = W_[i]; note = f"§f{x['atk']} §7attack · {x['type']}\\n" + note; c.update({'minecraft:hand_equipped': True, 'minecraft:damage': max(1, round(x['atk']) - 1), 'minecraft:can_destroy_in_creative': False, 'minecraft:tags': {'tags': ['minecraft:is_sword' if x['type'] == 'sword' else 'poti:' + x['type'], 'poti:weapon']}, 'minecraft:swing_duration': {'value': {'spear': .42, 'fist': .22, 'staff': .4}.get(x['type'], .32)}}); c['minecraft:interact_button'] = False
        if k == 'armor': slot = it['slot']; c['minecraft:wearable'] = {'slot': 'slot.armor.' + slot, 'protection': {'head': 1, 'chest': 3, 'legs': 2, 'feet': 1}[slot] + (it['rarity'] > 3)}; c['minecraft:enchantable'] = {'slot': {'head': 'armor_head', 'chest': 'armor_torso', 'legs': 'armor_legs', 'feet': 'armor_feet'}[slot], 'value': 12}
        if k == 'artifact': note = f"§e{A_[i]['text']}\\n§8Equip from the Codex\\n" + note
        verb = dict(codex='Open', dao_seal='Cast', slip='Cast', currency='Absorb', core='Refine', destiny='Use', manual='Study', pill='Swallow', talisman='Activate', artifact='Equip', herb='Study').get(i if i in ('codex', 'dao_seal') else k)
        if i in ('beast_growth_pill',) or it.get('pill') == 'beast_growth_pill': verb = 'Feed'
        if i in ('sect_founding_token', 'memory_shard', 'jade_key'): verb = 'Use'
        if verb: c['minecraft:interact_button'] = verb
        if k in ('slip',) or i == 'dao_seal': c['minecraft:cooldown'] = {'category': f'poti_{i}', 'duration': .3}
        elif k in ('pill', 'currency', 'core', 'destiny', 'talisman', 'manual', 'tool'): c['minecraft:cooldown'] = {'category': 'poti_use', 'duration': .5}
        if it.get('glint', it['rarity'] >= 5 and k in ('weapon', 'artifact')): c['minecraft:glint'] = True
        if it['rarity'] >= 5: c['minecraft:fire_resistant'] = {'value': True}; c['minecraft:should_despawn'] = False
        w.bp(f'items/{i}.json', {'format_version': '1.26.50', 'minecraft:item': {'description': {'identifier': full, 'menu_category': {'category': 'equipment' if k in ('weapon', 'armor', 'tool', 'slip', 'artifact') else 'items'}}, 'components': c}})
        LANG[f'item.{full}.name'] = f"{r['color']}{it['name']}\\n{note}"; group('equipment' if k in ('weapon', 'armor', 'tool', 'slip', 'artifact') else 'items', k, GN[k], full, full)
    for k, v in eggs.items(): tex[k] = {'textures': v}
    w.rp('textures/item_texture.json', {'resource_pack_name': 'poti', 'texture_name': 'atlas.items', 'texture_data': tex})
    for t in D['TECHNIQUES']: w.img(f"textures/ui/poti/tech/{t['id']}.png", glyphs.tech_icon(t['id']))
    ui_icons = dict(meditate=('flower', 'ice'), breakthrough=('crystal', 'gold'), status=('book', 'jade'), techniques=('slip', 'jade', 3), sect=('token', 'gold'), alchemy=('cauldron', 'gold'), quests=('scroll', 'amber'), bestiary=('fang', 'bone'), map=('compass', 'azure'), bag=('gourd', 'jade'), social=('talisman', 'amber'), settings=('ring', 'steel'), beasts=('flute', 'bone'), guide=('book', 'azure'), destiny=('mirror', 'steel'), sword=('sword', 'azure'), body=('gauntlet', 'ember'), back=('leaf', 'steel'), attack=('saber', 'crimson'), talk=('scroll', 'bone'), shop=('crystal', 'jade'), gift=('orb', 'gold'), lock=('key', 'steel'), ok=('leaf', 'jade'), no=('shard', 'crimson'), forge=('ingot', 'ember'), heal=('droplet', 'jade'), trade=('ring', 'gold'), duel=('spear', 'steel'), party=('drum', 'ember'), tournament=('crown', 'gold'), calm=('droplet', 'azure'), aggressive=('orb', 'ember'), fire=('orb', 'crimson'), ledger=('book', 'void'), region=('leaf', 'gold'), formation=('talisman', 'azure'), fly=('feather', 'azure'))
    for k, v in ui_icons.items(): w.img(f'textures/ui/poti/icon/{k}.png', icons.icon(v[0], v[1], v[2] if len(v) > 2 else None))
    catalog = {}
    for (cat, key), g in GROUPS.items(): LANG[f'poti:itemGroup.name.{key}'] = g['name']; catalog.setdefault(cat, []).append({'group_identifier': {'icon': g['icon'], 'name': f'poti:itemGroup.name.{key}'}, 'items': g['items']})
    w.bp('item_catalog/crafting_item_catalog.json', {'format_version': '1.21.60', 'minecraft:crafting_items_catalog': {'categories': [{'category_name': c, 'groups': g} for c, g in catalog.items()]}})

# ================================================================== blocks
def blocks():
    BB.herbs(D['HERBS']); tex = {}; snd = {'format_version': '1.1.0'}
    for k, im in blocks_art.build_textures().items(): w.img(f'textures/blocks/poti/{k}.png', im); tex['poti_' + k] = {'textures': f'textures/blocks/poti/{k}'}
    for k, f in blocks_art.MODELS.items(): m = f(); g = m.geo(); t, gl = m.paint(); w.rp(f'models/blocks/poti/{k}.geo.json', {'format_version': '1.21.0', 'minecraft:geometry': [g]}); w.img(f'textures/blocks/poti/block_{k}.png', t); tex['poti_block_' + k] = {'textures': f'textures/blocks/poti/block_{k}'}
    for k, g in BB.GEO.items(): w.rp(f'models/blocks/poti/{k}.geo.json', {'format_version': '1.21.0', 'minecraft:geometry': [g]})
    for i, o in BB.B.items():
        w.bp(f'blocks/{i}.json', BB.to_json(i, o)); snd['poti:' + i] = {'sound': o['sound']}; LANG[f'tile.poti:{i}.name'] = o['name']; l = BB.loot(i, o)
        if l: w.bp(f'loot_tables/poti/blocks/{i}.json', l)
        if not o.get('herb'): key = 'functional' if o['geo'] == 'model' or o.get('rune') else ('nature' if o['cat'][0] == 'nature' else 'building'); cat = 'nature' if key == 'nature' else 'construction'; group(cat, 'b_' + key, {'functional': 'Cultivation Furnishings', 'nature': 'Spirit Lands', 'building': 'Sect Architecture'}[key], 'poti:' + i, 'poti:' + i)
    w.rp('textures/terrain_texture.json', {'resource_pack_name': 'poti', 'texture_name': 'atlas.terrain', 'padding': 8, 'num_mip_levels': 4, 'texture_data': tex}); w.rp('blocks.json', snd)

# ================================================================== recipes
def recipes():
    n = lambda x: x if ':' in x else 'poti:' + x
    def shaped(out, rows, key, count=1, unlock=None): w.bp(f'recipes/{out}.json', {'format_version': '1.21.100', 'minecraft:recipe_shaped': {'description': {'identifier': 'poti:' + out}, 'tags': ['crafting_table'], 'pattern': rows, 'key': {k: ({'tag': v[1:]} if v[0] == '#' else {'item': n(v)}) for k, v in key.items()}, 'unlock': [{'item': n(unlock or 'spirit_stone')}], 'result': {'item': n(out), 'count': count}}})
    def shapeless(out, ing, count=1, name=None): w.bp(f'recipes/{name or out}.json', {'format_version': '1.21.100', 'minecraft:recipe_shapeless': {'description': {'identifier': 'poti:' + (name or out)}, 'tags': ['crafting_table'], 'ingredients': [({'tag': i[1:]} if i[0] == '#' else {'item': n(i)}) for i in ing], 'unlock': [{'item': n(next((i for i in ing if i[0] != '#'), 'spirit_stone'))}], 'result': {'item': n(out), 'count': count}}})
    def smelt(name, i, o): w.bp(f'recipes/{name}.json', {'format_version': '1.21.100', 'minecraft:recipe_furnace': {'description': {'identifier': 'poti:' + name}, 'tags': ['furnace', 'blast_furnace'], 'input': n(i), 'output': n(o)}})
    S = 'spirit_stone'; mc = lambda x: 'minecraft:' + x
    shapeless('codex', [mc('book'), 'spirit_grass']); shapeless('dao_seal', ['azure_jade', S, S])
    shaped('meditation_cushion', ['WWW', 'SSS'], {'W': '#minecraft:wool', 'S': 'spirit_grass'}, unlock='spirit_grass'); shaped('alchemy_furnace', ['C C', 'CSC', 'BBB'], {'C': mc('copper_ingot'), 'S': S, 'B': mc('brick_block')}); shaped('refining_anvil', ['III', ' S ', 'BBB'], {'I': 'spirit_iron', 'S': S, 'B': '#minecraft:stone_bricks'}, unlock='spirit_iron')
    shaped('formation_core', ['GSG', 'SJS', 'GSG'], {'G': mc('gold_ingot'), 'S': S, 'J': 'azure_jade'}, unlock='azure_jade'); shaped('formation_flag', ['TW', 'TW', 'S '], {'T': mc('stick'), 'W': '#minecraft:wool', 'S': S}, 4); shaped('paper_lantern', ['PPP', 'PTP', 'PPP'], {'P': mc('paper'), 'T': mc('torch')}, 4, mc('paper'))
    shaped('incense_burner', ['G G', 'GSG', ' G '], {'G': mc('copper_ingot'), 'S': 'spirit_grass'}, unlock='spirit_grass'); shaped('stone_lion', ['S S', 'SGS', 'SSS'], {'S': mc('smooth_stone'), 'G': S}); shaped('sect_banner', ['WWW', 'WGW', ' T '], {'W': '#minecraft:wool', 'G': S, 'T': mc('stick')}); shaped('scroll_shelf', ['PPP', 'BBB', 'PPP'], {'P': 'vermilion_planks', 'B': mc('paper')}, unlock='vermilion_planks')
    shapeless('spirit_soil', [mc('dirt'), mc('dirt'), mc('dirt'), mc('dirt'), S], 4); shaped('jade_bricks', ['BB', 'BB'], {'B': 'jade_tiles'}, 4, 'jade_tiles'); shapeless('jade_tiles', ['azure_jade', *[mc('stone')] * 4], 4); shaped('azure_bricks', ['SSS', 'SGS', 'SSS'], {'S': mc('stone_bricks'), 'G': S}, 8); shaped('vermilion_planks', ['PPP', 'PRP', 'PPP'], {'P': '#minecraft:planks', 'R': mc('red_dye')}, 8, mc('red_dye')); shaped('vermilion_pillar', ['P', 'P', 'P'], {'P': 'vermilion_planks'}, 3, 'vermilion_planks'); shaped('jade_pillar', ['P', 'P', 'P'], {'P': 'jade_bricks'}, 3, 'jade_bricks')
    for c, dye in (('azure', 'blue_dye'), ('gold', 'yellow_dye'), ('dark', 'gray_dye')): shaped(f'roof_{c}', ['BBB', 'BDB', 'BBB'], {'B': mc('brick'), 'D': mc(dye)}, 8, mc('brick')); shaped(f'roof_{c}_stairs', ['R  ', 'RR ', 'RRR'], {'R': f'roof_{c}'}, 8, f'roof_{c}'); shaped(f'roof_{c}_slab', ['RRR'], {'R': f'roof_{c}'}, 6, f'roof_{c}')
    shaped('lattice', ['SSS', 'S S', 'SSS'], {'S': mc('stick')}, 4, mc('stick')); shapeless('rune_pillar', ['azure_bricks', S], 1)
    shapeless('blank_talisman', [mc('paper'), mc('paper'), mc('yellow_dye')], 2); T = 'blank_talisman'; shapeless('fire_talisman', [T, mc('blaze_powder')]); w.bp('recipes/fire_talisman_b.json', {'format_version': '1.21.100', 'minecraft:recipe_shapeless': {'description': {'identifier': 'poti:fire_talisman_b'}, 'tags': ['crafting_table'], 'ingredients': [{'item': 'poti:' + T}, {'item': 'minecraft:coal'}, {'item': 'minecraft:gunpowder'}], 'unlock': [{'item': 'poti:' + T}], 'result': {'item': 'poti:fire_talisman', 'count': 2}}})
    shapeless('thunder_talisman', [T, 'thunder_root']); shapeless('shield_talisman', [T, mc('iron_ingot'), S]); shapeless('escape_talisman', [T, mc('ender_pearl')]); shapeless('escape_talisman', [T, 'cloud_mushroom', S], 1, 'escape_talisman_b'); shapeless('contract_talisman', [T, 'beast_core_minor']); shapeless('cleansing_talisman', [T, 'moonflower'])
    L = mc('leather'); shaped('wayfarer_crown', ['WWW', 'WSW'], {'W': mc('wheat'), 'S': mc('string')}, unlock=mc('wheat')); shaped('wayfarer_robe', ['W W', 'WSW', 'WWW'], {'W': '#minecraft:wool', 'S': L}, unlock=L); shaped('wayfarer_sash', ['WWW', 'W W', 'W W'], {'W': '#minecraft:wool'}, unlock=L); shaped('wayfarer_boots', ['L L', 'S S'], {'L': L, 'S': '#minecraft:wool'}, unlock=L)
    shaped('spirit_silk', ['SSS', 'SGS', 'SSS'], {'S': mc('string'), 'G': S}, 2); smelt('spirit_iron_smelt', 'spirit_iron_ore', 'spirit_iron'); smelt('star_metal_smelt', 'star_metal_ore', 'star_metal')
    w.bp('loot_tables/poti/equip/bow.json', {'pools': [{'rolls': 1, 'entries': [{'type': 'item', 'name': 'minecraft:bow'}]}]})

# ================================================================== biomes, dimensions, ores, sky
def world():
    G = 'minecraft:'; sb = lambda top, mid, found='minecraft:stone', floor='minecraft:gravel': {'builder': {'type': 'minecraft:overworld', 'sea_floor_depth': 7, 'sea_floor_material': floor, 'foundation_material': found, 'mid_material': mid, 'top_material': top, 'sea_material': 'minecraft:water'}}
    ow = {'azure_mountains': ((.3, .35, [0, .2]), sb('minecraft:grass_block', 'minecraft:dirt'), ['animal', 'monster', 'overworld', 'extreme_hills', 'mountains', 'poti_azure'], [(['extreme_hills', 'extreme_hills_plus_trees', 'extreme_hills_mutated', 'extreme_hills_edge', 'meadow', 'cherry_grove', 'stony_peaks'], .75, .8), (['jagged_peaks', 'frozen_peaks', 'grove', 'snowy_slopes', 'taiga', 'taiga_hills'], .42, .9)]),
        'beast_forest': ((.85, .75, [0, 0]), sb('minecraft:grass_block', 'minecraft:dirt'), ['animal', 'monster', 'overworld', 'forest', 'poti_beast'], [(['forest', 'forest_hills', 'birch_forest', 'birch_forest_hills', 'flower_forest', 'roofed_forest', 'roofed_forest_mutated'], .48, .7), (['jungle', 'jungle_hills', 'jungle_edge', 'bamboo_jungle', 'mega_taiga', 'swampland'], .5, .8)]),
        'crimson_desert': ((0, 2, [0, 0]), sb('poti:blood_sand', 'poti:blood_sand', 'minecraft:red_sandstone', 'minecraft:red_sand'), ['monster', 'overworld', 'desert', 'poti_crimson'], [(['desert', 'desert_hills', 'desert_mutated'], .62, .7), (['mesa', 'mesa_plateau', 'mesa_plateau_stone', 'mesa_bryce', 'savanna_plateau'], .5, .8)]),
        'frozen_expanse': ((.5, -.5, [.4, 1]), sb('minecraft:snow', 'minecraft:snow', 'minecraft:stone', 'minecraft:packed_ice'), ['overworld', 'frozen', 'ice', 'poti_frozen'], [(['ice_plains', 'ice_mountains', 'ice_plains_spikes', 'cold_taiga', 'cold_taiga_hills', 'cold_taiga_mutated'], .68, .7)]),
        'ancient_battlefield': ((.4, .8, [0, 0]), sb('poti:war_soil', 'poti:war_soil'), ['monster', 'overworld', 'poti_battlefield'], [(['plains', 'sunflower_plains', 'savanna', 'savanna_mutated'], .26, .55), (['swampland_mutated', 'mangrove_swamp', 'mesa_plateau_mutated'], .5, .8)])}
    for n, ((df, t, sn), surf, tags, rep) in ow.items(): w.bp(f'biomes/{n}.json', {'format_version': '1.26.0', 'minecraft:biome': {'description': {'identifier': 'poti:' + n}, 'components': {'minecraft:climate': {'downfall': df, 'temperature': t, 'snow_accumulation': [float(x) for x in sn]}, 'minecraft:surface_builder': surf, 'minecraft:replace_biomes': {'replacements': [{'dimension': 'minecraft:overworld', 'targets': [G + x for x in tg], 'amount': am, 'noise_frequency_scale': fr} for tg, am, fr in rep]}, 'minecraft:tags': {'tags': tags}}}})
    for n, top in (('abyss', 'poti:abyss_turf'), ('heaven', 'poti:heaven_marble'), ('immortal', 'poti:immortal_turf'), ('trial', 'poti:abyss_stone')):
        w.bp(f'biomes/{n}.json', {'format_version': '1.26.0', 'minecraft:biome': {'description': {'identifier': 'poti:' + n}, 'components': {'minecraft:climate': {'downfall': 0.0, 'temperature': .8}, 'minecraft:surface_builder': sb(top, top), 'minecraft:tags': {'tags': ['poti_' + n]}}}})
        w.bp(f'dimensions/{n}.json', {'format_version': '1.26.50', 'minecraft:dimension': {'description': {'identifier': 'poti:' + n}, 'components': {'minecraft:generation': {'generator_type': 'void'}, 'minecraft:default_biome': {'biome': 'poti:' + n}, 'minecraft:dimension_height': {'min_y': 0, 'height_range': 256}}}})
    # client look: (sky, fog, start, end, water, grass, foliage, ambience particle uses script)
    look = {'azure_mountains': ('#7fc4f2', '#cfe8f7', .55, 1.0, '#3fa7d6', '#7ccf9a', '#6cc48a', 'render'), 'beast_forest': ('#8fcdb8', '#b7dcc0', .35, .92, '#3f9f7a', '#4fae4a', '#3f9a3c', 'render'), 'crimson_desert': ('#e8a878', '#e2a27a', .45, .95, '#b56a4a', '#b58a4a', '#b07a3a', 'render'), 'frozen_expanse': ('#c4dcf2', '#e6f1fa', .3, .85, '#8fc4e8', '#a8c8c0', '#98bdb8', 'render'), 'ancient_battlefield': ('#6f6a78', '#7d7480', .2, .8, '#4a4450', '#6a6a4a', '#5a5a40', 'render'),
        'abyss': ('#0d0716', '#160b26', 6, 88, '#2a1248', '#5a3a8a', '#4a2a7a', 'fixed'), 'heaven': ('#9fd4ff', '#eaf4ff', 40, 200, '#9fe0ff', '#9fe0a0', '#e8c23c', 'fixed'), 'immortal': ('#f2a45a', '#ffcf8a', 36, 190, '#ffb070', '#8fe0a0', '#f2a9c4', 'fixed'), 'trial': ('#07060c', '#0b0a14', 10, 70, '#101020', '#444444', '#444444', 'fixed')}
    for n, (sky, fog, a, b, wat, gr, fo, kind) in look.items():
        w.rp(f'fogs/poti_{n}.json', {'format_version': '1.16.100', 'minecraft:fog_settings': {'description': {'identifier': f'poti:fog_{n}'}, 'distance': {'air': {'fog_start': float(a), 'fog_end': float(b), 'fog_color': fog, 'render_distance_type': kind}, 'weather': {'fog_start': float(a) * .5, 'fog_end': float(b) * .8, 'fog_color': fog, 'render_distance_type': kind}, 'water': {'fog_start': 0.0, 'fog_end': 40.0, 'fog_color': wat, 'render_distance_type': 'fixed'}}}})
        w.rp(f'biomes/{n}.client_biome.json', {'format_version': '1.21.120', 'minecraft:client_biome': {'description': {'identifier': 'poti:' + n}, 'components': {'minecraft:sky_color': {'sky_color': sky}, 'minecraft:fog_appearance': {'fog_identifier': f'poti:fog_{n}'}, 'minecraft:water_appearance': {'surface_color': wat}, 'minecraft:grass_appearance': {'color': gr}, 'minecraft:foliage_appearance': {'color': fo}}}})
    # moods applied by script during special moments
    for n, c, a, b in (('tribulation', '#3a3550', .1, .6), ('tribulation_fire', '#6a2a14', .1, .6), ('inner', '#101024', 2, 26), ('pressure', '#3b2f45', .15, .7)): w.rp(f'fogs/poti_mood_{n}.json', {'format_version': '1.16.100', 'minecraft:fog_settings': {'description': {'identifier': f'poti:mood_{n}'}, 'distance': {'air': {'fog_start': float(a), 'fog_end': float(b), 'fog_color': c, 'render_distance_type': 'fixed' if a >= 1 else 'render'}}}})
    # ores and wild growth
    def ore(id, count, tries, lo, hi, tag=None, stone=('stone', 'deepslate', 'granite', 'diorite', 'andesite', 'tuff')):
        w.bp(f'features/{id}_feature.json', {'format_version': '1.21.40', 'minecraft:ore_feature': {'description': {'identifier': f'poti:{id}_feature'}, 'count': count, 'replace_rules': [{'places_block': f'poti:{id}', 'may_replace': ['minecraft:' + s for s in stone]}]}})
        w.bp(f'feature_rules/{id}_rule.json', {'format_version': '1.21.40', 'minecraft:feature_rules': {'description': {'identifier': f'poti:{id}_rule', 'places_feature': f'poti:{id}_feature'}, 'conditions': {'placement_pass': 'underground_pass', 'minecraft:biome_filter': [{'test': 'has_biome_tag', 'operator': '==', 'value': tag or 'overworld'}]}, 'distribution': {'iterations': tries, 'coordinate_eval_order': 'zyx', 'x': {'distribution': 'uniform', 'extent': [0, 16]}, 'y': {'distribution': 'uniform', 'extent': [lo, hi]}, 'z': {'distribution': 'uniform', 'extent': [0, 16]}}}})
    ore('spirit_stone_ore', 5, 7, -50, 70); ore('spirit_iron_ore', 5, 6, -40, 56); ore('azure_jade_ore', 5, 14, 20, 200, 'poti_azure'); ore('star_metal_ore', 3, 3, -60, -10, 'poti_battlefield')
    def scatter(id, block, tag, chance, iters, state=None, ground=None):
        g = [{'name': 'minecraft:' + x} if ':' not in x else {'name': x} for x in ground]
        w.bp(f'features/{id}_feature.json', {'format_version': '1.21.40', 'minecraft:single_block_feature': {'description': {'identifier': f'poti:{id}_feature'}, 'places_block': {'name': block, 'states': state} if state else block, 'enforce_survivability_rules': False, 'enforce_placement_rules': False, 'may_attach_to': {'bottom': g}, 'may_replace': ['minecraft:air', 'minecraft:short_grass', 'minecraft:fern', 'minecraft:snow_layer']}})
        w.bp(f'feature_rules/{id}_rule.json', {'format_version': '1.21.40', 'minecraft:feature_rules': {'description': {'identifier': f'poti:{id}_rule', 'places_feature': f'poti:{id}_feature'}, 'conditions': {'placement_pass': 'surface_pass', 'minecraft:biome_filter': [{'test': 'has_biome_tag', 'operator': '==', 'value': tag}]}, 'distribution': {'iterations': iters, 'scatter_chance': {'numerator': chance[0], 'denominator': chance[1]}, 'x': {'distribution': 'uniform', 'extent': [0, 16]}, 'y': 'q.heightmap(v.worldx, v.worldz)', 'z': {'distribution': 'uniform', 'extent': [0, 16]}}}})
    dirt = ['grass_block', 'dirt', 'podzol', 'moss_block', 'coarse_dirt']; sand = ['sand', 'red_sand', 'poti:blood_sand']; snow = ['snow', 'grass_block', 'dirt', 'stone']; war = ['poti:war_soil', 'grass_block', 'dirt']; rock = dirt + ['stone', 'snow', 'gravel']; g2 = {'poti:growth': 2}
    H = lambda h, tag, ch, it, gr: scatter('wild_' + h, 'poti:herb_' + h, tag, ch, it, g2, gr)
    H('spirit_grass', 'animal', (1, 3), 2, dirt); H('moonflower', 'animal', (1, 9), 1, dirt); H('jade_ginseng', 'poti_beast', (1, 2), 2, dirt); H('dragon_fern', 'poti_beast', (1, 2), 2, dirt); H('cloud_mushroom', 'poti_azure', (1, 2), 2, rock); H('thunder_root', 'poti_azure', (1, 5), 1, rock); H('ember_blossom', 'poti_crimson', (1, 2), 2, sand); H('frost_petal', 'poti_frozen', (1, 3), 1, snow); H('soul_flower', 'poti_battlefield', (1, 3), 1, war)
    scatter('crimson_cluster', 'poti:crimson_crystal_cluster', 'poti_crimson', (1, 4), 1, None, sand); scatter('frost_cluster', 'poti:frost_crystal_cluster', 'poti_frozen', (1, 4), 1, None, snow); scatter('spirit_cluster', 'poti:spirit_crystal_cluster', 'poti_azure', (1, 5), 1, None, rock); scatter('broken_blades', 'poti:broken_blade', 'poti_battlefield', (2, 3), 3, None, war); scatter('spirit_cluster_b', 'poti:spirit_crystal_cluster', 'poti_beast', (1, 8), 1, None, dirt)

# ================================================================== effects, sound, text
def fx():
    w.rp('animations/poti.animation.json', anims.emit()); w.img('textures/particle/poti_atlas.png', particles.atlas())
    for n, d in particles.DEFS.items(): w.rp(f'particles/poti_{n}.particle.json', d)
    w.img('font/glyph_E5.png', glyphs.sheet().resize((256, 256), Image.LANCZOS)); open(BP + '/scripts/data/glyphs.js', 'w').write('// Generated by tools/build.py: HUD glyphs (font/glyph_E5.png).\nexport const G = ' + json.dumps({k: chr(v) for k, v in glyphs.GLYPH.items()}, ensure_ascii=True, indent=1) + ';\n')
def sound(audio):
    from audio import synth
    if audio: synth.main(RP)
    w.rp('sounds/sound_definitions.json', {'format_version': '1.20.20', 'sound_definitions': synth.definitions()})
    V = dict(human=dict(hurt='game.player.hurt', death='game.player.die', step='step.grass'), beast=dict(hurt='mob.wolf.hurt', death='mob.wolf.death', step='mob.wolf.step'), stone=dict(hurt='hit.stone', death='dig.stone', step='mob.irongolem.walk'), spirit=dict(hurt='mob.vex.hurt', death='mob.vex.death'), bird=dict(hurt='mob.parrot.hurt', death='mob.parrot.death'), bug=dict(hurt='mob.spider.say', death='mob.spider.death', step='mob.spider.step'))
    M = dict(bandit='human', bandit_archer='human', rogue='human', demon='human', wraith='spirit', heaven_soldier='human', corrupted='spirit', heart_demon='spirit', bandit_king='human', general='spirit', magistrate='stone', emperor='human', crawler='bug', scorpion='bug', scorpion_empress='bug', sentinel='stone', eagle='bird', roc='bird', moth='spirit', serpent='bug', tortoise='stone', dragon='stone', maw='spirit', ape='beast', fox='beast', matriarch='beast')
    AMB = dict(wolf='poti.wolf_howl', fox='poti.fox_cry', matriarch='poti.fox_cry', eagle='poti.screech', scorpion='poti.chitter', crawler='poti.chitter', serpent='poti.hiss', panther='poti.beast_growl', ape='poti.beast_growl', dragon='poti.beast_growl', maw='poti.dark_pulse')
    ents = {}
    for c in D['ENEMIES'] + D['BEASTS'] + D['BOSSES']: m = c['model']; ev = dict(V[M.get(m, 'beast')]); ev.update({'ambient': AMB[m]} if m in AMB else {}); ents['poti:' + c['id']] = {'volume': .8, 'pitch': [.7, .85] if c in D['BOSSES'] else [.9, 1.1], 'events': ev}
    ents['poti:duelist'] = {'volume': .8, 'pitch': [.9, 1.1], 'events': V['human']}; w.rp('sounds.json', {'entity_sounds': {'entities': ents}})
def texts():
    for c in D['ENEMIES'] + D['BEASTS'] + D['BOSSES']: LANG[f"entity.poti:{c['id']}.name"] = c['name']; LANG[f"item.spawn_egg.entity.poti:{c['id']}.name"] = f"Spawn {c['name']}"
    LANG.update({'entity.poti:npc.name': 'Cultivator', 'entity.poti:duelist.name': 'Duelist', 'entity.poti:fx.name': 'Qi', 'entity.poti:seat.name': 'Lotus Seat', 'entity.poti:flying_sword.name': 'Flying Sword', 'action.interact.poti_talk': 'Talk', 'action.interact.poti_contract': 'Offer Contract', 'action.interact.poti_commune': 'Commune', 'action.interact.poti_meditate': 'Meditate', 'action.interact.poti_ride_sword': 'Mount Sword', 'pack.name': 'Path of the Immortal'})
    os.makedirs(RP + '/texts', exist_ok=True); os.makedirs(BP + '/texts', exist_ok=True); s = '\n'.join(f'{k}={v}' for k, v in sorted(LANG.items())) + '\n'
    for d in (RP, BP): open(d + '/texts/en_US.lang', 'w').write(s if d == RP else 'pack.name=Path of the Immortal\n'); w.j(d + '/texts/languages.json', ['en_US'])
if __name__ == '__main__':
    eggs, skins = BE.build(D, w); manifests(); blocks(); items(eggs); recipes(); world(); fx(); sound('--no-audio' not in sys.argv or not os.path.isdir(RP + '/sounds/poti')); texts()
    open(BP + '/scripts/data/skins.js', 'w').write('// Generated by tools/build.py: order of NPC skins (entity property poti:skin) and effect models (poti:kind).\nexport const SKINS = ' + json.dumps(skins) + ';\nexport const FX_KINDS = ' + json.dumps(BE.KINDS) + ';\n/** Natural variation of pitch per sound: 0.05 is five percent up or down. */\nexport const SOUND_VARY = ' + json.dumps(__import__('audio.synth', fromlist=['x']).variation()) + ';\n')
    n = sum(len(f) for _, _, f in os.walk(BP)); m = sum(len(f) for _, _, f in os.walk(RP)); print(f'BP {n} files, RP {m} files')
