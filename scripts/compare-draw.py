"""Review a repeated render study and locate significant changes between modes."""
from pathlib import Path
import json, sys
import numpy as np
import cv2
cv2.setNumThreads(1)

root=Path('.cache')
label=sys.argv[1]
rows=json.loads((root/(label+'.json')).read_text())
poses=list(dict.fromkeys(item['pose'] for item in rows))
for pose in poses:
    print(f'{pose:16}   ms    p90    tris   changed%   >12    >64   psnr    #    change centre')
    matches=[item for item in rows if item['pose']==pose]
    modes=list(dict.fromkeys(item['mode'] for item in matches))
    before=None
    for mode in modes:
        group=[item for item in matches if item['mode']==mode]
        avg=lambda k:np.mean([float(row[k]) for row in group if row.get(k)!=None] or [0])
        path=root/'shots'/f'{label}-{pose}{mode}.png'
        print(f'  {mode!s:13} {avg("gpu50"):6.2f} {avg("gpu90"):6.2f} {avg("tris"):7.0f}',end='')
        if not path.exists():
            print()
            continue
        image=cv2.imread(str(path))
        if before is None:
            before=image
            print()
            continue
        delta=cv2.absdiff(image,before)
        peak=delta.max(axis=2)
        focus=cv2.boxFilter(peak.astype(np.float32),-1,(75,75))
        y,x=np.unravel_index(focus.argmax(),focus.shape)
        print(f' {100*(peak>3).mean():8.3f} {100*(peak>12).mean():6.3f} {100*(peak>64).mean():6.3f} {cv2.PSNR(image,before):5.1f} {len(group):4} {x:5} {y:5} {focus[y,x]:4.1f}')
        if '--diff' in sys.argv:cv2.imwrite(str(path.with_name(path.stem+'diff.png')),cv2.convertScaleAbs(delta,alpha=4))
