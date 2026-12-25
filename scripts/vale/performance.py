"""Offline retarget of gait accents. See art/vale/MOTION.md. We store a few
phase-aligned values, not raw skeleton rotations or an animation runtime."""
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.ndimage import gaussian_filter1d as blur
from scipy.signal import find_peaks
from scipy.interpolate import CubicSpline
import re, json, sys
folder=Path('.cache/vale/cmu')
def load(name):
    # The Hahne BVHs have a calibration pose in frame 0.
    data=(folder/(name+'.bvh')).read_text()
    lines,motion=data.split('MOTION')
    frames=np.array([np.fromstring(r,sep=' ') for r in motion.strip().splitlines()[3:] if r.strip()])
    stack=[]
    pos,rot={},{}
    k=0
    for line in lines.splitlines():
        w=line.strip().split()
        if not w:continue
        cmd=w[0]
        if cmd in ['JOINT','ROOT']:node=w[1]
        if cmd=='End':node=stack[-1]+'End'
        if cmd=='{':stack.append(node)
        if cmd=='}':stack.pop()
        if cmd=='OFFSET':
            offset=np.array(w[1:],float)
            if len(stack)==1:
                pos[node]=frames[:,:3]
            else:
                parent=stack[-2]
                pos[node]=pos[parent]+rot[parent]@offset
        if cmd=='CHANNELS':
            count=int(w[1])
            sequence=''.join(a[0] for a in w[-3:])
            matrix=Rotation.from_euler(sequence,frames[:,k+count-3:k+count],degrees=True).as_matrix()
            if len(stack)>1:matrix=rot[parent]@matrix
            rot[node]=matrix
            k+=count
    assert k==frames.shape[1]
    # Convert MotionBuilder lengths to this rig's leg scale and express in
    # forward +Z. Scale from the sum of actual thigh and shank lengths.
    root=pos['Hips']
    d=np.mean(root[-9:],0)-np.mean(root[:9],0)
    yaw=np.arctan2(d[0],d[2])
    align=Rotation.from_euler('y',-yaw).as_matrix().T
    scale=.901/sum(np.linalg.norm(pos[a][0]-pos[b][0]) for a,b in [('LeftLeg','LeftFoot'),('LeftLeg','LeftUpLeg')])
    for key in pos:pos[key]=pos[key]@align*scale
    for key in rot:rot[key]=align.T@rot[key]
    return pos,rot
def stats(name):
    p,r=load(name)
    n=len(p['Hips'])
    speed=np.ptp(p['Hips'][:,2])/(n/120)
    print(name,n,round(speed,2),'m/s', 'hip',np.round(p['Hips'][n//2],3))
    for s in ['Left','Right']:
        z=p[s+'Foot'][:,2]-p['Hips'][:,2]
        hits=find_peaks(blur(z,3),distance=50,prominence=.126)[0]
        mid=(p[s+'Foot'][n//2]-p['Hips'][n//2])
        print(s,hits, 'minmax',np.round([z.min(),z.max(),np.min(p[s+'Foot'][:,1]),np.max(p[s+'Foot'][:,1]),mid[0]],3))
if __name__=='__main__':
    for name in sys.argv[1:]:stats(name)

def track(name,t,n):
    p,_=load(name)
    # Backward takes travel down negative Z in the actor's facing
    # frame. Rotate both axes so left and right stay anatomical.
    if name=='113_01':
        for xyz in p.values():xyz[:,[0,2]]*=-1
    c=(p['LeftUpLeg']+p['RightUpLeg'])*.5
    cols=[]
    def component(val,center=False):
        s=CubicSpline(np.arange(len(val)),blur(val,1.9))
        samples=s(np.arange(48)*n/48+t)
        # Crossfade the equivalent surrounding poses at the splice.
        diff=s(t+n)-s(t)
        samples-=diff*np.arange(48)/48
        if center:samples-=samples.mean()
        cols.append(samples)
    component(c[:,1],True)
    for item in ['UpLeg','Arm']:
        delta=p['Left'+item]-p['Right'+item]
        component(np.arctan2(-delta[:,2],delta[:,0]),True)
        component(np.arctan2(delta[:,1],delta[:,0]),True)
    for side in ['Left','Right']:
        hand,elbow,shoulder,ankle,toe=[p[side+k] for k in ['Hand','ForeArm','Arm','Foot','ToeBase']]
        for d in [elbow-shoulder,hand-elbow]:
            component(np.unwrap(np.arctan2(d[:,2],-d[:,1])))
            component(np.arcsin(d[:,0]/np.linalg.norm(d,axis=1))*(1 if side=='Left' else -1))
        component(ankle[:,2]-c[:,2])
        component(ankle[:,1]-np.percentile(ankle[:,1],5))
        diff=ankle-toe
        pitch=np.unwrap(np.arctan2(diff[:,1],-diff[:,2]))
        component(pitch-np.median(pitch[ankle[:,1]<np.percentile(ankle[:,1],18)]))
    # Body sway, trunk inclination and foot opening. These are relative
    # to the centre of the hips, not the world axes of the capture room.
    component(c[:,0],True)
    centre=(p['LeftArm']+p['RightArm'])*.5-c
    component(np.arctan2(centre[:,2],centre[:,1]),True)
    component(-np.arctan2(centre[:,0],centre[:,1]),True)
    for side in ['Left','Right']:
        d=p[side+'ToeBase']-p[side+'Foot']
        component(np.arctan2(d[:,0],d[:,2])*(1 if side=='Left' else -1))
    values=np.stack(cols,axis=1)
    # The brief running take starts on the other foot.
    if name.startswith('09'):values=np.roll(values,24,axis=0)
    # Preserve some of the performer's asymmetry.
    reflected=np.roll(values,24,axis=0)
    reflected[:,1:5]*=-1
    reflected[:,5:19]=np.roll(reflected[:,5:19],7,axis=1)
    reflected[:,[19,21]]*=-1
    reflected[:,22:24]=reflected[:,[23,22]]
    values=.66*values+.34*reflected
    return values

takes=[('07_03',57,148),('02_03',53,92),('09_01',40,88),('113_01',219,165),('136_09',429,157)]
def export():
    out=Path('src/vale/tracks.ts')
    with out.open('w') as f:
        f.write('// Generated by scripts/vale/performance.py, in mm and milliradians. See art/vale/MOTION.md.\n')
        f.write('// Rise, pelvis yaw/roll, shoulders yaw/roll, then each arm pitch/abduction, ankle Z/lift/pitch.\n')
        f.write('// Centre X, spine pitch/roll, left and right foot opening.\n')
        f.write('export const channels = 24\nexport const tracks = [\n')
        for a in takes:
            v=track(*a)
            if a[0]=='07_03':v=.68*v+.32*track('07_01',58,131)
            print(a[0],np.round(v.min(0)[:12],3),np.round(v.max(0)[:12],3))
            f.write('  new Int16Array([ // '+a[0]+'\n')
            for row in np.round(v*1000).astype(int):
                f.write('    '+','.join(map(str,row))+',\n')
            f.write('  ]),\n')
        f.write(']\n')
if __name__=='__main__' and len(sys.argv)==1:export()
