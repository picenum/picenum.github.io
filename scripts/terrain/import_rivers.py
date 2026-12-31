"""Build local river distance and elevation grids from attributed OSM Overpass data."""
import argparse
import json
from pathlib import Path
import numpy as np
from rasterio.warp import transform
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d

p=argparse.ArgumentParser()
p.add_argument('overpass', type=Path)
p.add_argument('dem', type=Path)
p.add_argument('output', type=Path)
p.add_argument('--extent-cells',type=float,default=150)
p.add_argument('--samples',type=int,default=257)
a=p.parse_args()
source=json.loads(a.overpass.read_text())
dem=json.loads(a.dem.read_text())
if 'openstreetmap.org' not in source['osm3s']['copyright'].lower():
    raise ValueError('OSM attribution is missing')
origin=np.array(dem['origin'])
step=dem['tile']
heights=np.asarray(dem['heights'])
def sample(x,z):
    i=np.clip((dem['samples']-1)/2+x*(dem['samples']-1)/(2*dem['extent']),0,dem['samples']-1);j=np.clip((dem['samples']-1)/2+z*(dem['samples']-1)/(2*dem['extent']),0,dem['samples']-1)
    u=int(i);v=int(j);u2=min(u+1,dem['samples']-1);v2=min(v+1,dem['samples']-1)
    return (heights[v,u]*(u2-i)*(v2-j)+heights[v,u2]*(i-u)*(v2-j)+heights[v2,u]*(u2-i)*(j-v)+heights[v2,u2]*(i-u)*(j-v))
points=[]
paths=[]
for e in source['elements']:
    name=e.get('tags',{}).get('name')
    if name not in ('Fiume Tronto','Torrente Castellano'): continue
    geo=e['geometry']
    east,north=transform('EPSG:4326','EPSG:32633',[g['lon'] for g in geo],[g['lat'] for g in geo])
    line=np.column_stack(((np.asarray(east)-origin[0])/step,(origin[1]-np.asarray(north))/step))
    local=[]
    for first,second in zip(line,line[1:]):
        n=max(1,int(np.ceil(np.linalg.norm(second-first)*step/5)))
        for f in np.linspace(0,1,n,endpoint=False):
            x,z=first+(second-first)*f
            if max(abs(x),abs(z))<=a.extent_cells+20:local.append((x,z))
    if not len(local):continue
    local=np.asarray(local)
    elevation=gaussian_filter1d(np.array([sample(x,z) for x,z in local]),4)
    for (x,z),h in zip(local,elevation):points.append((x,z,(h-dem['datum'])/step,name))
    paths.append(dict(name=name,osm_id=e['id'],coordinates=np.round(local[::3],3).tolist()))
if not any(p['name']=='Fiume Tronto' for p in paths) or not any(p['name']=='Torrente Castellano' for p in paths):raise ValueError('Missing main waterway')
coords=np.array([p[:2] for p in points])
values=np.array([p[2] for p in points])
widths=np.array([.95 if p[3]=='Fiume Tronto' else .56 for p in points])
x,z=np.meshgrid(np.linspace(-a.extent_cells,a.extent_cells,a.samples),np.linspace(-a.extent_cells,a.extent_cells,a.samples))
distance,index=cKDTree(coords).query(np.column_stack((x.ravel(),z.ravel())))
# A signed distance to the approximate bank. Widths are gameplay visual estimates.
bank=np.round(distance-widths[index],3).reshape(a.samples,a.samples)
water=np.round(values[index],3).reshape(a.samples,a.samples)
a.output.write_text(json.dumps(dict(version='osm-2026-12-31',source='OpenStreetMap contributors',license='ODbL 1.0',timestamp=source['osm3s']['timestamp_osm_base'],tile=step,extent=a.extent_cells,samples=a.samples,paths=paths,bank=bank.tolist(),water=water.tolist()),separators=(',',':')))
print('segments',len(points),'range',round(float(bank.min()),2),round(float(bank.max()),2),'paths',len(paths))
