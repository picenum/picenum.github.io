"""Reproject a licensed raster into the local 64 x 64 tile square."""
import argparse
import json
from pathlib import Path
import numpy as np
import rasterio
from rasterio.warp import reproject, transform, Resampling
from rasterio.transform import from_origin

p = argparse.ArgumentParser()
p.add_argument('raster')
p.add_argument('output', type=Path)
for name in ['source', 'license', 'version']:
    p.add_argument('--'+name, required=True)
p.add_argument('--lon', type=float, default=13.575)
p.add_argument('--lat', type=float, default=42.854)
p.add_argument('--tile', type=float, default=20)
p.add_argument('--datum', type=float, required=True, help='local reference elevation in metres')
p.add_argument('--vertical', type=float, default=1)
a = p.parse_args()
crs = 'EPSG:32633'
east, north = transform('EPSG:4326', crs, [a.lon], [a.lat])
step = a.tile / 4
grid = np.empty((257,257), dtype='float32')
with rasterio.open(a.raster) as src:
    reproject(rasterio.band(src, 1), grid, dst_crs=crs,
              dst_transform=from_origin(east[0]-128.5*step,north[0]+128.5*step,step,step),
              dst_nodata=np.nan, resampling=Resampling.bilinear)
    meta = dict(inputCRS=str(src.crs), resolution=src.res)
if not np.isfinite(grid).all():
    raise ValueError('Incomplete coverage or missing elevations')
a.output.write_text(json.dumps(dict(**meta, crs=crs, origin=[east[0],north[0]],
    source=a.source, license=a.license, version=a.version, tile=a.tile,
    datum=a.datum, vertical=a.vertical, heights=np.round(grid.astype(float),2).tolist())))
