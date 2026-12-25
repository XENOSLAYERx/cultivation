"""Every hand-designed place in the world. y = 0 is the floor block, people stand at y = 1. North is -z; visitors arrive from the south unless noted."""
import math
from kit import *
M = 'minecraft:'
AIR = M + 'air'; GRASS = M + 'grass_block'; DIRT = M + 'dirt'; STONE = M + 'stone'; SB = M + 'stone_bricks'; MSB = M + 'mossy_stone_bricks'; CSB = M + 'cracked_stone_bricks'; SMOOTH = M + 'smooth_stone'; ANDES = M + 'polished_andesite'; WATER = M + 'water'; PATH = M + 'grass_path'
COFFER = lambda s='s': face(P + 'jade_coffer', s)
def f(b, side='s'): return face(P + b, side)
def lawn(b, extra=0.0): return b.mix((GRASS, 1))
def flowers(b): return lambda: b.r.choice([M + 'short_grass'] * 5 + [M + 'poppy', M + 'dandelion', M + 'azure_bluet', M + 'cornflower', M + 'fern', herb('spirit_grass', b.r.randint(0, 2))])
ALL = []
def site(fn): ALL.append(fn); return fn

def house(b, x0, z0, x1, z1, door='s', R=AZ, wall=M + 'white_terracotta', h=4, inside=()):
    fy = b.hall(x0, z0, x1, z1, 1, h, wall=wall, pillar=log(M + 'dark_oak_log'), floor=M + 'spruce_planks', R=R, base=M + 'cobblestone', door=door, over=1)
    for x, y, z, k in inside: b.set(x, fy + y, z, k)
    return fy
@site
def clearwater():
    b = B('clearwater', 64, 30, 64, 6); b.ground(lawn(b), DIRT, b.rounded(14), 16, STONE); r = b.r; pave = b.mix((M + 'gravel', 1), (PATH, 7), (M + 'coarse_dirt', 1)); cob = b.mix((SB, 4), (MSB, 2), (M + 'cobblestone', 2), (SMOOTH, 1))
    # river from the north-east to the south-east, with the bridge that is repaired every spring
    for z in range(0, 64):
        c = 52 + round(3.2 * math.sin(z / 8.0))
        for x in range(c - 3, c + 4):
            if not b.mask(x, z): continue
            e = abs(x - c); b.set(x, 0, z, WATER if e < 3 else M + 'mossy_cobblestone' if r.random() < .5 else M + 'gravel')
            if e < 3: b.set(x, -1, z, WATER); b.set(x, -2, z, M + 'gravel'); 
            if e < 3 and r.random() < .05: b.set(x, 1, z, M + 'waterlily')
    b.path([(31, 63), (31, 40)], pave, 3); b.path([(31, 32), (63, 32)], pave, 3); b.path([(31, 32), (8, 32)], pave, 3); b.path([(31, 30), (31, 14)], pave, 3); b.path([(12, 32), (12, 20)], pave, 2); b.path([(14, 32), (14, 46)], pave, 2); b.path([(42, 32), (42, 45)], pave, 2); b.path([(42, 32), (42, 20)], pave, 2)
    for i, x in enumerate(range(46, 60)):
        y = [0, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 0][i]
        for z in range(30, 35): b.set(x, y, z, M + 'spruce_planks'); b.set(x, y + 1, z, AIR)
        for z in (29, 35): b.set(x, y, z, M + 'spruce_planks'); b.set(x, y + 1, z, M + 'spruce_fence')
    for x, z in ((46, 29), (46, 35), (59, 29), (59, 35)): b.box(x, 1, z, x, 2, z, P + 'vermilion_pillar'); b.set(x, 3, z, P + 'paper_lantern')
    # the square: root monolith on a round terrace
    b.disc(31, 32, 9, 0, cob); b.ringd(31, 32, 9, 0, SMOOTH); b.disc(31, 32, 4, 1, SMOOTH); b.ringd(31, 32, 4, 1, P + 'jade_tiles')
    for sd, (ox, oz) in OUT.items():
        for a in (-1, 0, 1): b.set(31 + ox * 5 + (a if oz else 0), 1, 32 + oz * 5 + (a if ox else 0), stair(M + 'stone_brick_stairs', sd))
    b.set(31, 2, 32, f('root_monolith')); b.mark('stele', 'root', 31.5, 2, 32.5)
    for x, z in ((28, 29), (34, 29), (28, 35), (34, 35)): b.lamp(x, z, 2, P + 'jade_pillar', 2)
    b.mark('npc', 'examiner_su', 33.5, 2, 34.0, 30); b.mark('arrive', 'spawn', 31.5, 1, 46.5, 180)
    # elder's hall, north
    fy = b.hall(23, 5, 39, 14, 1, 5, wall=M + 'white_terracotta', pillar=P + 'vermilion_pillar', R=AZ, base=SB, door='s', over=2, lift=2)
    for x in range(26, 37, 2): b.set(x, fy + 1, 6, f('scroll_shelf') if x % 4 else M + 'bookshelf')
    b.box(30, fy + 1, 8, 32, fy + 1, 8, M + 'dark_oak_slab[minecraft:vertical_half=top]'); b.set(31, fy + 1, 10, P + 'meditation_cushion'); b.set(27, fy + 1, 10, P + 'meditation_cushion'); b.set(35, fy + 1, 10, P + 'meditation_cushion'); b.set(25, fy + 1, 12, P + 'incense_burner'); b.set(24, fy + 1, 7, COFFER()); b.mark('npc', 'elder_wen', 31.5, fy + 1, 9.4, 0)
    for x in (27, 35): b.set(x, 1, 17, f('stone_lion'))
    # Granny Mo: herb house and garden, west
    fy = house(b, 5, 13, 15, 20, 's', DK, inside=((7, 1, 15, face(P + 'alchemy_furnace', 'e')), (6, 1, 18, M + 'barrel'), (13, 1, 14, f('scroll_shelf')), (12, 1, 14, f('scroll_shelf')), (14, 1, 14, M + 'barrel')))
    b.mark('npc', 'granny_mo', 10.5, fy + 1, 15.8, 0)
    for z in range(23, 30):
        for x in range(3, 10):
            if x % 3 == 0 or z in (23, 29): b.set(x, 0, z, M + 'coarse_dirt')
            else: b.set(x, 0, z, P + 'spirit_soil'); b.set(x, 1, z, herb(['spirit_grass', 'jade_ginseng', 'spirit_grass', 'dragon_fern'][(x // 3 + z) % 4], r.randint(0, 2)))
    for x in range(2, 11): b.set(x, 1, 22, M + 'spruce_fence'); 
    # Tie Dan's forge, open to the south-east
    fy = b.hall(39, 13, 48, 21, 1, 4, wall=M + 'cobblestone', pillar=log(M + 'dark_oak_log'), floor=SB, R=DK, base=SB, door='s', open_sides='sw', over=1)
    b.set(41, fy + 1, 15, f('refining_anvil')); b.box(44, fy + 1, 14, 46, fy + 1, 15, M + 'cobblestone'); b.set(45, fy + 1, 15, M + 'lava'); b.set(45, fy + 1, 16, M + 'iron_bars'); b.set(47, fy + 1, 19, M + 'barrel'); b.set(40, fy + 1, 14, M + 'smithing_table'); b.set(47, fy + 1, 17, M + 'water_cauldron' if False else M + 'barrel'); b.mark('npc', 'smith_tie', 42.5, fy + 1, 17, 20)
    # Fu Bao's stall by the market lane
    for x in (37, 43): b.box(x, 1, 41, x, 3, 41, M + 'spruce_fence'); b.box(x, 1, 45, x, 3, 45, M + 'spruce_fence')
    for x in range(36, 45):
        for z in range(40, 47): b.set(x, 4, z, M + ('red_wool' if x % 2 else 'white_wool'))
    for x in range(38, 43): b.set(x, 1, 42, M + 'spruce_slab[minecraft:vertical_half=top]')
    b.set(37, 1, 44, M + 'barrel'); b.set(38, 1, 45, M + 'barrel'); b.set(38, 2, 45, M + 'hay_block'); b.set(43, 1, 44, M + 'hay_block'); b.set(41, 3, 43, P + 'paper_lantern'); b.mark('npc', 'merchant_fu', 40.5, 1, 43.6, 180)
    # bounty office
    fy = house(b, 8, 46, 19, 54, 'n', DK, M + 'brown_terracotta', inside=((10, 1, 52, f('scroll_shelf', 'n')), (11, 1, 52, f('scroll_shelf', 'n')), (12, 1, 53, f('scroll_shelf', 'n')), (17, 1, 52, M + 'barrel')))
    for x in range(11, 16): b.set(x, fy + 1, 50, M + 'dark_oak_slab[minecraft:vertical_half=top]')
    b.mark('npc', 'bounty_clerk', 13.5, fy + 1, 51.5, 180); b.box(17, 2, 44, 19, 3, 44, M + 'spruce_planks'); b.set(17, 1, 44, M + 'spruce_fence'); b.set(19, 1, 44, M + 'spruce_fence')
    # homes and fields
    house(b, 23, 49, 28, 55, 'e', AZ); house(b, 35, 50, 42, 57, 'w', AZ); house(b, 19, 19, 25, 25, 'e', DK, M + 'light_gray_terracotta')
    for x in range(4, 13):
        for z in range(36, 43): b.set(x, 0, z, WATER if x == 8 else M + 'farmland[moisturized_amount=7]'); x == 8 or b.set(x, 1, z, M + f'wheat[growth={r.randint(4, 7)}]')
    b.box(26, 1, 42, 28, 1, 44, SB); b.set(27, 1, 43, WATER); b.set(27, 0, 43, WATER)
    for x, z in ((26, 42), (28, 42), (26, 44), (28, 44)): b.box(x, 2, z, x, 3, z, M + 'spruce_fence')
    b.box(26, 4, 42, 28, 4, 44, slab(M + 'spruce_slab'))
    # Old Jiu's willow by the water, cushions for the view
    b.tree(47, 41, 1, 6, M + 'azalea_leaves', log(M + 'oak_log'), 3)
    for x, z in ((44, 40), (45, 43), (49, 39)): 
        for k in range(3, 6): b.set(x, k, z, M + 'azalea_leaves')
    b.set(46, 1, 43, P + 'meditation_cushion'); b.mark('npc', 'old_jiu', 46.5, 1, 42.2, -70); b.mark('npc', 'xiao_dou', 26.5, 1, 38.5, -40)
    b.tree(20, 40, 1, 5); b.tree(20, 10, 1, 6); b.tree(42, 26, 1, 5); b.tree(47, 8, 1, 6); b.tree(33, 60, 1, 5, r=2); b.tree(56, 22, 1, 5, P + 'ginkgo_leaves'); b.tree(57, 46, 1, 6)
    for x, z in ((29, 38), (33, 38), (29, 24), (33, 24), (20, 30), (20, 34), (40, 30), (40, 34), (29, 48), (33, 48), (12, 30), (29, 58), (33, 58)): b.lamp(x, z)
    b.gate(31, 60, 3, 1, 5, R=AZ); b.scatter(1, 1, 62, 62, 260, flowers(b), on=['grass_block']); return b
@site
def bandit_fort():
    b = B('bandit_fort', 44, 22, 44, 6); mud = b.mix((M + 'coarse_dirt', 4), (PATH, 2), (M + 'gravel', 1), (GRASS, 2)); b.ground(mud, DIRT, b.rounded(9), 14, STONE)
    for side in 'nsew':
        for i in range(3, 41):
            x, z = (i, 3 if side == 'n' else 40) if side in 'ns' else (3 if side == 'w' else 40, i)
            if side == 's' and 19 <= i <= 24: continue
            b.box(x, 1, z, x, 4 + (i % 2), z, log(M + ('spruce_log' if b.r.random() < .8 else 'stripped_spruce_log')))
    for x, z in ((5, 5), (38, 5), (5, 38), (38, 38)):
        for a, c in ((-1, -1), (1, -1), (-1, 1), (1, 1)): b.box(x + a, 1, z + c, x + a, 7, z + c, log(M + 'spruce_log'))
        b.box(x - 1, 6, z - 1, x + 1, 6, z + 1, M + 'spruce_planks'); b.roof(x - 1, z - 1, x + 1, z + 1, 8, DK, 1, ridge=False); b.box(x, 1, z, x, 6, z, M + 'ladder[facing_direction=3]'); b.set(x, 1, z - 1, M + 'spruce_planks')
        for k in range(1, 7): b.set(x, k, z - 1, M + 'spruce_planks')
    fy = b.hall(14, 7, 29, 15, 1, 4, wall=M + 'spruce_planks', pillar=log(M + 'spruce_log'), floor=M + 'dark_oak_planks', R=DK, base=M + 'cobblestone', door='s', over=1, lift=2, win=P + 'lattice'); b.set(21, fy + 1, 8, stair(M + 'dark_oak_stairs', 's')); b.set(22, fy + 1, 8, stair(M + 'dark_oak_stairs', 's')); b.set(16, fy + 1, 9, COFFER('e')); b.set(27, fy + 1, 9, M + 'barrel'); b.set(27, fy + 1, 10, M + 'barrel'); b.set(26, fy + 1, 8, M + 'hay_block')
    for x in (19, 24): b.set(x, fy + 1, 14 + 3, f('sect_banner'))
    b.arena(21, 28, 8, b.mix((M + 'coarse_dirt', 3), (M + 'gravel', 1), (M + 'packed_mud', 2)), M + 'cobblestone'); b.set(21, 1, 17, None); b.set(28, 1, 18, f('challenge_gong', 'w')); b.mark('boss', 'iron_saber_king', 21.5, 1, 27.5, 0)
    for x, z in ((9, 26), (33, 22), (32, 31)):
        for k in range(3):
            for a in range(-2 + k, 3 - k): 
                for c in (-2, -1, 0, 1, 2): b.set(x + a, 1 + k, z + c, M + 'brown_wool' if abs(a) == 2 - k else AIR)
    for x, z in ((10, 35), (10, 19)): b.set(x, 1, z, M + 'campfire'); b.set(x - 2, 1, z, log(M + 'spruce_log', 'x')); b.set(x + 2, 1, z, log(M + 'spruce_log', 'x'))
    # the grave with fresh flowers
    b.box(33, 0, 11, 35, 0, 13, GRASS); b.set(34, 1, 11, M + 'cobblestone_wall'); b.set(34, 2, 11, slab(M + 'smooth_stone_slab')); b.set(34, 0, 12, M + 'coarse_dirt'); b.set(33, 1, 12, M + 'poppy'); b.set(35, 1, 12, M + 'cornflower'); b.set(34, 1, 13, M + 'oxeye_daisy'); b.mark('arrive', '', 21.5, 1, 42, 180); b.mark('grave', '', 34.5, 1, 13.5, 0); return b

def sect_gate(b, cx, z, R, name, wallb, hw=30):
    b.gate(cx, z, 4, 1, 7, R=R); 
    for x in (cx - 6, cx + 6): b.set(x, 1, z + 3, f('stone_lion'))
@site
def sect_azure():
    """Azure Cloud Sect: three terraces cut into the mountain, a sword-shaped spire, a duelling ring."""
    b = B('sect_azure', 64, 46, 64, 9); stone = b.mix((SB, 6), (SMOOTH, 2), (CSB, 1)); b.ground(b.mix((GRASS, 5), (STONE, 1)), STONE, b.rounded(12), 34, STONE); r = b.r
    b.box(6, 1, 4, 57, 3, 34, STONE); b.box(6, 3, 4, 57, 3, 34, stone); b.frame(6, 3, 4, 57, 3, 34, P + 'azure_bricks'); b.frame(6, 4, 4, 57, 4, 34, M + 'stone_brick_wall'); b.box(14, 4, 4, 49, 6, 18, STONE); b.box(14, 6, 4, 49, 6, 18, stone); b.frame(14, 7, 4, 49, 7, 18, M + 'stone_brick_wall')
    for k in range(3): b.box(27, 1 + k, 37 - k, 36, 1 + k, 37 - k, stair(M + 'stone_brick_stairs', 's')); b.box(27, 1, 36 - k, 36, k, 36 - k, SB) if k else None; b.box(27, 4, 34, 36, 5, 34, AIR)
    for k in range(3): b.box(28, 4 + k, 21 - k, 35, 4 + k, 21 - k, stair(M + 'stone_brick_stairs', 's')); k and b.box(28, 4, 21 - k, 35, 3 + k, 21 - k, SB)
    b.box(28, 7, 18, 35, 8, 18, AIR); b.path([(31, 63), (31, 38)], b.mix((SMOOTH, 3), (SB, 2)), 4)
    fy = b.hall(20, 6, 43, 14, 7, 6, wall=P + 'azure_bricks', R=AZ, base=SMOOTH, floor=M + 'dark_oak_planks', door='s', over=2, tiers=2); b.mark('npc', 'bai_yunhe', 31.8, fy + 1, 8.6, 0)
    for x in (30, 33): b.set(x, fy + 1, 7, P + 'jade_pillar'); b.set(x, fy + 2, 7, P + 'jade_pillar')
    b.set(31, fy + 1, 7, f('sect_banner')); b.set(32, fy + 1, 7, f('sect_banner')); b.set(26, fy + 1, 10, P + 'meditation_cushion'); b.set(37, fy + 1, 10, P + 'meditation_cushion'); b.set(22, fy + 1, 8, COFFER()); b.set(41, fy + 1, 8, P + 'incense_burner')
    # library tower west, quartermaster east
    b.pagoda(12, 26, 4, 5, 4, 4, R=AZ, door='e'); 
    for z in range(23, 30): 
        if z != 26: b.set(8, 5 + 0, z, face(P + 'scroll_shelf', 'e')); b.set(8, 6, z, face(P + 'scroll_shelf', 'e'))
    b.mark('npc', 'elder_shen', 11, 5, 26.5, -90)
    fy = b.hall(46, 21, 55, 30, 4, 4, wall=P + 'azure_bricks', R=AZ, base=SMOOTH, door='w', over=1); b.set(48, fy + 1, 23, face(P + 'alchemy_furnace', 'e')); b.set(48, fy + 1, 28, face(P + 'refining_anvil', 'e')); b.set(54, fy + 1, 23, M + 'barrel'); b.set(54, fy + 1, 28, M + 'barrel'); b.set(54, fy + 1, 25, face(P + 'scroll_shelf', 'w')); b.mark('npc', 'azure_steward', 52.5, fy + 1, 25.8, 90)
    # the duelling ring on the lower ground, with the tournament gong
    b.arena(47, 48, 10, b.mix((ANDES, 3), (SMOOTH, 3)), P + 'azure_bricks'); b.set(35, 1, 44, None); b.set(37, 1, 41, face(P + 'challenge_gong', 'e')); b.mark('tourney', '', 47.5, 1, 48.5, 0); b.mark('npc', 'lu_sanbian', 39, 1, 50, -90); b.mark('npc', 'lin_kezhan', 41.5, 1, 39.5, -30)
    for x, z in ((37, 56), (56, 40), (57, 55), (47, 60)): b.set(x, 1, z, f('sect_banner'))
    # sword spire: a great stone blade in a pool, west
    b.pond(14, 48, 7, 7, edge=P + 'azure_bricks', depth=2)
    for k in range(0, 21): 
        w = 2 if 4 <= k <= 5 else (0 if k > 18 else 1); b.box(14 - w, k - 1, 48, 14 + w, k - 1, 48, P + 'jade_bricks' if k < 6 else M + 'quartz_block' if k % 2 else M + 'calcite'); 6 < k < 18 and b.set(14, k - 1, 47, P + 'azure_bricks')
    b.set(14, 1, 46, P + 'spirit_crystal_cluster')
    for x, z in ((24, 45), (24, 50), (24, 55)): b.set(x, 1, z, P + 'meditation_cushion')
    for x, z in ((9, 8), (54, 8), (9, 16), (54, 16)): b.pine(x, z, 4, 9)
    for x, z in ((22, 58), (8, 58), (6, 38), (40, 60)): b.tree(x, z, 1, 6)
    for x, z in ((26, 40), (37, 38), (26, 60), (37, 60), (26, 24), (37, 24)): b.lamp(x, z, 1 if z > 34 else 4)
    sect_gate(b, 31, 57, AZ, 'azure', None); b.scatter(1, 36, 62, 62, 120, flowers(b), on=['grass_block']); b.mark('arrive', '', 31.5, 1, 61, 180); b.set(20, 7, 16, P + 'spirit_crystal_cluster'); b.set(44, 7, 16, P + 'spirit_crystal_cluster'); return b
@site
def sect_verdant():
    """Verdant Cauldron Valley: a ring of halls round a giant cauldron, herb terraces, canals."""
    b = B('sect_verdant', 60, 30, 60, 7); b.ground(b.mix((GRASS, 9), (M + 'moss_block', 2)), DIRT, b.rounded(20), 20, STONE); r = b.r; pave = b.mix((M + 'moss_block', 2), (MSB, 4), (SB, 2)); cx = cz = 30
    b.disc(cx, cz, 13, 0, pave); b.ringd(cx, cz, 13, 0, P + 'jade_bricks'); b.ringd(cx, cz, 17, 0, WATER, t=2.4); b.ringd(cx, cz, 17, -1, M + 'gravel', t=2.4)
    for a, c in ((0, 1), (0, -1), (1, 0), (-1, 0)): b.path([(cx + a * 12, cz + c * 12), (cx + a * 27, cz + c * 27)], pave, 3)
    # the great cauldron
    for x, z in ((cx - 4, cz - 3), (cx + 4, cz - 3), (cx, cz + 5)): b.box(x, 1, z, x, 4, z, M + 'polished_blackstone_bricks')
    b.disc(cx, cz, 4, 3, M + 'polished_blackstone_bricks'); 
    for k, rr in ((4, 5), (5, 6), (6, 6), (7, 5)): b.ringd(cx, cz, rr, k, M + 'polished_blackstone_bricks', t=1.3); b.disc(cx, cz, rr - 1.4, k, M + 'lime_stained_glass' if k == 6 else M + 'emerald_block' if False else P + 'jade_bricks' if k < 6 else AIR)
    b.ringd(cx, cz, 6, 7, P + 'jade_bricks', t=1.2); b.disc(cx, cz, 2, 1, M + 'campfire'); 
    for x in (cx - 7, cx + 7): b.box(x, 6, cz - 1, x, 8, cz + 1, P + 'jade_pillar')
    # halls
    fy = b.hall(20, 3, 40, 12, 1, 5, wall=P + 'jade_bricks', pillar=P + 'jade_pillar', R=DK, base=MSB, floor=M + 'spruce_planks', door='s', over=2, lift=2, tiers=2); b.mark('npc', 'hua_ruoshui', 30.5, fy + 1, 6.8, 0); b.set(23, fy + 1, 5, COFFER()); b.set(37, fy + 1, 5, P + 'incense_burner'); b.set(27, fy + 1, 9, P + 'meditation_cushion'); b.set(33, fy + 1, 9, P + 'meditation_cushion'); b.set(30, fy + 1, 4, f('sect_banner'))
    fy = b.hall(3, 24, 12, 36, 1, 4, wall=M + 'white_terracotta', pillar=log(M + 'stripped_dark_oak_log'), R=DK, base=MSB, door='e', over=1)
    for z in (26, 29, 32, 34): b.set(5, fy + 1, z, face(P + 'alchemy_furnace', 'e')); 
    b.set(4, fy + 1, 25, f('scroll_shelf')); b.set(6, fy + 1, 25, f('scroll_shelf')); b.mark('npc', 'elder_ku', 7.6, fy + 1, 30.5, -90)
    fy = b.hall(47, 22, 56, 36, 1, 4, wall=M + 'white_terracotta', pillar=log(M + 'stripped_dark_oak_log'), R=DK, base=MSB, door='w', over=1); b.mark('npc', 'doctor_ning', 51.5, fy + 1, 27.8, 90); b.mark('npc', 'verdant_steward', 51.5, fy + 1, 32.6, 90)
    for z in range(23, 36, 2): b.set(55, fy + 1, z, face(P + 'scroll_shelf', 'w'))
    for z in (24, 26): b.box(52, fy + 1, z, 53, fy + 1, z, slab(M + 'birch_slab')); b.set(53, fy + 1, z, M + 'white_wool')
    # herb terraces
    beds = ['spirit_grass', 'jade_ginseng', 'cloud_mushroom', 'dragon_fern', 'moonflower', 'spirit_grass']
    for i in range(3):
        x0 = 5 + i * 7
        for z in range(42, 53):
            for x in range(x0, x0 + 6): edge = x in (x0, x0 + 5) or z in (42, 52); b.set(x, 1 if edge else 0, z, P + 'jade_bricks' if edge else P + 'spirit_soil'); edge or b.set(x, 1, z, herb(beds[(i * 2 + (z > 47)) % 6], r.randint(0, 2)))
    # beast pen and Aunt Ba
    for i in range(36, 53): 
        for z in (41, 54): b.set(i, 1, z, M + 'spruce_fence')
    for z in range(41, 55): b.set(36, 1, z, AIR if 46 <= z <= 48 else M + 'spruce_fence'); b.set(52, 1, z, M + 'spruce_fence')
    b.pond(47, 50, 3, 3); b.box(48, 1, 43, 51, 1, 45, M + 'hay_block'); b.set(50, 2, 44, M + 'hay_block'); b.mark('npc', 'aunt_ba', 41.5, 1, 46.5, 90); b.mark('pets', '', 43.5, 1, 49.5, 0)
    for x, z in ((15, 14), (45, 14), (14, 40), (44, 39), (10, 16), (50, 16)): b.tree(x, z, 1, r.randint(6, 8), P + 'jade_leaves', r=4)
    for x, z in ((6, 20), (54, 40), (20, 55), (55, 50), (33, 56)): b.bamboo(x, z)
    for i in range(8): a = i * math.pi / 4 + .39; b.lamp(round(cx + 11 * math.cos(a)), round(cz + 11 * math.sin(a)), 1, P + 'jade_pillar', 2)
    sect_gate(b, 30, 55, DK, 'verdant', None); b.scatter(1, 1, 58, 58, 260, lambda: r.choice([M + 'fern', M + 'short_grass', M + 'azure_bluet', herb('spirit_grass', 2), herb('dragon_fern', r.randint(0, 2)), M + 'moss_carpet']), on=['grass_block', 'moss_block']); b.set(20, 1, 20, P + 'spirit_crystal_cluster'); b.set(40, 1, 40, P + 'spirit_crystal_cluster'); b.mark('arrive', '', 30.5, 1, 58, 180); return b
@site
def sect_crimson():
    """Crimson Furnace Palace: black stone, red pillars, channels of fire, nine furnaces."""
    b = B('sect_crimson', 62, 34, 62, 8); sand = b.mix((M + 'red_sand', 6), (P + 'blood_sand', 2), (M + 'red_sandstone', 1)); b.ground(sand, M + 'red_sandstone', b.rounded(10), 24, STONE); r = b.r; dark = b.mix((M + 'polished_blackstone_bricks', 6), (M + 'cracked_polished_blackstone_bricks', 2), (M + 'polished_blackstone', 2)); wall = M + 'polished_blackstone_bricks'
    b.wall(3, 3, 58, 58, 1, 5, wall, DK, gaps=(('s', 26, 35),)); b.box(8, 0, 8, 53, 0, 53, dark); b.frame(8, 0, 8, 53, 0, 53, M + 'gilded_blackstone')
    for x in (20, 41):
        for z in range(22, 53): b.set(x, 0, z, M + 'lava'); b.set(x, -1, z, wall); b.set(x - 1, 0, z, M + 'chiseled_polished_blackstone'); b.set(x + 1, 0, z, M + 'chiseled_polished_blackstone')
        for z in (30, 31, 32, 44, 45, 46): b.set(x, 0, z, wall)
    b.box(14, 1, 6, 47, 3, 20, wall); b.frame(14, 4, 6, 47, 4, 20, M + 'polished_blackstone_brick_wall')
    for k in range(3): b.box(26, 1 + k, 23 - k, 35, 1 + k, 23 - k, stair(M + 'polished_blackstone_brick_stairs', 's')); k and b.box(26, 1, 23 - k, 35, k, 23 - k, wall)
    b.box(26, 4, 20, 35, 4, 20, AIR); fy = b.hall(18, 7, 43, 17, 4, 6, wall=M + 'red_nether_brick', pillar=P + 'vermilion_pillar', R=GD, base=wall, floor=M + 'crimson_planks', door='s', over=2, tiers=3); b.mark('npc', 'yan_liefeng', 31, fy + 1, 10.4, 0)
    b.box(29, fy + 1, 8, 32, fy + 1, 8, M + 'gold_block'); b.set(22, fy + 1, 9, COFFER()); b.set(39, fy + 1, 9, P + 'incense_burner')
    for x in (25, 36): b.set(x, fy + 1, 9, f('sect_banner')); 
    # nine furnaces in the west yard
    for i in range(9):
        x, z = 11 + (i % 3) * 3, 28 + (i // 3) * 5; b.box(x - 1, 1, z - 1, x + 1, 1, z + 1, M + 'polished_blackstone_slab[minecraft:vertical_half=bottom]'); b.set(x, 1, z, wall); b.set(x, 2, z, f('alchemy_furnace') if i % 2 else M + 'magma'); i % 2 or b.set(x, 3, z, M + 'fire' if False else M + 'campfire')
    fy = b.hall(44, 25, 53, 35, 1, 4, wall=M + 'red_nether_brick', R=DK, base=wall, floor=M + 'crimson_planks', door='w', open_sides='w', over=1); b.set(47, fy + 1, 27, face(P + 'refining_anvil', 'w')); b.set(47, fy + 1, 33, face(P + 'refining_anvil', 'w')); b.set(52, fy + 1, 26, M + 'barrel'); b.set(52, fy + 1, 34, M + 'barrel'); b.set(52, fy + 1, 30, face(P + 'scroll_shelf', 'w')); b.mark('npc', 'elder_tong', 48.5, fy + 1, 29, 90); b.mark('npc', 'crimson_steward', 50, fy + 1, 32.2, 90)
    b.arena(30, 40, 9, b.mix((M + 'red_sand', 3), (M + 'smooth_red_sandstone', 2)), M + 'gilded_blackstone'); b.mark('tourney', '', 31, 1, 40.5, 0); b.set(23, 1, 50, f('challenge_gong')); b.mark('npc', 'huo_mei', 38.5, 1, 33.5, 45); b.mark('npc', 'dumb_ox', 25, 1, 55, 0)
    for x, z in ((48, 42), (48, 46), (48, 50), (13, 46), (13, 50)): b.box(x, 1, z, x, 2, z, log(M + 'stripped_crimson_stem')); b.set(x, 3, z, M + 'polished_blackstone_wall')
    for x, z in ((24, 26), (37, 26), (24, 54), (37, 54)): b.box(x, 1, z, x, 2, z, wall); b.set(x, 3, z, M + 'campfire')
    b.set(11, 1, 44, P + 'crimson_crystal_cluster'); b.set(52, 1, 12, P + 'crimson_crystal_cluster'); b.set(10, 1, 12, P + 'crimson_crystal_cluster'); b.scatter(9, 42, 18, 52, 6, herb('ember_blossom', 2), on=['blackstone']) ; b.gate(30, 58, 4, 1, 7, R=GD); b.mark('arrive', '', 31, 1, 60, 180); return b
@site
def sect_frost():
    """Frostmoon Pavilion: pale halls joined by covered walks above a frozen lake with a moon gate."""
    b = B('sect_frost', 60, 34, 60, 7); b.ground(b.mix((M + 'snow', 9), (M + 'calcite', 1)), M + 'packed_ice', b.rounded(16), 24, STONE); pale = b.mix((M + 'calcite', 3), (M + 'polished_diorite', 3), (M + 'quartz_block', 1)); wall = M + 'quartz_block'; r = b.r
    b.disc(30, 32, 15, 0, b.mix((M + 'packed_ice', 5), (M + 'blue_ice', 2), (M + 'ice', 1))); b.disc(30, 32, 15, -1, M + 'packed_ice')
    b.box(28, 0, 14, 32, 0, 59, pale); b.box(8, 0, 30, 52, 0, 34, pale); b.disc(30, 32, 6, 0, pale); b.ringd(30, 32, 6, 0, P + 'azure_bricks')
    fy = b.hall(19, 4, 41, 13, 1, 5, wall=wall, pillar=P + 'jade_pillar', floor=M + 'birch_planks', R=AZ, base=M + 'calcite', door='s', over=2, lift=2, tiers=2); b.mark('npc', 'leng_qiuyue', 30.5, fy + 1, 7, 0); b.set(22, fy + 1, 6, COFFER()); b.set(38, fy + 1, 6, P + 'incense_burner')
    for x in (26, 28, 32, 34): b.set(x, fy + 1, 10, P + 'meditation_cushion')
    b.set(30, fy + 1, 5, f('sect_banner')); b.pagoda(8, 32, 4, 4, 1, 4, wall=wall, pillar=P + 'jade_pillar', R=AZ, base=M + 'calcite', floor=M + 'birch_planks', door='e', spire=M + 'blue_ice'); 
    for z in (30, 34): b.set(5, 2, z, face(P + 'scroll_shelf', 'e')); b.set(5, 3, z, face(P + 'scroll_shelf', 'e'))
    b.mark('npc', 'elder_xue', 8, 2, 32.5, -90)
    fy = b.hall(46, 27, 55, 37, 1, 4, wall=wall, pillar=P + 'jade_pillar', floor=M + 'birch_planks', R=AZ, base=M + 'calcite', door='w', over=1); b.mark('npc', 'frost_steward', 52, fy + 1, 32.5, 90); b.set(54, fy + 1, 29, M + 'barrel'); b.set(54, fy + 1, 35, M + 'barrel'); b.set(48, fy + 1, 28, f('alchemy_furnace')); b.set(48, fy + 1, 36, face(P + 'refining_anvil', 'n'))
    # moon gate on the lake, a working formation beside it
    for a in range(0, 360, 6):
        x, y = 30 + 6 * math.cos(math.radians(a)), 6 + 6 * math.sin(math.radians(a)); round(y) > 0 and b.set(round(x), round(y), 22, M + 'blue_ice'); round(y) > 0 and b.set(round(x), round(y), 21, wall)
    b.set(16, 1, 44, P + 'formation_core')
    for a, c, s in ((5, 0, 'w'), (-5, 0, 'e'), (0, 5, 'n'), (0, -5, 's')): b.set(16 + a, 1, 44 + c, face(P + 'formation_flag', s))
    b.box(15, 0, 43, 17, 0, 45, P + 'azure_bricks'); b.set(18, 1, 42, P + 'meditation_cushion'); b.set(14, 1, 46, P + 'meditation_cushion')
    b.arena(45, 46, 8, b.mix((M + 'packed_ice', 1), (M + 'calcite', 3)), P + 'azure_bricks'); b.mark('tourney', '', 45.5, 1, 46.5, 0); b.set(36, 1, 41, face(P + 'challenge_gong', 'e')); b.mark('npc', 'ping_er', 34.5, 1, 40.5, 120)
    for x, z in ((12, 14), (48, 14), (50, 20), (10, 20), (22, 50), (6, 50), (54, 54)): b.pine(x, z, 1, r.randint(8, 11)); b.set(x, 1, z, M + 'spruce_log')
    for x, z in ((26, 38), (34, 38), (26, 46), (34, 46), (26, 54), (34, 54), (22, 28), (38, 28), (22, 36), (38, 36)): b.lamp(x, z, 1, M + 'diorite_wall')
    for x, z in ((20, 24), (41, 41), (12, 38), (52, 41)): b.set(x, 1, z, P + 'frost_crystal_cluster')
    b.scatter(2, 2, 57, 57, 30, herb('frost_petal', 2), on=['snow']); sect_gate(b, 30, 55, AZ, 'frost', None); b.mark('arrive', '', 30.5, 1, 58, 180); return b
@site
def sect_umbral():
    """Umbral Lotus Hall: a sunken court of black tile, a lotus pool that reflects nothing, ledgers to the ceiling."""
    b = B('sect_umbral', 60, 30, 60, 8); soil = b.mix((P + 'war_soil', 6), (M + 'coarse_dirt', 2), (M + 'soul_soil', 1)); b.ground(soil, M + 'deepslate', b.rounded(12), 20, M + 'deepslate'); r = b.r; tile = b.mix((M + 'deepslate_tiles', 6), (M + 'cracked_deepslate_tiles', 2), (M + 'polished_deepslate', 2)); wall = M + 'deepslate_bricks'
    b.wall(4, 4, 55, 55, 1, 4, wall, DK, gaps=(('s', 26, 34),)); b.box(9, 0, 9, 50, 0, 50, tile); b.disc(30, 33, 10, 0, AIR); b.disc(30, 33, 10, -1, M + 'crying_obsidian', test=lambda x, z: r.random() < .12 or False); 
    b.disc(30, 33, 10, -1, lambda *_: M + 'crying_obsidian' if r.random() < .1 else M + 'obsidian'); b.disc(30, 33, 9.4, 0, WATER); b.ringd(30, 33, 10, 0, M + 'polished_deepslate')
    for i in range(16): a = i * math.pi / 8; rr = 4 if i % 2 else 7; b.set(round(30 + rr * math.cos(a)), 1, round(33 + rr * math.sin(a)), M + 'waterlily')
    b.box(29, 0, 22, 31, 0, 44, tile); b.disc(30, 33, 2, 0, tile); b.set(30, 1, 33, P + 'incense_burner')
    for i in range(8): a = i * math.pi / 4; x, z = round(30 + 5 * math.cos(a)), round(33 + 5 * math.sin(a)); b.set(x, 0, z, M + 'purple_stained_glass'); 
    fy = b.hall(18, 7, 42, 17, 1, 6, wall=wall, pillar=M + 'polished_blackstone', floor=M + 'dark_oak_planks', R=DK, base=M + 'polished_deepslate', door='s', over=2, lift=2, tiers=2, lantern=M + 'soul_lantern[hanging=true]'); b.mark('npc', 'ye_wuhen', 30.5, fy + 1, 10, 0); b.set(20, fy + 1, 9, COFFER()); b.set(30, fy + 1, 8, f('sect_banner'))
    for x in (25, 35): b.box(x, fy + 1, 8, x, fy + 3, 8, P + 'void_crystal_ore')
    fy = b.hall(8, 23, 16, 42, 1, 5, wall=wall, pillar=M + 'polished_blackstone', floor=M + 'dark_oak_planks', R=DK, base=M + 'polished_deepslate', door='e', over=1, lantern=M + 'soul_lantern[hanging=true]')
    for z in range(24, 42): 
        for k in (1, 2, 3): b.set(9, fy + k, z, face(P + 'scroll_shelf', 'e'))
    b.mark('npc', 'elder_gu', 12, fy + 1, 32.5, -90); fy = b.hall(44, 25, 52, 36, 1, 4, wall=wall, pillar=M + 'polished_blackstone', floor=M + 'dark_oak_planks', R=DK, base=M + 'polished_deepslate', door='w', over=1, lantern=M + 'soul_lantern[hanging=true]'); b.mark('npc', 'umbral_steward', 48.5, fy + 1, 30.5, 90); b.set(51, fy + 1, 27, face(P + 'alchemy_furnace', 'w')); b.set(51, fy + 1, 34, face(P + 'refining_anvil', 'w')); b.set(51, fy + 1, 30, M + 'barrel')
    b.arena(30, 49, 0, tile, tile); b.arena(45, 45, 7, b.mix((M + 'polished_deepslate', 2), (M + 'soul_soil', 1)), M + 'chiseled_deepslate'); b.mark('tourney', '', 45.5, 1, 45.5, 0); b.set(36, 1, 48, f('challenge_gong', 'e')); b.mark('npc', 'mei_san', 21.5, 1, 45.5, -120)
    for x, z in ((14, 47), (12, 12), (48, 12), (19, 50)): b.tree(x, z, 1, 6, M + 'dark_oak_leaves', log(M + 'dark_oak_log'), 3)
    for x, z in ((26, 46), (34, 46), (26, 20), (34, 20), (18, 26), (42, 26), (18, 40), (42, 40)): b.box(x, 1, z, x, 2, z, M + 'polished_blackstone_wall'); b.set(x, 3, z, M + 'soul_lantern[hanging=false]')
    b.scatter(5, 44, 28, 54, 16, lambda: herb('soul_flower', r.randint(1, 2)), on=['war_soil', 'soul_soil', 'dirt']); b.gate(30, 55, 4, 1, 7, pillar=M + 'polished_blackstone', beam=M + 'dark_oak_planks', R=DK); b.mark('arrive', '', 30.5, 1, 58, 180); return b

# ---------------------------------------------------------------- lesser places of the overworld
@site
def azure_ruins():
    """The fallen Azure Academy: a broken hall, a five-phase lock, a sealed vault below."""
    b = B('azure_ruins', 48, 32, 48, 12); old = b.mix((SB, 4), (MSB, 4), (CSB, 3), (M + 'cobblestone', 1)); b.ground(b.mix((GRASS, 4), (M + 'moss_block', 1), (STONE, 1)), STONE, b.rounded(10), 20, STONE); r = b.r
    b.box(6, 0, 6, 41, 0, 41, old); b.path([(24, 47), (24, 36)], old, 4)
    for side in 'nsew':
        for i in range(8, 40):
            x, z = (i, 8 if side == 'n' else 30) if side in 'ns' else (8 if side == 'w' else 39, i)
            if side in 'ew' and i > 30 or side == 's' and 20 <= i <= 27: continue
            h = max(0, round(5 * b.n(i * 1.0, ord(side), 5) + r.uniform(-1, 1.6)))
            for k in range(1, h + 1): b.set(x, k, z, old())
    for x in (14, 20, 27, 33):
        for z in (12, 18, 26): h = r.choice([2, 4, 6, 6, 7]); b.box(x, 1, z, x, h, z, P + 'jade_pillar' if r.random() < .5 else P + 'vermilion_pillar'); h < 5 and b.box(x + 1, 1, z + 1, x + 3, 1, z + 1, log(M + 'stripped_dark_oak_log', 'x'))
    b.roof(10, 9, 18, 14, 7, AZ, 0, max_h=2); 
    for _ in range(70): x, z = r.randint(8, 19), r.randint(7, 17); y = r.randint(7, 9); b.set(x, y, z, AIR)
    # five rune pillars in a ring (order: wood, fire, earth, metal, water); solving it opens the vault stair
    b.disc(24, 21, 6, 0, P + 'azure_bricks'); b.ringd(24, 21, 6, 0, P + 'jade_tiles'); b.set(24, 0, 21, P + 'jade_bricks')
    for i in range(5): a = -math.pi / 2 + [2, 0, 3, 1, 4][i] * 2 * math.pi / 5; x, z = round(24 + 5 * math.cos(a)), round(21 + 5 * math.sin(a)); b.set(x, 1, z, f'{P}rune_pillar[poti:rune={i + 1},poti:lit=false]'); b.mark('rune', str(i + 1), x, 1, z)
    # vault below
    b.box(16, -9, 13, 32, -3, 29, AIR); b.frame(15, -10, 12, 33, -2, 30, P + 'azure_bricks'); b.box(15, -10, 12, 33, -10, 30, old); b.box(15, -2, 12, 33, -2, 30, P + 'azure_bricks'); b.arena(24, 21, 7, P + 'jade_tiles', P + 'azure_bricks', -10, 7)
    for x, z in ((18, 15), (30, 15), (18, 27), (30, 27)): b.box(x, -9, z, x, -3, z, P + 'jade_pillar'); b.set(x, -4, z + 1, P + 'paper_lantern')
    b.box(16, -9, 13, 32, -8, 13, f('scroll_shelf')); b.set(24, -9, 14, COFFER()); b.set(20, -9, 14, COFFER()); b.set(28, -9, 14, f('inheritance_altar')); b.mark('vault', '', 24.5, -9, 25.5, 180); b.mark('vaultboss', 'tomb_guardian', 24.5, -9, 19.5, 0); b.mark('exit', '', 24.5, 1, 32, 180); b.set(24, -9, 28, face(P + 'realm_gate', 'n')); b.mark('gate', 'vault_out', 24, -9, 28)
    b.set(12, 1, 36, f('stone_lion')); b.set(34, 1, 36, f('stone_lion')); b.set(35, 1, 12, COFFER('w')); b.set(11, 1, 27, P + 'meditation_cushion'); b.set(12, 1, 24, f('scroll_shelf')); b.set(13, 1, 24, f('scroll_shelf'))
    for x, z in ((5, 20), (42, 14), (36, 40), (10, 41)): b.tree(x, z, 1, 6)
    b.scatter(1, 1, 46, 46, 170, flowers(b), on=['grass', 'moss', 'mossy']); b.set(30, 1, 33, P + 'spirit_crystal_cluster'); b.mark('arrive', '', 24.5, 1, 45, 180); return b
@site
def thunder_pagoda():
    b = B('thunder_pagoda', 36, 50, 36, 8); b.ground(b.mix((STONE, 4), (GRASS, 2), (M + 'tuff', 2)), STONE, b.rounded(14), 40, STONE); b.disc(18, 17, 13, 0, b.mix((M + 'polished_tuff', 3), (SB, 2))); b.ringd(18, 17, 13, 0, P + 'azure_bricks')
    top = b.pagoda(18, 14, 7, 6, 1, 4, wall=P + 'azure_bricks', R=DK, spire=M + 'lightning_rod', door=''); b.box(18, top, 14, 18, top + 2, 14, M + 'lightning_rod')
    b.box(16, 1, 21, 20, 1, 22, SB); b.set(18, 1, 24, f('inheritance_altar')); b.mark('altar', 'thunder_pagoda', 18, 1, 24)
    for i in range(8): a = i * math.pi / 4 + .2; x, z = round(18 + 12 * math.cos(a)), round(17 + 12 * math.sin(a)); b.box(x, 1, z, x, 2, z, M + 'cut_copper'); b.set(x, 3, z, M + 'lightning_rod')
    b.set(8, 1, 25, P + 'spirit_crystal_cluster'); b.set(28, 1, 26, COFFER()); b.scatter(1, 1, 34, 34, 14, herb('thunder_root', 2), on=['grass', 'stone', 'tuff']); b.mark('arrive', '', 18.5, 1, 32, 180); return b
@site
def beast_shrine():
    b = B('beast_shrine', 40, 24, 40, 8); mos = b.mix((M + 'moss_block', 3), (GRASS, 4), (M + 'podzol', 2)); b.ground(mos, DIRT, b.rounded(14), 18, STONE); old = b.mix((MSB, 4), (M + 'mossy_cobblestone', 3), (SB, 1)); r = b.r
    for k in range(5): b.box(10 + k, 1 + k, 5 + k, 29 - k, 1 + k, 18 - k, old)
    for k in range(5): b.box(17, 1 + k, 19 - k, 22, 1 + k, 19 - k, stair(M + 'mossy_stone_brick_stairs', 's')); b.box(17, 2 + k, 19 - k, 22, 7, 19 - k, AIR)
    b.box(15, 5, 10, 24, 5, 13, old); b.pavilion(20, 11, 3, 5, 4, R=DK, pillar=log(M + 'stripped_dark_oak_log'), base=MSB, floor=P + 'jade_bricks'); b.set(20, 6, 11, f('inheritance_altar')); b.mark('altar', 'beast_oath', 20, 6, 11)
    for i in range(12): a = i * math.pi / 6; x, z = round(20 + 13 * math.cos(a)), round(28 + 7 * math.sin(a)); b.set(x, 1, z, old()); b.set(x, 2, z, face(P + 'stone_lion', 'sewn'[i % 4]))
    b.disc(20, 28, 8, 0, old); b.ringd(20, 28, 8, 0, P + 'jade_bricks')
    for x, z in ((5, 8), (34, 8), (4, 22), (35, 24), (7, 34), (33, 35)): b.tree(x, z, 1, 8, P + 'jade_leaves', r=4)
    b.set(12, 1, 21, COFFER()); b.scatter(1, 1, 38, 38, 160, lambda: r.choice([M + 'fern', M + 'short_grass', M + 'moss_carpet', herb('jade_ginseng', 2), M + 'red_mushroom']), on=['moss_block', 'grass', 'podzol']); b.mark('arrive', '', 20.5, 1, 37, 180); return b
@site
def twin_springs():
    b = B('twin_springs', 32, 14, 32, 8); b.ground(b.mix((GRASS, 5), (M + 'moss_block', 3)), DIRT, b.rounded(13), 12, STONE); b.pond(10, 15, 5, 6, edge=M + 'magma', depth=2, bed=M + 'magma'); b.pond(22, 15, 5, 6, edge=M + 'packed_ice', depth=2, bed=M + 'blue_ice')
    for z in range(9, 22): b.set(16, 0, z, M + ('calcite' if z % 2 else 'polished_blackstone')); b.set(15, 0, z, M + 'polished_blackstone'); b.set(17, 0, z, M + 'calcite')
    b.set(16, 1, 15, P + 'meditation_cushion'); b.rock(6, 7, 2, b=M + 'blackstone'); b.rock(26, 7, 2, b=M + 'packed_ice'); b.tree(5, 24, 1, 6); b.tree(27, 24, 1, 6, P + 'jade_leaves'); b.box(15, 1, 6, 17, 3, 6, MSB); b.set(16, 2, 7, P + 'paper_lantern'); b.set(16, 1, 7, P + 'incense_burner')
    b.scatter(1, 1, 30, 30, 100, flowers(b), on=['grass', 'moss']); b.set(12, 1, 23, P + 'spirit_crystal_cluster'); b.set(20, 1, 23, P + 'spirit_crystal_cluster'); b.mark('arrive', '', 16.5, 1, 28, 180); return b
@site
def sleeping_hill():
    """A hill with a spine, a ribcage of trees and a cave where breath comes out."""
    b = B('sleeping_hill', 56, 26, 44, 8); b.ground(GRASS, DIRT, b.rounded(16), 22, STONE); r = b.r
    for x in range(4, 52):
        for z in range(4, 34):
            t = ((x - 28) / 24) ** 2 + ((z - 18) / 14) ** 2
            if t < 1:
                h = 11 * (1 - t) ** .7 + 2.4 * (b.n(x, z, 5) - .5) + (2 if abs(z - 18) < 1.5 and x % 5 < 2 else 0)
                for k in range(1, max(1, int(h)) + 1): b.set(x, k, z, STONE if k < h - 3 else DIRT if k < int(h) else GRASS)
                if abs(z - 18) < 1.2 and x % 5 < 2: b.set(x, int(h) + 1, 18, M + 'mossy_cobblestone')
    b.box(23, 1, 22, 33, 5, 34, AIR); b.box(20, 1, 12, 36, 6, 24, AIR); b.box(20, 0, 12, 36, 0, 34, b.mix((M + 'moss_block', 2), (M + 'coarse_dirt', 2)))
    for x in (22, 34): 
        for z in (26, 30, 33): b.box(x, 1, z, x, 4, z, log(M + 'bone_block')); b.set(x + (1 if x < 28 else -1), 5, z, log(M + 'bone_block', 'x'))
    b.set(28, 1, 14, COFFER()); b.set(24, 1, 13, P + 'spirit_crystal_cluster'); b.set(32, 1, 13, P + 'spirit_vein'); b.set(28, 6, 16, None); b.mark('elite', 'earth_dragon', 28.5, 1, 38.5, 0)
    for x, z in ((14, 14), (42, 20), (20, 9), (38, 8), (10, 24)): h = next((k for k in range(20, 0, -1) if b.get(x, k, z) not in (None, AIR)), 0); b.tree(x, z, h + 1, 5, P + 'jade_leaves')
    b.scatter(1, 34, 54, 42, 50, flowers(b), on=['grass']); b.mark('arrive', '', 28.5, 1, 42, 180); return b
@site
def titan_footprint():
    b = B('titan_footprint', 50, 14, 40, 10); sand = b.mix((M + 'red_sand', 6), (P + 'blood_sand', 2)); b.ground(sand, M + 'red_sandstone', b.rounded(12), 12, M + 'red_sandstone')
    def foot(x, z): return ((x - 14) / 9) ** 2 + ((z - 21) / 8) ** 2 < 1 or (14 <= x <= 32 and abs(z - 20.5 + (x - 14) * .08) < 6 - (x - 14) * .02) or ((x - 33) / 8) ** 2 + ((z - 19) / 9) ** 2 < 1
    for x in range(50):
        for z in range(40):
            if foot(x, z): b.box(x, -4, z, x, 0, z, AIR); b.set(x, -5, z, M + 'cracked_deepslate_tiles' if b.r.random() < .15 else M + 'smooth_red_sandstone'); b.set(x, -4, z, M + 'water' if x > 22 else AIR)
    for i, z in enumerate((9, 14, 19, 24, 29)): b.pond(43, z, 2.6 if i else 3.4, 2.2 if i else 3, edge=M + 'red_sandstone', depth=3, bed=M + 'smooth_red_sandstone')
    b.box(4, -4, 20, 5, -4, 22, M + 'red_sandstone'); 
    for k in range(4): b.box(3 + k, -k, 20, 3 + k, -k, 22, stair(M + 'red_sandstone_stairs', 'e')); b.box(3 + k, -k + 1, 20, 3 + k, 1, 22, AIR)
    b.set(14, -4, 21, P + 'meditation_cushion'); b.set(10, -4, 17, P + 'crimson_crystal_cluster'); b.set(18, -4, 25, P + 'crimson_crystal_cluster'); b.set(12, -4, 26, COFFER('n')); b.rock(6, 6, 3, b=M + 'red_sandstone'); b.rock(40, 35, 3, b=M + 'red_sandstone'); b.scatter(1, 1, 48, 38, 16, herb('ember_blossom', 2), on=['sand']); b.mark('arrive', '', 2.5, 1, 21.5, -90); return b
@site
def sword_tomb():
    b = B('sword_tomb', 46, 26, 46, 8); soil = b.mix((P + 'war_soil', 5), (M + 'gravel', 2), (M + 'coarse_dirt', 2)); b.ground(soil, M + 'deepslate', b.rounded(14), 20, M + 'deepslate'); r = b.r
    b.arena(23, 26, 12, b.mix((M + 'polished_deepslate', 3), (M + 'deepslate_tiles', 2), (P + 'war_soil', 1)), M + 'chiseled_deepslate')
    for _ in range(90):
        a, d = r.uniform(0, 6.28), r.uniform(13, 21); x, z = round(23 + d * math.cos(a)), round(26 + d * math.sin(a)); 0 <= x < 46 and 0 <= z < 46 and b.get(x, 0, z) and b.set(x, 1, z, P + 'broken_blade')
    # the mausoleum: a stepped mound with a hundred-foot blade standing in it
    for k in range(4): b.box(12 + k, 1 + k, 3 + k, 34 - k, 1 + k, 12 - k, M + 'deepslate_bricks')
    for k in range(5, 22): w = 2 if k in (9, 10) else 1; b.box(23 - w, k, 7, 23 + w, k, 7, M + 'polished_deepslate' if k < 10 else M + 'iron_block' if k % 3 else M + 'calcite')
    b.set(23, 1, 14, f('inheritance_altar')); b.mark('altar', 'sword_tomb', 23, 1, 14); b.mark('center', '', 23.5, 1, 26.5, 0)
    for x in (14, 32): b.box(x, 1, 15, x, 4, 15, M + 'polished_blackstone'); b.set(x, 5, 15, M + 'soul_lantern[hanging=false]'); b.set(x, 1, 38, f('stone_lion'))
    b.set(33, 5, 6, None); b.set(37, 1, 9, COFFER()); b.scatter(1, 1, 44, 44, 12, herb('soul_flower', 2), on=['war_soil', 'dirt']); b.mark('arrive', '', 23.5, 1, 43, 180); return b

# ---------------------------------------------------------------- the guardians' ground
@site
def roc_aerie():
    b = B('roc_aerie', 44, 20, 44, 12); b.ground(b.mix((STONE, 6), (M + 'andesite', 2), (GRASS, 2)), STONE, b.rounded(20), 18, STONE); b.arena(22, 22, 15, b.mix((STONE, 5), (M + 'cobblestone', 2), (M + 'andesite', 2)), M + 'mossy_cobblestone'); r = b.r
    for i in range(140): a = r.uniform(0, 6.28); d = r.uniform(16, 19); x, z = round(22 + d * math.cos(a)), round(22 + d * math.sin(a)); (abs(z - 40) > 4 or abs(x - 22) > 4) and b.set(x, r.randint(1, 3), z, log(M + r.choice(['stripped_spruce_log', 'spruce_log', 'stripped_oak_log']), r.choice('xz')))
    b.disc(22, 8, 4, 1, b.mix((M + 'hay_block', 3), (M + 'white_wool', 1)), test=lambda x, z: (x - 22) ** 2 + (z - 8) ** 2 > 5); b.box(19, 1, 37, 25, 4, 43, AIR); b.set(27, 1, 38, f('challenge_gong', 's')); b.mark('boss', 'azure_roc', 22.5, 1, 21.5, 0); b.set(22, 1, 8, M + 'bone_block'); b.set(20, 1, 5, COFFER()); b.mark('arrive', '', 22.5, 1, 40, 180); return b
@site
def ironback_hollow():
    b = B('ironback_hollow', 46, 22, 46, 8); b.ground(b.mix((M + 'podzol', 3), (GRASS, 3), (M + 'moss_block', 2)), DIRT, b.rounded(18), 20, STONE); b.arena(23, 23, 14, b.mix((M + 'coarse_dirt', 4), (M + 'podzol', 2), (GRASS, 2)), M + 'mossy_cobblestone'); r = b.r
    for i in range(14):
        a = i * math.pi / 7 + .22; x, z = round(23 + 19 * math.cos(a)), round(23 + 19 * math.sin(a))
        if abs(x - 23) < 6 and z > 30: continue
        b.tree(x, z, 1, r.randint(8, 11), P + 'jade_leaves', log(M + 'dark_oak_log'), 3); b.rock(round(23 + 16 * math.cos(a + .2)), round(23 + 16 * math.sin(a + .2)), 1, b=M + 'mossy_cobblestone')
    b.tree(23, 8, 1, 10, r=4); b.box(21, 1, 10, 22, 1, 11, GRASS); b.set(24, 1, 10, M + 'oxeye_daisy'); b.set(20, 1, 11, COFFER()); b.set(29, 1, 40, f('challenge_gong')); b.mark('boss', 'ironback_sovereign', 23.5, 1, 22.5, 0); b.scatter(1, 1, 44, 44, 60, lambda: r.choice([M + 'fern', M + 'short_grass', herb('dragon_fern', 2)]), on=['podzol', 'grass', 'moss']); b.mark('arrive', '', 23.5, 1, 43, 180); return b
@site
def glass_court():
    b = B('glass_court', 46, 20, 46, 8); sand = b.mix((M + 'red_sand', 6), (P + 'blood_sand', 3)); b.ground(sand, M + 'red_sandstone', b.rounded(16), 18, M + 'red_sandstone'); r = b.r; b.arena(23, 23, 14, b.mix((M + 'red_sand', 3), (M + 'smooth_red_sandstone', 2), (P + 'blood_sand', 2)), M + 'orange_stained_glass')
    for i in range(16):
        a = i * math.pi / 8; x, z = round(23 + 17 * math.cos(a)), round(23 + 17 * math.sin(a))
        if abs(x - 23) < 5 and z > 30: continue
        h = r.randint(3, 9)
        for k in range(h): w = 1 if k < h * .5 else 0; b.box(x - w, 1 + k, z - w * (k % 2), x + w * ((k + 1) % 2), 1 + k, z + w, M + r.choice(['orange_stained_glass', 'red_stained_glass', 'orange_stained_glass', 'yellow_stained_glass']))
    for x, z in ((14, 6), (32, 6), (8, 32)): b.set(x, 1, z, P + 'crimson_crystal_cluster')
    b.set(23, 1, 4, COFFER()); b.set(29, 1, 39, f('challenge_gong')); b.mark('boss', 'scorpion_empress', 23.5, 1, 22.5, 0); b.mark('arrive', '', 23.5, 1, 43, 180); return b
@site
def winter_court():
    b = B('winter_court', 48, 26, 48, 8); b.ground(b.mix((M + 'snow', 8), (M + 'packed_ice', 1)), M + 'packed_ice', b.rounded(16), 22, STONE); b.arena(24, 24, 15, b.mix((M + 'packed_ice', 5), (M + 'blue_ice', 2)), M + 'calcite'); r = b.r
    for i in range(10): a = i * math.pi / 5 + .3; x, z = round(24 + 18 * math.cos(a)), round(24 + 18 * math.sin(a)); (abs(x - 24) < 5 and z > 30) or (b.box(x, 1, z, x, 2, z, M + 'packed_ice'), b.set(x, 3, z, M + 'carved_pumpkin' if False else M + 'blue_ice'))  # the travellers, still standing
    b.box(16, 1, 3, 32, 1, 8, M + 'calcite'); b.pavilion(24, 5, 3, 2, 4, R=AZ, pillar=P + 'jade_pillar', base=M + 'calcite', floor=M + 'quartz_block', over=1); b.set(24, 3, 4, f('inheritance_altar') if False else P + 'meditation_cushion'); b.set(30, 2, 5, COFFER())
    for x, z in ((6, 10), (42, 10), (5, 38), (43, 38)): b.pine(x, z, 1, 10)
    for x, z in ((12, 5), (37, 6), (6, 24)): b.set(x, 1, z, P + 'frost_crystal_cluster')
    b.set(30, 1, 41, f('challenge_gong')); b.mark('boss', 'frost_matriarch', 24.5, 1, 23.5, 0); b.mark('arrive', '', 24.5, 1, 45, 180); return b
@site
def oath_field():
    """Where ten thousand marched. The Abyss Gate stands behind the general."""
    b = B('oath_field', 56, 24, 56, 9); soil = b.mix((P + 'war_soil', 6), (M + 'gravel', 1), (M + 'soul_soil', 1)); b.ground(soil, M + 'deepslate', b.rounded(16), 20, M + 'deepslate'); r = b.r; b.arena(28, 32, 15, b.mix((P + 'war_soil', 4), (M + 'polished_deepslate', 2), (M + 'cracked_deepslate_tiles', 1)), M + 'deepslate_tiles')
    for _ in range(80): a, d = r.uniform(0, 6.28), r.uniform(16, 26); x, z = round(28 + d * math.cos(a)), round(32 + d * math.sin(a)); b.get(x, 0, z) and 16 < z and not (abs(x - 28) < 4 and z > 40) and b.set(x, 1, z, r.choice([P + 'broken_blade'] * 4 + [log(M + 'bone_block'), M + 'cobbled_deepslate_wall']))
    for x, z in ((10, 24), (46, 24), (9, 42), (47, 42)): b.box(x, 1, z, x, 6, z, log(M + 'stripped_dark_oak_log')); b.set(x, 7, z, f('sect_banner'))
    for k in range(3): b.box(16 + k * 2, 1 + k, 4, 40 - k * 2, 1 + k, 13 - k, M + 'deepslate_bricks')
    for k in range(3): b.box(25, 1 + k, 15 - k, 31, 1 + k, 15 - k, stair(M + 'deepslate_brick_stairs', 's'))
    b.box(22, 4, 7, 34, 14, 7, M + 'obsidian'); b.box(25, 4, 7, 31, 11, 7, AIR); b.box(24, 5, 7, 24, 12, 7, M + 'crying_obsidian'); b.box(32, 5, 7, 32, 12, 7, M + 'crying_obsidian'); b.box(26, 12, 7, 30, 13, 7, M + 'crying_obsidian'); b.set(28, 4, 8, f('realm_gate')); b.mark('gate', 'abyss', 28, 4, 8)
    b.set(35, 1, 49, f('challenge_gong')); b.mark('boss', 'oathbreaker_general', 28.5, 1, 31.5, 0); b.set(13, 1, 8, COFFER()); b.scatter(1, 1, 54, 54, 14, herb('soul_flower', 2), on=['war_soil', 'soul_soil']); b.mark('arrive', '', 28.5, 1, 53, 180); return b

# ---------------------------------------------------------------- floating lands of the other worlds
def island(name, w, d, top, body, deep, h=30, g=16, seed=None, decorate=None, gridn=9, lumpy=.35, flat=None):
    """A floating island: rounded outline, root tapering to a point."""
    b = B(name, w, h, d, g, seed); cx, cz = (w - 1) / 2, (d - 1) / 2; b.shape = {}
    for x in range(w):
        for z in range(d):
            t = math.hypot((x - cx) / (w / 2 - .5), (z - cz) / (d / 2 - .5)) + (b.n(x, z, gridn) - .5) * lumpy
            if t < 1:
                hi = 0 if flat and math.hypot(x - cx, z - cz) < flat else round(max(0, (b.n(x + 31, z + 7, 7) - .55) * 5) * min(1, (1 - t) * 4)); lo = -max(1, round((1 - t) ** .8 * (g - 1) * (.75 + .5 * b.n(x, z, 4))))
                for y in range(lo, hi + 1): b.set(x, y, z, (top if y == hi else body if y > hi - 3 else deep) if not callable(top) or y != hi else top())
                b.shape[(x, z)] = hi
    b.mask = lambda x, z: (x, z) in b.shape; decorate and decorate(b); return b
def on(b, n, what, rad=1):
    k = list(b.shape.items()); b.r.shuffle(k); done = 0
    for (x, z), h in k:
        if b.get(x, h + 1, z) in (None, AIR) and b.get(x, h, z) not in (None, AIR) and all((x + a, z + c) in b.shape for a in (-rad, rad) for c in (-rad, rad)): (what(x, h + 1, z) if callable(what) else b.set(x, h + 1, z, what)); done += 1
        if done >= n: return
def ores(b, ore, n, deep):
    c = 0
    while c < n:
        x, y, z = b.r.randint(1, b.w - 2), b.r.randint(-b.g + 1, -2), b.r.randint(1, b.d - 2)
        if b.get(x, y, z) in deep:
            for a, e, f_ in ((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1)): b.get(x + a, y + e, z + f_) in deep and b.set(x + a, y + e, z + f_, ore)
        c += 1
ABT, ABS = P + 'abyss_turf', P + 'abyss_stone'
def abyss_dec(b):
    r = b.r; on(b, 4, P + 'void_crystal_cluster'); on(b, 5, lambda x, y, z: b.set(x, y, z, herb('void_orchid', r.randint(1, 2)))); ores(b, P + 'void_crystal_ore', 16, (ABS,)); ores(b, P + 'star_metal_ore', 5, (ABS,))
    def spike(x, y, z):
        h = r.randint(3, 8)
        for k in range(h): b.set(x, y + k, z, ABS if k < h - 2 else M + 'crying_obsidian'); k < h // 2 and b.set(x + 1, y + k, z, ABS)
    on(b, 5, spike, 2)
@site
def abyss_isle_a(): return island('abyss_isle_a', 34, 32, ABT, ABT, ABS, 30, 14, 11, abyss_dec)
@site
def abyss_isle_b(): return island('abyss_isle_b', 26, 38, ABT, ABT, ABS, 34, 18, 12, abyss_dec, lumpy=.5)
@site
def abyss_arrival():
    b = island('abyss_arrival', 44, 44, ABT, ABT, ABS, 40, 18, 13, None, flat=12); abyss_dec(b); b.box(10, 1, 10, 33, 12, 33, AIR); b.disc(21, 21, 9, 0, b.mix((M + 'polished_blackstone_bricks', 3), (M + 'obsidian', 1))); b.ringd(21, 21, 9, 0, M + 'crying_obsidian')
    b.box(16, 1, 13, 26, 9, 13, M + 'obsidian'); b.box(18, 1, 13, 24, 7, 13, AIR); b.set(21, 1, 14, f('realm_gate')); b.mark('gate', 'home', 21, 1, 14); b.mark('arrive', '', 21.5, 1, 22, 0)
    for x, z in ((14, 21), (28, 21), (16, 28), (26, 28)): b.box(x, 1, z, x, 3, z, M + 'polished_blackstone_wall'); b.set(x, 4, z, M + 'soul_lantern[hanging=false]')
    b.set(21, 1, 28, P + 'incense_burner'); b.set(19, 1, 26, P + 'meditation_cushion'); b.set(23, 1, 26, P + 'meditation_cushion'); return b
@site
def maw_pit():
    b = island('maw_pit', 58, 58, ABT, ABT, ABS, 44, 20, 14, None, flat=26, lumpy=.18); b.arena(28, 28, 18, b.mix((ABT, 4), (ABS, 2), (M + 'obsidian', 1)), M + 'crying_obsidian'); r = b.r
    for i in range(18): # teeth
        a = i * math.pi / 9; x, z = 28 + 22 * math.cos(a), 28 + 22 * math.sin(a)
        if abs(x - 28) < 5 and z > 30: continue
        for k in range(9): q = 1 - k * .05; b.box(28 + (x - 28) * q, 1 + k, 28 + (z - 28) * q, 28 + (x - 28) * q + (1 if k < 4 else 0), 1 + k, 28 + (z - 28) * q + (1 if k < 4 else 0), log(M + 'bone_block') if k > 2 else ABS)
    b.box(24, 1, 5, 32, 1, 9, M + 'quartz_block'); b.box(24, 2, 5, 24, 9, 5, M + 'quartz_block'); b.box(32, 2, 5, 32, 9, 5, M + 'quartz_block'); b.box(24, 10, 5, 32, 10, 5, M + 'gold_block'); b.set(28, 2, 6, f('realm_gate')); b.mark('gate', 'heaven', 28, 2, 6); b.set(34, 1, 48, f('challenge_gong')); b.mark('boss', 'abyssal_maw', 28.5, 1, 27.5, 0); b.set(16, 1, 9, COFFER()); b.mark('arrive', '', 28.5, 1, 52, 180); return b
@site
def void_mirror():
    b = island('void_mirror', 40, 40, ABT, ABT, ABS, 36, 16, 15, None, flat=16, lumpy=.2); b.arena(19, 20, 12, M + 'black_stained_glass', M + 'crying_obsidian'); b.disc(19, 20, 12, -1, M + 'obsidian')
    for a in range(0, 360, 5): x, y = 19 + 6 * math.cos(math.radians(a)), 7 + 6 * math.sin(math.radians(a)); b.set(round(x), round(y), 5, M + 'amethyst_block')
    b.disc(19, 5, 0, 7, None); 
    for x in range(14, 25):
        for y in range(2, 13):
            if (x - 19) ** 2 + (y - 7) ** 2 < 28: b.set(x, y, 5, M + 'tinted_glass')
    b.set(19, 1, 8, f('inheritance_altar')); b.mark('altar', 'void_mirror', 19, 1, 8); b.mark('center', '', 19.5, 1, 20.5, 0); b.set(8, 1, 22, P + 'void_crystal_cluster'); b.set(31, 1, 22, P + 'void_crystal_cluster'); b.set(30, 1, 12, COFFER()); b.mark('arrive', '', 19.5, 1, 31, 180); return b
CLO, MAR, TIL = P + 'cloud_block', P + 'heaven_marble', P + 'heaven_tiles'
def heaven_dec(b):
    r = b.r; ores(b, P + 'immortal_jade_ore', 6, (MAR,)); on(b, 6, lambda x, y, z: (b.set(x, y - 1, z, P + 'spirit_soil'), b.set(x, y, z, herb('golden_lotus', r.randint(1, 2))))); on(b, 3, lambda x, y, z: b.tree(x, z, y, 6, P + 'ginkgo_leaves'), 3); on(b, 3, P + 'spirit_crystal_cluster')
def heaven_top(seed): 
    q = random.Random(seed); return lambda: GRASS if q.random() < .75 else CLO
@site
def heaven_isle_a(): return island('heaven_isle_a', 36, 34, heaven_top(1), CLO, MAR, 34, 14, 21, heaven_dec)
@site
def heaven_isle_b():
    b = island('heaven_isle_b', 34, 40, heaven_top(2), CLO, MAR, 34, 14, 22, None, flat=9); b.pavilion(17, 19, 4, 1, 5, R=GD, pillar=MAR, base=TIL, floor=TIL, over=2); b.set(17, 2, 19, P + 'meditation_cushion'); heaven_dec(b); return b
@site
def heaven_arrival():
    b = island('heaven_arrival', 48, 48, heaven_top(3), CLO, MAR, 44, 18, 23, None, flat=14); b.disc(23, 24, 12, 0, TIL); b.ringd(23, 24, 12, 0, MAR); b.box(17, 1, 11, 29, 1, 14, MAR)
    b.gate(23, 12, 5, 2, 9, pillar=MAR, beam=TIL, R=GD, base=MAR); b.set(23, 2, 13, f('realm_gate')); b.mark('gate', 'home', 23, 2, 13); b.mark('arrive', '', 23.5, 1, 25, 0)
    for x, z in ((14, 24), (32, 24), (16, 32), (30, 32)): b.box(x, 1, z, x, 4, z, MAR); b.set(x, 5, z, P + 'paper_lantern')
    b.set(20, 1, 30, P + 'meditation_cushion'); b.set(26, 1, 30, P + 'meditation_cushion'); b.set(23, 1, 33, P + 'incense_burner'); heaven_dec(b); return b
@site
def ninth_gate():
    b = island('ninth_gate', 62, 62, TIL, CLO, MAR, 50, 20, 24, None, flat=28, lumpy=.12); b.arena(30, 32, 18, b.mix((TIL, 4), (MAR, 3)), M + 'gold_block')
    for x in range(12, 50, 6): 
        for z in (13, 52): abs(x - 30) > 4 and (b.box(x, 1, z, x, 8, z, MAR), b.box(x - 1, 9, z - 1, x + 1, 9, z + 1, M + 'gold_block'))
    b.box(20, 1, 6, 40, 3, 11, MAR); 
    for k in range(3): b.box(26, 1 + k, 14 - k, 34, 1 + k, 14 - k, stair(M + 'quartz_stairs', 's'))
    b.gate(30, 8, 6, 4, 12, pillar=MAR, beam=M + 'gold_block', R=GD, base=MAR); b.set(30, 4, 9, f('realm_gate')); b.mark('gate', 'immortal', 30, 4, 9); b.set(37, 1, 53, f('challenge_gong')); b.mark('boss', 'heavenly_magistrate', 30.5, 1, 31.5, 0); b.set(22, 4, 9, COFFER()); b.set(38, 4, 9, COFFER()); b.mark('arrive', '', 30.5, 1, 56, 180); return b
@site
def cloud_pier():
    b = island('cloud_pier', 40, 44, heaven_top(5), CLO, MAR, 32, 14, 25, None, flat=8); heaven_dec(b); b.box(18, 1, 20, 21, 1, 43, M + 'spruce_planks'); b.box(15, 1, 38, 24, 1, 43, M + 'spruce_planks')
    for z in range(22, 44, 5): 
        for x in (17, 22): b.box(x, -2, z, x, 2, z, log(M + 'stripped_spruce_log')); b.set(x, 3, z, P + 'paper_lantern')
    b.box(16, 1, 38, 16, 4, 38, M + 'spruce_fence'); b.pavilion(20, 14, 3, 1, 4, R=GD, pillar=log(M + 'stripped_spruce_log'), base=TIL, floor=M + 'spruce_planks'); b.set(19, 2, 40, P + 'meditation_cushion'); b.set(21, 2, 42, P + 'meditation_cushion'); b.mark('npc', 'cloud_fisher', 17.5, 2, 41.5, 0); b.set(24, 2, 39, M + 'barrel'); b.mark('arrive', '', 20.5, 2, 30, 0); return b
IMT, IMJ = P + 'immortal_turf', P + 'immortal_jade_block'
def imm_dec(b):
    r = b.r; ores(b, P + 'immortal_jade_ore', 18, (MAR,)); ores(b, P + 'star_metal_ore', 8, (MAR,)); on(b, 5, lambda x, y, z: b.set(x, y, z, herb('immortal_peony', r.randint(1, 2)))); on(b, 4, lambda x, y, z: b.tree(x, z, y, 7, r=4), 3); on(b, 3, P + 'spirit_crystal_cluster')
@site
def immortal_isle_a(): return island('immortal_isle_a', 40, 36, IMT, IMT, MAR, 36, 15, 31, imm_dec)
@site
def immortal_isle_b():
    b = island('immortal_isle_b', 38, 42, IMT, IMT, MAR, 36, 15, 32, None, flat=10); r = b.r
    for x in (12, 18, 24): 
        for z in (14, 20, 26): h = r.randint(2, 7); b.box(x, 1, z, x, h, z, IMJ if r.random() < .3 else MAR)
    b.box(10, 0, 12, 26, 0, 28, b.mix((TIL, 3), (IMT, 2))); b.set(18, 1, 17, COFFER()); imm_dec(b); return b
@site
def immortal_arrival():
    b = island('immortal_arrival', 50, 50, IMT, IMT, MAR, 44, 18, 33, None, flat=14); b.disc(25, 26, 11, 0, b.mix((TIL, 3), (IMT, 1))); b.ringd(25, 26, 11, 0, IMJ); b.gate(25, 13, 5, 1, 9, pillar=IMJ, beam=P + 'vermilion_planks', R=GD, base=MAR); b.set(25, 1, 14, f('realm_gate')); b.mark('gate', 'home', 25, 1, 14); b.mark('arrive', '', 25.5, 1, 27, 0); b.set(22, 1, 32, P + 'meditation_cushion'); b.set(28, 1, 32, P + 'meditation_cushion'); b.set(25, 1, 34, P + 'incense_burner'); imm_dec(b); return b
@site
def qiu_hut():
    b = island('qiu_hut', 44, 44, IMT, IMT, MAR, 36, 15, 34, None, flat=15); fy = b.hall(14, 12, 26, 20, 1, 4, wall=M + 'white_terracotta', pillar=log(M + 'stripped_cherry_log'), floor=M + 'cherry_planks', R=DK, base=MSB, door='s', over=1); b.set(16, fy + 1, 13, f('scroll_shelf')); b.set(17, fy + 1, 13, f('scroll_shelf')); b.set(18, fy + 1, 13, f('scroll_shelf')); b.set(24, fy + 1, 14, f('alchemy_furnace')); b.set(25, fy + 1, 18, COFFER('w')); b.set(20, fy + 1, 16, P + 'meditation_cushion')
    b.pond(31, 27, 5, 4); b.tree(12, 28, 1, 7, r=4); b.box(20, 1, 27, 22, 1, 28, slab(M + 'cherry_slab', True)); b.set(19, 1, 27, P + 'meditation_cushion'); b.set(23, 1, 28, P + 'meditation_cushion'); b.mark('npc', 'qiu_yan', 21.5, 1, 25.6, 0); b.path([(20, 22), (20, 38)], PATH, 2); imm_dec(b); b.mark('arrive', '', 20.5, 1, 36, 180); return b
@site
def hollow_palace():
    b = island('hollow_palace', 64, 64, IMT, IMT, MAR, 60, 20, 35, None, flat=30, lumpy=.08); b.arena(31, 38, 18, b.mix((TIL, 3), (MAR, 2), (IMT, 1)), IMJ); 
    for x in (9, 53):
        for z in range(20, 56, 7): b.box(x, 1, z, x, 9, z, P + 'vermilion_pillar'); b.box(x - 1, 10, z - 1, x + 1, 10, z + 1, GD.full)
    b.box(12, 1, 6, 50, 3, 17, MAR); 
    for k in range(3): b.box(26, 1 + k, 20 - k, 36, 1 + k, 20 - k, stair(M + 'quartz_stairs', 's'))
    fy = b.hall(16, 7, 46, 15, 4, 9, wall=P + 'vermilion_planks', pillar=P + 'vermilion_pillar', floor=TIL, R=GD, base=MAR, door='s', open_sides='s', over=2, tiers=3); b.box(28, fy + 1, 8, 34, fy + 1, 9, M + 'gold_block'); b.set(31, fy + 2, 8, stair(M + 'quartz_stairs', 's')); b.set(20, fy + 1, 9, COFFER()); b.set(42, fy + 1, 9, COFFER())
    b.box(30, 13, 38, 32, 13, 38, None); b.set(38, 1, 57, f('challenge_gong')); b.mark('boss', 'hollow_emperor', 31.5, 1, 37.5, 0); b.mark('arrive', '', 31.5, 1, 59, 180); return b
@site
def trial_hall():
    """The space inside every inheritance: a disc of old stone in an empty sky."""
    b = B('trial_hall', 48, 40, 48, 8); st = b.mix((SB, 5), (MSB, 1), (CSB, 2), (SMOOTH, 1))
    for k in range(8): b.disc(23.5, 23.5, 22 - k * 2.4, -k, STONE)
    b.disc(23.5, 23.5, 22, 0, st); b.ringd(23.5, 23.5, 22, 0, P + 'azure_bricks', t=1.5); b.ringd(23.5, 23.5, 14, 0, P + 'jade_tiles'); b.ringd(23.5, 23.5, 6, 0, P + 'jade_tiles'); b.ringd(23.5, 23.5, 22, 1, M + 'stone_brick_wall', t=1)
    for i in range(12): a = i * math.pi / 6 + .26; x, z = round(23.5 + 20 * math.cos(a)), round(23.5 + 20 * math.sin(a)); b.box(x, 1, z, x, 6 + i % 3, z, P + 'jade_pillar'); b.set(x, 7 + i % 3, z, P + 'paper_lantern')
    b.mark('arrive', '', 24, 1, 36, 180); b.mark('center', '', 24, 1, 24, 0); return b

# ---------------------------------------------------------------- waysides: small finds scattered over the overworld
@site
def way_shrine():
    b = B('way_shrine', 13, 14, 13, 5); b.ground(GRASS, DIRT, b.rounded(4), 9, STONE); b.pavilion(6, 6, 2, 1, 3, R=AZ, base=MSB, floor=SB); b.set(6, 2, 6, P + 'incense_burner'); b.set(6, 2, 5, COFFER()); b.set(3, 1, 11, f('stone_lion')); b.set(9, 1, 11, f('stone_lion')); b.scatter(0, 0, 12, 12, 30, flowers(b), on=['grass']); return b
@site
def way_terrace():
    b = B('way_terrace', 15, 12, 13, 5); b.ground(GRASS, DIRT, b.rounded(4), 8, STONE); b.frame(3, 1, 2, 11, 1, 9, M + 'mossy_cobblestone')
    for x in range(4, 11):
        for z in range(3, 9): b.set(x, 0, z, P + 'spirit_soil'); b.set(x, 1, z, herb(b.r.choice(['spirit_grass', 'jade_ginseng', 'moonflower', 'cloud_mushroom']), b.r.randint(0, 2)))
    b.set(7, 1, 9, AIR); b.tree(1, 10, 1, 4, r=2); b.set(12, 1, 10, P + 'meditation_cushion'); b.lamp(3, 10); return b
@site
def way_tower():
    b = B('way_tower', 13, 24, 13, 6); b.ground(GRASS, DIRT, b.rounded(4), 18, STONE); r = b.r; b.pagoda(6, 6, 3, 3, 1, 4, wall=MSB, pillar=log(M + 'dark_oak_log'), R=DK, base=M + 'mossy_cobblestone', floor=M + 'spruce_planks', spire=M + 'cobblestone_wall')
    for _ in range(260): x, y, z = r.randint(6, 11), r.randint(6, 18), r.randint(0, 9); b.set(x, y, z, AIR)
    b.set(6, 2, 4, COFFER()); b.set(4, 2, 4, M + 'barrel'); b.scatter(0, 0, 12, 12, 25, b.mix((M + 'cobblestone', 1), (MSB, 1), (M + 'short_grass', 3)), on=['grass']); return b
@site
def way_spring():
    b = B('way_spring', 15, 10, 15, 6); b.ground(b.mix((GRASS, 3), (M + 'moss_block', 1)), DIRT, b.rounded(5), 8, STONE); b.pond(7, 7, 3.4, 3, depth=2, bed=P + 'spirit_vein'); b.set(7, -3, 7, P + 'spirit_vein'); b.set(3, 1, 7, P + 'meditation_cushion'); b.set(11, 1, 10, P + 'spirit_crystal_cluster'); b.set(4, 1, 11, P + 'spirit_crystal_cluster'); b.tree(11, 3, 1, 5); b.set(7, 1, 7, M + 'waterlily'); b.rock(3, 2, 1, b=M + 'mossy_cobblestone'); b.scatter(0, 0, 14, 14, 30, flowers(b), on=['grass', 'moss']); return b
@site
def way_stele():
    b = B('way_stele', 13, 12, 13, 5); b.ground(b.mix((GRASS, 3), (M + 'gravel', 1)), DIRT, b.rounded(5), 9, STONE); b.disc(6, 6, 4, 0, b.mix((SB, 2), (MSB, 2))); b.box(5, 1, 5, 7, 1, 5, SB); b.box(5, 2, 5, 7, 5, 5, P + 'azure_bricks'); b.set(5, 6, 5, slab(M + 'stone_brick_slab')); b.set(6, 6, 5, SB); b.set(7, 6, 5, slab(M + 'stone_brick_slab')); b.set(6, 3, 6, None); b.set(6, 1, 8, P + 'meditation_cushion')
    for i, (x, z) in enumerate(((2, 6), (10, 6), (6, 10))): b.set(x, 1, z, f'{P}rune_pillar[poti:rune={i + 1},poti:lit=true]')
    b.set(9, 1, 9, P + 'broken_blade'); return b
@site
def way_camp():
    b = B('way_camp', 15, 9, 13, 5); b.ground(b.mix((GRASS, 2), (M + 'coarse_dirt', 2)), DIRT, b.rounded(4), 7, STONE); b.set(7, 1, 6, M + 'campfire')
    for x0, c in ((2, 'red'), (10, 'gray')):
        for k in range(3):
            for z in range(3, 8): b.set(x0 + k - 1 if k < 2 else x0 + 1, 1 + min(k, 1), z, M + c + '_wool') if k < 2 else None; 
        for z in range(3, 8): b.set(x0 + 2, 1, z, M + c + '_wool'); b.set(x0 + 1, 2, z, M + c + '_wool'); b.set(x0 + 1, 1, z, AIR if z > 3 else M + c + '_wool'); b.set(x0, 1, z, M + c + '_wool'); b.set(x0, 2, z, AIR); b.set(x0 - 1, 1, z, AIR)
    b.set(7, 1, 3, M + 'barrel'); b.set(8, 1, 3, COFFER()); b.set(5, 1, 9, log(M + 'spruce_log', 'x')); b.set(9, 1, 9, log(M + 'spruce_log', 'x')); return b
@site
def way_graves():
    b = B('way_graves', 15, 9, 15, 6); b.ground(b.mix((P + 'war_soil', 3), (M + 'coarse_dirt', 1), (GRASS, 1)), DIRT, b.rounded(5), 8, STONE)
    for x in (3, 7, 11):
        for z in (4, 8): b.set(x, 1, z, P + 'broken_blade'); b.box(x, 0, z + 1, x, 0, z + 2, M + 'gravel'); b.r.random() < .5 and b.set(x, 1, z + 2, herb('soul_flower', 2))
    b.set(7, 1, 12, COFFER('n')); b.set(3, 1, 12, M + 'soul_lantern[hanging=false]'); b.set(11, 1, 12, M + 'soul_lantern[hanging=false]'); return b
@site
def way_hermitage():
    """A hermit's cave in a boulder, with a furnace still warm."""
    b = B('way_hermitage', 17, 13, 17, 6); b.ground(b.mix((GRASS, 3), (STONE, 1)), DIRT, b.rounded(6), 11, STONE); b.rock(8, 7, 7, 1, b.mix((STONE, 4), (M + 'mossy_cobblestone', 1), (M + 'andesite', 1)), 9); b.box(5, 1, 5, 11, 3, 10, AIR); b.box(6, 4, 6, 10, 4, 9, AIR); b.box(7, 1, 11, 9, 3, 16, AIR); b.box(5, 0, 5, 11, 0, 10, M + 'spruce_planks'); b.set(6, 1, 5, f('alchemy_furnace')); b.set(10, 1, 5, COFFER()); b.set(8, 1, 7, P + 'meditation_cushion'); b.set(11, 1, 8, face(P + 'scroll_shelf', 'w')); b.set(8, 4, 8, P + 'paper_lantern'); b.lamp(6, 15); b.lamp(10, 15); return b
@site
def own_hall():
    """What a new sect starts with. It grows in name before it grows in stone."""
    b = B('own_hall', 31, 24, 31, 7); b.ground(b.mix((GRASS, 6), (M + 'moss_block', 1)), DIRT, b.rounded(8), 18, STONE); pave = b.mix((SB, 4), (SMOOTH, 2), (MSB, 1)); b.path([(15, 30), (15, 14)], pave, 3); b.disc(15, 19, 6, 0, pave); b.ringd(15, 19, 6, 0, P + 'jade_tiles')
    fy = b.hall(7, 3, 23, 11, 1, 5, R=AZ, base=SMOOTH, door='s', over=2, lift=2, tiers=2); b.set(9, fy + 1, 5, f('alchemy_furnace')); b.set(21, fy + 1, 5, f('refining_anvil')); b.set(15, fy + 1, 4, f('sect_banner')); b.set(12, fy + 1, 4, f('scroll_shelf')); b.set(18, fy + 1, 4, f('scroll_shelf')); b.set(15, fy + 1, 7, P + 'meditation_cushion'); b.set(12, fy + 1, 9, P + 'meditation_cushion'); b.set(18, fy + 1, 9, P + 'meditation_cushion'); b.set(15, 1, 19, P + 'incense_burner')
    for i in range(3): b.box(3 + i * 0, 0, 14 + i * 3, 6, 0, 15 + i * 3, P + 'spirit_soil'); [b.set(x, 1, 14 + i * 3 + a, herb(['spirit_grass', 'jade_ginseng', 'moonflower'][i], 1)) for x in range(3, 7) for a in (0, 1)]
    b.tree(25, 16, 1, 6); b.tree(26, 25, 1, 5, P + 'jade_leaves'); b.set(23, 1, 21, f('challenge_gong')); b.gate(15, 27, 3, 1, 5, R=AZ); b.lamp(10, 23); b.lamp(20, 23); b.scatter(1, 1, 29, 29, 50, flowers(b), on=['grass', 'moss']); b.mark('arrive', '', 15.5, 1, 29, 180); b.mark('home', '', 15.5, 1, 17, 180); return b
