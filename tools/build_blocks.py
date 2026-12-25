"""Block table -> BP block JSON, RP textures, loot, recipes. One row per block."""
from art import blocks_art as BA
PICK, AXE, SHOVEL, HOE = 'pickaxe', 'axe', 'shovel', 'hoe'
B = {}
def b(id, name, tex, tool=PICK, hard=1.6, sound='stone', color='#7f8a90', light=0, drop='self', cat=('construction', None), geo=None, render='opaque', **k):
    B[id] = dict(name=name, tex=tex, tool=tool, hard=hard, sound=sound, color=color, light=light, drop=drop, cat=cat, geo=geo, render=render, **k)
NAT = ('nature', None)
# ---- ores
for i, n, d, c, h, base in (('spirit_stone', 'Spirit Stone Ore', ('spirit_stone', 1, 3), '#5aa7d8', 2.4, 0), ('spirit_iron', 'Spirit Iron Ore', ('spirit_iron', 1, 1), '#b8c4cc', 2.6, 0), ('azure_jade', 'Azure Jade Ore', ('azure_jade', 1, 2), '#3fb891', 2.8, 0),
    ('star_metal', 'Star Metal Ore', ('star_metal', 1, 1), '#7a55c8', 4, 3), ('void_crystal', 'Void Crystal Ore', ('void_crystal', 1, 2), '#5c2ea0', 3.2, 4), ('immortal_jade', 'Immortal Jade Ore', ('immortal_jade', 1, 1), '#8ff0c0', 4, 5)):
    b(f'{i}_ore', n, f'{i}_ore', hard=h, color=c, light=base, drop=d, cat=NAT)
# ---- building
for i, n, c in (('jade_bricks', 'Jade Bricks', '#3f9e78'), ('jade_tiles', 'Jade Tiles', '#4fb58a'), ('azure_bricks', 'Cloudstone Bricks', '#8a96a4'), ('abyss_stone', 'Abyss Stone', '#241a33'), ('heaven_marble', 'Heavenly Marble', '#eef2f6'), ('heaven_tiles', 'Heavenly Tiles', '#f4f0dc'), ('immortal_jade_block', 'Immortal Jade Block', '#7fe0b4')): b(i, n, i, color=c, light=5 if 'immortal' in i else 0)
b('vermilion_planks', 'Vermilion Planks', 'vermilion_planks', AXE, 1.2, 'wood', '#a5322a')
for i, n, t, s, c in (('vermilion_pillar', 'Vermilion Pillar', AXE, 'wood', '#a5322a'), ('jade_pillar', 'Jade Pillar', PICK, 'stone', '#3f9e78')): b(i, n, {'up': i + '_top', 'down': i + '_top', '*': i}, t, 1.4, s, c)
for i, n, c in (('azure', 'Azure', '#2f6fb0'), ('gold', 'Golden', '#d8a83a'), ('dark', 'Slate', '#3a4048')):
    b(f'roof_{i}', f'{n} Roof Tiles', f'roof_{i}', color=c); b(f'roof_{i}_stairs', f'{n} Roof Slope', f'roof_{i}', color=c, geo='stairs', dir=True); b(f'roof_{i}_slab', f'{n} Roof Eave', f'roof_{i}', color=c, geo='slab', box=([-8, 0, -8], [16, 8, 16]))
b('lattice', 'Wooden Lattice', 'lattice', AXE, .6, 'wood', '#8a5a34', render='alpha_test', geo='pane', dir=True, box=([-8, 0, -1.5], [16, 16, 3]))
b('cloud_block', 'Solid Cloud', 'cloud_block', SHOVEL, .5, 'cloth', '#f8fbff')
# ---- terrain
b('abyss_turf', 'Abyss Turf', {'up': 'abyss_turf', 'down': 'abyss_stone', '*': 'abyss_turf_side'}, SHOVEL, .8, 'nylium', '#4a2a78', cat=NAT); b('immortal_turf', 'Immortal Turf', {'up': 'immortal_turf', 'down': 'heaven_marble', '*': 'immortal_turf_side'}, SHOVEL, .8, 'grass', '#6fd79a', cat=NAT)
b('blood_sand', 'Blood Sand', 'blood_sand', SHOVEL, .6, 'sand', '#b5552e', cat=NAT); b('war_soil', 'War-Torn Soil', 'war_soil', SHOVEL, .7, 'gravel', '#33302f', cat=NAT)
b('spirit_soil', 'Spirit Soil', {'up': 'spirit_soil', '*': 'spirit_soil_side'}, SHOVEL, .7, 'gravel', '#5b4630', cat=NAT); b('spirit_vein', 'Spirit Vein', 'spirit_vein', hard=5, color='#58c8ee', light=9, cat=NAT, drop=('spirit_stone', 4, 9))
b('spirit_log', 'Spirit Log', {'up': 'spirit_log_top', 'down': 'spirit_log_top', '*': 'spirit_log'}, AXE, 1.2, 'wood', '#d8dcd8', cat=NAT, tags=['log'])
for i, n, c in (('blossom', 'Spirit Blossom Leaves', '#f2a9c4'), ('ginkgo', 'Golden Ginkgo Leaves', '#e8c23c'), ('jade', 'Jade Leaves', '#62c792')): b(f'{i}_leaves', n, f'{i}_leaves', HOE, .25, 'grass', c, cat=NAT, render='alpha_test', drop='shears')
# ---- crystals and relics
for i, n, d, c in (('crimson', 'Crimson Crystal Cluster', ('crimson_crystal', 1, 2), '#d8433a'), ('frost', 'Frost Crystal Cluster', ('frost_essence', 1, 1), '#a8e4ff'), ('spirit', 'Spirit Crystal Cluster', ('spirit_stone', 2, 4), '#63dba0'), ('void', 'Void Crystal Cluster', ('void_crystal', 1, 2), '#8a4fe0')): b(f'{i}_crystal_cluster', n, f'{i}_crystal_cluster', hard=1.2, sound='amethyst_cluster', color=c, light=7, geo='cross', render='alpha_test', drop=d, cat=NAT, solid=False)
b('broken_blade', 'Broken Blade', 'broken_blade', hard=.8, sound='metal', geo='cross', render='alpha_test', cat=NAT, solid=False, drop=('spirit_iron', 0, 1))
b('rune_pillar', 'Rune Pillar', 'rune_pillar_0', hard=2.5, geo=None, rune=True, cat=('construction', None), comp={'poti:use': {}}, light=6)
# ---- functional blocks with custom models
def m(id, name, tool=PICK, hard=1.6, sound='stone', color='#888888', light=0, box=None, dir=False, comp=True, fixed=False, **k): b(id, name, None, tool, hard, sound, color, light, geo='model', box=box, dir=dir, comp={'poti:use': {}} if comp is True else comp, fixed=fixed, render='alpha_test', cat=('construction', None), **k)
m('alchemy_furnace', 'Alchemy Furnace', light=8, dir=True, sound='metal', color='#b88a3a'); m('refining_anvil', 'Spirit Refining Anvil', hard=2, dir=True, sound='anvil', color='#444a55', box=([-7, 0, -6], [14, 14, 12]))
m('root_monolith', 'Root-Examining Stele', light=7, dir=True, fixed=True, color='#5a6470'); m('meditation_cushion', 'Meditation Cushion', AXE, .5, 'cloth', '#7a4fc0', box=([-7, 0, -7], [14, 4, 14])); m('formation_core', 'Formation Core', light=9, color='#d8b04a', box=([-7, 0, -7], [14, 10, 14]))
m('formation_flag', 'Formation Flag', AXE, .4, 'wood', '#3f7fd0', dir=True, solid=False, comp=None, box=([-3, 0, -3], [6, 16, 6])); m('paper_lantern', 'Paper Lantern', AXE, .3, 'cloth', '#ff8a3a', light=14, comp=None, box=([-4, 1, -4], [8, 15, 8])); m('stone_lion', 'Guardian Lion', dir=True, comp=None, color='#8a8f96')
m('incense_burner', 'Incense Burner', sound='metal', light=4, color='#c89a3a', box=([-5, 0, -5], [10, 12, 10]), ticking=(60, 90), comp={'poti:use': {}, 'poti:burner': {}}); m('inheritance_altar', 'Inheritance Altar', light=8, dir=True, fixed=True); m('challenge_gong', 'Challenge Gong', dir=True, fixed=True, sound='metal', color='#c89a3a')
m('realm_gate', 'Realm Gate', light=12, dir=True, fixed=True, solid=False, color='#7a3ae0', box=([-8, 0, -2], [16, 16, 4])); m('jade_coffer', 'Jade Coffer', dir=True, fixed=True, sound='wood', color='#a5322a', box=([-7.5, 0, -5.5], [15, 12, 11])); m('sect_banner', 'Sect Banner', AXE, .5, 'wood', '#a5322a', dir=True, solid=False, box=([-4, 0, -4], [8, 16, 8]))
m('scroll_shelf', 'Scroll Shelf', AXE, 1, 'wood', '#8a5a34', dir=True)
def herbs(HERBS):
    for h in HERBS: b('herb_' + h['id'], h['name'] + ' (Plant)', f"herb_{h['id']}_2", None, .1, 'grass', '#5fae5a', geo='cross', render='alpha_test', cat=NAT, solid=False, light=7 if h['tier'] >= 4 else 0, herb=h['id'], drop=None, comp={'poti:herb': {}})

GEO = {}
def cubes_geo(name, cubes):
    def face(o, s):
        f = lambda u, v, w, h: {'uv': [u, v], 'uv_size': [w, h]}
        x, y, z = o; w, h, d = s; return {'north': f(8 - x - w, 16 - y - h, w, h), 'south': f(x + 8, 16 - y - h, w, h), 'east': f(z + 8, 16 - y - h, d, h), 'west': f(8 - z - d, 16 - y - h, d, h), 'up': f(x + 8, z + 8, w, d), 'down': f(x + 8, z + 8, w, d)}
    GEO[name] = {'description': {'identifier': 'geometry.poti.' + name, 'texture_width': 16, 'texture_height': 16, 'visible_bounds_width': 2, 'visible_bounds_height': 2.5, 'visible_bounds_offset': [0, .75, 0]}, 'bones': [{'name': 'block', 'pivot': [0, 0, 0], 'cubes': [{'origin': o, 'size': s, 'uv': face(o, s)} for o, s in cubes]}]}
    return 'geometry.poti.' + name
cubes_geo('stairs', [([-8, 0, -8], [16, 8, 16]), ([-8, 8, 0], [16, 8, 8])]); cubes_geo('slab', [([-8, 0, -8], [16, 8, 16])]); cubes_geo('pane', [([-8, 0, -1], [16, 16, 2])])

def rot(n): return [{'condition': f"q.block_state('minecraft:cardinal_direction') == '{d}'", 'components': {'minecraft:transformation': {'rotation': [0, a, 0]}}} for d, a in (('north', 0), ('west', 90), ('south', 180), ('east', -90))]
def to_json(id, o):
    c = {}; desc = {'identifier': 'poti:' + id, 'menu_category': {'category': o['cat'][0]}}; perms = []
    mats = (lambda t: {'*': {'texture': 'poti_' + t, 'render_method': o['render'], **({'ambient_occlusion': 0.0, 'face_dimming': False} if o['geo'] == 'cross' else {})}}) if not isinstance(o['tex'], dict) else (lambda t: {k: {'texture': 'poti_' + v, 'render_method': o['render']} for k, v in t.items()})
    if o['geo'] == 'model': c['minecraft:geometry'] = 'geometry.poti.block_' + id; c['minecraft:material_instances'] = {'*': {'texture': 'poti_block_' + id, 'render_method': 'alpha_test_single_sided' if False else 'alpha_test'}}
    else: c['minecraft:geometry'] = {'cross': 'minecraft:geometry.cross', None: 'minecraft:geometry.full_block'}.get(o['geo'], f"geometry.poti.{o['geo']}"); c['minecraft:material_instances'] = mats(o['tex'])
    if o.get('rune'):
        c['minecraft:material_instances'] = {'*': {'texture': 'poti_rune_pillar_off', 'render_method': 'opaque'}, 'up': {'texture': 'poti_rune_pillar_top'}, 'down': {'texture': 'poti_rune_pillar_top'}}
        desc['states'] = {'poti:rune': {'values': {'min': 0, 'max': 5}}, 'poti:lit': [True, False]}
        perms += [{'condition': f"q.block_state('poti:lit') && q.block_state('poti:rune') == {i}", 'components': {'minecraft:material_instances': {'*': {'texture': f'poti_rune_pillar_{i}', 'render_method': 'opaque'}, 'up': {'texture': 'poti_rune_pillar_top'}, 'down': {'texture': 'poti_rune_pillar_top'}}}} for i in range(6)]
    if o.get('herb'):
        desc['states'] = {'poti:growth': {'values': {'min': 0, 'max': 2}}}; desc['menu_category'] = {'category': 'none', 'is_hidden_in_commands': False}; h = o['herb']
        perms += [{'condition': f"q.block_state('poti:growth') == {i}", 'components': {'minecraft:material_instances': {'*': {'texture': f'poti_herb_{h}_{i}', 'render_method': 'alpha_test', 'ambient_occlusion': 0.0, 'face_dimming': False}}}} for i in range(3)]
        c['minecraft:placement_filter'] = {'conditions': [{'allowed_faces': ['up'], 'block_filter': [{'tags': "q.any_tag('dirt','grass','sand','snow','stone','poti:soil')"}, 'minecraft:grass_block', 'minecraft:dirt', 'minecraft:podzol', 'minecraft:mycelium', 'minecraft:snow', 'minecraft:moss_block', 'minecraft:sand', 'minecraft:red_sand', 'minecraft:coarse_dirt', 'minecraft:farmland', 'minecraft:mud', *('poti:' + x for x in ('spirit_soil', 'abyss_turf', 'immortal_turf', 'blood_sand', 'war_soil', 'cloud_block', 'heaven_marble', 'abyss_stone'))]}]}
        c['minecraft:liquid_detection'] = {'detection_rules': [{'liquid_type': 'water', 'on_liquid_touches': 'popped'}]}
    if o.get('dir'): desc['traits'] = {'minecraft:placement_direction': {'enabled_states': ['minecraft:cardinal_direction'], 'y_rotation_offset': 180}}; perms += rot(id)
    if o['geo'] == 'cross': c['minecraft:collision_box'] = False; c['minecraft:selection_box'] = {'origin': [-6, 0, -6], 'size': [12, 13, 12]}
    elif o['geo'] == 'stairs': c['minecraft:collision_box'] = [{'origin': [-8, 0, -8], 'size': [16, 8, 16]}, {'origin': [-8, 8, 0], 'size': [16, 8, 8]}]; c['minecraft:light_dampening'] = 0
    elif o.get('box'):
        og, sz = o['box']; c['minecraft:selection_box'] = {'origin': og, 'size': sz}; c['minecraft:collision_box'] = {'origin': og, 'size': sz} if o.get('solid', True) else False
    elif not o.get('solid', True): c['minecraft:collision_box'] = False
    if o['geo'] or o['render'] != 'opaque': c['minecraft:light_dampening'] = 0
    if o['light']: c['minecraft:light_emission'] = o['light']
    c['minecraft:map_color'] = o['color']
    if o.get('fixed'): c['minecraft:destructible_by_mining'] = False; c['minecraft:destructible_by_explosion'] = False
    else:
        c['minecraft:destructible_by_mining'] = {'seconds_to_destroy': round(o['hard'] * 2.4, 2), **({'item_specific_speeds': [{'item': {'tags': f"q.any_tag('minecraft:is_{o['tool']}')"}, 'destroy_speed': o['hard'] * .5}]} if o['tool'] else {})}; c['minecraft:destructible_by_explosion'] = {'explosion_resistance': 6 if o['tool'] == PICK else 1}
    tags = (o.get('tags') or []) + ([f"minecraft:is_{o['tool']}_item_destructible"] if o['tool'] else []) + (['poti:soil', 'dirt'] if id in ('spirit_soil', 'abyss_turf', 'immortal_turf', 'war_soil') else [])
    if tags: c['minecraft:tags'] = tags
    if o['drop'] != 'self': c['minecraft:loot'] = f'loot_tables/poti/blocks/{id}.json'
    if o.get('ticking'): c['minecraft:tick'] = {'interval_range': list(o['ticking']), 'looping': True}
    for k, v in (o.get('comp') or {}).items(): c[k] = v
    c['minecraft:display_name'] = f'tile.poti:{id}.name'
    j = {'format_version': '1.26.50', 'minecraft:block': {'description': desc, 'components': c}}
    if perms: j['minecraft:block']['permutations'] = perms
    return j
def loot(id, o):
    d = o['drop']
    if d == 'self': return None
    if d is None or d == 'shears': return {'pools': [] if d is None else [{'rolls': 1, 'conditions': [{'condition': 'match_tool', 'item': 'minecraft:shears'}], 'entries': [{'type': 'item', 'name': 'poti:' + id}]}]}
    i, a, b_ = d; return {'pools': [{'rolls': 1, 'entries': [{'type': 'item', 'name': 'poti:' + i, 'functions': [{'function': 'set_count', 'count': {'min': a, 'max': b_}}]}]}]}
