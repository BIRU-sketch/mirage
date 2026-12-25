"""Edit local, generated stereo WAVs into loops for Web Audio.
Run with the project's Python environment and ffmpeg. Original takes are
kept privately in .cache/field-audio. The application only needs the Oggs.
"""
import numpy as np
import subprocess as sp
import wave
from pathlib import Path
from scipy.signal import butter,sosfilt

raw=Path('.cache/field-audio')
dest=Path('public/audio')
rate=48000
# first and last usable seconds, crossfade, rumble filter Hz, dBFS RMS
loops={
    'gums':(.4,17.7,2.63,111,-24.1),
    'merkato':(3.27,22.14,2.26,98,-24.8),
    'arterial':(.5,21.42,3.29,51,-23.4),
    'akaki':(.31,18.12,1.66,82,-25.2),
    'tin':(.82,15.65,1.98,154,-26.9),
    'gefersa':(.34,21.76,3.08,84,-24.6),
    'stage':(.0,65.76,.082,36,-24.0),
}

def db(a):
    return round(10*np.log10(np.mean(a*a)),2)

def mix(name,start,end,join,cutoff,level):
    wav=raw/f'{name}.wav'
    with wave.open(str(wav),'rb') as f:
        assert (f.getframerate(),f.getsampwidth(),f.getnchannels())==(rate,2,2)
        s=np.frombuffer(f.readframes(f.getnframes()),'<i2').reshape(-1,2)/32768
    filt=butter(2,cutoff,btype='highpass',fs=rate,output='sos')
    t=sosfilt(filt,s,axis=0)[round(start*rate):round(end*rate)]
    length=round(join*rate)
    phi=np.linspace(0,np.pi/2,length)[:,None]
    splice=t[-length:]*np.cos(phi)+t[:length]*np.sin(phi)
    folded=np.concatenate([t[length:-length],splice])
    amp=min(10**((level-db(folded))/20),.817/np.abs(folded).max())
    folded*=amp
    with wave.open(str(raw/f'{name}-loop.wav'),'wb') as f:
        f.setparams((2,2,rate,0,'NONE','not compressed'))
        f.writeframes(np.rint(folded*32767).astype('<i2').tobytes())
    for target,options in [
        (dest/f'{name}.ogg',['-c:a','libopus','-b:a','112k','-vbr','on','-application','audio']),
        (raw/f'{name}-loop.mp3',['-c:a','libmp3lame','-q:a','2'])]:
        sp.run(['ffmpeg','-loglevel','error','-n','-i',str(raw/f'{name}-loop.wav'),*options,str(target)],check=True)
        buf=sp.check_output(['ffmpeg','-loglevel','error','-i',str(target),'-f','f32le','-'])
        decoded=np.frombuffer(buf,'<f4').reshape(-1,2)
        assert abs(len(decoded)-len(folded))<=1 and np.max(np.abs(decoded))<1
        print(target.name,len(decoded)/rate,'s','RMS',db(decoded),'peak',db(np.abs(decoded).max()),
            'boundary jump',np.round(np.max(np.abs(decoded[0]-decoded[-1])),5))
        if target.suffix=='.ogg':
            assert len(folded)==len(decoded)
            wrap=np.concatenate([decoded[-rate*2:],decoded,decoded[:rate*2]])
            with wave.open(str(raw/f'{name}-check.wav'),'wb') as f:
                f.setparams((2,2,rate,0,'NONE','not compressed'))
                f.writeframes(np.rint(wrap*32767).astype('<i2').tobytes())

if __name__=='__main__':
    dest.mkdir(exist_ok=True,parents=True)
    import sys
    for n in sys.argv[1:] or loops:mix(n,*loops[n])
