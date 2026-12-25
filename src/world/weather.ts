export const cloudFloor=1510 // metres above the 2,200 m world datum
export const weather = {
  clear:   {label:'Clear',        cloud:.19, humidity:.04, wet:0,   rain:0},
  broken:  {label:'Scattered',    cloud:.55, humidity:.17, wet:0,   rain:0},
  mist:    {label:'Highland mist',cloud:.7,  humidity:1,   wet:.26, rain:0},
  shower:  {label:'Rain',         cloud:.94, humidity:.69, wet:1,   rain:1},
  after:   {label:'After rain',   cloud:.42, humidity:.24, wet:.94, rain:0},
}
export type Weather=keyof typeof weather
