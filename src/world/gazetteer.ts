import {loadDirectory,type Address,type Business} from './business.ts'
import type {Stop} from './transit.ts'
import {inside,toGeo,toWorld,EXTENT,clamp,degrees,type Point} from './geo.ts'
import {services,deckRise} from './kinf.ts'
import {binary} from './binary.ts'
import type {Weather} from './weather.ts'

export type District={name:string,am:string,poly:number[][],center:[number,number]}
export type View=[x:number,z:number,altitude:number,bearing:number,pitch:number]
export type Category='skyline'|'heritage'|'market'|'park'|'transit'|'area'|'landmark'|'road'|'station'|'district'|'pin'
export type Frame={id:string,day:number,hour:number,preset:Weather,lens:number,preview?:string}
export type Location=Point & {name:string,am?:string,type:Category,view?:View,aliases?:string,frame?:Frame,kinf?:number,premise?:Business,visit?:{id:string,view:View}}
type RecordRow=[name:string,x:number,z:number,type:Category,am:string]
const location=(name:string,am:string,x:number,z:number,type:Category,view:View,aliases='',visit?:Location['visit']):Location=>({name,am,x,z,type,view,aliases,visit})
export const skyStops=services.map(({name,am,x,z,h,angle,index}):Location=>{
  const u=14.3,v=17.4,c=Math.cos(angle),s=Math.sin(angle)
  return {name:'Kinf · '+name,am:'ክንፍ · '+am,x,z,type:'transit',kinf:index,
    aliases:'air shuttle roof skyport 2057 '+String(index+1).padStart(2,'0'),
    view:[x+u*c-v*s,z+u*s+v*c,h+deckRise+8.2,(angle-Math.atan2(u,v))*degrees,-14]}
})
// The pin stays on the subject. The actual flight starts a little away so
// it is framed by the camera, in local metres and clockwise degrees.
export const highlights:Location[]=[
  location('Meskel Square','መስቀል አደባባይ',140,-3380,'heritage',[-59,-3570,89,134,-16],'Maskal Meskal'),
  location('Commercial Bank of Ethiopia','የኢትዮጵያ ንግድ ባንክ',-630,-4042,'skyline',[-487,-3737,127,-24,-5],'CBE headquarters tower Beherawi'),
  location('Merkato','መርካቶ',-2528,-5308,'market',[-2502,-5265,9,-29,-9],'Mercato market gebeya'),
  location('Bole Medhane Alem','ቦሌ መድኃኔዓለም',3297,-1759,'heritage',[3399,-1671,32,-50,-7],'Cathedral'),
  location('Entoto Park','እንጦጦ ፓርክ',265,-11792,'park',[232,-11855,245,186,-10],'mount hills forest'),
  location('African Union','የአፍሪካ ህብረት',-1738.3,-2220.36,'landmark',[-1514.81,-2157.2645,80.0852,-74.08,-13.41],'AU Addis HQ African Union complex'),
  location('Ethiopian Science Museum','የኢትዮጵያ ሳይንስ ሙዚየም',265,-4587,'landmark',[390.8409,-4613.8413,86.2414,-109.37,-35],'Science Museum campus entrance park research exhibits'),
  location('La Gare','ለገሃር',-746,-3258,'heritage',[-736,-3343,12,187,-3],'Legahar Legehar railway station'),
  location('St George Cathedral','ቅዱስ ጊዮርጊስ',-952,-6282,'heritage',[-886,-6212,27,-43,-10],'Piassa Saint George Piazza Arada Giorgis'),
  location('St George · Steps','ቅዱስ ጊዮርጊስ · መግቢያ',-953.55,-6254.51,'heritage',[-953.55,-6254.506,2.1594,5,16],'St George Arada Giorgis Cathedral Piassa doors entrance'),
  location('St George · West Entrance','ቅዱስ ጊዮርጊስ · የምዕራብ በር',-963.41,-6284.86,'heritage',[-963.41,-6284.86,3.2306,122,7.46],'St George Arada Cathedral church Giyorgis portraits paintings'),
  location('St George · Morning Light','ቅዱስ ጊዮርጊስ · የጠዋት ብርሃን',-941.04,-6276.33,'heritage',[-941.042,-6276.328,2.8111,18,1.31],'St George Cathedral stained glass sunlight patterns kebero choir Arada Piassa'),
  location('Holy Trinity Cathedral','ቅድስት ሥላሴ',714,-5619,'heritage',[621,-5550,29,54,-8],'Kidist Selassie'),
  location('Addis Ababa Stadium','አዲስ አበባ ስታዲየም',-392,-3686,'landmark',[-235,-3507,125,-42,-26],'national football'),
  location('Bole · Departures','ቦሌ · መነሻ',3930.02,-360.53,'transit',[3930.0155,-360.529,4.0988,120.72,7],'International Airport Terminal 2 check-in desks boarding flights በረራ'),
  location('Bole · Gate B15','ቦሌ · መሳፈሪያ',4001.81,-304.12,'transit',[4001.8059,-304.1214,6.0405,135.72,5],'T2 plane apron aircraft lounge waiting airport boarding Terminal 2'),
  location('Bole · Baggage Claim','ቦሌ · ሻንጣ መቀበያ',3982.68,-311.96,'transit',[3982.6823,-311.9649,1.9284,44.72,-4],'Airport arrivals carousel belt luggage claim arrival hall Terminal 2'),
  location('Bole International Airport','ቦሌ ዓለም አቀፍ አውሮፕላን ማረፊያ',4008,-350,'transit',[4188,14,99,-24,-13],'ADD HAAB Terminal'),
  location('Abeba Tower','አበባ',-1265,-3827,'skyline',[-885,-3612,183,-59,2],'2057 Sengatera'),
  location('The Weavers','ሸማኔዎች',-1064,-3240,'skyline',[-949,-2895,166,-19,-8],'2057 skybridge'),
  location('Friendship Square','ወዳጅነት አደባባይ',-141,-4929,'park',[-252,-5109,108,140,-23],'Sheger park fountain gardens'),
  location('Megenagna','መገናኛ',4582,-4381,'transit',[4348,-4245,129,59,-9],'Megenagna Yeka interchange'),
  location('Kazanchis','ካዛንቺስ',1234,-3974,'skyline',[1450,-3765,138,-48,-14],'Kazanchis CASANCHIS'),
  location('Piassa','ፒያሳ',-577,-5939,'area',[-631,-5807,56,-17,-19],'Piazza Piasa'),
  location('Mexico Square','ሜክሲኮ አደባባይ',-1699,-3361,'transit',[-1833,-3348,95,84,-23],'Mexico station LRT'),
  location('National Museum of Ethiopia','የኢትዮጵያ ብሔራዊ ሙዚየም',204,-6417,'landmark',[244,-6424,6,-96,2],'Lucy Dinkinesh Amist Kilo museum'),
  location('Ayat','አያት',9463,-6036,'area',[9266,-5896,160,69,-16],'Ayat condominium'),
  location('Kality','ቃሊቲ',2170,6684,'skyline',[1940,6948,146,42,-15],'Kaliti Akaki'),
  location('Menelik II Square','ዳግማዊ ምኒልክ አደባባይ',-834,-6176,'heritage',[-815,-6197,9,-139,0],'Menelik the second bronze monument Giorgis'),
  location('Saris','ሳሪስ',398,2959,'transit',[474,3169,66,-16,-12],'Saris'),
  location('Addis Ababa City Hall','የአዲስ አበባ ማዘጋጃ ቤት',-1002,-6085,'heritage',[-992,-5955,30,-5,-5],'Municipality Mazegaja Piassa town hall mayor'),
  location('Adwa Victory Memorial','የዓድዋ ድል መታሰቢያ',-825,-5961,'heritage',[-670,-5809,65,-45,-19],'Adwa Museum Adowa Zero KM አድዋ ሙዚየም Arada'),
  location('Grand Anwar Mosque','ታላቁ የአንዋር መስጊድ',-2091,-5870,'heritage',[-2111,-5791,17,15,-3],'Anwer Al Anwar Mesjid Masjid Mesgid Merkato Addis Ketema'),
  location('St Raguel Church','ቅዱስ ራጉኤል ቤተ ክርስቲያን',-2210,-5775,'heritage',[-2251,-5748,18,56,-1],'Kiddus Kidus Raguel Raguael Church Mercato Merkato Addis Ketema'),
  skyStops[0],
  location('Wegagen Tower','ወጋገን ባንክ',-432.16,-3487.56,'skyline',[-338,-3576,61,-134,-1],'Wegagen Bank stadium Ras Mekonnen'),
  location('Dashen Bank Headquarters','ዳሽን ባንክ ዋና መሥሪያ ቤት',-1129,-4053,'skyline',[-1204,-4200,43.8,155.36,-1.3],'Sudan Street Sengatera Lideta bank HQ main branch entrance banking hall'),
  location('Nib Bank','ንብ ባንክ',-1049,-3860,'skyline',[-975,-3718,72,-27,0],'Nib international bank Sengatera'),
  location('Awash Tower','አዋሽ ባንክ',-963.56,-3830,'skyline',[-982,-3926,37,169,-1],'Awash Bank insurance international'),
  location('Zemen Bank','ዘመን ባንክ',-1123,-3809,'skyline',[-1158,-3673,68,16,-2],'Zemen bank headquarters Sengatera'),
  location('Ethiopian National Theatre','የኢትዮጵያ ብሔራዊ ቲያትር',-860.97,-3988.09,'heritage',[-839,-4071,21,-162,-10],'Beherawi theatre national theater Churchill Avenue'),
  location('Lion of Judah · Theatre','ሙአንበሳ',-839.04,-4026.35,'heritage',[-828,-4042,4,-144,4],'Calka Beherawi 1955 Lion Haile Selassie'),
  location('Lion of Judah · La Gare','የይሁዳ አንበሳ',-754.5,-3414.96,'heritage',[-755,-3400.2,5,2,-1],'Gardet Lion 1930 railway Legehar Menelik II'),
  location('Stadium Taxi Stand','የስታዲየም ታክሲ ተራ',-462.54,-3565.53,'transit',[-473.22,-3560.79,1.7,54,-5],'Ras Mekonnen Avenue taxi stand blue classic Lada heritage cars'),
  location('Bantyiketu River Walk','ባንቲይኬቱ ወንዝ',-177.2,-3747.5,'park',[-157.6,-3722.2,4.86,-38,-9],'Bantyiketu Banteyiketu Bantyieku Sheger Ghion river promenade bridge'),
  location('Africa Hall','አፍሪካ አዳራሽ',451,-3838,'heritage',[333,-3905,48,123,-13],'African Hall UNECA United Nations ECA Secretariat Economic Commission Menelik II Avenue'),
  location('Africa Hall · Gallery','አፍሪካ አዳራሽ · ሰገነት',466.49,-3835.99,'heritage',[466.4942,-3835.9889,14.3768,279.54,-8],'UNECA Africa Hall gallery observer balcony chamber delegates dais'),
  location('Africa Hall · Plenary','አፍሪካ አዳራሽ · ጠቅላላ ጉባኤ',460.37,-3845.02,'heritage',[460.3702,-3845.0198,10.7779,233.54,-4],'UNECA hall 1963 African unity assembly microphones stage'),
  location('Africa Hall · Highland Light','የተራሮች ብርሃን',439.25,-3831.3,'heritage',[439.2503,-3831.3004,11.6144,336.54,9],'Africa Hall stained glass colour mural window foyer art 2057'),
  location('Africa Hall · Rotunda','አፍሪካ አዳራሽ · መግቢያ',438.19,-3839.49,'heritage',[438.1943,-3839.4856,6.8721,94.54,3],'reception exhibition Africa Hall ground floor stairs lift'),
  location('UNECA · Marble Hall','የአፍሪካ ኢኮኖሚ ኮሚሽን',490.28,-3836.01,'heritage',[490.2825,-3836.0123,3.0277,99.74,-2],'Secretariat ECA UNECA economic commission Africa Hall building lobby Addis Ababa'),
  location('UNECA · Registry','መዝገብ ቤት',496.61,-3817.55,'heritage',[496.6101,-3817.5503,3.6388,120.54,1],'Secretariat 1963 exhibition Africa Hall museum archives typewriter statistics'),
  location('UNECA · Bridge','የአፍሪካ አዳራሽ ድልድይ',490.48,-3836.39,'heritage',[490.4793,-3836.3869,6.4069,279.54,11],'Secretariat Africa Hall mezzanine indoor passage stairs connection'),
  location('National Palace','ብሔራዊ ቤተ መንግሥት',35,-4044,'heritage',[191,-3999,52.5,-84.73,-15],'Jubilee Palace Museum Imperial Hall Haile Selassie Menelik II Avenue'),
  location('National Palace · State Stair','ብሔራዊ ቤተ መንግሥት · ደረጃ',51,-4016.42,'heritage',[50.9982,-4016.417,3.8738,-111.73,8],'Jubilee Palace reception stair Filwoha'),
  location('National Palace · Map Room','የካርታ ክፍል',43.34,-3977.15,'heritage',[43.3406,-3977.1544,4.9242,-183.73,7],'map globe Jubilee Palace library Filwoha'),
  location('National Palace · Library','የቤተ መንግሥቱ ቤተ መጻሕፍት',42.94,-3994.62,'heritage',[42.9379,-3994.6182,4.618,-237.73,6],'Jubilee Palace library manuscripts'),
  location('National Palace · Banquet','የግብር አዳራሽ',44.09,-4026.23,'heritage',[44.0859,-4026.2263,4.428,25.27,2],'Jubilee Palace dining royal banquet'),
  location('Palace Museum · Ceremonies','የቤተ መንግሥት ሙዚየም',50.57,-4078.78,'heritage',[50.5721,-4078.7767,3.4355,99.27,-3],'National Palace Jubilee royal chairs coronation gifts centenary'),
  location('Palace Museum · Medals','ሜዳሊያዎችና ሽልማቶች',24.17,-4097.41,'heritage',[24.1721,-4097.4113,2.3087,133.27,-3],'National Palace Jubilee terrace medal award ceremony'),
  location('National Palace · Apartments','የቤተ መንግሥቱ መኖሪያ',48.13,-3986.89,'heritage',[48.1348,-3986.8872,10.4888,-98.73,1],'Jubilee palace imperial bedroom upper apartments'),
  location('Science Museum · Solar System','የፀሐይ ሥርዓት',313.36,-4627,'landmark',[313.3576,-4626.9963,2.653,-127.374,19.89],'Ethiopian science lobby orrery planets Sun Saturn Earth entrance'),
  location('Science Museum · Relief Table','የአዲስ አበባ አቀማመጥ',223.66,-4618.17,'landmark',[223.662,-4618.1745,5.624,-25.237,-28],'Addis Ababa terrain Entoto model miniature climate satellite map geography'),
  location('Science Museum · Seed Bank','የዘር ባንክ',219.68,-4569.63,'landmark',[219.6815,-4569.631,6.1425,-110.97,-5.98],'Ethiopian science agriculture crops coffee teff wheat barley seeds ጤፍ'),
  location('Science Museum · Abay','አባይ',267.77,-4536.54,'landmark',[267.775,-4536.5354,6.6435,-144.808,-17],'Blue Nile river water dam GERD renaissance hydropower'),
  location('Science Museum · Flight','አቪዬሽን',311.82,-4566.78,'landmark',[311.8178,-4566.7777,2.862,-453.177,-6],'aviation Ethiopian air transport engine turbine Bole model aircraft Kinf'),
  location('Science Museum · Art Gallery','የሥነ ጥበብ አዳራሽ',227.97,-4615.21,'landmark',[227.9674,-4615.2126,9.1557,-35.237,6],'science museum textiles gallery light tree art research upper floor'),
  location('Dome Theatre · Orbit','ፕላኔታሪየም',148.37,-4633.53,'landmark',[148.373,-4633.5336,5.996,-67.619,31],'Ethiopia science museum planetarium space astronomy Earth galaxy Saturn cinema'),
  location('Nelson Mandela Hall','ኔልሰን ማንዴላ አዳራሽ',-1720.42,-2222.26,'landmark',[-1720.4211,-2222.2644,11.406,-96.08,-1.4],'African Union AU summit assembly seats chamber galleries'),
  location('AU Conference Centre','የአፍሪካ ህብረት የስብሰባ ማዕከል',-1703.15,-2209.59,'landmark',[-1703.1508,-2209.5923,2.797,-172.08,-2],'African Union lobby reception palm atrium foyer'),
  location('AU Commission Tower','የአፍሪካ ህብረት ኮሚሽን',-1740.37,-2277.28,'skyline',[-1740.3699,-2277.2751,96.7688,-237.028,-5],'African Union boardroom summit floor 20 office top'),
  location('AU Press Centre','የፕሬስ ማዕከል',-1778.86,-2240.41,'landmark',[-1778.8572,-2240.4065,4.7853,-63.698,2.5],'African Union summit conference media briefing'),
  location('AU Meeting Rooms','የስብሰባ ክፍሎች',-1747.32,-2175.65,'landmark',[-1747.3174,-2175.6513,4.2341,-168.597,-3],'African Union conference committee meeting gallery'),
  location('House of African Memory · 2057','የአፍሪካ የታሪክ ማዕከል',-1990.24,-2342.44,'heritage',[-1990.2398,-2342.4377,4.247,-33.13,5],'African Union archives gallery older headquarters house history photos'),
  location('Oral Histories · 2057','የቃል ታሪክ',-2005.45,-2307.06,'heritage',[-2005.4457,-2307.0631,5.5269,29.87,3],'African Union portraits listening stations archive reading oral history'),
  location('City Hall · Foyer','ማዘጋጃ ቤት መግቢያ',-998.87,-6072.31,'heritage',[-998.8674,-6072.3067,3.5086,-4.85,14],'Mazegaja Municipality Mayor Piassa chandelier reception'),
  location('City Hall · Council','የከተማ ምክር ቤት',-1008.64,-6083.64,'heritage',[-1008.6429,-6083.6428,21.5417,46.15,-3.8],'Mazegaja Town Hall meeting board room council chamber'),
  location('City Hall Theatre','የማዘጋጃ ቤት ትያትር ቤት',-1003.53,-6127.32,'heritage',[-1003.535,-6127.316,4.0622,175.15,7],'Mazegaja Piassa stage auditorium theatre theater performance'),
  location('Municipal Library','የማዘጋጃ ቤት ቤተ መጻሕፍት',-1037.91,-6037.42,'heritage',[-1037.9088,-6037.4225,18.4873,16.8,8],'City Hall Mazegaja public reading room study atrium'),
  location('City Design Studio','የከተማ ዲዛይን',-949.56,-6036.47,'heritage',[-949.5552,-6036.4711,6.7224,-67.5,-12],'City Hall Mazegaja model architecture planning design studio'),
  location('City Hall · Café','ማዘጋጃ ቤት ቡና',-961.18,-6098.33,'heritage',[-961.1774,-6098.3339,2.6761,-49.5,1],'City Hall Mazegaja cafe buna coffee bar gallery'),
  location('Adwa · Hall of the Drum','የዓድዋ ድል መታሰቢያ ነጋሪት',-829.77,-6072.05,'heritage',[-829.767,-6072.048,3.5536,0,13],'Victory Memorial negarit negari Piassa museum drum skylight'),
  location('Adwa · Procession','ዓድዋ በአንድነት',-823.63,-6083.4,'heritage',[-823.628,-6083.397,2.8,10,11],'Victory Memorial negarit Piassa bronze relief gallery'),
  location('Pan-African Hall','ፓን አፍሪካ አዳራሽ',-846.38,-6011.64,'heritage',[-846.3821,-6011.6427,11.0441,39.215,3],'Adwa Victory Memorial Addis Ababa Piassa auditorium pan african congress'),
  location('Adwa · Conference Stage','የዓድዋ መድረክ',-824.16,-6031.1,'heritage',[-824.164,-6031.0975,5.5871,184.215,9],'Pan African conference auditorium stage'),
  location('Adwa · Balcony','የዓድዋ ሰገነት',-828.92,-5996.67,'heritage',[-828.9182,-5996.6701,19.1319,0.215,-12.3],'Pan African conference auditorium balcony'),
  location('Arada Building','አራዳ ሕንፃ',-868.49,-5895.76,'landmark',[-868.4902,-5895.761,20.2167,150.97,5],'Piassa Arada Building tower offices Adwa Piazza'),
  location('Arada · Photographs','አራዳ · የፎቶ አውደ ርዕይ',-825,-5831.22,'landmark',[-825.002,-5831.2217,6.0202,-50.03,-1.51],'Piassa archive gallery photo art Ethiopian photography library'),
  location('Arada · Skyline Lounge','አራዳ · ከላይ ሲታይ',-832.63,-5832.9,'landmark',[-832.6311,-5832.902,49.0423,20.97,-5],'Piassa rooftop reading lounge panorama Windows scale model'),
  location('Arada · Coffee Arcade','አራዳ · ቡና ቤት',-820.91,-5829.6,'landmark',[-820.9053,-5829.5977,2.6773,66.97,-1],'Piassa Arada building cafe buna jebena book shop stationers ground floor'),
  location('CBE · Main Entrance','ንግድ ባንክ · መግቢያ',-646.43,-4005.14,'skyline',[-646.426,-4005.1409,2.1532,29.09,14.03],'Commercial Bank of Ethiopia entry steps entrance lobby door headquarters'),
  location('Nib Bank · Entrance','ንብ ባንክ · መግቢያ',-1033.15,-3828.52,'skyline',[-1033.1549,-3828.5211,1.974,-32.14,12.161466221296514],'Nib international bank entrance steps banking hall door Sengatera መግቢያ'),
  location('Nib Bank · Banking Hall','ንብ ባንክ · መቀበያ',-1048.16,-3846.85,'skyline',[-1048.1645,-3846.8511,3.5814,-23,3.43],'Nib international bank interior lobby reception hall counters honeycomb'),
  location('Zemen Bank · Entrance','ዘመን ባንክ · መግቢያ',-1101.09,-3777.79,'skyline',[-1101.0865,-3777.7929,2.041,-32.14,10.966692602357071],'Zemen commercial bank door entrance district headquarters'),
  location('Zemen Bank · Reception','ዘመን ባንክ · መቀበያ',-1119.32,-3800.41,'skyline',[-1119.3231,-3800.4051,3.1847,-23,3.43],'Zemen bank interior lobby hall desks'),
  location('Wegagen Bank · Entrance','ወጋገን ባንክ · መግቢያ',-428.53,-3538.21,'skyline',[-428.5254,-3538.2119,2.1692,-172.48,17.18622780452197],'Wegagen Bank Tower main doors entrance Ras Mekonnen stadium'),
  location('Wegagen Bank · Reception','ወጋገን ባንክ · መቀበያ',-429.1,-3500.6,'skyline',[-429.0954,-3500.6028,4.8648,-163.34,3.43],'Wegagen tower sun banking hall lobby interior retail reception'),
  location('Awash Bank · Entrance','አዋሽ ባንክ · መግቢያ',-966.11,-3868.66,'skyline',[-966.1119,-3868.659,1.8958,179.19,7.316131927472407],'Awash Tower international bank street door entrance'),
  location('Awash Bank · Reception','አዋሽ ባንክ · መቀበያ',-962.66,-3841.82,'skyline',[-962.6612,-3841.8176,2.3581,188.33,3.43],'Awash tower banking hall lobby interior entrance'),
  location('Sengatera North · Entrance','ሰንጋተራ · መግቢያ',-963.49,-3925.77,'skyline',[-963.4858,-3925.769,2.1332,-54.25,12.086084308712497],'Sengatera North entry tower door business district modern studio coworking'),
  location('CBE Galleria · Entrance','ንግድ ባንክ · መገበያያ',-619.4,-3940.17,'market',[-619.3986,-3940.166,1.8933,-2.14,8.645044070992402],'shops mall commercial bank annex galleria door'),
  location('CBE Conference Centre · Entrance','ንግድ ባንክ · አዳራሽ',-548.81,-3945.49,'landmark',[-548.8063,-3945.486,1.8096,-2.14,7.832217738797983],'auditorium conference bank centre exhibition door'),
  location('Dashen Bank · Entrance','ዳሽን ባንክ · መግቢያ',-1150.49,-4077.01,'skyline',[-1150.4867,-4077.0124,1.5216,182.095,14.223],'Dashen Bank Headquarters Sudan Street Senga Tera door steps entrance bank'),
  location('Dashen Bank · Banking Hall','ዳሽን ባንክ · መቀበያ',-1149.45,-4059.4,'skyline',[-1149.4458,-4059.3953,3.6314,185,9.612],'Dashen Bank Headquarters lobby bank reception counters hall blue'),
  location('CBE · Coffee Lounge','ንግድ ባንክ · ቡና ቤት',-635.41,-4037.26,'skyline',[-635.4077,-4037.2559,189.7771,62.246,-2.494],'Commercial Bank of Ethiopia levels cafe 47 coffee skyline headquarters'),
  location('CBE Galleria · Skybridge','ንግድ ባንክ · ድልድይ',-594.94,-3979.8,'market',[-594.937,-3979.7965,8.4901,80.49,-4.12],'crossing bridge annex cinema commercial bank'),
  location('CBE Galleria · Home Design','ንግድ ባንክ · የቤት ዕቃ',-622.91,-3989.86,'market',[-622.9101,-3989.8615,13.0131,-16.62,1.44],'shopping arcade shop furniture home design stores'),
  location('CBE Galleria · Cinema','ንግድ ባንክ · ሲኒማ',-621.12,-3964.68,'market',[-621.1194,-3964.684,42.9853,-7,-4.467],'CBE shopping mall film cinema theatre seats auditorium'),
  location('CBE Conference Centre · Auditorium','ንግድ ባንክ · አዳራሽ',-541.24,-3981.53,'landmark',[-541.235,-3981.5345,32.2117,-35.247,-5.852],'interior conference commercial bank hall stage balcony auditorium'),
  location('Abeba Tower · Entrance','አበባ ሕንፃ · መግቢያ',-1235.35,-3783.87,'skyline',[-1235.35,-3783.8697,2.3254,-32.265,17.40700586361143],'2057 skyscraper lobby door tower hotel rooms'),
  location('Weavers West · Entrance','ሸማኔዎች ምዕራብ · መግቢያ',-1111.36,-3194.88,'skyline',[-1111.364,-3194.879,2.2457,4.109,15.163222576731044],'2057 skyscraper lobby door tower apartments skybridge west'),
  location('Weavers East · Entrance','ሸማኔዎች ምሥራቅ · መግቢያ',-1017.85,-3200.21,'skyline',[-1017.85,-3200.214,2.1997,-4.031,12.378273160105742],'2057 skyscraper lobby door tower apartments skybridge east'),
  location('Abay · Entrance','አባይ · መግቢያ',-1211.47,-3951.34,'skyline',[-1211.4687,-3951.3404,2.4183,-30.265,17.38270192030964],'2057 skyscraper lobby door tower business district offices'),
  location('Tibeb · Entrance','ጥበብ · መግቢያ',-1367.69,-3959.46,'skyline',[-1367.6857,-3959.4609,2.582,-32.841,22],'2057 skyscraper lobby door tower studio offices'),
  location('Saba · Entrance','ሳባ · መግቢያ',-881.57,-3047.87,'skyline',[-881.5651,-3047.8678,2.6658,11.193,15.065815988773405],'2057 skyscraper lobby door tower hotel rooms'),
  location('Adwa Heights · Entrance','ዓድዋ · መግቢያ',-1768.38,-3560.53,'skyline',[-1768.3845,-3560.535,2.1816,10.015,11.198182079032506],'2057 skyscraper lobby door tower business centre'),
  location('Sol · Entrance','ሶል · መግቢያ',-1441.26,-3394.34,'skyline',[-1441.2563,-3394.3435,2.2055,-29.627,13.76055373717863],'2057 skyscraper lobby door tower flats apartments'),
  location('Horizon · Entrance','ሆራይዘን · መግቢያ',1207.15,-3850.52,'skyline',[1207.1469,-3850.5224,2.2871,11.672,12.833145618052505],'2057 skyscraper lobby door tower studio offices'),
  location('Atlas · Entrance','አትላስ · መግቢያ',1417.74,-4062.37,'skyline',[1417.7421,-4062.37,1.9733,12.141,11.015589280693717],'2057 skyscraper lobby door tower office'),
  location('Birhan · Entrance','ብርሃን · መግቢያ',1653.76,-3173.3,'skyline',[1653.7566,-3173.2992,2.304,-22.98,17.67442602070316],'2057 skyscraper lobby door tower hotel'),
  location('Yeka · Entrance','የካ · መግቢያ',4583.04,-4460.63,'skyline',[4583.0388,-4460.6276,2.3105,35.423,19.989150456872707],'2057 skyscraper lobby door tower apartments'),
  location('Megenagna · Entrance','መገናኛ · መግቢያ',4674.48,-4297.79,'skyline',[4674.4756,-4297.7908,2.3524,28.951,16.302415419705113],'2057 skyscraper lobby door tower business district'),
  location('Habesha · Entrance','ሐበሻ · መግቢያ',2619.28,-1663.93,'skyline',[2619.2818,-1663.9274,2.2625,-39.432,13.238417449878208],'2057 skyscraper lobby door tower hotel'),
  location('Kality · Entrance','ቃሊቲ · መግቢያ',2156.25,6717.8,'skyline',[2156.2455,6717.8022,2.2341,25.015,11.179099907108123],'2057 skyscraper lobby door tower studio offices'),
  location('Bole Helix · Entrance','ቦሌ · መግቢያ',3189,-2058.79,'skyline',[3189.0047,-2058.7946,2.101,-13.219,12.056340096125245],'2057 skyscraper lobby door tower hotel'),
  location('Ayat · Entrance','አያት · መግቢያ',10742.87,-5744.11,'skyline',[10742.8725,-5744.1093,1.559,-10.727,10.054298061299786],'2057 skyscraper lobby door tower apartments'),
  location('Aware · Eucalyptus','አዋሬ · ሳሎን',1743.12,-5273.54,'area',[1743.1159,-5273.5369,1.623,147.201,-4.641],'Apartment modern Addis home green living room villa housing open plan interior painted walls',{id:'2363-12984',view:[1743.3839,-5275.8494,1.476,166.6406,2.2129]}),
  location('Aware · Loft','አዋሬ · መኖሪያ',1759.22,-5276,'area',[1759.2213,-5275.9966,1.6447,152.284,-4.25],'Apartment modern house living room kitchen home painted walls plum bedroom office Aware',{id:'2363-9944',view:[1757.9059,-5278.8355,1.476,161.4339,2.2139]}),
  location('Kirkos · Saffron','ቂርቆስ · መኖሪያ',-1139.18,-2530.2,'area',[-1139.1777,-2530.1957,1.7401,-93.423,-4.732],'Apartment modern house living room ochre colour kitchen home painted walls',{id:'2837-10092',view:[-1137.6669,-2532.5372,1.476,-136.7908,2.7703]}),
  location('Ayat · Corner House','አያት · ቤት',9598.08,-5042.14,'area',[9598.076,-5042.1443,1.8003,-26.16,-5.765],'Corner apartment modern house living room cornflower blue paint TV wall',{id:'2458-13676',view:[9598.715,-5039.5011,1.4803,-14.5167,6.1846]}),
  location('Ayat · Home Office','አያት · የሥራ ክፍል',9594.55,-5041.06,'area',[9594.5488,-5041.0575,1.8973,-33.244,-5.94],'Office desk studio home interior modern apartment',{id:'2458-13676',view:[9598.715,-5039.5011,1.4803,-14.5167,6.1846]}),
  location('Hilton Addis Ababa · Lobby','ሂልተን አዲስ አበባ · መቀበያ',557.15,-4292.02,'landmark',[557.1498,-4292.0164,1.7671,-168.871,5.218],'Addis hotel interior guest entrance reception lobby hall',{id:'2521-16',view:[557.4224,-4299.3026,1.476,-173.2709,0.8212]}),
  location('Sheraton Addis · Lobby','ሸራተን አዲስ · መቀበያ',-6.08,-4470.19,'landmark',[-6.0796,-4470.1939,2.0912,-167.331,6.963],'Addis hotel interior guest entrance reception lobby hall',{id:'2519-380',view:[-5.9722,-4477.6772,1.6151,-171.7312,4.7571]}),
  location('Sheraton Addis · Guest Room','ሸራተን አዲስ · የእንግዳ ክፍል',-15.24,-4463.36,'landmark',[-15.2392,-4463.3559,8.0961,-10.477,-5.416],'Addis hotel interior guest entrance suite bedroom upstairs',{id:'2519-380',view:[-5.9722,-4477.6772,1.6151,-171.7312,4.7571]}),
  location('Ethiopian Skylight Hotel · Lobby','ስካይላይት ሆቴል · መቀበያ',3309.68,-809.26,'landmark',[3309.6757,-809.2556,3.6317,88.82,5.218],'Addis hotel interior guest entrance reception lobby hall',{id:'3086-832',view:[3302.3296,-807.9522,1.476,84.4201,13.4429]}),
  location('Edna Mall · Gallery','ኤድና ሞል · መግቢያ',2948.19,-1898.4,'market',[2948.1876,-1898.3963,1.9299,-36.67,6.963],'Bole cinema information shopping mall stores Medhane Alem retail',{id:'2925-152',view:[2953.4691,-1893.223,1.4981,-41.0698,3.2883]}),
  location('Lideta Merkato · Gallery','ልደታ መርካቶ · መግቢያ',-2752.81,-3642.32,'market',[-2752.8073,-3642.3231,1.9692,101.86,5.218],'Addis market shops Lideta Mercato mall interior',{id:'2594-3176',view:[-2759.6681,-3642.6335,1.476,97.4597,0]}),
  location('Dembel · Gallery','ደምበል · መግቢያ',756.84,-2727.02,'market',[756.8427,-2727.0229,2.0875,85.127,5.218],'Dembel City Center Centre mall shops Bole Road interior',{id:'2761-0',view:[749.6126,-2725.2518,1.476,80.7274,4.1019]}),
  location('CBE Finfine · Banking Hall','ንግድ ባንክ · ፊንፊኔ',-754.58,-3770.43,'skyline',[-754.579,-3770.4326,1.8421,90.308,5.218],'CBE Finfine Commercial Bank Ethiopia lobby bank branch entrance',{id:'2598-248',view:[-761.8377,-3769.3287,1.476,85.9076,1.6942]}),
  location('National Bank · Banking Hall','ብሔራዊ ባንክ · መቀበያ',-1072.78,-4145.9,'skyline',[-1072.7818,-4145.9017,2.9704,178.655,5.218],'National Bank of Ethiopia NBE guest lobby atrium banking hall',{id:'2517-224',view:[-1073.9056,-4151.248,1.476,174.2553,9.6759]}),
  location('Abrehot Library','አብርሆት ቤተ መጻሕፍት',270.31,-5566.03,'landmark',[315.23,-5534.65,4.4,-42,8],'Abrihot Abrehot Public Library General Wingate'),
  location('Abrehot · Atrium','አብርሆት · ንባብ',278,-5566,'landmark',[281,-5562,4.99,-86,14],'Abrihot central garden reading room interior books libraries'),
  location('Addis Sport Park','አዲስ ስፖርት ፓርክ',1567,-3696,'park',[1762,-3557,113,-25,-26],'Addis Sports Park Kazanchis Kasanchis running track swimming pool athletes'),
  location('Buna in Aware','አዋሬ · ቡና',1748.23,-5278.33,'area',[1746.066,-5281.22,1.55,143.27,-11.134],'Coffee jebena courtyard neighbors Aware buna ጀበና'),
  location('Kirkos Courtyard','ቂርቆስ · ግቢ',-1149,-2540,'area',[-1144.71,-2534.43,1.75,-34.4,2],'Kirkos laundry zinc sefer shared yard'),
  location('Ayat · Open House','አያት · መኖሪያ ቤት',9616,-5043.031,'area',[9613.19,-5042.97,2.1731,88.47,0],'visit home doorway apartment lift stairs interior ቤት',{id:'2458-13868',view:[9614.1457,-5042.9817,1.476,88.4684,7.027]}),
  location('Ayat · Living Room','አያት · ሳሎን',9619,-5043.07,'area',[9617.32,-5043.07,2.2013,89,-6],'visit home interior upstairs house corridor living room elevator',{id:'2458-13868',view:[9614.1457,-5042.9817,1.476,88.4684,7.027]}),
  location('Kirkos · Sitting Room','ቂርቆስ · ሳሎን',-1139.64,-2530.43,'area',[-1139.64,-2530.43,1.8757,-135,-9],'home interior apartment living room teal open plan kitchen',{id:'2837-10092',view:[-1137.6669,-2532.5372,1.476,-136.7908,2.7703]}),
  location('Abrehot · Lift','አብርሆት · ሊፍት',253.35,-5566.066,'landmark',[256.71,-5566.061,5.5217,-89.88,0],'library elevator lift visit upper gallery'),
  location('CBE · Reception','ንግድ ባንክ · መቀበያ',-631,-4031,'landmark',[-627.9059,-4027.6727,2.898,-14,9],'commercial bank reception interior lobby ንግድ ባንክ'),
  location('CBE · Panoramic Lift','ንግድ ባንክ · ሊፍት',-614.69,-4051.94,'landmark',[-615.553,-4049.281,2.8376,18,0],'bank elevator upstairs lift ground'),
  location('CBE · Level 48','ንግድ ባንክ · ፵፰',-628.36,-4056.99,'landmark',[-628.3556,-4056.9958,193.922,6,-11],'bank observatory sky lounge top viewing deck sightseeing'),
  location('National Museum · History','ብሔራዊ ሙዚየም · ታሪክ',210.68,-6416.67,'landmark',[210.681,-6416.6697,4.2371,-87.29,11],'thrones central atrium museum historic galleries interior'),
  location('National Museum · Dinkinesh','ብሔራዊ ሙዚየም · ድንቅነሽ',206.4,-6417.45,'landmark',[206.3991,-6417.4472,.4269,-98.29,-14],'Lucy Dinqnesh fossils ሉሲ lower floor origins Hadar'),
  location('National Museum · Art','ብሔራዊ ሙዚየም · ሥነ ጥበብ',207.68,-6420.4,'landmark',[207.6759,-6420.4035,7.6699,-121.29,-11],'paintings first floor art gallery museum history'),
  location('National Theatre · Foyer','ብሔራዊ ቲያትር · መግቢያ',-825,-3989.73,'landmark',[-825.0399,-3989.7279,2.1066,-86.19,22],'theater stairs portals theatre entrance Beherawi'),
  location('National Theatre · Stalls','ብሔራዊ ቲያትር · አዳራሽ',-852,-3994.57,'landmark',[-852.0229,-3994.5749,3.8224,-104.19,6],'theater auditorium rehearsal music theatre seats'),
  location('La Gare · Waiting Room','ለገሃር · መጠበቂያ',-744.05,-3261.36,'heritage',[-744.053,-3261.3598,2.1446,207,13],'old station tickets archive Legehar Legahar Chemin de Fer train'),
  location('La Gare · Coffee Room','ለገሃር · ቡና',-735.47,-3256.98,'heritage',[-735.4741,-3256.9776,2.0341,50,3],'café cafe coffee buna station Legehar Legahar'),
  location('La Gare · Platform','ለገሃር · ባቡር ጣቢያ',-729.95,-3242.41,'heritage',[-729.9536,-3242.4082,2.5512,-105,6],'Legehar railway carriage train station coach platform Ethio Djibouti'),
  location('National Theatre · Stage','ብሔራዊ ቲያትር · መድረክ',-880.21,-3984.72,'landmark',[-880.2068,-3984.718,3.1819,116.81,-3],'theater backstage performance house orchestra music'),
  location('Ayat Lanes','አያት · መንደር',9615,-5043,'area',[9605.01,-5037.74,1.75,59.41,2],'Ayat villas residential gates homes'),
  location('Kebena River','ቀበና ወንዝ',2292,-4135,'park',[2277,-4122,6.8,47,-13],'Kebena Kabana Qebena stream river'),
  location('Gefersa Reservoir','ገፈርሳ ግድብ',-14066,-9866,'park',[-12916,-9208,26,-57,-7],'Gefersa Dam Gafarsa Lake birding sunrise'),
  location('Upper Gefersa','ገፈርሳ',-13673,-11320,'park',[-13660,-11336,1.86,-139,0],'Gefersa north upper lake bird hide observation deck shelter Gafarsa 2057'),
  location('Dire Reservoir','ድሬ ግድብ',19376,-19382,'park',[18914,-18425,98,35,-11],'Dire Dam Dira lake'),
  location('Yeka Lake','የካ ሐይቅ',3944,-6654,'park',[3920,-6697,36,138,-19],'Yeka hills forest reservoir'),
  location('Aba Samuel Wetlands','አባ ሳሙኤል',-5927,18470,'park',[-6000,18581,43,22,-15],'Abba Samuel Akaki wetland marsh river'),
]
export const marketSections=[
  location('Shema Tera','ሸማ ተራ',-2570,-5350,'market',[-2521.58,-5354.63,2.06,-79.18,-7.2],'Merkato Mercato textiles cotton habesha kemis tibeb'),
  location('Mesob Tera','መሶብ ተራ',-2551,-5283,'market',[-2545.44,-5284.38,2.06,183.27,-7.2],'Merkato Mercato baskets woven straw'),
  location('Shekela Tera','ሸክላ ተራ',-2428,-5060,'market',[-2437.85,-5059.38,2.06,161.27,-7.2],'Merkato Mercato pottery jebena clay'),
  location('Berbere Tera','በርበሬ ተራ',-2144,-5118,'market',[-2154.21,-5127.46,2.06,165.47,-7.2],'Merkato Mercato Berberee Berenda spices chili'),
  location('Sehan Tera','ሰሃን ተራ',-2695,-5687,'market',[-2704.97,-5674.05,2.06,83.95,-7.2],'Merkato Mercato pans cookware metal'),
]
export const categories:Record<Category,string>={
  skyline:'Skyline',heritage:'Heritage',market:'Market',park:'Green space',transit:'Transport',
  area:'Neighbourhood',landmark:'Landmark',road:'Street',station:'Station',district:'Sub-city',pin:'Custom point',
}
export function coords(p:Point,digits=5){
  const g=toGeo(p.x,p.z)
  return g.lat.toFixed(digits)+'° N  '+g.lon.toFixed(digits)+'° E'
}
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
export const metric=(m:number)=>m<1000?Math.round(m)+' m':(m/1000).toFixed(m<10000?2:1)+' km'
export const keyOf=(p:Location)=>p.frame?'view:'+p.frame.id:[Math.round(p.x),Math.round(p.z),p.name].join('|')
function fold(s:string){return s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s’.'-]/gu,'')}
function coordinateQuery(q:string):Location|null{
  const pair=q.trim().match(/^([\d.]+)\s*°?\s*[Nn]?\s*[, /]\s*([\d.]+)\s*°?\s*[Ee]?$/)
  if(!pair)return null
  const p=toWorld(Number(pair[1]),Number(pair[2]))
  if(!(Math.max(Math.abs(p.x),Math.abs(p.z))<=EXTENT))return null
  return {...p,name:coords(p),type:'pin'}
}
export class Gazetteer{
  names:string[]
  places:Location[]
  featured=highlights
  areas:Location[]
  private searchRows:{p:Location,name:string,all:string,rank:number}[]
  readonly districts:District[]
  constructor(districts:District[],index:{places:RecordRow[],names:string[]},stops:Stop[]=[],directory:Iterable<Address>=[]){
    this.districts=districts
    this.names=index.names
    const known=new Set([...highlights,...marketSections].map(x=>fold(x.name)))
    known.add(fold('African Hall'))
    const subcities=districts.map((d):Location=>({name:d.name,am:d.am,type:'district',x:d.center[0],z:d.center[1]}))
    const nodes=new Set(stops.map(stop=>fold(stop.name)))
    const stations:Location[]=stops.map(stop=>{
      const d=stop.width*.5+37
      return {name:stop.name+' Station',type:'station',am:stop.am,aliases:'LRT light rail tram '+stop.name,
        x:stop.x,z:stop.z,view:[stop.x-Math.sin(stop.a)*d,stop.z+Math.cos(stop.a)*d,17,stop.a*180/Math.PI,-10]}
    })
    const places=index.places.filter(([name,,,type])=>!known.has(fold(name))&&!(type==='station'&&nodes.has(fold(name))))
      .map(([name,x,z,type,am]):Location=>({name,x,z,type,am}))
    const entries=Array.from(directory).map(({id,name,am,gps:[x,z],use,view,sign}):Location=>({
      name,am,x,z,view,visit:{id,view},premise:use,type:use==='mall'?'market':use==='hotel'?'landmark':'skyline',
      aliases:[use,sign===0||sign===389?'CBE':sign===321?'BOA':'',use==='bank'?'branch ባንክ':'',
        'entrance መግቢያ',this.district({x,z})?.name??''].join(' '),
    }))
    this.places=[...highlights,...marketSections,...subcities,...stations,...skyStops.slice(1),...entries,
      ...places.filter(p=>!entries.some(t=>p.name===t.name&&distance(t,p)<61))]
    this.areas=this.places.filter(p=>!p.premise&&p.kinf===undefined&&(p.type==='area'||p.view))
    this.searchRows=this.places.map((p,i)=>({p,name:fold(p.name),all:fold([p.name,p.am??'',p.aliases??''].join(' ')),rank:i<highlights.length?0:p.type==='district'?1:p.type==='area'?2:p.premise?5:4}))
  }
  static async load(stops:Stop[]=[]){
    const [districts,buffer,addresses]=await Promise.all([fetch('/world/districts.json').then(x=>x.json()),binary('/world/index.json.gz'),loadDirectory()])
    return new Gazetteer(districts,JSON.parse(new TextDecoder().decode(buffer)),stops,addresses.values())
  }
  district(p:Point){
    return this.districts.find(d=>inside(p.x,p.z,d.poly))
  }
  nearby(p:Point,r=600){
    let best=r
    let match:Location|undefined
    for(const loc of this.areas){
      const d=distance(p,loc)*(loc.view?.83:1)
      if(d<best){best=d;match=loc}
    }
    return match
  }
  search(query:string,limit=40){
    const q=fold(query)
    if(!q)return this.featured
    if(['kinf','ክንፍ','airshuttle','skyport'].includes(q))return skyStops.slice(0,limit)
    const coord=coordinateQuery(query)
    if(coord)return [coord]
    const words=query.trim().split(/\s+/).map(fold)
    const ranking:{p:Location,score:number}[]=[]
    for(const {p,name,all,rank} of this.searchRows){
      if(!words.every(w=>all.includes(w)))continue
      const alias=p.aliases?.split(' ').some(token=>fold(token)===q)
      // Keep a building ahead of its room cards for a shared alias
      // such as CBE. A full room name is still an exact match.
      const room=p.name.includes(' · ')?2:0
      const score=(q===name||q===fold(p.am??'')?0:alias?3+room:name.startsWith(q)?8+room:name.includes(q)?15:19)+rank+clamp(name.length*.03,0,1.5)
      ranking.push({p,score})
    }
    return ranking.sort((a,b)=>a.score-b.score).slice(0,limit).map(r=>r.p)
  }
}
