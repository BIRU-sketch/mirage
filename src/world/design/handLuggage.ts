import {Fabric,rounded,type Surface} from './fabric.ts'

/** Local +X follows the traveller. The common walking rig reserves bone 6
 * for rigid wheeled props, so the rollers stay at floor height. */
export function handLuggage(){
  const m=new Fabric()
  const casework:Surface=[10,0,0,6],frame:Surface=[1,0x818584,.348,6],rubber:Surface=[0,0x202225,0,6]
  const x=-.173,z=-.366
  m.prism(rounded(x,z,.254,.369,.035,1),.059,.518,casework,casework,true)
  for(const s of [-1,1]){
    for(const a of [-1,1])m.box(x+s*.097,.001,z+a*.146,.043,.068,.048,rubber)
    m.box(x+s*.129,.061,z,.017,.506,.026,rubber)
    m.rod([-.182,.551,-.301+s*.071],[-.064,.824,-.274+s*.071],.021,frame)
    m.box(x,.126,z+.188*s,.182,.347,.017,casework)
  }
  m.box(-.064,.811,-.274,.044,.036,.171,rubber)
  return m
}
