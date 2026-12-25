"""Recreate the shipped spatial database from public data. Run from repo root."""
from pathlib import Path
import argparse
import subprocess
import sys
import os

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    stages=['download','extract','network','transit','satellite','terrain','vegetation','elevations','footprints',
            'blocks','streetfront','basins','mass','openness','mobility','canopy','land','woodland','atlas','noise','vapor','dither','market','rivers','plots','courts','homes','directory','edges','boundaries']
    parser.add_argument('--from-stage',choices=stages,default=stages[0])
    parser.add_argument('--through',choices=stages,default=stages[-1])
    args=parser.parse_args()
    if not Path('scripts/world/sites.json').exists():parser.error('Run from the MIRAGE project root')
    for name in stages[stages.index(args.from_stage):stages.index(args.through)+1]:
        print('Building',name,flush=True)
        opts=['--fetch'] if name=='blocks' else ['--stage','public/world'] if name=='streetfront' else []
        if name=='directory':
            # Build the OSM name index, then resolve each name to the new
            # parcel IDs. A footprint rebuild can change these offsets.
            subprocess.run([sys.executable,'scripts/world/directory.py'],check=True,
                           env={**os.environ,'OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'2'})
        runner,ext=('node','.mjs') if name in ['market','rivers','courts','homes','directory','boundaries'] else (sys.executable,'.py')
        subprocess.run([runner,'scripts/world/'+name+ext,*opts],check=True,
                       env={**os.environ,'OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'2'})
