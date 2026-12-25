"""Download absent raw layers only. Run once before rebuilding a data set.

The France and HDX public endpoints can change over time. The shipped binary
snapshot remains playable on a clean machine without this extraction step.
"""
import subprocess
from pathlib import Path
from geo import RAW

RAW.mkdir(parents=True,exist_ok=True)

def ensure(url,destination):
    if destination.is_file() and destination.stat().st_size>0:return
    partial=Path(str(destination)+'.part')
    print('Reading',url,flush=True)
    subprocess.run(['curl','-fLS','--retry','4','--connect-timeout','25','--max-time','2400','-C','-',
                    '-o',str(partial),url],check=True)
    partial.replace(destination)

def street_textures():
    # The displacement sample shares the diffuse UV and mip footprint.
    # Packing it in alpha leaves two sampler slots for both street types.
    for name,packed in [('rocks_ground_08','aggregate'),('cobblestone_square','setts')]:
        for layer in ('diff','disp'):
            ensure(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{name}/{name}_{layer}_1k.jpg',RAW/f'{name}-{layer}.jpg')
        subprocess.run(['magick',str(RAW/f'{name}-diff.jpg'),str(RAW/f'{name}-disp.jpg'),'-alpha','off',
                        '-compose','CopyOpacity','-composite','-strip','-quality','94',
                        '-define','webp:alpha-quality=92','public/art/'+packed+'.webp'],check=True)

def joinery():
    # RGB is read as diffuse concrete. The independent linear channel
    # carries the rosewood grain, fitted along a local length of timber.
    url='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/'
    for key in ['rosewood_veneer_02','concrete_pavement']:
        ensure(url+key+'/'+key+'_diff_1k.jpg',RAW/(key+'-diff.jpg'))
    subprocess.run(['magick',str(RAW/'concrete_pavement-diff.jpg'),str(RAW/'rosewood_veneer_02-diff.jpg'),
                    '-alpha','off','-compose','CopyOpacity','-composite','-strip','-quality','96',
                    '-define','webp:alpha-quality=96','public/art/joinery.webp'],check=True)

def sources():
    ensure('https://download.openstreetmap.fr/extracts/africa/ethiopia.osm.pbf',RAW/'osmfr.pbf')
    ensure('https://data.humdata.org/dataset/cb58fa1f-687d-4cac-81a7-655ab1efb2d0/resource/8fb9ee8c-d775-4ec5-8ee1-aa77b3f5b439/download/eth_admin_boundaries.geojson.zip',RAW/'ab.zip')
    for tile in ('08','09'):
        key=f'Copernicus_DSM_COG_10_N{tile}_00_E038_00_DEM'
        ensure(f'https://copernicus-dem-30m.s3.amazonaws.com/{key}/{key}.tif',RAW/f'dem{tile}.tif')
    base='https://minedbuildings.z5.web.core.windows.net/global-buildings/2026-02-03/global-buildings.geojsonl/RegionName=Ethiopia'
    for i,partition in enumerate(['00043','00125','00184','00165']):
        name=f'part-{partition}-4feead82-d499-422b-94cb-c036c212127a.c000.csv.gz'
        ensure(f'{base}/quadkey=12233013{i}/{name}',RAW/f'microsoft-{i}.gz')
    art=Path('public/art')
    art.mkdir(parents=True,exist_ok=True)
    for name in ['asphalt_01','dirt_aerial_02','grass_path_2','rock_wall_06','river_small_rocks']:
        ensure(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{name}/{name}_diff_1k.jpg',art/f'{name}.jpg')

    street_textures()
    joinery()

if __name__=='__main__':sources()
