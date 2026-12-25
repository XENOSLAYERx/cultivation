"""Particle atlas and definitions. Everything is tinted by variable.color and thinned by variable.q (0.35 low .. 1 high)."""
import numpy as np
from PIL import Image
from pix import RAMPS
C = 32  # atlas cell, 8x8 cells -> 256x256
CELLS = {}
def _cell(name, fn): CELLS[name] = fn
Y, X = (np.mgrid[0:C, 0:C] + .5) / C * 2 - 1; R = np.hypot(X, Y); A = np.arctan2(Y, X)
sm = lambda v: np.clip(v, 0, 1)
_cell('soft', lambda: sm(1 - R) ** 1.6)
_cell('dot', lambda: sm((.62 - R) * 5) * .9 + sm(1 - R) ** 2 * .4)
_cell('spark', lambda: np.maximum(sm(1 - np.abs(X) * 9) * sm(1 - np.abs(Y)), sm(1 - np.abs(Y) * 9) * sm(1 - np.abs(X))) + sm(1 - R * 2.4))
_cell('ring', lambda: sm(1 - np.abs(R - .82) * 7) + sm(R - .2) * (R < .82) * .22)
_cell('streak', lambda: sm(1 - np.abs(X) * 5) * sm(1 - np.abs(Y) ** 2))
_cell('petal', lambda: ((np.abs(X) < .55 * np.sqrt(sm(1 - np.abs(Y + .1) ** 1.7))) * (.62 + .38 * (np.abs(X) < .12))))
_cell('leaf', lambda: ((np.abs(X - Y * .15) < .42 * (1 - Y ** 2)) * (.6 + .4 * (np.abs(X - Y * .15) < .07))))
_cell('flake', lambda: sm((np.max([1 - np.abs(np.sin(A + k * np.pi / 3)) * R * 12 for k in range(3)], 0)) * (R < .92)) + (np.abs(R - .5) < .07) * (np.cos(A * 6) > .2) * .8)
_cell('flame', lambda: sm((.75 - np.hypot(X * (1.25 + .8 * sm(-Y)), (Y - .25) * .8)) * 3))
_cell('smoke', lambda: sm((.8 - R) * 2.2) * (.55 + .3 * np.sin(X * 6 + 1) * np.cos(Y * 5)))
_cell('bolt', lambda: sm(1.3 - np.abs(X - .45 * np.abs(((Y * 2.2 + 5) % 2) - 1) * 1.6 + .36) * 8) * (np.abs(Y) < .97))
_cell('slash', lambda: (R < .97) * (np.hypot(X, Y + .5) > .98) * (.35 + .65 * sm((R - .55) * 3)))
_cell('feather', lambda: ((np.abs(X + .1 * Y) < .34 * (1 - (Y + .1) ** 2)) * (.55 + .45 * (np.sin(Y * 26 + np.abs(X) * 12) > -.2)) + (np.abs(X + .1 * Y) < .05) * (np.abs(Y) < .95)).clip(0, 1))
_cell('disc', lambda: (R < .97) * (.30 + .7 * (R > .88) + .15 * (np.abs(R - .6) < .03)))
_cell('drop', lambda: sm((.6 - np.hypot(X * (1 + .9 * sm(-Y)), (Y - .25) * .75)) * 5))
_cell('butterfly', lambda: ((np.hypot((np.abs(X) - .45) * 1.5, (Y + .22) * 1.4) < .52) | (np.hypot((np.abs(X) - .36) * 1.9, (Y - .4) * 1.9) < .5) | ((np.abs(X) < .07) & (np.abs(Y) < .6))) * (.65 + .35 * (np.hypot((np.abs(X) - .5) * 2, (Y + .22) * 2) < .4)))
for i, art in enumerate((["11111111", "...11...", ".111111.", "...11...", "11111111", "..1..1..", ".1....1.", "1......1"], ["1.1111.1", "1.1..1.1", "1.1111.1", "1......1", "11111111", "...11...", "..1111..", ".1....1."], ["...11...", ".111111.", ".1.11.1.", ".111111.", ".1.11.1.", ".111111.", "...11...", "..1111.."], ["11111111", "1......1", "1.1111.1", "1.1..1.1", "1.1.11.1", "1.1....1", "1.111111", "1......."])):
    g = np.array([[c == '1' for c in r] for r in art], float); _cell(f'rune{i}', lambda g=g: np.kron(g, np.ones((3, 3)))[:24, :24] if False else np.pad(np.kron(g, np.ones((3, 3))), 4))
_cell('gust', lambda: (sm(1 - np.abs(np.sin(A * 1.5 + R * 5)) * 3.2) * (R < .95) * sm(R * 2)))
_cell('crack', lambda: sm(1 - np.abs(Y - .3 * np.sin(X * 9) * (1 - np.abs(X))) * 9) * (np.abs(X) < .97))
_cell('skull', lambda: ((np.hypot(X, Y + .2) < .62) | ((np.abs(X) < .36) & (Y > 0) & (Y < .72))) * (1 - .85 * ((np.hypot(np.abs(X) - .26, Y + .12) < .18) | ((np.abs(X) < .3) & (Y > .45) & (np.sin(X * 26) > .3)))))
_cell('cloud', lambda: sm(np.max([.55 - np.hypot(X - cx, (Y - cy) * 1.3) for cx, cy in ((-.42, .2), (.05, -.08), (.45, .18), (0, .3))], 0) * 4) * .9)
_cell('star4', lambda: sm(.34 - np.abs(X) ** .5 * np.abs(Y) ** .5 - R * .2) * 4)
ORDER = list(CELLS); ATLAS_W = 256
def atlas():
    im = np.zeros((ATLAS_W, ATLAS_W, 4), np.uint8)
    for i, n in enumerate(ORDER): a = np.clip(CELLS[n](), 0, 1); r, c = divmod(i, 8); s = im[r * C:r * C + C, c * C:c * C + C]; s[..., :3] = 255; s[..., 3] = np.round(a * 15) / 15 * 255
    im[im[..., 3] == 0, :3] = 0; return Image.fromarray(im, 'RGBA')

DEFS = {}
def P(name, cell, emit, life, shape, speed=0, size=.1, motion=None, color=None, mat='add', face='rotate_xyz', spin=None, flip=None, tint=True, collide=False, space=False, extra=None, once=None, direction='outwards'):
    i = ORDER.index(cell); r, c = divmod(i, 8); q = 'variable.q'; comp = {}
    if isinstance(emit, tuple): comp['minecraft:emitter_rate_steady'] = {'spawn_rate': f'{emit[0]}*{q}', 'max_particles': emit[1]}; comp['minecraft:emitter_lifetime_once'] = {'active_time': once or 1}
    else: comp['minecraft:emitter_rate_instant'] = {'num_particles': emit if emit == 1 else f'math.max(1,math.round({emit}*{q}))'}; comp['minecraft:emitter_lifetime_once'] = {'active_time': 1}
    comp['minecraft:emitter_initialization'] = {'creation_expression': 'variable.q=variable.q??1;variable.size=variable.size??1;variable.radius=variable.radius??1;variable.time=variable.time??1;'}
    if space: comp['minecraft:emitter_local_space'] = {'position': True, 'rotation': True}
    k, *a = shape
    if k == 'point': comp['minecraft:emitter_shape_point'] = {**({'offset': a[0]} if a else {}), **({'direction': direction} if direction != 'outwards' else {})}
    if k == 'sphere': comp['minecraft:emitter_shape_sphere'] = {'radius': a[0], 'offset': a[1] if len(a) > 1 else [0, 0, 0], 'surface_only': len(a) > 2, 'direction': direction}
    if k == 'disc': comp['minecraft:emitter_shape_disc'] = {'radius': a[0], 'offset': a[1] if len(a) > 1 else [0, 0, 0], 'plane_normal': 'y', 'surface_only': len(a) > 2, 'direction': direction}
    if k == 'box': comp['minecraft:emitter_shape_box'] = {'half_dimensions': a[0], 'offset': a[1] if len(a) > 1 else [0, 0, 0], 'direction': direction}
    if k == 'custom': comp['minecraft:emitter_shape_custom'] = {'offset': a[0], 'direction': a[1] if len(a) > 1 else [0, 1, 0]}
    comp['minecraft:particle_lifetime_expression'] = {'max_lifetime': life}; comp['minecraft:particle_initial_speed'] = speed
    if motion: comp['minecraft:particle_motion_dynamic'] = motion
    if spin: comp['minecraft:particle_initial_spin'] = spin
    if collide: comp['minecraft:particle_motion_collision'] = {'collision_drag': 4, 'coefficient_of_restitution': .1, 'collision_radius': .05}
    sz = size if isinstance(size, list) else [size, size]; comp['minecraft:particle_appearance_billboard'] = {'size': [f'({s})*variable.size' if not str(s).startswith('!') else str(s)[1:] for s in sz], 'facing_camera_mode': face, 'uv': {'texture_width': ATLAS_W, 'texture_height': ATLAS_W, 'uv': [c * C, r * C], 'uv_size': [C, C]}}
    if face.startswith('direction') or face.startswith('lookat_direction'): comp['minecraft:particle_appearance_billboard']['direction'] = {'mode': 'derive_from_velocity', 'min_speed_threshold': .01}
    al = color or 'math.min(1,variable.particle_age*6)*(1-variable.particle_age/variable.particle_lifetime)'
    comp['minecraft:particle_appearance_tinting'] = {'color': ['variable.color.r', 'variable.color.g', 'variable.color.b', al] if tint else [1, 1, 1, al]}; comp.update(extra or {})
    DEFS[name] = {'format_version': '1.10.0', 'particle_effect': {'description': {'identifier': 'poti:' + name, 'basic_render_parameters': {'material': 'particles_' + mat, 'texture': 'textures/particle/poti_atlas'}}, 'components': comp}}
rn = lambda a, b: f'math.random({a},{b})'
P('qi_mote', 'dot', 6, rn(1, 2), ('sphere', 'variable.radius', [0, .8, 0]), rn(.1, .3), rn(.03, .07), {'linear_acceleration': ['math.sin(variable.emitter_age*200+variable.particle_random_1*360)*0.8', .5, 'math.cos(variable.emitter_age*170+variable.particle_random_2*360)*0.8'], 'linear_drag_coefficient': 1.2})
P('qi_gather', 'dot', 14, .9, ('sphere', 'variable.radius', [0, 1, 0], 1), 'variable.radius*1.05', rn(.03, .08), {'linear_drag_coefficient': .1}, direction='inwards')
P('qi_stream', 'streak', 10, 1.1, ('disc', 'variable.radius', [0, .1, 0], 1), rn(.2, .5), [.03, .22], {'linear_acceleration': [0, 3.2, 0]}, face='direction_y', direction=[0, 1, 0])
P('burst', 'spark', 22, rn(.35, .8), ('point',), rn(3, 8), rn(.05, .12), {'linear_drag_coefficient': 4}, extra={}, direction=['math.random(-1,1)', 'math.random(-0.6,1)', 'math.random(-1,1)'])
P('impact', 'spark', 1, .16, ('point',), 0, '0.35+variable.particle_age*4', spin={'rotation': rn(0, 360)})
P('hit_sparks', 'streak', 8, rn(.12, .3), ('point',), rn(4, 9), [.03, .16], {'linear_acceleration': [0, -9, 0], 'linear_drag_coefficient': 2}, face='direction_y', direction=['math.random(-1,1)', 'math.random(-0.3,1)', 'math.random(-1,1)'])
P('ring_wave', 'ring', 1, 'variable.time', ('point', [0, .12, 0]), 0, ['!variable.radius*math.sqrt(variable.particle_age/variable.particle_lifetime)'] * 2, face='emitter_transform_xz', color='1-variable.particle_age/variable.particle_lifetime')
P('telegraph', 'disc', 1, 'variable.time', ('point', [0, .07, 0]), 0, ['!variable.radius'] * 2, face='emitter_transform_xz', mat='blend', color='0.35+0.45*variable.particle_age/variable.particle_lifetime+0.15*math.sin(variable.particle_age*900)')
P('telegraph_fill', 'disc', 1, 'variable.time', ('point', [0, .09, 0]), 0, ['!variable.radius*variable.particle_age/variable.particle_lifetime'] * 2, face='emitter_transform_xz', mat='blend', color='0.55')
P('zone_ring', 'streak', ('10*variable.radius', 160), rn(.6, 1), ('disc', 'variable.radius', [0, .05, 0], 1), rn(.3, .9), [.05, .3], {'linear_drag_coefficient': .5}, face='direction_y', once='variable.time', direction=[0, 1, 0])
P('line', 'soft', '6+variable.len*2.4', rn(.25, .55), ('custom', [f'variable.d{a}*variable.len*variable.particle_random_1' if a != 'y' else 'variable.dy*variable.len*variable.particle_random_1' for a in 'xyz']), rn(0, .3), rn(.08, .16))
P('line_bolt', 'bolt', '4+variable.len*1.6', rn(.12, .3), ('custom', [f'variable.d{a}*variable.len*variable.particle_random_1+math.random(-0.15,0.15)' for a in 'xyz']), 0, rn(.18, .36), spin={'rotation': rn(0, 360)})
P('slash', 'slash', 1, .22, ('point',), 0, 'variable.radius*(0.75+variable.particle_age*2)', face='emitter_transform_xz', spin={'rotation': '-variable.yaw'})
P('sword_glint', 'star4', 5, rn(.25, .6), ('sphere', 'variable.radius', [0, 0, 0]), .2, rn(.08, .2), spin={'rotation': rn(0, 90), 'rotation_rate': 120})
P('flame', 'flame', 12, rn(.35, .8), ('disc', 'variable.radius', [0, .1, 0]), rn(.6, 1.8), '0.24*(1-variable.particle_age/variable.particle_lifetime)', {'linear_acceleration': [0, 2.4, 0], 'linear_drag_coefficient': 1}, direction=[0, 1, 0])
P('ember', 'dot', 10, rn(.8, 1.8), ('disc', 'variable.radius', [0, .1, 0]), rn(.5, 2), rn(.02, .05), {'linear_acceleration': ['math.random(-1,1)', 1.4, 'math.random(-1,1)'], 'linear_drag_coefficient': .8}, direction=[0, 1, 0])
P('petal', 'petal', 10, rn(1.2, 2.4), ('sphere', 'variable.radius', [0, 1.4, 0]), rn(.3, 1.2), rn(.06, .11), {'linear_acceleration': ['math.sin(variable.particle_age*160)*1.4', -1.3, 'math.cos(variable.particle_age*140)*1.4'], 'linear_drag_coefficient': 1.6}, mat='blend', spin={'rotation': rn(0, 360), 'rotation_rate': rn(-160, 160)}, color='math.min(1,(variable.particle_lifetime-variable.particle_age)*2)')
P('leaf_swirl', 'leaf', 12, rn(.8, 1.5), ('custom', ['math.cos(variable.particle_random_1*360)*variable.radius', 'variable.particle_random_2*2.4', 'math.sin(variable.particle_random_1*360)*variable.radius'], ['-math.sin(variable.particle_random_1*360)', .35, 'math.cos(variable.particle_random_1*360)']), rn(4, 7), rn(.07, .12), {'linear_drag_coefficient': 1.2}, mat='blend', spin={'rotation': rn(0, 360), 'rotation_rate': 300})
P('gust', 'gust', 5, rn(.4, .7), ('disc', 'variable.radius', [0, .4, 0]), rn(.5, 1.4), '0.3+variable.particle_age*1.2', None, color='0.5*(1-variable.particle_age/variable.particle_lifetime)', spin={'rotation': rn(0, 360), 'rotation_rate': 420}, face='rotate_xyz', direction=[0, 1, 0])
P('frost', 'flake', 12, rn(.7, 1.5), ('sphere', 'variable.radius', [0, .5, 0]), rn(.3, 1.4), rn(.07, .15), {'linear_acceleration': [0, -.6, 0], 'linear_drag_coefficient': 1.5}, spin={'rotation': rn(0, 360), 'rotation_rate': rn(-90, 90)})
P('spark_bolt', 'bolt', 7, rn(.1, .25), ('sphere', 'variable.radius', [0, .6, 0]), 0, rn(.16, .34), spin={'rotation': rn(0, 360)})
P('dust', 'smoke', 12, rn(.6, 1.2), ('disc', 'variable.radius', [0, .1, 0]), rn(1, 3), '0.2+variable.particle_age*0.5', {'linear_drag_coefficient': 3, 'linear_acceleration': [0, .4, 0]}, mat='blend', color='0.7*(1-variable.particle_age/variable.particle_lifetime)')
P('wisp', 'smoke', 8, rn(.7, 1.4), ('sphere', 'variable.radius', [0, .8, 0]), rn(.1, .5), '0.24*(1-0.6*variable.particle_age/variable.particle_lifetime)', {'linear_acceleration': ['math.sin(variable.particle_age*300)*1.4', .8, 'math.cos(variable.particle_age*260)*1.4']}, mat='blend', color='0.65*(1-variable.particle_age/variable.particle_lifetime)')
for i in range(4): P(f'rune_{i}', f'rune{i}', 2, rn(1, 1.6), ('disc', 'variable.radius', [0, .2, 0], 1), rn(.5, 1), rn(.12, .18), None, direction=[0, 1, 0])
P('heal', 'soft', 8, rn(.7, 1.2), ('disc', 'variable.radius', [0, .2, 0]), rn(.8, 1.6), rn(.06, .12), {'linear_drag_coefficient': .8}, direction=[0, 1, 0])
P('water', 'drop', 14, rn(.5, .9), ('disc', 'variable.radius', [0, .3, 0]), rn(2, 4.5), rn(.05, .1), {'linear_acceleration': [0, -10, 0]}, mat='blend', direction=['math.random(-0.6,0.6)', 1, 'math.random(-0.6,0.6)'], color='0.85')
P('void_pull', 'dot', 18, .7, ('sphere', 'variable.radius', [0, 0, 0], 1), 'variable.radius*1.35', rn(.05, .12), {'linear_acceleration': ['math.sin(variable.particle_random_1*360)*3', 0, 'math.cos(variable.particle_random_1*360)*3']}, direction='inwards')
P('pillar', 'streak', ('46', 90), rn(.6, 1.1), ('disc', 'variable.radius', [0, 0, 0]), rn(9, 16), [.06, .7], None, face='direction_y', once='variable.time', direction=[0, 1, 0])
P('treasure', 'star4', 2, rn(.8, 1.4), ('sphere', .5, [0, .6, 0]), .1, rn(.1, .22), spin={'rotation': 0, 'rotation_rate': 60}, color='math.sin(variable.particle_age/variable.particle_lifetime*180)')
P('butterfly', 'butterfly', 4, rn(2, 4), ('sphere', 'variable.radius', [0, 1, 0]), rn(.3, .8), ['0.09*(0.4+0.6*math.abs(math.sin(variable.particle_age*900+variable.particle_random_1*90)))', .09], {'linear_acceleration': ['math.sin(variable.particle_age*130+variable.particle_random_1*360)*2', 'math.cos(variable.particle_age*210)*1.2+0.1', 'math.cos(variable.particle_age*110+variable.particle_random_2*360)*2'], 'linear_drag_coefficient': 1.4}, mat='blend', color='math.min(1,(variable.particle_lifetime-variable.particle_age)*2)')
P('feather', 'feather', 6, rn(1.4, 2.6), ('sphere', 'variable.radius', [0, 1.5, 0]), rn(.4, 1.6), rn(.1, .16), {'linear_acceleration': ['math.sin(variable.particle_age*140)*1.6', -1.1, 'math.cos(variable.particle_age*120)*1.6'], 'linear_drag_coefficient': 1.7}, mat='blend', spin={'rotation': rn(0, 360), 'rotation_rate': rn(-70, 70)}, color='math.min(1,(variable.particle_lifetime-variable.particle_age)*2)')
P('crack', 'crack', 5, 1.4, ('disc', 'variable.radius*0.7', [0, .08, 0]), 0, [.7, .7], None, face='emitter_transform_xz', spin={'rotation': rn(0, 360)}, color='math.min(1,(variable.particle_lifetime-variable.particle_age)*2)')
P('skull', 'skull', 1, 1.2, ('point', [0, 2.6, 0]), .5, .3, None, direction=[0, 1, 0])
P('confusion', 'gust', 1, 1, ('point', [0, 2.2, 0]), 0, .25, None, spin={'rotation': 0, 'rotation_rate': 360}, color='0.8')
amb = lambda n, cell, rate, sz, mot, mat='blend', col='0.8*math.sin(variable.particle_age/variable.particle_lifetime*180)', **k: P(n, cell, (rate, 60), rn(3, 6), ('box', [11, 5, 11], [0, 3, 0]), rn(.1, .5), sz, mot, mat=mat, once=2, color=col, spin={'rotation': rn(0, 360), 'rotation_rate': rn(-60, 60)}, direction=['math.random(-1,1)', 'math.random(-0.4,0.2)', 'math.random(-1,1)'], **k)
amb('ambient_petal', 'petal', 6, rn(.05, .09), {'linear_acceleration': [.25, -.22, .1]}); amb('ambient_mote', 'dot', 6, rn(.02, .05), {'linear_acceleration': [0, .06, 0]}, mat='add'); amb('ambient_ash', 'smoke', 7, rn(.03, .07), {'linear_acceleration': [.3, -.08, .15]}); amb('ambient_ember', 'dot', 6, rn(.02, .045), {'linear_acceleration': [.4, .25, .1]}, mat='add'); amb('ambient_snow', 'flake', 9, rn(.04, .08), {'linear_acceleration': [.5, -.35, .2]}, mat='add'); amb('ambient_spore', 'soft', 7, rn(.04, .1), {'linear_acceleration': ['math.sin(variable.particle_age*60)*0.4', .1, 'math.cos(variable.particle_age*50)*0.4']}, mat='add'); amb('ambient_leaf', 'leaf', 5, rn(.05, .08), {'linear_acceleration': [.3, -.25, .15]})
P('incense', 'smoke', ('3', 12), rn(2, 3.4), ('point', [0, 1, 0]), .35, '0.04+variable.particle_age*0.05', {'linear_acceleration': ['math.sin(variable.particle_age*120)*0.12', .02, 'math.cos(variable.particle_age*90)*0.12']}, mat='blend', once=2, direction=[0, 1, 0], color='0.35*(1-variable.particle_age/variable.particle_lifetime)')
