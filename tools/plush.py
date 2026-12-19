from pathlib import Path
import io
import struct
import xml.etree.ElementTree as ET

import cairosvg
import numpy as np
from PIL import Image
from scipy import ndimage as nd, sparse
from scipy.sparse.linalg import spsolve
from skimage.measure import marching_cubes

root = Path(__file__).resolve().parents[1]
out = root / 'public'
source = ET.parse(root / 'art/original.svg')
ns = {'s': 'http://www.w3.org/2000/svg'}
outline = source.find('.//s:mask/s:path', ns)
panels = source.findall('.//s:g/s:path', ns)
size = 1600
scale = size / 400
rng = np.random.default_rng(2015)


def raster(paths, size=size):
    content = ''.join(ET.tostring(p, encoding='unicode') for p in paths)
    svg = f'<svg xmlns="{ns["s"]}" viewBox="48 44 400 400">{content}</svg>'
    data = cairosvg.svg2png(bytestring=svg.encode(), output_width=size, output_height=size)
    return np.asarray(Image.open(io.BytesIO(data)).convert('RGBA'))


mask = raster([outline], 400)[:, :, 3] > 127
idx = np.full(mask.shape, -1)
idx[mask] = np.arange(mask.sum())
a, b = [], []
for axis in (0, 1):
    neighbor = np.roll(idx, 1, axis=axis)
    valid = mask & (neighbor >= 0)
    a.extend(idx[valid]); b.extend(neighbor[valid])
links = sparse.coo_matrix((np.ones(len(a)), (a, b)), shape=(mask.sum(), mask.sum())).tocsr()
u = np.zeros(mask.shape)
u[mask] = spsolve(4 * sparse.eye(mask.sum(), format='csr') - links - links.T, np.ones(mask.sum()))
alpha = raster([outline])[:, :, 3]
inside = alpha > 127
signed = (nd.distance_transform_edt(inside) - nd.distance_transform_edt(~inside)) / scale
coord = np.arange(400) * scale + (scale - 1) / 2
distance = nd.map_coordinates(signed, np.meshgrid(coord, coord, indexing='ij'), order=1)
interior = distance >= 3
ratio = u / np.maximum(distance, 1)
nearest = nd.distance_transform_edt(~interior, return_distances=False, return_indices=True)
slope = nd.gaussian_filter(ratio[tuple(nearest)], 2.0)
squared = 2.15 * slope * distance
height = np.sqrt(np.maximum(squared, 0))

colors = raster(panels)[:, :, :3].astype(float)
labels = np.zeros((size, size), dtype=np.uint8)
for i, panel in enumerate(panels, start=1):
    labels[raster([panel])[:, :, 3] > 127] = i
edge = nd.maximum_filter(labels, 3) != nd.minimum_filter(labels, 3)
d, boundary = nd.distance_transform_edt(~edge, return_indices=True)
y, x = np.indices(labels.shape)
thread = np.maximum(0, np.cos((boundary[1] * .81 + boundary[0] * .58) * .51)) ** .65
stitch = np.exp(-((d - 4.7) / 1.1) ** 2) * thread
pile = rng.normal(size=d.shape)
nap = nd.gaussian_filter(pile, (.55, 1.75))
weave = np.sin(.98*x + .62*y + np.sin(y*.19)) * np.sin(.21*x - 1.08*y)
relief = -.92*np.exp(-(d/2.75)**2) + .37*stitch
value = 1 - .32*np.exp(-(d/2.7)**2) + .16*stitch + .043*pile + .20*nap + .042*weave
base = colors * value[..., None] + 5.5 * (1 + nap[..., None])
nearest = nd.distance_transform_edt(~inside, return_distances=False, return_indices=True)
base = np.clip(base[tuple(nearest)], 0, 255).astype('uint8')
panel_color = colors * (1 - .32*np.exp(-(d/2.7)**2) + .16*stitch)[..., None] + 5.5
Image.fromarray(np.uint8(np.clip(panel_color[tuple(nearest)], 0, 255))).save(out / 'panels.webp', quality=96)
tile = rng.normal(size=(256, 256))
fibres = .18*tile + nd.gaussian_filter(tile, (.58, 1.8), mode='wrap')
Image.fromarray(np.uint8(np.clip(128 + 100*fibres, 0, 255))).save(out / 'fibre.png')
Image.fromarray(np.uint8(np.clip(135 + 65*relief, 0, 255))).save(out / 'pile.webp', quality=88)

h = nd.zoom(height, scale, order=1) - 1.4*np.exp(-(d/(2*scale))**2)
gy, gx = np.gradient(h, 1/scale)
norm = np.sqrt(1 + gx**2 + gy**2)
light = (.47*gx + .63*gy + .62) / norm
rim = (1 - 1/norm)**3
shading = .71 + .42*light + .09*rim
poster = np.dstack((np.uint8(np.clip(base*shading[..., None] + 7*rim[..., None], 0, 255)), alpha))
Image.fromarray(poster).save(out / 'plush.webp', quality=94)

step = 2.5
z = np.arange(-95, 96, step)
coord = np.arange(0, 399, step)
section = nd.map_coordinates(squared, np.meshgrid(coord, coord, indexing='ij'), order=1)
field = section[None] - z[:, None, None]**2
verts, faces, _, _ = marching_cubes(field, level=0, spacing=(step,step,step), allow_degenerate=False)
vz, vy, vx = verts.T
xyz = np.column_stack((vx-199.5, 199.5-vy, vz+z[0]))
if np.einsum('ij,ij->i', xyz[faces[:,0]], np.cross(xyz[faces[:,1]], xyz[faces[:,2]])).sum() < 0:
    faces = faces[:, ::-1]
assert len(xyz) < 65536
(out / 'plush.mesh').write_bytes(struct.pack('<II', len(xyz), faces.size) + np.rint(xyz*128).astype('<i2').tobytes() + faces.astype('<u2').tobytes())
print(f'{len(xyz)} vertices, {len(faces)} triangles; depth: {2*height.max():.1f} / 400')
