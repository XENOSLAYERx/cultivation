"""All skeletal animations: Molang-driven loops (idle / locomotion) and key-framed actions, one library per body plan."""
LIB = {}
def anim(name, bones, length=None, loop=False, override=False, blend=None):
    a = {'loop': 'hold_on_last_frame' if loop == 'hold' else bool(loop)}
    if length: a['animation_length'] = length
    if override: a['override_previous_animation'] = True
    if blend: a['blend_weight'] = blend
    out = {}
    for b, ch in bones.items():
        o = {}
        for k, v in ch.items():
            key = {'r': 'rotation', 'p': 'position', 's': 'scale'}[k]
            if isinstance(v, dict): o[key] = {f'{float(t):.2f}': ({'post': q, 'lerp_mode': 'catmullrom'} if (length or 0) >= .3 else q) for t, q in v.items()}
            else: o[key] = v
        out[b] = o
    a['bones'] = out; LIB['animation.poti.' + name] = a
W = "math.cos(q.modified_distance_moved*{f}+{p})*{a}*q.modified_move_speed"
w = lambda a, f=38.17, p=0: W.format(a=a, f=f, p=p)
s = lambda a, f=60, p=0, b=0: f"{b}+math.sin(q.life_time*{f}+{p})*{a}"
atk = "math.sin(math.clamp(v.attack_time,0,1)*180)"  # 0..1..0 during a vanilla melee swing
atk2 = "math.sin(math.sqrt(math.clamp(v.attack_time,0,1))*360)"

# ------------------------------------------------------------------ humanoids (also valid on the player skeleton)
anim('human.idle', {'body': {'r': [s(.8, 70), 0, 0]}, 'rightArm': {'r': [s(1.5, 70), 0, s(1.5, 70, 0, 3)]}, 'leftArm': {'r': [s(-1.5, 70), 0, s(-1.5, 70, 0, -3)]}, 'hairBack': {'r': [s(2.5, 80, 30, 2) + '+q.modified_move_speed*22', 0, s(2, 55)]}, 'beard': {'r': [s(2, 80), 0, 0]}, 'cape': {'r': [s(2.5, 65, 0, 3) + '+q.modified_move_speed*30', 0, 0]}, 'halo': {'r': [0, 0, 'q.life_time*24']}, 'rightWing': {'r': [0, s(9, 130, 0, 6), 0]}, 'leftWing': {'r': [0, s(-9, 130, 0, -6), 0]}, 'rightArm2': {'r': [s(4, 60), 0, s(4, 75, 40)]}, 'leftArm2': {'r': [s(-4, 60), 0, s(-4, 75, 40)]}}, loop=True)
anim('human.walk', {'rightLeg': {'r': [w(50), 0, 0]}, 'leftLeg': {'r': [w(-50), 0, 0]}, 'rightArm': {'r': [w(-34), 0, 0]}, 'leftArm': {'r': [w(34), 0, 0]}, 'body': {'r': ['q.modified_move_speed*5', w(4), 0]}, 'root': {'p': [0, 'math.abs(math.sin(q.modified_distance_moved*38.17))*0.7*q.modified_move_speed', 0]}}, loop=True)
anim('human.attack', {'rightArm': {'r': [f'-{atk}*105', f'{atk2}*-22', 0]}, 'body': {'r': [f'{atk}*6', f'{atk2}*14', 0]}, 'rightItem': {'r': [f'{atk}*28', 0, 0]}}, loop=True)
anim('human.armed', {'rightArm': {'r': [-22, 0, 4]}, 'rightItem': {'r': [-6, 0, 0]}}, loop=True)
anim('human.bow', {'rightArm': {'r': ['-88+q.target_x_rotation', '-8+q.target_y_rotation', 0]}, 'leftArm': {'r': ['-88+q.target_x_rotation', '26+q.target_y_rotation', 0]}, 'leftItem': {'r': [90, 0, 0]}}, loop=True)
K = {  # name: (length, {bone: rotation keys / (position keys)})
    'slash_a': (.45, {'rightArm': {0: [-30, 0, 10], .1: [-150, -30, 40], .22: [-60, 40, -30], .45: [0, 0, 0]}, 'body': {0: [0, 0, 0], .1: [0, 26, 0], .22: [8, -30, 0], .45: [0, 0, 0]}, 'leftArm': {0: [0, 0, 0], .1: [-30, 0, -40], .22: [20, 0, -50], .45: [0, 0, 0]}}),
    'slash_b': (.45, {'rightArm': {0: [-60, 60, 0], .1: [-80, 70, 0], .22: [-85, -60, 20], .45: [0, 0, 0]}, 'body': {0: [0, -20, 0], .1: [0, -34, 0], .22: [4, 34, 0], .45: [0, 0, 0]}, 'leftArm': {0: [0, 0, -20], .22: [10, 0, -60], .45: [0, 0, 0]}}),
    'thrust': (.55, {'rightArm': {0: [20, 0, 0], .14: [40, 0, 10], .26: [-95, 4, 0], .4: [-95, 4, 0], .55: [0, 0, 0]}, 'leftArm': {0: [0, 0, 0], .14: [-60, 0, 0], .26: [40, 0, -20], .55: [0, 0, 0]}, 'body': {0: [0, 0, 0], .14: [0, 34, 0], .26: [14, -28, 0], .4: [14, -28, 0], .55: [0, 0, 0]}, 'rightLeg': {.14: [0, 0, 0], .26: [34, 0, 0], .55: [0, 0, 0]}, 'leftLeg': {.14: [0, 0, 0], .26: [-34, 0, 0], .55: [0, 0, 0]}}),
    'sweep': (.7, {'root': {0: [0, 0, 0], .15: [0, 30, 0], .5: [0, -360, 0], .7: [0, -360, 0]}, 'rightArm': {0: [0, 0, 0], .15: [-70, 0, 60], .5: [-75, 0, 70], .7: [0, 0, 0]}, 'leftArm': {0: [0, 0, 0], .15: [-40, 0, -60], .5: [-40, 0, -60], .7: [0, 0, 0]}}),
    'punch': (.32, {'rightArm': {0: [20, 0, 0], .08: [-95, 0, 0], .16: [10, 0, 0], .32: [0, 0, 0]}, 'leftArm': {0: [-60, 0, 0], .08: [10, 0, 0], .16: [-95, 0, 0], .32: [0, 0, 0]}, 'body': {0: [4, 20, 0], .08: [6, -24, 0], .16: [6, 24, 0], .32: [0, 0, 0]}}),
    'palm': (.7, {'rightArm': {0: [0, 0, 0], .2: [30, 0, 30], .34: [-100, 0, 0], .5: [-96, 0, 0], .7: [0, 0, 0]}, 'leftArm': {0: [0, 0, 0], .2: [30, 0, -30], .34: [-100, 0, 0], .5: [-96, 0, 0], .7: [0, 0, 0]}, 'body': {0: [0, 0, 0], .2: [-12, 0, 0], .34: [16, 0, 0], .5: [14, 0, 0], .7: [0, 0, 0]}}),
    'slam': (.8, {'rightArm': {0: [0, 0, 0], .3: [-190, 0, 10], .45: [-40, 0, 0], .8: [0, 0, 0]}, 'leftArm': {0: [0, 0, 0], .3: [-190, 0, -10], .45: [-40, 0, 0], .8: [0, 0, 0]}, 'body': {0: [0, 0, 0], .3: [-18, 0, 0], .45: [38, 0, 0], .6: [34, 0, 0], .8: [0, 0, 0]}, 'head': {0: [0, 0, 0], .3: [-14, 0, 0], .45: [-10, 0, 0], .8: [0, 0, 0]}}),
    'cast': (.8, {'rightArm': {0: [0, 0, 0], .25: [-170, 0, 20], .55: [-165, 0, 14], .8: [0, 0, 0]}, 'leftArm': {0: [0, 0, 0], .25: [-50, 30, 0], .55: [-50, 30, 0], .8: [0, 0, 0]}, 'body': {0: [0, 0, 0], .25: [-10, 0, 0], .55: [-8, 0, 0], .8: [0, 0, 0]}, 'head': {0: [0, 0, 0], .25: [-16, 0, 0], .55: [-14, 0, 0], .8: [0, 0, 0]}}),
    'seal': (.9, {'rightArm': {0: [0, 0, 0], .2: [-80, -34, 0], .7: [-84, -36, 0], .9: [0, 0, 0]}, 'leftArm': {0: [0, 0, 0], .2: [-80, 34, 0], .7: [-84, 36, 0], .9: [0, 0, 0]}, 'head': {0: [0, 0, 0], .2: [14, 0, 0], .7: [14, 0, 0], .9: [0, 0, 0]}}),
    'guard': (.9, {'rightArm': {0: [0, 0, 0], .12: [-95, -50, 0], .7: [-95, -50, 0], .9: [0, 0, 0]}, 'leftArm': {0: [0, 0, 0], .12: [-85, 50, 0], .7: [-85, 50, 0], .9: [0, 0, 0]}, 'body': {0: [0, 0, 0], .12: [10, 0, 0], .7: [10, 0, 0], .9: [0, 0, 0]}}),
    'roar': (1.2, {'rightArm': {0: [0, 0, 0], .3: [-30, 0, 70], 1: [-26, 0, 76], 1.2: [0, 0, 0]}, 'leftArm': {0: [0, 0, 0], .3: [-30, 0, -70], 1: [-26, 0, -76], 1.2: [0, 0, 0]}, 'body': {0: [0, 0, 0], .3: [-16, 0, 0], .5: [-10, 4, 0], .7: [-16, -4, 0], .9: [-12, 3, 0], 1.2: [0, 0, 0]}, 'head': {0: [0, 0, 0], .3: [-24, 0, 0], 1: [-24, 0, 0], 1.2: [0, 0, 0]}}),
    'point': (1.1, {'rightArm': {0: [0, 0, 0], .2: [-90, 0, 0], .9: [-90, 0, 0], 1.1: [0, 0, 0]}, 'leftArm': {0: [0, 0, 0], .2: [10, 0, -10], .9: [10, 0, -10], 1.1: [0, 0, 0]}}),
    'salute': (1.4, {'rightArm': {0: [0, 0, 0], .3: [-76, -38, 0], 1: [-76, -38, 0], 1.4: [0, 0, 0]}, 'leftArm': {0: [0, 0, 0], .3: [-76, 38, 0], 1: [-76, 38, 0], 1.4: [0, 0, 0]}, 'body': {0: [0, 0, 0], .4: [22, 0, 0], .9: [22, 0, 0], 1.4: [0, 0, 0]}}),
    'talk': (1.6, {'rightArm': {0: [0, 0, 0], .3: [-46, 0, 14], .7: [-38, 14, 20], 1.1: [-50, -6, 12], 1.6: [0, 0, 0]}, 'head': {0: [0, 0, 0], .4: [6, 4, 0], .8: [0, -4, 0], 1.2: [5, 0, 0], 1.6: [0, 0, 0]}}),
}
for n, (L, b) in K.items(): anim('human.' + n, {k: {'r': v} for k, v in b.items()}, L)
anim('human.leap', {'body': {'r': {0: [0, 0, 0], .15: [24, 0, 0], .4: [-10, 0, 0], .7: [30, 0, 0], 1: [0, 0, 0]}}, 'rightArm': {'r': {0: [0, 0, 0], .15: [40, 0, 20], .4: [-170, 0, 20], .7: [-40, 0, 0], 1: [0, 0, 0]}}, 'leftArm': {'r': {0: [0, 0, 0], .15: [40, 0, -20], .4: [-170, 0, -20], .7: [-40, 0, 0], 1: [0, 0, 0]}}, 'rightLeg': {'r': {0: [0, 0, 0], .4: [30, 0, 0], .7: [-20, 0, 0], 1: [0, 0, 0]}}, 'leftLeg': {'r': {0: [0, 0, 0], .4: [-40, 0, 0], .7: [10, 0, 0], 1: [0, 0, 0]}}}, 1.0)
anim('human.dash', {'body': {'r': {0: [0, 0, 0], .08: [34, 0, 0], .3: [30, 0, 0], .45: [0, 0, 0]}}, 'rightArm': {'r': {0: [0, 0, 0], .08: [70, 0, 14], .3: [70, 0, 14], .45: [0, 0, 0]}}, 'leftArm': {'r': {0: [0, 0, 0], .08: [70, 0, -14], .3: [70, 0, -14], .45: [0, 0, 0]}}}, .45)
anim('human.lotus', {'rightLeg': {'r': [-84, -34, 0], 'p': [0, .8, 0]}, 'leftLeg': {'r': [-92, 34, 0], 'p': [0, -.6, 0]}, 'rightArm': {'r': [s(1.5, 50, 0, -38), -6, s(1.2, 50, 0, 14)]}, 'leftArm': {'r': [s(1.5, 50, 0, -38), 6, s(-1.2, 50, 0, -14)]}, 'body': {'r': [s(1, 50), 0, 0], 'p': [0, s(.35, 50, 0, 0), 0]}, 'head': {'r': [s(1, 50, 0, 8), 0, 0]}}, loop=True, override=True)
anim('human.ascend', {'root': {'p': {0: [0, 0, 0], 1: [0, 5, 0], 3: [0, 7, 0]}}, 'rightArm': {'r': {0: [0, 0, 0], 1: [-20, 0, 80], 3: [-24, 0, 92]}}, 'leftArm': {'r': {0: [0, 0, 0], 1: [-20, 0, -80], 3: [-24, 0, -92]}}, 'head': {'r': {0: [0, 0, 0], 1: [-28, 0, 0], 3: [-34, 0, 0]}}, 'body': {'r': {0: [0, 0, 0], 1: [-10, 0, 0], 3: [-12, 0, 0]}}, 'rightLeg': {'r': {0: [0, 0, 0], 1: [10, 0, 3]}}, 'leftLeg': {'r': {0: [0, 0, 0], 1: [-6, 0, -3]}}}, 3, loop='hold')
anim('human.kneel', {'root': {'p': {0: [0, 0, 0], .4: [0, -5, 0], 2.2: [0, -5, 0], 2.6: [0, 0, 0]}}, 'body': {'r': {0: [0, 0, 0], .4: [26, 0, 0], 2.2: [24, 0, 0], 2.6: [0, 0, 0]}}, 'rightLeg': {'r': {0: [0, 0, 0], .4: [62, 0, 0], 2.2: [62, 0, 0], 2.6: [0, 0, 0]}}, 'leftLeg': {'r': {0: [0, 0, 0], .4: [-58, 0, 0], 2.2: [-58, 0, 0], 2.6: [0, 0, 0]}}, 'rightArm': {'r': {0: [0, 0, 0], .4: [-50, 0, 0], 2.2: [-50, 0, 0], 2.6: [0, 0, 0]}}, 'head': {'r': {0: [0, 0, 0], .4: [18, 0, 0], 2.2: [14, 0, 0], 2.6: [0, 0, 0]}}}, 2.6)
anim('human.swordride', {'rightArm': {'r': [s(2, 60, 0, 14), 0, s(3, 70, 0, 22)]}, 'leftArm': {'r': [s(2, 60, 0, -70), 24, s(-2, 70)]}, 'rightLeg': {'r': [16, 14, 4]}, 'leftLeg': {'r': [-14, 14, -4]}, 'body': {'r': ['6+q.modified_move_speed*8', -24, 0]}, 'root': {'p': [0, 10, 0]}}, loop=True, override=True)

# ------------------------------------------------------------------ four-legged beasts
def quad(fam, sw=42, f=40, tails=('tail',), tilt=0, heavy=False):
    L = {'legFR': (0, 1), 'legBL': (0, .9), 'legFL': (180, 1), 'legBR': (180, .9)}; b = {}
    for n, (p, k) in L.items(): b[n] = {'r': [w(round(sw * k, 1), f, p), 0, 0]}; b['shin' + n[3:]] = {'r': [f"math.max(0,math.sin(q.modified_distance_moved*{f}+{p}))*{round(sw * .9, 1)}*q.modified_move_speed", 0, 0]}
    b['body'] = {'p': [0, f"math.abs(math.sin(q.modified_distance_moved*{f}))*{.4 if heavy else 1.1}*q.modified_move_speed", 0], 'r': [w(2 if heavy else 4, f * 2), 0, w(2, f)]}; b['neck'] = {'r': [w(5, f * 2, 90), 0, 0]}
    anim(f'{fam}.walk', b, loop=True); b = {'body': {'p': [0, s(.18, 80), 0]}, 'neck': {'r': [s(2, 60), 0, 0]}, 'jaw': {'r': [s(3, 80, 0, 3), 0, 0]}, 'earR': {'r': [0, 0, "math.pow(math.max(0,math.sin(q.life_time*47)),24)*22"]}, 'earL': {'r': [0, 0, "-math.pow(math.max(0,math.sin(q.life_time*39+80)),24)*22"]}}
    for i, t in enumerate(tails): b[t] = {'r': [s(3, 60, i * 40), s(9 + i * 3, 75, -i * 45), 0]}
    anim(f'{fam}.idle', b, loop=True)
    anim(f'{fam}.attack', {'neck': {'r': [f'{atk}*-16', 0, 0]}, 'head': {'r': [f'{atk}*22', 0, 0], 'p': [0, 0, f'{atk}*-3']}, 'jaw': {'r': [f'{atk}*34', 0, 0]}, 'body': {'p': [0, 0, f'{atk}*-3']}}, loop=True)
    anim(f'{fam}.pounce', {'body': {'r': {0: [0, 0, 0], .25: [14, 0, 0], .4: [-26, 0, 0], .65: [16, 0, 0], .9: [0, 0, 0]}, 'p': {0: [0, 0, 0], .25: [0, -2.5, 2], .4: [0, 1, -2], .9: [0, 0, 0]}}, 'legFR': {'r': {0: [0, 0, 0], .25: [24, 0, 0], .4: [-70, 0, 0], .9: [0, 0, 0]}}, 'legFL': {'r': {0: [0, 0, 0], .25: [24, 0, 0], .4: [-70, 0, 0], .9: [0, 0, 0]}}, 'legBR': {'r': {0: [0, 0, 0], .25: [-30, 0, 0], .4: [50, 0, 0], .9: [0, 0, 0]}}, 'legBL': {'r': {0: [0, 0, 0], .25: [-30, 0, 0], .4: [50, 0, 0], .9: [0, 0, 0]}}, 'jaw': {'r': {0: [0, 0, 0], .4: [38, 0, 0], .7: [0, 0, 0]}}}, .9)
    anim(f'{fam}.howl', {'neck': {'r': {0: [0, 0, 0], .3: [-34, 0, 0], 1.2: [-38, 0, 0], 1.5: [0, 0, 0]}}, 'head': {'r': {0: [0, 0, 0], .3: [-26, 0, 0], 1.2: [-28, 0, 0], 1.5: [0, 0, 0]}}, 'jaw': {'r': {0: [0, 0, 0], .3: [26, 0, 0], .7: [32, 0, 0], 1.2: [26, 0, 0], 1.5: [0, 0, 0]}}}, 1.5)
    anim(f'{fam}.rear', {'body': {'r': {0: [0, 0, 0], .35: [-38, 0, 0], .6: [-36, 0, 0], .75: [6, 0, 0], 1: [0, 0, 0]}, 'p': {0: [0, 0, 0], .35: [0, 5, 3], .6: [0, 5, 3], .75: [0, -1, 0], 1: [0, 0, 0]}}, 'legFR': {'r': {0: [0, 0, 0], .35: [-70, 0, 0], .6: [-50, 0, 0], .75: [0, 0, 0]}, 'p': {0: [0, 0, 0], .35: [0, 9, 0], .6: [0, 9, 0], .75: [0, 0, 0]}}, 'legFL': {'r': {0: [0, 0, 0], .35: [-46, 0, 0], .6: [-76, 0, 0], .75: [0, 0, 0]}, 'p': {0: [0, 0, 0], .35: [0, 9, 0], .6: [0, 9, 0], .75: [0, 0, 0]}}}, 1.0)
quad('wolf', tails=('tail', 'tail2')); quad('deer', 38, 34, tails=('tail',)); quad('panther', 40, 38, tails=('tail', 'tail2', 'tail3', 'tail4')); quad('qilin', 36, 32, tails=('tail', 'tail2', 'tail3')); quad('fox', 44, 46, tails=('tail_0', 'tail_1', 'tail_2', 'tail_0b', 'tail_1b', 'tail_2b')); quad('matriarch', 40, 34, tails=tuple(f'tail_{i}{x}' for x in ('', 'b') for i in range(9))); quad('tortoise', 26, 60, tails=('tail', 'tail2'), heavy=True); quad('dragon', 22, 22, tails=('tail', 'tail2', 'tail3', 'tail4', 'tail5'), heavy=True)
anim('tortoise.hide', {'neck': {'p': {0: [0, 0, 0], .2: [0, 0, 7], 2.6: [0, 0, 7], 3: [0, 0, 0]}}, 'body': {'p': {0: [0, 0, 0], .2: [0, -3, 0], 2.6: [0, -3, 0], 3: [0, 0, 0]}}, **{f'leg{n}': {'p': {0: [0, 0, 0], .2: [x, -1, z], 2.6: [x, -1, z], 3: [0, 0, 0]}} for n, x, z in (('FR', 3, 2), ('FL', -3, 2), ('BR', 3, -2), ('BL', -3, -2))}}, 3)
anim('dragon.sleep', {'body': {'p': [0, s(.35, 40, 0, -8), 0]}, 'neck': {'r': [34, 26, 0]}, 'neck2': {'r': [18, 24, 0]}, 'head': {'r': [-30, 10, 0]}, 'tail': {'r': [-6, 24, 0]}, 'tail2': {'r': [0, 26, 0]}, 'tail3': {'r': [0, 28, 0]}, 'legFR': {'r': [-70, 20, 0], 'p': [0, -8, 0]}, 'legFL': {'r': [-70, -20, 0], 'p': [0, -8, 0]}, 'legBR': {'r': [-70, 20, 0], 'p': [0, -8, 0]}, 'legBL': {'r': [-70, -20, 0], 'p': [0, -8, 0]}}, loop=True)
anim('dragon.breath', {'neck': {'r': {0: [0, 0, 0], .5: [-26, 0, 0], .8: [16, 0, 0], 2.2: [14, 0, 0], 2.6: [0, 0, 0]}}, 'head': {'r': {0: [0, 0, 0], .5: [-10, 0, 0], .8: [6, -14, 0], 1.5: [6, 14, 0], 2.2: [6, -10, 0], 2.6: [0, 0, 0]}}, 'jaw': {'r': {0: [0, 0, 0], .5: [6, 0, 0], .8: [36, 0, 0], 2.2: [36, 0, 0], 2.6: [0, 0, 0]}}}, 2.6)
# ------------------------------------------------------------------ serpent
anim('serpent.idle', {**{f'seg{i}': {'r': [0, s(9, 70, -i * 55), 0]} for i in range(1, 7)}, 'neck': {'r': [s(4, 60), s(6, 45), 0]}, 'jaw': {'r': [s(3, 90, 0, 3), 0, 0]}}, loop=True)
anim('serpent.walk', {**{f'seg{i}': {'r': [0, w(22, 60, -i * 60), 0]} for i in range(1, 7)}, 'body': {'r': [0, w(12, 60), 0]}, 'neck': {'r': [0, w(-14, 60), 0]}}, loop=True)
anim('serpent.attack', {'neck': {'r': [f'{atk}*24', 0, 0], 'p': [0, 0, f'{atk}*-7']}, 'jaw': {'r': [f'{atk}*46', 0, 0]}, 'head': {'r': [f'{atk}*-20', 0, 0]}}, loop=True)
anim('serpent.spit', {'neck': {'r': {0: [0, 0, 0], .35: [-24, 0, 0], .5: [22, 0, 0], .9: [0, 0, 0]}}, 'jaw': {'r': {0: [0, 0, 0], .35: [20, 0, 0], .5: [48, 0, 0], .9: [0, 0, 0]}}}, .9)
anim('serpent.coil', {**{f'seg{i}': {'r': {0: [0, 0, 0], .4: [0, 52, 0], 2: [0, 54, 0], 2.4: [0, 0, 0]}} for i in range(1, 7)}, 'neck': {'r': {0: [0, 0, 0], .4: [-20, 0, 0], 2: [-20, 0, 0], 2.4: [0, 0, 0]}}}, 2.4)
# ------------------------------------------------------------------ winged
def winged(fam, amp, f, legs=True, wings=('wingL', 'wingR'), tips=('wingtipL', 'wingtipR'), extra=None):
    up = f"math.sin(q.life_time*{f})*{amp}"; lag = f"math.sin(q.life_time*{f}-60)*{round(amp * .8, 1)}"
    b = {wings[0]: {'r': [0, 0, f'-({up})']}, wings[1]: {'r': [0, 0, up]}, 'body': {'p': [0, f"math.cos(q.life_time*{f})*{round(amp / 22, 2)}", 0], 'r': ['q.modified_move_speed*8', 0, 0]}, 'tail': {'r': [f"math.sin(q.life_time*{f}-90)*6", 0, 0]}}
    if tips: b[tips[0]] = {'r': [0, 0, f'-({lag})']}; b[tips[1]] = {'r': [0, 0, lag]}
    if legs: b['legL'] = {'r': [46, 0, 0]}; b['legR'] = {'r': [46, 0, 0]}
    b.update(extra or {}); anim(f'{fam}.idle', b, loop=True); anim(f'{fam}.walk', {'body': {'r': [0, 0, w(3, 20)]}}, loop=True)
    anim(f'{fam}.attack', {'body': {'r': [f'{atk}*-24', 0, 0], 'p': [0, 0, f'{atk}*-4']}, 'head': {'r': [f'{atk}*22', 0, 0]}, **({'legL': {'r': [f'{atk}*-84', 0, 0]}, 'legR': {'r': [f'{atk}*-84', 0, 0]}} if legs else {})}, loop=True)
winged('eagle', 34, 620); winged('roc', 28, 300); winged('moth', 40, 900, legs=False, tips=None, extra={'wingBL': {'r': [0, 0, "-(math.sin(q.life_time*900-40)*30)"]}, 'wingBR': {'r': [0, 0, "math.sin(q.life_time*900-40)*30"]}})
anim('roc.dive', {'body': {'r': {0: [0, 0, 0], .4: [-34, 0, 0], .7: [52, 0, 0], 1.3: [50, 0, 0], 1.7: [0, 0, 0]}}, 'wingL': {'r': {0: [0, 0, 0], .4: [0, 0, -30], .7: [0, -50, 10], 1.3: [0, -50, 10], 1.7: [0, 0, 0]}}, 'wingR': {'r': {0: [0, 0, 0], .4: [0, 0, 30], .7: [0, 50, -10], 1.3: [0, 50, -10], 1.7: [0, 0, 0]}}}, 1.7)
anim('roc.gust', {'body': {'r': {0: [0, 0, 0], .4: [-40, 0, 0], 1.4: [-34, 0, 0], 1.8: [0, 0, 0]}}, 'wingL': {'r': {0: [0, 0, 0], .4: [0, 30, -40], .6: [0, -30, 30], .8: [0, 30, -40], 1: [0, -30, 30], 1.2: [0, 30, -40], 1.4: [0, -30, 30], 1.8: [0, 0, 0]}}, 'wingR': {'r': {0: [0, 0, 0], .4: [0, -30, 40], .6: [0, 30, -30], .8: [0, -30, 40], 1: [0, 30, -30], 1.2: [0, -30, 40], 1.4: [0, 30, -30], 1.8: [0, 0, 0]}}, 'jaw': {'r': {0: [0, 0, 0], .4: [28, 0, 0], 1.4: [28, 0, 0], 1.8: [0, 0, 0]}}}, 1.8)
for f_ in ('eagle',): anim(f'{f_}.dive', {'body': {'r': {0: [0, 0, 0], .25: [50, 0, 0], .7: [44, 0, 0], .9: [0, 0, 0]}}, 'wingL': {'r': {0: [0, 0, 0], .25: [0, -56, 0], .7: [0, -56, 0], .9: [0, 0, 0]}}, 'wingR': {'r': {0: [0, 0, 0], .25: [0, 56, 0], .7: [0, 56, 0], .9: [0, 0, 0]}}}, .9)
# ------------------------------------------------------------------ scorpions and crawler
def bug(fam, n, tails):
    b = {}
    for i in range(n):
        for sd, sg in (('L', 1), ('R', -1)): p = i * 120 + (0 if sg > 0 else 180); b[f'leg{i}{sd}'] = {'r': [0, w(20, 70, p), f"{sg}*math.min(0,-math.sin(q.modified_distance_moved*70+{p}))*18*q.modified_move_speed"]}
    b['body'] = {'p': [0, w(.4, 140), 0]}; anim(f'{fam}.walk', b, loop=True)
    b = {t: {'r': [s(3, 70, i * 25), s(4, 45, i * 20), 0]} for i, t in enumerate(tails)}; b.update({'pincerL': {'r': [0, s(5, 80), 0]}, 'pincerR': {'r': [0, s(-5, 80, 60), 0]}, 'fingerL': {'r': [0, s(8, 140, 0, 6), 0]}, 'fingerR': {'r': [0, s(-8, 140, 50, -6), 0]}, 'mandL': {'r': [0, s(7, 200), 0]}, 'mandR': {'r': [0, s(-7, 200), 0]}, 'body': {'p': [0, s(.25, 80), 0]}, 'head': {'r': [s(2, 60), s(3, 40), 0]}}); anim(f'{fam}.idle', b, loop=True)
for fam in ('scorpion', 'scorpion_empress'):
    T = ('tail', 'tail2', 'tail3', 'tail4', 'tail5', 'sting'); bug(fam, 3, T)
    anim(f'{fam}.attack', {'clawR': {'r': [f'{atk}*-20', f'{atk}*-26', 0], 'p': [0, 0, f'{atk}*-3']}, 'clawL': {'r': [f'{atk}*-20', f'{atk}*26', 0], 'p': [0, 0, f'{atk}*-3']}, 'fingerR': {'r': [0, f'{atk}*-30', 0]}, 'fingerL': {'r': [0, f'{atk}*30', 0]}}, loop=True)
    anim(f'{fam}.sting', {'tail': {'r': {0: [0, 0, 0], .35: [-20, 0, 0], .5: [22, 0, 0], .9: [0, 0, 0]}}, 'tail2': {'r': {0: [0, 0, 0], .35: [-14, 0, 0], .5: [20, 0, 0], .9: [0, 0, 0]}}, 'tail3': {'r': {0: [0, 0, 0], .35: [-10, 0, 0], .5: [-22, 0, 0], .9: [0, 0, 0]}}, 'tail4': {'r': {0: [0, 0, 0], .5: [-30, 0, 0], .9: [0, 0, 0]}}, 'tail5': {'r': {0: [0, 0, 0], .5: [-24, 0, 0], .9: [0, 0, 0]}}, 'body': {'r': {0: [0, 0, 0], .35: [-8, 0, 0], .5: [10, 0, 0], .9: [0, 0, 0]}}}, .9)
    anim(f'{fam}.burrow', {'root': {'p': {0: [0, 0, 0], .7: [0, -16, 0], 2.4: [0, -16, 0], 2.8: [0, 3, 0], 3: [0, 0, 0]}, 'r': {0: [0, 0, 0], .7: [24, 0, 0], 2.4: [-24, 0, 0], 3: [0, 0, 0]}}}, 3)
bug('crawler', 4, ('tail',)); anim('crawler.attack', {'body': {'r': [f'{atk}*-22', 0, 0], 'p': [0, f'{atk}*2', f'{atk}*-4']}, 'mandL': {'r': [0, f'{atk}*-34', 0]}, 'mandR': {'r': [0, f'{atk}*34', 0]}, 'leg0L': {'r': [f'{atk}*-50', 0, f'{atk}*-30']}, 'leg0R': {'r': [f'{atk}*-50', 0, f'{atk}*30']}}, loop=True)
anim('crawler.leap', {'body': {'r': {0: [0, 0, 0], .25: [12, 0, 0], .4: [-30, 0, 0], .8: [0, 0, 0]}, 'p': {0: [0, 0, 0], .25: [0, -3, 0], .4: [0, 2, 0], .8: [0, 0, 0]}}}, .8)
# ------------------------------------------------------------------ giants
for fam in ('sentinel', 'ape'):
    big = fam == 'ape'
    anim(f'{fam}.idle', {'body': {'r': [s(1.4, 50), 0, 0]}, 'rightArm': {'r': [s(2, 50), 0, s(1.4, 50, 0, 2)]}, 'leftArm': {'r': [s(2, 50, 30), 0, s(-1.4, 50, 0, -2)]}, 'head': {'r': [s(1.5, 40), 0, 0]}, 'jaw': {'r': [s(3, 60, 0, 3), 0, 0]}, 'plates': {'r': [s(1, 50, 60), 0, 0]}}, loop=True)
    anim(f'{fam}.walk', {'rightLeg': {'r': [w(34, 24), 0, 0]}, 'leftLeg': {'r': [w(-34, 24), 0, 0]}, 'rightArm': {'r': [w(-30 if not big else -36, 24), 0, 0]}, 'leftArm': {'r': [w(30 if not big else 36, 24), 0, 0]}, 'body': {'r': ['q.modified_move_speed*8', w(5, 24), w(3, 24)]}, 'root': {'p': [0, 'math.abs(math.sin(q.modified_distance_moved*24))*1.4*q.modified_move_speed', 0]}}, loop=True)
    anim(f'{fam}.attack', {'rightArm': {'r': [f'-{atk}*110', f'{atk}*-14', 0]}, 'rightFore': {'r': [f'{atk}*-24', 0, 0]}, 'body': {'r': [f'{atk}*10', f'{atk2}*18', 0]}}, loop=True)
    anim(f'{fam}.slam', {'rightArm': {'r': {0: [0, 0, 0], .5: [-175, 0, 12], .68: [-46, 0, 0], 1: [-40, 0, 0], 1.3: [0, 0, 0]}}, 'leftArm': {'r': {0: [0, 0, 0], .5: [-175, 0, -12], .68: [-46, 0, 0], 1: [-40, 0, 0], 1.3: [0, 0, 0]}}, 'body': {'r': {0: [0, 0, 0], .5: [-20, 0, 0], .68: [36, 0, 0], 1: [32, 0, 0], 1.3: [0, 0, 0]}}, 'head': {'r': {0: [0, 0, 0], .5: [-10, 0, 0], .68: [-18, 0, 0], 1.3: [0, 0, 0]}}}, 1.3)
    anim(f'{fam}.roar', {'body': {'r': {0: [0, 0, 0], .3: [-24, 0, 0], 1.3: [-22, 0, 0], 1.7: [0, 0, 0]}}, 'head': {'r': {0: [0, 0, 0], .3: [-20, 0, 0], .6: [-18, 10, 0], .9: [-18, -10, 0], 1.7: [0, 0, 0]}}, 'jaw': {'r': {0: [0, 0, 0], .3: [30, 0, 0], 1.3: [30, 0, 0], 1.7: [0, 0, 0]}}, 'rightArm': {'r': {0: [0, 0, 0], .3: [-70, -50, 0], .5: [-90, -20, 0], .7: [-70, -50, 0], .9: [-90, -20, 0], 1.1: [-70, -50, 0], 1.7: [0, 0, 0]}}, 'leftArm': {'r': {0: [0, 0, 0], .3: [-90, 20, 0], .5: [-70, 50, 0], .7: [-90, 20, 0], .9: [-70, 50, 0], 1.1: [-90, 20, 0], 1.7: [0, 0, 0]}}}, 1.7)
    anim(f'{fam}.throw', {'rightArm': {'r': {0: [0, 0, 0], .4: [-160, 0, 30], .8: [-180, 0, 20], .95: [-60, 0, 0], 1.3: [0, 0, 0]}}, 'leftArm': {'r': {0: [0, 0, 0], .4: [-160, 0, -30], .8: [-180, 0, -20], .95: [-60, 0, 0], 1.3: [0, 0, 0]}}, 'body': {'r': {0: [0, 0, 0], .25: [30, 0, 0], .8: [-22, 0, 0], .95: [26, 0, 0], 1.3: [0, 0, 0]}}}, 1.3)
anim('sentinel.statue', {'head': {'r': [20, 0, 0]}, 'rightArm': {'r': [-34, -20, 0]}, 'leftArm': {'r': [-34, 20, 0]}}, loop=True)
# ------------------------------------------------------------------ the Maw
anim('maw.idle', {**{f'tent{i}{c}': {'r': [s(6 + j * 4, 60, i * 50 - j * 50), s(5 + j * 5, 45, i * 70 - j * 40), 0]} for i in range(6) for j, c in enumerate('abc')}, 'body': {'p': [0, s(1.2, 50), 0], 's': [s(.012, 90, 0, 1), s(.018, 90, 90, 1), s(.012, 90, 0, 1)]}, 'jaw': {'r': [s(5, 70, 0, 4), 0, 0]}, 'eye': {'p': ['math.clamp(q.target_y_rotation/12,-1.4,1.4)', s(.3, 30), 0]}}, loop=True)
anim('maw.walk', {f'tent{i}a': {'r': [w(18, 50, i * 60), 0, 0]} for i in range(6)}, loop=True)
anim('maw.attack', {'body': {'r': [f'{atk}*14', 0, 0], 'p': [0, 0, f'{atk}*-7']}, 'jaw': {'r': [f'{atk}*30', 0, 0]}, 'head': {'r': [f'{atk}*-22', 0, 0]}}, loop=True)
anim('maw.roar', {'jaw': {'r': {0: [0, 0, 0], .4: [40, 0, 0], 1.6: [44, 0, 0], 2: [0, 0, 0]}}, 'head': {'r': {0: [0, 0, 0], .4: [-30, 0, 0], 1.6: [-32, 0, 0], 2: [0, 0, 0]}}, 'body': {'p': {0: [0, 0, 0], .4: [0, 4, 0], 1.6: [0, 5, 0], 2: [0, 0, 0]}}}, 2)
anim('maw.slam', {**{f'tent{i}a': {'r': {0: [0, 0, 0], .5: [-74, 0, 0], .7: [22, 0, 0], 1.1: [0, 0, 0]}} for i in range(6)}, 'body': {'p': {0: [0, 0, 0], .5: [0, 7, 0], .7: [0, -5, 0], 1.1: [0, 0, 0]}}}, 1.1)

# ------------------------------------------------------------------ technique effects: one entity, motion from synced properties
P = lambda n: f"q.property('poti:{n}')"; t = 'q.life_time'; fade = f"math.clamp(({P('life')}-{t})*4,0,1)"; grow = f"math.clamp({t}*7,0.01,1)"
SC = f"{P('size')}*{grow}*(0.35+0.65*{fade})"
anim('fx.base', {'root': {'r': [f"{P('pitch')}", f"{P('yaw')}+({P('motion')}==1||{P('motion')}==5?{t}*{P('speed')}*40:0)", P('roll')], 's': SC,
    'p': [f"({P('motion')}==3?math.sin({P('yaw')})*{t}*{P('speed')}*-16*math.cos({P('pitch')}):0)", f"({P('motion')}==2?math.max(0,1-{t}*{t}*{P('speed')})*{P('height')}*16:({P('motion')}==4?math.min({P('height')}*16,{t}*{P('speed')}*16):({P('motion')}==3?math.sin({P('pitch')})*{t}*{P('speed')}*-16:({P('motion')}==6?(math.min(0,{t}*{P('speed')}-1))*{P('height')}*16:0))))", f"({P('motion')}==3?math.cos({P('yaw')})*{t}*{P('speed')}*-16*math.cos({P('pitch')}):0)"]},
    'body': {'p': [0, 0, f"({P('motion')}==5?{P('height')}*-16/math.max(0.1,{P('size')}):0)"]}, 'wingL': {'r': [0, 0, f"-math.sin({t}*900)*36"]}, 'wingR': {'r': [0, 0, f"math.sin({t}*900)*36"]}}, loop=True)
anim('sword.fly', {'body': {'p': [0, s(.6, 90), 0], 'r': ['q.modified_move_speed*-3', 0, s(1.2, 60)]}, 'tassel': {'r': [s(6, 140), s(12, 170), 0]}}, loop=True)
anim('spawn.rise', {'root': {'p': {0: [0, -30, 0], 1.2: [0, 2, 0], 1.5: [0, 0, 0]}}}, 1.5)
anim('seat.base', {'root': {'r': [0, "q.life_time*(12+q.property('poti:power')*10)", 0], 's': "0.45*math.clamp(q.life_time*1.5,0.05,1)*(0.9+q.property('poti:power')*0.12+0.03*math.sin(q.life_time*90))"}}, loop=True)
FAMILY_ACTIONS = {}
for k in LIB: _, _, fam, name = k.split('.'); FAMILY_ACTIONS.setdefault(fam, []).append(name)
def emit(): return {'format_version': '1.10.0', 'animations': LIB}

# ------------------------------------------------------------------ tiny Molang evaluator for previews
import math, re
def ev(e, q):
    if not isinstance(e, str): return float(e)
    env = {'math': type('M', (), dict(sin=lambda d: math.sin(math.radians(d)), cos=lambda d: math.cos(math.radians(d)), abs=abs, max=max, min=min, pow=pow, sqrt=math.sqrt, clamp=lambda x, a, b: max(a, min(b, x)))), 'q': type('Q', (), dict(life_time=0, modified_distance_moved=0, modified_move_speed=0, target_x_rotation=0, target_y_rotation=0) | q), 'v': type('V', (), {'attack_time': q.get('attack_time', 0)})}
    return eval(e, {'__builtins__': {}}, env)
def pose(names, time=0, **q):
    out = {}
    for n in names:
        for b, ch in LIB['animation.poti.' + n]['bones'].items():
            o = out.setdefault(b, {'rot': [0, 0, 0], 'pos': [0, 0, 0]})
            for k, dst in (('rotation', 'rot'), ('position', 'pos')):
                v = ch.get(k)
                if v is None: continue
                if isinstance(v, dict):
                    ks = sorted((float(a), c['post'] if isinstance(c, dict) else c) for a, c in v.items()); a = max([x for x in ks if x[0] <= time] or [ks[0]], key=lambda x: x[0]); b2 = min([x for x in ks if x[0] >= time] or [ks[-1]], key=lambda x: x[0]); f = 0 if b2[0] == a[0] else (time - a[0]) / (b2[0] - a[0]); v = [a[1][i] * (1 - f) + b2[1][i] * f for i in range(3)]
                for i in range(3): o[dst][i] += ev(v[i], {'life_time': time, **q})
    return out
