import {
  Map, Gauge, Navigation, Compass, MapPin, Settings2, Settings, Globe2, Clock3, CloudSun, CloudRain, CloudDrizzle, CloudFog, Sun, Moon, Wind, CloudMoon,
  Star, ChevronRight, ChevronLeft, ArrowUp, ArrowDown, ArrowUpRight, ArrowRight, MoveUp, LocateFixed, Plus, Minus, RotateCcw,
  Layers, Search, X, Keyboard, Camera, Volume2, VolumeX, Maximize2, Minimize2, Eye, EyeOff, Pause, Play, Mountain,
  ChartNoAxesColumnIncreasing, Signal, Activity, Crosshair, Building2, TowerControl, Church, Landmark, Trees, Store, TrainFront,
  SquareDashedMousePointer, SlidersHorizontal, Bookmark, Check, Monitor, BookOpen, Mouse, Gamepad2, Drone, Route, Info,
  Locate, Trash2, Pencil, DoorOpen, UserRound, Footprints, type IconNode,
} from 'lucide'
const symbols={
  vale:UserRound,steps:Footprints,enter:DoorOpen,map:Map,gauge:Gauge,fly:Navigation,compass:Compass,pin:MapPin,tune:Settings2,settings:Settings,world:Globe2,time:Clock3,broken:CloudSun,shower:CloudRain,after:CloudDrizzle,mist:CloudFog,clear:Sun,
  night:Moon,breeze:Wind,dark:CloudMoon,star:Star,next:ChevronRight,back:ChevronLeft,up:ArrowUp,down:ArrowDown,east:ArrowRight,launch:ArrowUpRight,
  altitude:MoveUp,here:LocateFixed,plus:Plus,minus:Minus,reset:RotateCcw,layers:Layers,search:Search,close:X,keys:Keyboard,photo:Camera,sound:Volume2,
  mute:VolumeX,full:Maximize2,exit:Minimize2,eye:Eye,hide:EyeOff,pause:Pause,play:Play,hills:Mountain,bar:ChartNoAxesColumnIncreasing,
  signal:Signal,perf:Activity,focus:Crosshair,skyline:Building2,transit:TowerControl,heritage:Church,landmark:Landmark,park:Trees,market:Store,
  station:TrainFront,area:SquareDashedMousePointer,sliders:SlidersHorizontal,save:Bookmark,check:Check,screen:Monitor,manual:BookOpen,mouse:Mouse,
  gamepad:Gamepad2,drone:Drone,road:Route,about:Info,location:Locate,district:Map,remove:Trash2,edit:Pencil,
} satisfies Record<string,IconNode>
export type Icon=keyof typeof symbols
export function icon(name:Icon,size=18,stroke=1.75){
  const paths=symbols[name]??symbols.pin
  return '<svg class="ico" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+stroke+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
    paths.map(([tag,attr])=>'<'+tag+' '+Object.entries(attr).map(([k,v])=>k+'="'+v+'"').join(' ')+' />').join('')+'</svg>'
}
export const brand='<svg viewBox="0 0 80 52" aria-hidden="true"><path fill="currentColor" d="M0 52 28 0h10L10 52zm21 0L49 0h5l26 52H69L51 18 32 52zm22 0 8-15 8 15z"/></svg>'
export const escape=(x:string)=>x.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
export const el=<T extends Element=HTMLElement>(scope:ParentNode,s:string)=>scope.querySelector<T>(s)!
export function button(key:string,path:Icon,title:string,extra='',size=18){
  return '<button type="button" class="square '+extra+'" title="'+escape(title)+'" aria-label="'+escape(title)+'" data-act="'+key+'">'+icon(path,size)+'</button>'
}
export const cap=(key:string)=>'<kbd>'+key+'</kbd>'

