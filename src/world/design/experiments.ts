import type {Fabric} from './fabric.ts'
import {bays} from '../labPlan.ts'
import {inBay,exhibitBay} from './exhibitBay.ts'
import {geneBank} from './seedCollection.ts'
import {climateSphere,orchard,coffeePlant,grainField,treeNursery,coffeeCeremony} from './cultivationLab.ts'
import {energyArray,transmission,waterWheel,modelDam} from './energyLab.ts'
import {terrainTable} from './terrainTable.ts'
import {airframe,earthObserver,compressor,urbanFlight} from './flightExhibit.ts'
import {manipulators,electronics,synapses,printLab} from './labMachines.ts'

const inside=[manipulators,printLab,climateSphere,treeNursery,grainField,coffeePlant,waterWheel,energyArray,airframe,urbanFlight]
const outside=[synapses,electronics,terrainTable,orchard,geneBank,coffeeCeremony,modelDam,transmission,compressor,earthObserver]
export function experiments(m:Fabric,h:number){
  for(let i=0;i<bays.length;i++){
    exhibitBay(m,i,h)
    inBay(m,i,true,inside[i])
    inBay(m,i,false,outside[i])
  }
}
