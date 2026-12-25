import {dashen} from './dashen.ts'
import {cbePodium} from './banks.ts'
import {nib,wegagen,zemen,awash,sengateraNorth} from './financial.ts'
import type {Relief} from '../geo.ts'
import type {Tower} from '../towerPlan.ts'
import {occupiedTower} from './portico.ts'
import type {Draft} from './fabric.ts'

const exteriors:Record<string,Draft>={
  dashen,nib,zemen,wegagen,awash,sengatera:sengateraNorth,
  'cbe-galleria':cbePodium(true),'cbe-centre':cbePodium(false),
}
export function financialStreet(v:Tower,terrain:Relief){return occupiedTower(v,exteriors[v.key],terrain)}
