// Keep the fictional year in local East Africa Time, even on a computer
// set to another zone. Noon avoids a UTC boundary when formatting a date.
const gregorian=new Intl.DateTimeFormat('en-GB',{
  calendar:'gregory',timeZone:'Africa/Addis_Ababa',month:'short',day:'numeric',year:'numeric',
})
const ethiopian=new Intl.DateTimeFormat('am-ET',{
  calendar:'ethiopic',timeZone:'Africa/Addis_Ababa',month:'long',day:'numeric',year:'numeric',
})
export function cityDate(day:number){
  const noon=Date.UTC(2057,0,day,9)
  return {date:gregorian.format(noon),local:ethiopian.format(noon)}
}

