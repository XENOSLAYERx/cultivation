"""Little-endian NBT, as used by Bedrock structures and level.dat.
Python values map to tags: bool/Byte -> byte, int -> int, float -> float, str -> string, list, dict, IntArray helper for block indices."""
import struct
class Byte(int): pass
class Short(int): pass
class Long(int): pass
class Double(float): pass
class Ints(list):
    """A list that is always written as a list of ints, even when empty or huge (fast path)."""
def tag(v):
    if isinstance(v, (bool, Byte)): return 1
    if isinstance(v, Short): return 2
    if isinstance(v, Long): return 4
    if isinstance(v, int): return 3
    if isinstance(v, Double): return 6
    if isinstance(v, float): return 5
    if isinstance(v, str): return 8
    if isinstance(v, (list, tuple)): return 9
    if isinstance(v, dict): return 10
    raise TypeError(type(v))
def _s(s): b = s.encode('utf-8'); return struct.pack('<H', len(b)) + b
def payload(v):
    t = tag(v)
    if t == 1: return struct.pack('<b', int(v))
    if t == 2: return struct.pack('<h', v)
    if t == 3: return struct.pack('<i', v)
    if t == 4: return struct.pack('<q', v)
    if t == 5: return struct.pack('<f', v)
    if t == 6: return struct.pack('<d', v)
    if t == 8: return _s(v)
    if t == 9:
        if isinstance(v, Ints): return b'\x03' + struct.pack('<i', len(v)) + struct.pack(f'<{len(v)}i', *v)
        if not v: return b'\x00' + struct.pack('<i', 0)
        k = tag(v[0]); return bytes([k]) + struct.pack('<i', len(v)) + b''.join(payload(x) for x in v)
    return b''.join(bytes([tag(x)]) + _s(k) + payload(x) for k, x in v.items()) + b'\x00'
def dump(root, name=''): return b'\x0a' + _s(name) + payload(root)

class _R:
    def __init__(s, b): s.b, s.i = b, 0
    def u(s, f): n = struct.calcsize(f); v = struct.unpack_from(f, s.b, s.i)[0]; s.i += n; return v
    def st(s): n = s.u('<H'); v = s.b[s.i:s.i + n].decode('utf-8', 'replace'); s.i += n; return v
    def val(s, t):
        if t == 1: return Byte(s.u('<b'))
        if t == 2: return Short(s.u('<h'))
        if t == 3: return s.u('<i')
        if t == 4: return Long(s.u('<q'))
        if t == 5: return s.u('<f')
        if t == 6: return Double(s.u('<d'))
        if t == 7: n = s.u('<i'); v = s.b[s.i:s.i + n]; s.i += n; return [Byte(x) for x in v]
        if t == 8: return s.st()
        if t == 9: k = s.u('<b'); n = s.u('<i'); return [s.val(k) for _ in range(n)]
        if t == 10:
            d = {}
            while True:
                k = s.u('<b')
                if k == 0: return d
                nm = s.st(); d[nm] = s.val(k)
        if t == 11: n = s.u('<i'); return Ints(s.u('<i') for _ in range(n))
        raise ValueError(t)
def load(b): r = _R(b); r.u('<b'); r.st(); return r.val(10)
