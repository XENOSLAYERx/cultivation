"""Creature table -> behaviour entities, client entities, geometry, textures, render controllers."""
import numpy as np
from PIL import Image
from art import anims
from art.model import render
from art.humanoids import humanoid, SKINS, FOES
from art.creatures_art import CREATURE_MODELS
from art.fx_art import fx, KINDS, flying_sword, SETS, robe
FV = '1.26.50'; CFV = '1.10.0'
is_ = lambda fam, who='other', op=None: {'test': 'is_family', 'subject': who, 'value': fam, **({'operator': op} if op else {})}
item = lambda n: {'test': 'has_equipment', 'subject': 'other', 'domain': 'hand', 'value': n}
SCALES = (60, 75, 90, 100, 115, 130, 150, 175)

def emissive(tex, glow):
    """entity_emissive_alpha: alpha 255 = lit normally, ~3 = full bright, 0 = cut out."""
    a = np.array(tex)
    if glow is not None: a[np.array(glow)[..., 3] > 0, 3] = 3
    a[a[..., 3] == 0] = 0; return Image.fromarray(a, 'RGBA')
def radiant(tex):
    a = np.array(tex).astype(float); l = (a[..., :3] @ [.3, .55, .15] / 255)[..., None]; g = np.array([[255, 214, 110]]) * np.clip(l * 1.5, 0, 1) + 40 * l; a[..., :3] = np.clip(a[..., :3] * .45 + g * .62, 0, 255); return Image.fromarray(a.astype(np.uint8), 'RGBA')
def portrait(geo, tex, glow, size=64, yaw=28, pitch=8):
    k = 3; im = np.array(render(geo, tex, size * k, yaw, pitch, bg=(1, 2, 3), glow=glow)); m = (im == [1, 2, 3]).all(-1); ys, xs = np.where(~m); im = np.dstack([im, np.where(m, 0, 255).astype(np.uint8)]); c = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; s = max(c.shape[:2]); o = np.zeros((s, s, 4), np.uint8); y, x = (s - c.shape[0]) // 2, (s - c.shape[1]) // 2; o[y:y + c.shape[0], x:x + c.shape[1]] = c
    p = Image.fromarray(o, 'RGBA').convert('RGBa').resize((size, size), Image.LANCZOS).convert('RGBA'); a = np.array(p); a[..., 3] = np.where(a[..., 3] > 110, 255, 0); return Image.fromarray(a, 'RGBA')

# ------------------------------------------------------------------ behaviour side
def base(w, h, hp, speed, fams, heavy=False, atk=3, fly=False, big=False):
    c = {'minecraft:type_family': {'family': fams}, 'minecraft:collision_box': {'width': w, 'height': h}, 'minecraft:health': {'value': hp, 'max': hp}, 'minecraft:movement': {'value': speed}, 'minecraft:attack': {'damage': atk}, 'minecraft:physics': {}, **({} if big else {'minecraft:pushable_by_entity': {}, 'minecraft:pushable_by_block': {}}), 'minecraft:follow_range': {'value': 40 if big else 26, 'max': 48}, 'minecraft:jump.static': {}, 'minecraft:nameable': {'always_show': False, 'allow_name_tag_renaming': False}, 'minecraft:knockback_resistance': {'value': 1.0 if big else (.7 if heavy else .1)}, 'minecraft:breathable': {'total_supply': 15, 'suffocate_time': 0, 'breathes_water': True}, 'minecraft:behavior.look_at_player': {'priority': 8, 'look_distance': 10, 'probability': .02}, 'minecraft:behavior.random_look_around': {'priority': 9}, 'minecraft:conditional_bandwidth_optimization': {}, 'minecraft:experience_reward': {'on_death': 'q.last_hit_by_player ? 3 : 0'}}
    if fly: c.update({'minecraft:flying_speed': {'value': speed * .9}, 'minecraft:can_fly': {}, 'minecraft:movement.hover': {}, 'minecraft:navigation.hover': {'can_path_over_water': True, 'can_sink': False, 'can_pass_doors': False, 'can_path_from_air': True, 'avoid_water': True, 'avoid_damage_blocks': True}, 'minecraft:behavior.random_hover': {'priority': 7, 'xz_dist': 9, 'y_dist': 5, 'y_offset': 2, 'interval': 1, 'hover_height': {'min': 2, 'max': 6}}, 'minecraft:damage_sensor': {'triggers': [{'cause': 'fall', 'deals_damage': 'no'}]}})
    else: c.update({'minecraft:movement.basic': {}, 'minecraft:navigation.walk': {'can_path_over_water': True, 'avoid_water': True, 'avoid_damage_blocks': True, 'can_open_doors': False, 'can_pass_doors': True}, 'minecraft:behavior.float': {'priority': 0}, 'minecraft:behavior.random_stroll': {'priority': 7, 'speed_multiplier': .7, 'interval': 90}, 'minecraft:damage_sensor': {'triggers': [{'cause': 'fall', 'on_damage': {'filters': {'test': 'actor_health', 'subject': 'self', 'operator': '<', 'value': -1}}, 'deals_damage': 'no'}] if big else [{'cause': 'none', 'deals_damage': 'yes'}]}})
    if not big and not fly: del c['minecraft:damage_sensor']
    return c
def hunter(targets, r=18, must_see=True, prio=2): return {'minecraft:behavior.nearest_attackable_target': {'priority': prio, 'must_see': must_see, 'must_see_forget_duration': 12, 'reselect_targets': True, 'within_radius': r, 'entity_types': [{'filters': {'any_of': [is_(t) for t in targets]}, 'max_dist': r}]}}
def melee(speed=1.2, reach=None, prio=3): return {'minecraft:behavior.melee_box_attack': {'priority': prio, 'speed_multiplier': speed, 'track_target': True, 'cooldown_time': 1.1, 'horizontal_reach': reach or .8}}
def hurt_by(alert=False, exclude=None): return {'minecraft:behavior.hurt_by_target': {'priority': 1, 'entity_types': [{'filters': {'none_of': [is_(f) for f in exclude]}, 'max_dist': 40}] if exclude else [{'filters': is_('mob'), 'max_dist': 40}, {'filters': is_('player'), 'max_dist': 40}]}}
WILD = {'minecraft:despawn': {'despawn_from_distance': {'min_distance': 40, 'max_distance': 84}, 'min_range_random_chance': 400}}
def scale_groups(): return {f'poti:scale_{s}': {'minecraft:scale': {'value': s / 100}} for s in SCALES}
def scale_events(): return {f'poti:scale_{s}': {'remove': {'component_groups': [f'poti:scale_{o}' for o in SCALES if o != s]}, 'add': {'component_groups': [f'poti:scale_{s}']}} for s in SCALES}
prop = lambda t, r, d, sync=True: {'type': t, 'range': r, 'default': d, 'client_sync': sync}
def ent(id, comps, groups=None, events=None, props=None, egg=True):
    d = {'identifier': 'poti:' + id, 'is_spawnable': egg, 'is_summonable': True}
    if props: d['properties'] = {'poti:' + k: v for k, v in props.items()}
    e = {'description': d, 'components': comps}
    if groups: e['component_groups'] = groups
    if events: e['events'] = events
    return {'format_version': FV, 'minecraft:entity': e}

def enemy(e):
    big = e.get('heavy'); w, h = (1.5, 2.9) if big else (.6, 1.95); 
    if e['id'] == 'abyss_crawler': w, h = 1.2, .9
    ally = e.get('ally'); fams = ['poti', 'mob'] + (['poti_ally'] if ally else ['poti_enemy', 'monster']) + (['undead'] if e.get('undead') else []) + (['poti_bandit'] if 'bandit' in e['id'] else [])
    c = base(w, h, e['hp'], e['speed'], fams, big, fly=False); c.update(hunter(['poti_enemy', 'monster'] if ally else ['player', 'poti_ally'], 20)); c.update(hurt_by(True, ['poti_ally', 'player'] if ally else ['poti_enemy']))
    if e.get('ranged'): c['minecraft:behavior.ranged_attack'] = {'priority': 3, 'attack_interval': {'min': 2.2, 'max': 3.4}, 'attack_range': {'min': 0.0, 'max': 16.0}, 'speed_multiplier': 1.0}; c['minecraft:shooter'] = {'def': 'minecraft:arrow'}; c['minecraft:equipment'] = {'table': 'loot_tables/poti/equip/bow.json', 'slot_drop_chance': [{'slot': 'slot.weapon.mainhand', 'drop_chance': 0}]}
    else: c.update(melee(1.2, 1.4 if big else .9))
    if e.get('undead') or e['id'] in ('abyss_crawler', 'heavenly_soldier', 'corrupted_immortal', 'tomb_sentinel', 'spectral_soldier'): c['minecraft:fire_immune'] = {}
    if ally: c['minecraft:transient'] = {}; c['minecraft:experience_reward'] = {'on_death': '0'}
    g = scale_groups(); g['poti:wild'] = WILD; g['poti:persist'] = {'minecraft:persistent': {}}
    ev = scale_events(); ev['minecraft:entity_spawned'] = {'add': {'component_groups': [] if ally else ['poti:wild']}}; ev['poti:persist'] = {'remove': {'component_groups': ['poti:wild']}, 'add': {'component_groups': ['poti:persist']}}
    return ent(e['id'], c, g, ev, {'state': prop('int', [0, 3], 0)}, not ally)

RIDE = {'cloud_wolf': 1.0, 'flamehorn_deer': 1.35, 'jade_tortoise': 1.05, 'jade_qilin': 1.5, 'earth_dragon': 2.1, 'crimson_scorpion': .8, 'shadow_panther': .95}
def beast(b):
    w, h = b['size']; fly = b.get('flying'); c = base(w, h, b['hp'], b['speed'], ['poti', 'poti_beast', 'mob'], b.get('heavy'), fly=fly)
    c.update(melee(1.25, max(.8, w * .6)))
    if b['el'] in ('fire', 'yang'): c['minecraft:fire_immune'] = {}
    wild = {**WILD, 'minecraft:type_family': {'family': ['poti', 'poti_beast', 'poti_wild', 'mob'] + ([] if b.get('neutral') else ['monster'])}, **hurt_by(not b.get('neutral'), ['poti_enemy']), 'minecraft:interact': {'interactions': [{'on_interact': {'filters': {'all_of': [is_('player'), item('poti:contract_talisman')]}}, 'interact_text': 'action.interact.poti_contract', 'swing': True}]}}
    if not b.get('neutral'): wild.update(hunter(['player', 'poti_ally'], 14))
    comp = {'minecraft:type_family': {'family': ['poti', 'poti_beast', 'poti_ally', 'mob']}, 'minecraft:persistent': {}, 'minecraft:behavior.owner_hurt_by_target': {'priority': 1, 'entity_types': [{'filters': is_('poti_ally', op='!=')}]}, 'minecraft:behavior.owner_hurt_target': {'priority': 2, 'entity_types': [{'filters': is_('poti_ally', op='!=')}]}, 'minecraft:is_tamed': {}, 'minecraft:damage_sensor': {'triggers': [{'cause': 'fall', 'deals_damage': 'no'}, {'cause': 'suffocation', 'deals_damage': 'no'}]}, 'minecraft:interact': {'interactions': [{'on_interact': {'filters': {'all_of': [is_('player'), {'test': 'is_sneak_held', 'subject': 'other', 'value': True}]}}, 'interact_text': 'action.interact.poti_commune', 'swing': False}]}}
    g = scale_groups(); g['poti:wild'] = wild; g['poti:persist'] = {'minecraft:persistent': {}}; g['poti:companion'] = comp; g['poti:tameable'] = {'minecraft:tameable': {'probability': 0, 'tame_items': []}}; g['poti:follow'] = {'minecraft:behavior.follow_owner': {'priority': 5, 'speed_multiplier': 1.35, 'start_distance': 8, 'stop_distance': 3, 'can_teleport': True}}; g['poti:stay'] = {'minecraft:movement': {'value': 0}}
    if fly: g['poti:stay']['minecraft:flying_speed'] = {'value': 0}
    if b['id'] in RIDE: g['poti:mount'] = {'minecraft:rideable': {'seat_count': 1, 'family_types': ['player'], 'interact_text': 'action.interact.ride.horse', 'seats': [{'position': [0, round(RIDE[b['id']] * .82, 2), -.1]}]}, 'minecraft:input_ground_controlled': {}, 'minecraft:variable_max_auto_step': {'base_value': 1.1, 'controlled_value': 1.1, 'jump_prevented_value': .6}}
    ev = scale_events(); ev['minecraft:entity_spawned'] = {'add': {'component_groups': ['poti:wild', 'poti:tameable']}}; ev['poti:companion'] = {'remove': {'component_groups': ['poti:wild', 'poti:persist']}, 'add': {'component_groups': ['poti:companion', 'poti:follow']}}
    ev['poti:follow'] = {'remove': {'component_groups': ['poti:stay']}, 'add': {'component_groups': ['poti:follow']}}; ev['poti:stay'] = {'remove': {'component_groups': ['poti:follow']}, 'add': {'component_groups': ['poti:stay']}}; ev['poti:persist'] = {'add': {'component_groups': ['poti:persist']}}
    if b['id'] in RIDE: ev['poti:mount'] = {'add': {'component_groups': ['poti:mount']}}; ev['poti:dismount'] = {'remove': {'component_groups': ['poti:mount']}}
    return ent(b['id'], c, g, ev, {'variant': prop('int', [0, 2], 0), 'stage': prop('int', [1, 3], 2), 'state': prop('int', [0, 3], 0)})
def boss(b):
    w, h = b['size']; fly = b.get('flying'); c = base(w, h, b['hp'], b['speed'], ['poti', 'poti_enemy', 'poti_boss', 'monster', 'mob'], True, fly=fly, big=True); c.update(hunter(['player', 'poti_ally'], 40, False)); c.update(hurt_by(False, ['poti_enemy'])); c.update(melee(1.15, max(1.2, w * .55)))
    c['minecraft:damage_sensor'] = {'triggers': [{'cause': k, 'deals_damage': 'no'} for k in ('fall', 'suffocation', 'drowning', 'campfire', 'magma', 'freezing', 'contact')]}
    c.update({'minecraft:fire_immune': {}, 'minecraft:persistent': {}, 'minecraft:boss': {'should_darken_sky': False, 'hud_range': 48, 'name': f"entity.poti:{b['id']}.name"}, 'minecraft:experience_reward': {'on_death': 'q.last_hit_by_player ? 60 : 0'}, 'minecraft:variable_max_auto_step': {'base_value': 1.1, 'controlled_value': 1.1, 'jump_prevented_value': .6}})
    g = scale_groups(); g['poti:rooted'] = {'minecraft:movement': {'value': 0}, **({'minecraft:flying_speed': {'value': 0}} if fly else {})}; g['poti:fury'] = {'minecraft:movement': {'value': round(b['speed'] * 1.25, 3)}, **({'minecraft:flying_speed': {'value': round(b['speed'] * 1.15, 3)}} if fly else {})}
    ev = scale_events(); ev.update({'poti:root': {'add': {'component_groups': ['poti:rooted']}}, 'poti:unroot': {'remove': {'component_groups': ['poti:rooted']}}, 'poti:fury': {'add': {'component_groups': ['poti:fury']}}})
    return ent(b['id'], c, g, ev, {'state': prop('int', [0, 3], 0), 'variant': prop('int', [0, 2], 0)})
def npc():
    c = {'minecraft:type_family': {'family': ['poti', 'poti_npc', 'mob']}, 'minecraft:collision_box': {'width': .6, 'height': 1.9}, 'minecraft:health': {'value': 40, 'max': 40}, 'minecraft:movement': {'value': 0}, 'minecraft:physics': {}, 'minecraft:persistent': {}, 'minecraft:fire_immune': {}, 'minecraft:knockback_resistance': {'value': 1}, 'minecraft:breathable': {'total_supply': 15, 'suffocate_time': 0, 'breathes_water': True}, 'minecraft:damage_sensor': {'triggers': [{'cause': 'all', 'deals_damage': 'no'}]}, 'minecraft:nameable': {'always_show': True, 'allow_name_tag_renaming': False}, 'minecraft:navigation.walk': {}, 'minecraft:movement.basic': {}, 'minecraft:jump.static': {}, 'minecraft:behavior.look_at_player': {'priority': 1, 'look_distance': 8, 'probability': .2}, 'minecraft:behavior.random_look_around': {'priority': 2}, 'minecraft:interact': {'interactions': [{'on_interact': {'filters': is_('player')}, 'interact_text': 'action.interact.poti_talk', 'swing': False}]}, 'minecraft:conditional_bandwidth_optimization': {}}
    return ent('npc', c, None, None, {'skin': prop('int', [0, len(SKINS) - 1], 0)}, False)
def duelist():
    c = base(.6, 1.95, 130, .30, ['poti', 'poti_enemy', 'poti_duelist', 'mob']); c.update(hunter(['player', 'poti_ally'], 32, False)); c.update(melee(1.25, .9)); c['minecraft:transient'] = {}; c['minecraft:experience_reward'] = {'on_death': '0'}; c['minecraft:fire_immune'] = {}; c['minecraft:damage_sensor'] = {'triggers': [{'cause': 'fall', 'deals_damage': 'no'}]}; c['minecraft:nameable'] = {'always_show': True, 'allow_name_tag_renaming': False}
    return ent('duelist', c, scale_groups(), scale_events(), {'skin': prop('int', [0, len(SKINS) - 1], 0), 'state': prop('int', [0, 3], 0)}, False)
def ghostly(id, w, h, props, extra=None, groups=None, events=None): return ent(id, {'minecraft:type_family': {'family': ['poti', 'poti_fx', 'inanimate']}, 'minecraft:collision_box': {'width': w, 'height': h}, 'minecraft:health': {'value': 1, 'max': 1}, 'minecraft:physics': {'has_gravity': False, 'has_collision': False}, 'minecraft:damage_sensor': {'triggers': [{'cause': 'all', 'deals_damage': 'no'}]}, 'minecraft:fire_immune': {}, 'minecraft:transient': {}, 'minecraft:conditional_bandwidth_optimization': {}, **(extra or {})}, groups, events, props, False)
def fx_entity(): f = lambda a, b, d: prop('float', [float(a), float(b)], float(d)); return ghostly('fx', .1, .1, {'kind': prop('int', [0, len(KINDS) - 1], 0), 'motion': prop('int', [0, 6], 0), 'life': f(0, 120, 2), 'size': f(0, 24, 0), 'pitch': f(-180, 180, 0), 'yaw': f(-360, 360, 0), 'roll': f(-360, 360, 0), 'speed': f(0, 60, 1), 'height': f(0, 40, 0), 'r': f(0, 1, 1), 'g': f(0, 1, 1), 'b': f(0, 1, 1)}, {'minecraft:timer': {'looping': False, 'time': 100, 'time_down_event': {'event': 'poti:gone'}}}, {'poti:gone': {'minecraft:instant_despawn': {}}}, {'poti:gone': {'add': {'component_groups': ['poti:gone']}}})
def seat(): return ghostly('seat', .3, .2, {'r': prop('float', [0., 1.], .4), 'g': prop('float', [0., 1.], .9), 'b': prop('float', [0., 1.], .8), 'power': prop('float', [0., 4.], 1.)}, {'minecraft:rideable': {'seat_count': 1, 'family_types': ['player'], 'interact_text': 'action.interact.poti_meditate', 'seats': [{'position': [0, .02, 0]}]}})
def fsword():
    return ent('flying_sword', {'minecraft:type_family': {'family': ['poti', 'poti_fx', 'inanimate']}, 'minecraft:collision_box': {'width': .9, 'height': .5}, 'minecraft:health': {'value': 20, 'max': 20}, 'minecraft:physics': {'has_gravity': False}, 'minecraft:damage_sensor': {'triggers': [{'cause': 'all', 'deals_damage': 'no'}]}, 'minecraft:fire_immune': {}, 'minecraft:transient': {}, 'minecraft:can_fly': {}, 'minecraft:flying_speed': {'value': .055}, 'minecraft:movement': {'value': .055}, 'minecraft:movement.hover': {}, 'minecraft:navigation.float': {'can_path_over_water': True}, 'minecraft:free_camera_controlled': {'strafe_speed_modifier': .8, 'backwards_movement_modifier': .5}, 'minecraft:vertical_movement_action': {'vertical_velocity': .42}, 'minecraft:body_rotation_always_follows_head': {}, 'minecraft:rideable': {'seat_count': 1, 'family_types': ['player'], 'interact_text': 'action.interact.poti_ride_sword', 'seats': [{'position': [0, .42, 0]}]}, 'minecraft:conditional_bandwidth_optimization': {}},
        {'poti:swift': {'minecraft:flying_speed': {'value': .08}, 'minecraft:movement': {'value': .08}}, 'poti:divine': {'minecraft:flying_speed': {'value': .11}, 'minecraft:movement': {'value': .11}}}, {'poti:swift': {'add': {'component_groups': ['poti:swift']}}, 'poti:divine': {'add': {'component_groups': ['poti:divine']}}}, None, False)

# ------------------------------------------------------------------ client side
HUMAN = {'bandit': 'armed', 'bandit_archer': 'bow', 'rogue': 'armed', 'demon': 'armed', 'wraith': 'armed', 'heaven_soldier': 'armed', 'corrupted': 'armed', 'heart_demon': 'armed', 'bandit_king': 'armed', 'general': 'armed', 'magistrate': 'armed', 'emperor': 'armed'}
def client(id, mats, tex, geos, anims_, animate, rc, pre=None, egg=None, extra=None):
    d = {'identifier': 'poti:' + id, 'materials': mats, 'textures': tex, 'geometry': geos, 'scripts': {'animate': animate, **({'pre_animation': pre} if pre else {})}, 'animations': anims_, 'render_controllers': rc, **(extra or {})}
    if egg: d['spawn_egg'] = {'texture': egg, 'texture_index': 0}
    return {'format_version': CFV, 'minecraft:client_entity': {'description': d}}
def family_anims(model):
    fam = 'human' if model in HUMAN else model; acts = anims.FAMILY_ACTIONS[fam]; A = {a: f'animation.poti.{fam}.{a}' for a in acts}; A['look'] = 'animation.common.look_at_target'; A['rise'] = 'animation.poti.spawn.rise'
    loops = ['idle', 'walk', {'attack': 'v.attack_time > 0'}] if fam != 'human' else ['idle', 'walk', *([{'bow': 'q.has_target'}, 'armed'] if HUMAN.get(model) == 'bow' else ['armed']), {'attack': 'v.attack_time > 0'}]
    if fam == 'maw': pass
    else: loops.append('look')
    if model == 'sentinel': loops = [{'statue': "q.property('poti:state') == 1"}, {'idle': "q.property('poti:state') != 1"}, {'walk': "q.property('poti:state') != 1"}, {'attack': 'v.attack_time > 0'}, {'look': "q.property('poti:state') != 1"}]
    if model == 'dragon' : loops = [{'sleep': "q.property('poti:state') == 1"}, {'idle': "q.property('poti:state') != 1"}, {'walk': "q.property('poti:state') != 1"}, {'attack': 'v.attack_time > 0'}, {'look': "q.property('poti:state') != 1"}]
    if model == 'tortoise': loops = [{'hide': "q.property('poti:state') == 1"}, 'idle', 'walk', {'attack': 'v.attack_time > 0'}]
    keep = {(k if isinstance(k, str) else next(iter(k))) for k in loops}; A = {k: v for k, v in A.items() if k in keep or fam != 'human'}
    return A, loops
def model_for(name): return humanoid(name, **FOES[name]) if name in FOES else CREATURE_MODELS[name]()

def build(data, w):
    """w: writer with .bp(path,json) .rp(path,json) .img(path,image)"""
    done = {}; look_ok = {}
    def art(model):
        if model in done: return done[model]
        m = model_for(model); g = m.geo(); t, gl = m.paint(); w.rp(f'models/entity/poti/{model}.geo.json', {'format_version': '1.12.0', 'minecraft:geometry': [g]}); tx = emissive(t, gl); w.img(f'textures/entity/poti/{model}.png', tx); w.img(f'textures/ui/poti/face/{model}.png', portrait(g, t, gl)); done[model] = (g, tx, gl is not None, t, gl, m); return done[model]
    E, BE, BO = data['ENEMIES'], data['BEASTS'], data['BOSSES']; eggs = {}
    def egg(id, model):
        g, tx, _, t, gl, m = art(model); im = portrait(g, t, gl, 32); w.img(f'textures/items/poti/egg_{id}.png', im); eggs['poti_egg_' + id] = f'textures/items/poti/egg_{id}'; return 'poti_egg_' + id
    for e in E:
        g, tx, glow, *_ = art(e['model']); w.bp(f"entities/{e['id']}.json", enemy(e)); A, L = family_anims(e['model']); w.rp(f"entity/poti/{e['id']}.entity.json", client(e['id'], {'default': 'entity_emissive_alpha' if glow else 'entity_alphatest'}, {'default': f"textures/entity/poti/{e['model']}"}, {'default': g['description']['identifier']}, A, L, ['controller.render.poti.ghost' if e.get('ally') else 'controller.render.poti.simple'], egg=None if e.get('ally') else egg(e['id'], e['model'])))
    for b in BE:
        g, tx, glow, *_ = art(b['model']); w.img(f"textures/entity/poti/{b['model']}_radiant.png", radiant(tx)); w.bp(f"entities/{b['id']}.json", beast(b)); A, L = family_anims(b['model']); w.rp(f"entity/poti/{b['id']}.entity.json", client(b['id'], {'default': 'entity_emissive_alpha' if glow else 'entity_alphatest'}, {'default': f"textures/entity/poti/{b['model']}", 'radiant': f"textures/entity/poti/{b['model']}_radiant"}, {'default': g['description']['identifier']}, A, L, ['controller.render.poti.beast'], egg=egg(b['id'], b['model'])))
    for b in BO:
        g, tx, glow, *_ = art(b['model']); w.bp(f"entities/{b['id']}.json", boss(b)); A, L = family_anims(b['model']); w.rp(f"entity/poti/{b['id']}.entity.json", client(b['id'], {'default': 'entity_emissive_alpha' if glow else 'entity_alphatest'}, {'default': f"textures/entity/poti/{b['model']}"}, {'default': g['description']['identifier']}, A, L, ['controller.render.poti.boss'], egg=egg(b['id'], b['model'])))
    # people: one entity, many silhouettes
    geos, texs, sk = {}, {}, list(SKINS)
    for i, s in enumerate(sk):
        m = humanoid('npc_' + s, **SKINS[s]); g = m.geo(); t, gl = m.paint(); w.rp(f'models/entity/poti/npc_{s}.geo.json', {'format_version': '1.12.0', 'minecraft:geometry': [g]}); w.img(f'textures/entity/poti/npc_{s}.png', emissive(t, gl)); w.img(f'textures/ui/poti/face/{s}.png', portrait(g, t, gl)); geos[f's{i}'] = g['description']['identifier']; texs[f's{i}'] = f'textures/entity/poti/npc_{s}'
    ha = {a: f'animation.poti.human.{a}' for a in ('idle', 'walk', 'attack', 'armed')}; ha['look'] = 'animation.common.look_at_target'
    w.bp('entities/npc.json', npc()); w.rp('entity/poti/npc.entity.json', client('npc', {'default': 'entity_emissive_alpha'}, texs, geos, ha, ['idle', 'look'], ['controller.render.poti.npc']))
    w.bp('entities/duelist.json', duelist()); w.rp('entity/poti/duelist.entity.json', client('duelist', {'default': 'entity_emissive_alpha'}, texs, geos, ha, ['idle', 'walk', 'armed', {'attack': 'v.attack_time > 0'}, 'look'], ['controller.render.poti.npc']))
    # effects
    fg, ft = {}, {}
    for i, k in enumerate(KINDS):
        m = fx(k); g = m.geo(); t, _ = m.paint(); a = np.array(t); a[a[..., 3] == 0] = 0; w.rp(f'models/entity/poti/fx_{k}.geo.json', {'format_version': '1.12.0', 'minecraft:geometry': [g]}); w.img(f'textures/entity/poti/fx_{k}.png', Image.fromarray(a, 'RGBA')); fg[f'k{i}'] = g['description']['identifier']; ft[f'k{i}'] = f'textures/entity/poti/fx_{k}'
    w.bp('entities/fx.json', fx_entity()); w.rp('entity/poti/fx.entity.json', client('fx', {'default': 'entity_alphablend'}, ft, fg, {'base': 'animation.poti.fx.base'}, ['base'], ['controller.render.poti.fx'], pre=["variable.fade = math.clamp((q.property('poti:life') - q.life_time) * 4.0, 0.0, 1.0) * math.clamp(q.life_time * 8.0, 0.0, 1.0);"]))
    w.bp('entities/seat.json', seat()); w.rp('entity/poti/seat.entity.json', client('seat', {'default': 'entity_alphablend'}, {'default': 'textures/entity/poti/fx_seat'}, {'default': 'geometry.poti.fx_seat'}, {'base': 'animation.poti.seat.base'}, ['base'], ['controller.render.poti.seat']))
    m = flying_sword(); g = m.geo(); t, gl = m.paint(); w.rp('models/entity/poti/flying_sword.geo.json', {'format_version': '1.12.0', 'minecraft:geometry': [g]}); w.img('textures/entity/poti/flying_sword.png', emissive(t, gl)); w.bp('entities/flying_sword.json', fsword()); w.rp('entity/poti/flying_sword.entity.json', client('flying_sword', {'default': 'entity_emissive_alpha'}, {'default': 'textures/entity/poti/flying_sword'}, {'default': 'geometry.poti.flying_sword'}, {'fly': 'animation.poti.sword.fly'}, ['fly'], ['controller.render.poti.simple']))
    P = lambda n: f"q.property('poti:{n}')"; S = lambda geo='Geometry.default', tex='Texture.default', **k: {'geometry': geo, 'materials': [{'*': 'Material.default'}], 'textures': [tex], **k}
    w.rp('render_controllers/poti.render_controllers.json', {'format_version': '1.8.0', 'render_controllers': {
        'controller.render.poti.simple': S(), 'controller.render.poti.ghost': S(overlay_color={'r': .35, 'g': .75, 'b': 1.0, 'a': .45}),
        'controller.render.poti.boss': S(overlay_color={'r': 1.0, 'g': .25, 'b': .1, 'a': f"{P('state')} >= 2 ? 0.10 + 0.08 * math.sin(q.life_time * 240) : 0.0"}),
        'controller.render.poti.beast': {**S(tex=f"Array.skins[{P('variant')} > 0 ? 1 : 0]"), 'arrays': {'textures': {'Array.skins': ['Texture.default', 'Texture.radiant']}}},
        'controller.render.poti.npc': {'arrays': {'textures': {'Array.t': [f'Texture.s{i}' for i in range(len(sk))]}, 'geometries': {'Array.g': [f'Geometry.s{i}' for i in range(len(sk))]}}, **S(f"Array.g[{P('skin')}]", f"Array.t[{P('skin')}]")},
        'controller.render.poti.fx': {'arrays': {'textures': {'Array.t': [f'Texture.k{i}' for i in range(len(KINDS))]}, 'geometries': {'Array.g': [f'Geometry.k{i}' for i in range(len(KINDS))]}}, **S(f"Array.g[{P('kind')}]", f"Array.t[{P('kind')}]", ignore_lighting=True, color={'r': P('r'), 'g': P('g'), 'b': P('b'), 'a': 'variable.fade'})},
        'controller.render.poti.seat': S(ignore_lighting=True, color={'r': P('r'), 'g': P('g'), 'b': P('b'), 'a': "0.75 + 0.2 * math.sin(q.life_time * 90)"})}})
    # robes
    for sid in SETS:
        for slot, layer in (('crown', 'helmet'), ('robe', 'chest'), ('sash', 'leg'), ('boots', 'boot')):
            m = robe(sid, slot); g = m.geo(); t, gl = m.paint(); n = f'{sid}_{slot}'; w.rp(f'models/entity/poti/armor_{n}.geo.json', {'format_version': '1.12.0', 'minecraft:geometry': [g]}); a = np.array(t); a[a[..., 3] == 0] = 0; w.img(f'textures/models/armor/poti/{n}.png', Image.fromarray(a, 'RGBA'))
            w.rp(f'attachables/poti_{n}.json', {'format_version': '1.10.0', 'minecraft:attachable': {'description': {'identifier': f'poti:{n}', 'materials': {'default': 'armor', 'enchanted': 'armor_enchanted'}, 'textures': {'default': f'textures/models/armor/poti/{n}', 'enchanted': 'textures/misc/enchanted_actor_glint'}, 'geometry': {'default': g['description']['identifier']}, 'scripts': {'parent_setup': f'variable.{layer}_layer_visible = 0.0;'}, 'render_controllers': ['controller.render.armor']}}})
    return eggs, sk
