"""Local Cartesian frame shared with src/world/geo.ts. +X east, +Y up, +Z south."""
from pathlib import Path
from pickle import load
import numpy as np

RAW = Path('.cache/raw')
CACHE = Path('.cache/city')
CACHE.mkdir(exist_ok=True,parents=True)
OUT = Path('public/world')
OUT.mkdir(exist_ok=True,parents=True)
LON, LAT = 38.76, 8.98
EAST, NORTH = 109962., 110601.
HALF, OUTER, TILE = 20480, 24576, 512
def xy(lon, lat): return (lon-LON)*EAST, (LAT-lat)*NORTH
def geo(x, z): return x/EAST+LON,LAT-z/NORTH
def label(t): return t.get('name:en') or t.get('name') or t.get('name:am') or ''
def stream(name):
    with open(CACHE/name,'rb') as f:
        while True:
            try: yield load(f)
            except EOFError: break
