import {abeba,weaver,horizon} from './skyline.ts'
import {occupiedTower} from './portico.ts'
import {projects} from '../verticalPlan.ts'
import type {Tower} from '../towerPlan.ts'
import type {Relief} from '../geo.ts'

export function verticalStreet(v:Tower,terrain:Relief){
  const {mode,index,r,east,roof}=projects.get(v.key)!
  const height=mode===1?roof+.12:roof+3
  const draft=mode===-1?abeba:mode===-2?weaver(east):horizon(height,r/.8,mode,index)
  return occupiedTower(v,draft,terrain)
}
