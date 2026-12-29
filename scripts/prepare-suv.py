"""Partition the supplied GLB's two connected axle meshes into four wheel nodes."""
import collections
import json
import struct
from pathlib import Path

source = Path('assets-incoming/muddy-off-road-4x4.glb').read_bytes()
json_size = struct.unpack_from('<I', source, 12)[0]
gltf = json.loads(source[20:20 + json_size])
bin_start = 20 + json_size + 8
binary = bytearray(source[bin_start:])

def read_accessor(index, fmt):
    accessor = gltf['accessors'][index]
    view = gltf['bufferViews'][accessor['bufferView']]
    start = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
    size = struct.calcsize(fmt) * accessor['count']
    return [values if len(values) > 1 else values[0] for values in struct.iter_unpack(fmt, binary[start:start + size])]

primitive = gltf['meshes'][0]['primitives'][0]
positions = read_accessor(primitive['attributes']['POSITION'], '<fff')
indices = read_accessor(primitive['indices'], '<I')
parents = list(range(len(positions)))
def root(i):
    while parents[i] != i:
        parents[i] = parents[parents[i]]
        i = parents[i]
    return i

def join(a, b):
    a, b = root(a), root(b)
    if a != b:
        parents[b] = a

# Texture seams duplicate vertices; weld positions for connectivity only.
weld = {}
for i, position in enumerate(positions):
    key = tuple(round(value, 4) for value in position)
    if key in weld:
        join(i, weld[key])
    else:
        weld[key] = i
for a, b, c in zip(indices[::3], indices[1::3], indices[2::3]):
    join(a, b)
    join(a, c)
components = collections.Counter(root(i) for i in range(len(positions)))
large = [component for component, _ in components.most_common(3)]
# The two axle components are below the body and extend across both sides.
axles = sorted(large, key=lambda c: sum(positions[i][1] for i in range(len(positions)) if root(i) == c) / components[c])[:2]
parts = {'body': [], 'wheel_negz_negx': [], 'wheel_negz_posx': [], 'wheel_posz_negx': [], 'wheel_posz_posx': []}
for a, b, c in zip(indices[::3], indices[1::3], indices[2::3]):
    if root(a) in axles:
        x = sum(positions[i][0] for i in (a, b, c)) / 3
        z = sum(positions[i][2] for i in (a, b, c)) / 3
        key = f"wheel_{'negz' if z < 0 else 'posz'}_{'negx' if x < 0 else 'posx'}"
    else:
        key = 'body'
    parts[key].extend((a, b, c))
assert all(len(part) > 1000 for part in parts.values())
gltf['nodes'] = []
gltf['meshes'] = []
for name, part in parts.items():
    while len(binary) % 4:
        binary.append(0)
    offset = len(binary)
    binary.extend(struct.pack('<%dI' % len(part), *part))
    view = len(gltf['bufferViews'])
    gltf['bufferViews'].append({'buffer': 0, 'byteOffset': offset, 'byteLength': len(part) * 4, 'target': 34963})
    accessor = len(gltf['accessors'])
    gltf['accessors'].append({'bufferView': view, 'componentType': 5125, 'count': len(part), 'type': 'SCALAR'})
    gltf['meshes'].append({'name': name, 'primitives': [{**primitive, 'indices': accessor}]})
    gltf['nodes'].append({'name': name, 'mesh': len(gltf['meshes']) - 1})
gltf['scenes'][gltf.get('scene', 0)]['nodes'] = list(range(len(parts)))
gltf['buffers'][0]['byteLength'] = len(binary)
encoded = json.dumps(gltf, separators=(',', ':')).encode()
encoded += b' ' * (-len(encoded) % 4)
binary.extend(b'\0' * (-len(binary) % 4))
total = 12 + 8 + len(encoded) + 8 + len(binary)
output = struct.pack('<4sII', b'glTF', 2, total) + struct.pack('<I4s', len(encoded), b'JSON') + encoded + struct.pack('<I4s', len(binary), b'BIN\0') + binary
Path('public/assets/vehicles/desert-suv.glb').write_bytes(output)
print('source bytes', len(source), 'output bytes', len(output), 'indices', {k: len(v) for k, v in parts.items()})
