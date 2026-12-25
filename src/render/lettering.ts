import {departureBoard,signCell,signColumns,signWidth,signRows,signHeight} from './signSheet.ts'
import {repertoire} from './repertoire.ts'
import {stationSign,type Stop} from '../world/transit.ts'
import * as T from 'three'
import {museumLight} from './glass.ts'
import {services} from '../world/kinf.ts'

// Original, locally rendered signs. No billboard or storefront text depends
// on a connection or a font installed on the player's computer.
type Sign=[string,string,string?,string?]
const list:Sign[]=[
 ['የኢትዮጵያ ንግድ ባንክ','COMMERCIAL BANK OF ETHIOPIA','#4b1b52','#ffd46d'],
 ['ለገሃር','GARE D’ADDIS-ABEBA','#eee2c9','#463124'],
 ['የአፍሪካ ህብረት','AFRICAN UNION   •   UNION AFRICAINE','#123e36','#ffd590'],
 ['የኢትዮጵያ ሳይንስ ሙዚየም','ETHIOPIAN SCIENCE MUSEUM','#fbfaf2','#172c32'],
 ['ንብ ባንክ','NIB BANK','#482d26','#ffbd4f'],
 ['ዘመን ባንክ','ZEMEN BANK','#913032','#fff7e7'],
 ['አዲስ አበባ ስታዲየም','ADDIS ABABA STADIUM','#1b4737','#e3ebd7'],
 ['አዲስ አበባ','ADDIS ABABA    •    2057','#13272e','#ffc570'],
 ['አበባ','A   B   E   B   A','#0d2026','#ffcc87'],
 ['ጥበብ','T I B E B   /   DESIGN','#602c22','#ffebcf'],
 ['ሰባት','S E B A T   •   MOBILITY','#131d39','#68fff3'],
 ['የከተማ ባቡር','ADDIS LIGHT RAIL','#105538','#eafaed'],
 ['አዲስ አበባ   /   ቦሌ','BOLE INTERNATIONAL AIRPORT','#063e36','#fffae1'],
 ['መስቀል አደባባይ','MESKEL SQUARE','#faf3df','#692920'],
 ['አፍሪካ አዳራሽ','AFRICA HALL','#0d375e','#fbf6df'],
 ['መርካቶ','ADDIS KETEMA   •   MERKATO','#b64017','#fff7ce'],
 ['ቡና','B U N A   •   COFFEE','#692f23','#fff7d9'],
 ['አበባ ዳቦ ቤት','ABEBA BAKERY','#fff2ca','#984122'],
 ['ፍራፍሬ','FRESH FRUIT','#237341','#eff893'],
 ['ሰላም ልብስ ቤት','SELAM TEXTILES','#205383','#fdf7e6'],
 ['መጻሕፍት','BOOKS   /   STATIONERY','#122b40','#e9c68d'],
 ['ታክሲ','T A X I','#f7f7ed','#063980'],
 ['ሸዋ ዳቦ','SHEWA BAKERY','#12245e','#ecbc68'],
 ['ሽሮ ቤት','S H I R O','#b3431b','#ffe878'],
 ['መድኃኒት ቤት','PHARMACY','#167a65','#f6fcf2'],
 ['የፀጉር ሥራ','HAIR STUDIO','#73294c','#fff3e4'],
 ['ጫማ ቤት','SHOES   •   LEATHER','#221d17','#e1bc7d'],
 ['የቤት ዕቃ','HOME & FURNITURE','#ffcf4d','#212c38'],
 ['ወተት ቤት','MILK   •   YOGHURT','#27587c','#fbf5dc'],
 ['ንጋት ስፌት ቤት','NIGAT TAILOR','#733839','#e4ddbd'],
 ['ሕብረት ገበያ','HIBRET MARKET','#e9efd4','#1d4938'],
 ['ባህላዊ ልብስ','HANDWOVEN IN ETHIOPIA','#623511','#ffebc8'],
 ['አዲስ አበባ','CITY BUS','#822219','#f6e25e'],
 ['ካሊቲ','01  /  KALITY','#161c19','#ffb326'],
 ['አያት','02  /  AYAT','#161c19','#ffb326'],
 ['ሜክሲኮ','MEXICO   →','#135849','#faf9ea'],
 ['ፒያሳ','PIASSA   ↑','#135849','#faf9ea'],
 ['ቦሌ','BOLE   →','#135849','#faf9ea'],
 ['ተራ','MINIBUS TAXI','#0860ae','#f9fafb'],
 ['የቡና ሰዓት','COFFEE   /   TEA','#fae1b9','#602d25'],
 ['የከተማ ባቡር','01   /   02','#197a45','#fff3e1'],
 ['የዛሬ ገበያ','T O D A Y   •   2 0 5 7','#0b4447','#faf4cd'],
 ['ምሥራቅ','E A S T   •   2 0 5 7','#1b1f33','#67d9f4'],
 ['እንኳን ደህና መጡ','WELCOME TO ADDIS ABABA','#611e26','#f9e4bc'],
]
export async function lettering(stops:Stop[]){
  const signs=list.slice()
  signs[59]=['ወዳጅነት አደባባይ','FRIENDSHIP SQUARE','#234333','#ffedb0']
  signs[61]=['የኢትዮጵያ ብሔራዊ ሙዚየም','NATIONAL MUSEUM OF ETHIOPIA','#b7b3a8','#1f3137']
  signs[63]=['የስታዲየም ታክሲ ተራ','S T A D I U M     •     T A X I','#164983','#f6efe0']
  signs[103]=['አዲስ ስፖርት ፓርክ','ADDIS SPORT PARK','#f1efe9','#23373c']
  signs[104]=['የዓድዋ ድል መታሰቢያ','ADWA VICTORY MEMORIAL','#533521','#ffedcb']
  signs[105]=['አራዳ','A R A D A','#775334','#fff1c7']
  signs[107]=['መግቢያ','S T A D I U M   •   G A T E','#173854','#f5ead4']
  signs[106]=['ክንፍ','K I N F    •    A D D I S','#0b453f','#ffebae']
  signs[118]=['ወጋገን ባንክ','WEGAGEN BANK','#ffebcc','#a34517']
  signs[119]=['አዋሽ ባንክ','AWASH BANK','#f5e9d4','#164477']
  signs[120]=['የኢትዮጵያ ብሔራዊ ቲያትር','ETHIOPIAN NATIONAL THEATRE','#4e4d43','#fff1cb']
  signs[125]=['','','#281532','#f9dec3']
  signs[126]=['በርበሬ','BERBERE','#913620','#ffefd2']
  signs[127]=['መሶብ','MESOB','#365434','#ffd58c']
  signs[128]=['አብርሆት ቤተ መጻሕፍት','ABREHOT LIBRARY','#d7d4c7','#152e31']
  signs[129]=['የንባብ ክፍል','READING ROOM','#37473d','#f4e5ca']
  signs[130]=['የሕፃናት ክፍል','CHILDREN’S LIBRARY','#dc8d44','#352d28']
  signs[131]=['እንጦጦ ማርያም','ENTOTO MARYAM','#174c39','#f7cd75']
  signs[132]=['የአጼ ምኒልክ ቤተ መንግሥት','MENELIK II PALACE','#39382c','#fce9b2']
  signs[133]=['ግዮን ሆቴል','GHION HOTEL','#225b40','#ffecc5']
  signs[134]=['አራት ኪሎ','ARAT KILO','#2b4535','#f4ecdf']
  signs[140]=['የኢትዮጵያ ንግድ ባንክ','Commercial Bank of Ethiopia','#181719','#d7aa62']
  signs[141]=['ሊፍት  ·  ፵፰','LIFT    /    SKY GALLERY    ↑','#241b2c','#f3cb7a']
  signs[142]=['መመልከቻ','ADDIS    /    LEVEL  48','#171e25','#f4c682']
  signs[143]=['መውጫ','←   EXIT','#234e41','#fcffea']
  signs[144]=['ድንቅነሽ','DINKINESH   /   LUCY','#2c302b','#f7dfaf']
  signs[145]=['የሰው ልጅ አመጣጥ','HUMAN ORIGINS','#203d38','#ede6ce']
  signs[146]=['ታሪክ','HISTORY','#542928','#f5d7a4']
  signs[147]=['ሥነ ጥበብ','ART','#302a24','#ffe6bc']
  signs[148]=['ባህል','CULTURE','#554632','#f9db97']
  signs[149]=['አዋሽ','AWASH    /    AFAR','#2c302b','#e4d7bc']
  signs[150]=['ብሔራዊ ቲያትር','NATIONAL THEATRE','#5b201c','#efd499']
  signs[151]=['ዋና አዳራሽ','MAIN HALL','#2e2521','#f4ddae']
  signs[152]=['ትኬት','BOX OFFICE','#592321','#f4dc9e']
  signs[153]=['ተጓዦች መጠበቂያ','SALLE DES VOYAGEURS','#ede4cd','#35392f']
  signs[154]=['ለገሃር ቡና','CAFÉ  DE  LA  GARE','#30251c','#e7c78a']
  signs[155]=['ኢትዮ ጅቡቲ ባቡር','C H E M I N   D E   F E R','#1c4644','#f2ecd6']
  signs[156]=['ምሥራቅ','ADDIS  ·  DIRE DAWA  ·  DJIBOUTI','#42342d','#fdedcb']
  signs[157]=['የባቡር ታሪክ','RAILWAY   ARCHIVE','#6a3825','#ebdcac']
  signs[158]=['መውጫ','SORTIE','#2b4b40','#fffcec']
  signs[159]=['ባቡር ጣቢያ','ADDIS-ABEBA   /   1929','#172d29','#ffedcc']
  signs[160]=['ዓለም አቀፍ በረራዎች','INTERNATIONAL  DEPARTURES','#113b69','#f6fafc']
  signs[161]=['መድረሻ','ARRIVALS','#12416d','#ffffff']
  signs[162]=['የመንገደኞች ምዝገባ','CHECK-IN   /   A','#09705a','#f8ffea']
  signs[163]=['የመንገደኞች ምዝገባ','CHECK-IN   /   B','#0d6690','#f8ffea']
  signs[164]=['የመንገደኞች ምዝገባ','CHECK-IN   /   C','#114479','#f8ffea']
  signs[165]=['ኢትዮጵያ','ETHIOPIA    /    ADD','#005c53','#fffff5']
  signs[166]=['ሻንጣ መቀበያ','BAGGAGE   CLAIM','#153661','#fff8e6']
  signs[167]=['መውጫ','EXIT   /   ADDIS  ABABA','#106049','#ffffdc']
  signs[168]=['መሳፈሪያ','GATES   /   B11 – B21','#123f72','#fffffa']
  signs[169]=['የመንገደኞች ማረፊያ','S H E B A   /   L O U N G E','#59452f','#ffe085']
  signs[170]=['ቦሌ','TERMINAL   2','#0f4f7b','#fffff4']
  signs[171]=['መረጃ','INFORMATION','#094196','#ffffff']
  signs[172]=['እንኳን ደህና መጡ','WELCOME   TO   ETHIOPIA','#104e37','#ffffff']
  signs[173]=['ቡና','B U N A   /   R O A S T E R S','#412624','#f4dfbb']
  signs[174]=['አዲስ አበባ','C I T Y    /    R A I L','#2f3a36','#f7db91']
  signs[175]=['ሻንጣ','BAG   DROP','#046749','#fffdcf']
  for(let k=0;k<4;k++)signs[176+k]=['ሻንጣ መቀበያ','BELT   /   0'+(k+1),'#10336c','#fff9eb']
  signs[184]=['አፍሪካ አዳራሽ','A F R I C A   H A L L    /    1 9 6 1','#ece8e0','#3c4246']
  signs[185]=['ዋናው አዳራሽ','01    /   P L E N A R Y','#143650','#fef4e6']
  signs[186]=['የእንግዶች መቀመጫ','02    /    G A L L E R Y','#143650','#fef4e6']
  signs[187]=['የአፍሪካ አንድነት','A F R I C A N    U N I T Y    /    1 9 6 3','#283b42','#e0bd7d']
  signs[188]=['የተራሮች ብርሃን','H I G H L A N D   L I G H T    /    2 0 5 7','#e2dace','#292825']
  signs[189]=['የአፍሪካ ኢኮኖሚ ኮሚሽን','ECONOMIC COMMISSION FOR AFRICA','#163e64','#ffffff']
  signs[190]=['አዲስ አበባ','A D D I S   A B A B A    /    2 0 5 7','#256885','#f9ffff']
  signs[191]=['ትርኢት','S C R E E N I N G    R O O M','#493229','#e5cdaa']
  signs[192]=['መዝገብ ቤት','R E G I S T R Y    /    1 9 6 3','#533a2b','#ffe9c1']
  signs[193]=['የቁጥር መረጃ','S T A T I S T I C S    /    1 9 6 3','#233638','#d8e4d5']
  signs[194]=['አፍሪካ አዳራሽ','01    /   A F R I C A    H A L L','#175185','#f4f8ff']
  signs[195]=['መጻሕፍት ቤት','D O C U M E N T A T I O N','#4d3630','#eadabf']
  signs[196]=['የወደፊት አፍሪካ','A F R I C A    /    2 0 5 7','#273032','#f1d2a7']
  signs[197]=['የስብሰባ አዳራሽ','C O N F E R E N C E','#dee2dc','#183c48']
  signs[198]=['ካርታዎች','A T L A S    /    M A P    R O O M','#0e433e','#e1ecdc']
  signs[199]=['መረጃ','I N F O R M A T I O N','#154779','#fff7f1']
  signs[200]=['ብሔራዊ ቤተ መንግሥት','N A T I O N A L   P A L A C E','#392619','#f6db9e']
  signs[201]=['መቶ ዓመት','1 9 5 7     /     2 0 5 7','#efe1c4','#3e291b']
  signs[202]=['የቤተ መንግሥት ሙዚየም','P A L A C E    M U S E U M','#efe4cd','#38281e']
  signs[203]=['መድረክ','C E R E M O N I E S','#493223','#efe2c9']
  signs[204]=['ሜዳሊያዎች','O R D E R S    &    M E D A L S','#493223','#efe2c9']
  signs[205]=['ስጦታዎች','D I P L O M A T I C   G I F T S','#493223','#efe2c9']
  signs[206]=['ታሪክ','P A L A C E   H I S T O R Y','#493223','#efe2c9']
  signs[207]=['ቤተ መጻሕፍት','T H E   L I B R A R Y','#46382c','#f0d7ae']
  signs[208]=['ፕላኔታሪየም','D O M E   T H E A T R E','#182036','#e5f1fb']
  signs[209]=['ዙሪያ','O R B I T    /    2 0 5 7','#10182a','#fece88']
  signs[210]=['የሳይንስ ጉዞ','THE ROAD TO SCIENCE','#985938','#fff9f0']
  signs[211]=['የፀሐይ ሥርዓት','T H E    S O L A R   S Y S T E M','#192734','#eae3cc']
  signs[212]=['ሰው ሠራሽ አስተውሎት','01    /    ARTIFICIAL INTELLIGENCE','#16203b','#a1dfff']
  signs[213]=['የአየር ንብረት ለውጥ','02    /    CLIMATE CHANGE','#194249','#c7f8e4']
  signs[214]=['ግብርና','03    /    AGRICULTURE','#38543a','#f0edb4']
  signs[215]=['የውኃ ኃይል','04    /    HYDROPOWER','#10314b','#a7dff8']
  signs[216]=['አቪዬሽን','05    /    FLIGHT','#582312','#f4ddba']
  signs[217]=['አባይ','T H E   B L U E    N I L E','#10212e','#94daef']
  signs[218]=['የአረንጓዴ አሻራ','GREEN LEGACY','#30432c','#efe485']
  signs[219]=['የቡና ዘር','COFFEE    /    ORIGINS','#54372a','#ebdec6']
  signs[220]=['ምሕዋር','A D D I S    /    O R B I T','#0e1b31','#94ddee']
  signs[221]=['የፈጠራ ማዕከል','I N V E N T I O N   L A B','#21242d','#fae4aa']
  signs[222]=['የአትክልት ስፍራ','ROOF GARDEN','#30443c','#f4eeda']
  signs[223]=['የሥነ ጥበብ አዳራሽ','T H E    A R T   G A L L E R Y','#321727','#f2debd']
  signs[224]=['የፀሐይ ኃይል','S O L A R   E N E R G Y','#40301d','#ffe2a9']
  signs[225]=['አዲስ አበባ','A D D I S   /   2 0 5 7','#13362e','#e7f4d3']
  signs[226]=['የጂኦግራፊ መረጃ','G E O G R A P H Y','#104052','#cfedff']
  signs[227]=['የስብሰባ አዳራሽ','C O N F E R E N C E','#1e2539','#efefdf']
  signs[228]=['የምርምር ማዕከል','R E S E A R C H','#233a4c','#cce1ea']
  signs[229]=['ብርሃን','L I G H T   /   C O L O U R','#261d36','#ffccee']
  signs[230]=['ጥበብ እና ቴክኖሎጂ','A R T   +   T E C H N O L O G Y','#112232','#cde5ff']
  signs[231]=['የሽመና ጥበብ','T E X T I L E S','#581e2a','#f5e3b3']
  signs[232]=['የዘር ባንክ','S E E D    B A N K','#22393b','#eae5cd']
  signs[233]=['ጤፍ','T E F F','#232e37','#f5d89e']
  signs[234]=['ገብስ','B A R L E Y','#232e37','#f5d89e']
  signs[235]=['ስንዴ','D U R U M   W H E A T','#232e37','#f5d89e']
  signs[236]=['ጥቁር አዝሙድ','B L A C K   C U M I N','#232e37','#f5d89e']
  signs[237]=['የአፍሪካ ህብረት','A F R I C A N   U N I O N','#0b4b37','#f7d699']
  signs[238]=['ኔልሰን ማንዴላ አዳራሽ','N E L S O N   M A N D E L A   H A L L','#602d19','#ffdfac']
  signs[239]=['የአፍሪካ ህብረት ኮሚሽን','A U    C O M M I S S I O N','#252b2b','#fce5bf']
  signs[240]=['የስብሰባ ክፍሎች','M E E T I N G   R O O M S','#214043','#fbeac5']
  signs[241]=['አዲስ አበባ','A D D I S   A B A B A     ·     2 0 5 7','#0c5673','#fcf4cc']
  signs[242]=['የአፍሪካ የታሪክ ማዕከል','H O U S E   O F   A F R I C A N   M E M O R Y','#462720','#e6d4aa']
  signs[243]=['የቃል ታሪክ','O R A L    H I S T O R I E S','#563b28','#fddea6']
  signs[244]=['የንባብ ክፍል','R E A D I N G   R O O M','#153c37','#fde5a8']
  signs[245]=['የፕሬስ ማዕከል','P R E S S    C E N T R E','#153341','#f3f6ea']
  // 246–264 hold the conference drive flags.
  signs[265]=['የአዲስ አበባ ማዘጋጃ ቤት','A D D I S    A B A B A    C I T Y    H A L L','#282928','#fceacc']
  signs[266]=['የከተማ አስተዳደር ምክር ቤት','C I T Y    C O U N C I L','#352a23','#efe2cb']
  signs[267]=['የማዘጋጃ ቤት ትያትር ቤት','C I T Y    H A L L    T H E A T R E','#15171c','#f0d192']
  signs[268]=['የሕዝብ ቤተ መጻሕፍት','M U N I C I P A L    L I B R A R Y','#18372e','#ffebcb']
  signs[269]=['የከተማ ዲዛይን','C I T Y   D E S I G N   S T U D I O','#173344','#f5f9f6']
  signs[270]=['አዲስ አበባ   ፳፻፵፱','A D D I S    A B A B A   ·   2 0 5 7','#273940','#fae4be']
  signs[272]=['የዓድዋ ድል መታሰቢያ','A D W A    V I C T O R Y    M E M O R I A L','#452b25','#ffe1aa']
  signs[273]=['ነጋሪት','N E G A R I T    ·    T H E    C A L L','#112329','#ffdc97']
  signs[274]=['የዓድዋ ተራሮች','T H E    A D W A    M O U N T A I N S','#282923','#ffdc97']
  signs[275]=['የካቲት ፳፫ ፲፰፻፹፰','1     M A R C H     1 8 9 6','#282923','#ffdc97']
  signs[276]=['ፓን አፍሪካ አዳራሽ','P A N    A F R I C A N    H A L L','#40261b','#ffe1aa']
  signs[277]=['የዓድዋ ቤተ መጻሕፍት','A D W A    ·    L I B R A R Y    A N D    A R C H I V E','#704929','#ffedca']
  signs[278]=['የስብሰባ አዳራሽ','C O N F E R E N C E    H A L L','#282923','#ffdc97']
  signs[279]=['አራዳ ሕንፃ','A R A D A    B U I L D I N G','#643f3a','#ffe9cc']
  signs[280]=['የድል አዳራሽ','V I C T O R Y    H A L L','#542e21','#ffedc8']
  signs[281]=['በአንድነት','I N    U N I T Y','#2b3c36','#fbecc2']
  signs[282]=['መግቢያ','E N T R A N C E','#123c35','#aaffdf']
  signs[283]=['መቀበያ','R E C E P T I O N','#15232a','#f7e6c3']
  signs[284]=['የደንበኞች አገልግሎት','CUSTOMER SERVICE','#15232a','#f7e6c3']
  signs[285]=['ሊፍት','L I F T    ↑','#142c33','#abffe4']
  signs[286]=['ደረጃ','S T A I R S    ↑','#142c33','#abffe4']
  signs[287]=['የባንክ አገልግሎት','B A N K I N G    H A L L','#15232a','#f7e6c3']
  signs[288]=['የስብሰባ ክፍል','MEETING ROOMS','#15232a','#f7e6c3']
  signs[289]=['ሰንጋ ተራ','S E N G A T E R A   /   N O R T H','#152029','#ece5d2']
  signs[290]=['የንግድ ማዕከል','C B E    /    G A L L E R I A','#522c51','#ffe2a3']
  signs[291]=['የስብሰባ አዳራሽ','C B E    /    C O N F E R E N C E','#522c51','#ffe2a3']
  signs[292]=['ላይኛው ፎቅ','S K Y    L O U N G E','#15232a','#f7e6c3']
  signs[293]=['መረጃ','INFORMATION','#15232a','#f7e6c3']
  signs[294]=['ጥበብ','D E S I G N    S T U D I O','#15232a','#f7e6c3']
  signs[295]=['ቢሮዎች','O F F I C E S','#15232a','#f7e6c3']
  signs[296]=['የንግድ አገልግሎት','BUSINESS BANKING','#15232a','#f7e6c3']
  signs[297]=['ካፌ','C A F É    /    T E R R A C E','#15232a','#f7e6c3']
  signs[298]=['የጋራ መሥሪያ','C O W O R K I N G','#15232a','#f7e6c3']
  signs[299]=['ዲጂታል ባንክ','DIGITAL BANKING','#15232a','#f7e6c3']
  signs[300]=['ሸማኔ','W E A V E R S    /    W E S T','#0c3330','#ffdc9a']
  signs[301]=['ሸማኔ','W E A V E R S    /    E A S T','#182d49','#dcb97c']
  signs[302]=['የመኖሪያ ሕንፃ','R E S I D E N C E S','#15232a','#f7e6c3']
  signs[303]=['አባይ','A B A Y','#15232a','#f7e6c3']
  signs[304]=['ጥበብ','T I B E B','#15232a','#f7e6c3']
  signs[305]=['ሳባ','S A B A','#15232a','#f7e6c3']
  signs[306]=['ዓድዋ','A D W A   H E I G H T S','#15232a','#f7e6c3']
  signs[307]=['ሶል','S O L','#15232a','#f7e6c3']
  signs[308]=['አድማስ','H O R I Z O N','#15232a','#f7e6c3']
  signs[309]=['አትላስ','A T L A S','#15232a','#f7e6c3']
  signs[310]=['ብርሃን','B I R H A N','#15232a','#f7e6c3']
  signs[311]=['የካ','Y E K A','#15232a','#f7e6c3']
  signs[312]=['መገናኛ','M E G E N A G N A','#15232a','#f7e6c3']
  signs[313]=['ሐበሻ','H A B E S H A','#15232a','#f7e6c3']
  signs[314]=['ቃሊቲ','K A L I T Y','#15232a','#f7e6c3']
  signs[315]=['ቦሌ','B O L E    H E L I X','#15232a','#f7e6c3']
  signs[316]=['አያት','A Y A T','#15232a','#f7e6c3']
  signs[317]=['መውጫ','E X I T','#123c35','#aaffdf']
  signs[318]=['መተላለፊያ','S K Y B R I D G E','#15232a','#f7e6c3']
  signs[319]=['ግብይት','S H O P S    /    M A R K E T','#15232a','#f7e6c3']
  signs[320]=["ዳሽን ባንክ","DASHEN BANK","#143467","#f4eddd"]
  signs[321]=["አቢሲኒያ ባንክ","BANK OF ABYSSINIA","#ecac27","#211f22"]
  signs[322]=["አሐዱ ባንክ","AHADU BANK","#072c66","#f0975b"]
  signs[323]=["ሕብረት ባንክ","HIBRET BANK","#195679","#def1d1"]
  signs[324]=["ጸሐይ ባንክ","TSEHAY BANK","#125964","#ffc66a"]
  signs[325]=["ኦሮሚያ ባንክ","OROMIA BANK","#0c5f35","#e4f2db"]
  signs[326]=["የኦሮሚያ ኅብረት ሥራ ባንክ","COOPERATIVE BANK OF OROMIA","#13639a","#ffd095"]
  signs[327]=["ብርሃን ባንክ","BERHAN BANK","#1a4276","#ffd86d"]
  signs[328]=["ቡና ባንክ","BUNNA BANK","#662e29","#eddfbf"]
  signs[329]=["አንበሳ ባንክ","LION INTERNATIONAL BANK","#15589c","#f4f0ea"]
  signs[330]=["እናት ባንክ","ENAT BANK","#603369","#edcdd6"]
  signs[331]=["አባይ ባንክ","ABAY BANK","#087184","#fffbe1"]
  signs[332]=["አዲስ ባንክ","ADDIS BANK","#6d2a4f","#ffca61"]
  signs[333]=["ግሎባል ባንክ ኢትዮጵያ","GLOBAL BANK ETHIOPIA","#1a5e57","#fee8a5"]
  signs[334]=["ገዳ ባንክ","GADAA BANK","#244135","#ebb236"]
  signs[335]=["ሲንቄ ባንክ","SIINQEE BANK","#453a75","#eee5cd"]
  signs[336]=["የኢትዮጵያ ብሔራዊ ባንክ","NATIONAL BANK OF ETHIOPIA","#31475e","#e8c790"]
  signs[337]=["የኢትዮጵያ ልማት ባንክ","DEVELOPMENT BANK OF ETHIOPIA","#193354","#ecb761"]
  signs[338]=["ባንክ","B A N K","#153845","#f4e4bc"]
  signs[339]=["የባንክ አገልግሎት","P E R S O N A L   B A N K I N G","#1e222c","#e8dec7"]
  signs[340]=["ክፍያ","T E L L E R S","#21343e","#e5e3d3"]
  signs[341]=["የደንበኞች ማረፊያ","C L I E N T   L O U N G E","#1c2331","#f7dfb7"]
  signs[342]=["ሆቴል","H O T E L","#3b3436","#e8c790"]
  signs[343]=["እንኳን ደህና መጡ","C H E C K   I N","#322829","#faded0"]
  signs[344]=["ምግብ ቤት","D I N I N G","#342f2c","#e8c790"]
  signs[345]=["ገበያ","D E S I G N    /    S H O P","#f1eee6","#2e3331"]
  signs[346]=["ቡና","C O F F E E","#373932","#e2ccb0"]
  signs[347]=["የስብሰባ አዳራሽ","A U D I T O R I U M","#511c4e","#edd8a0"]
  signs[348]=["ትርዒት","E X H I B I T I O N","#1c2839","#c8daca"]
  signs[349]=["የጋራ መኖሪያ","A P A R T M E N T S","#293931","#e3e6cf"]
  signs[350]=["ሕንፃ","B U S I N E S S    C E N T R E","#152836","#e8e0cc"]
  signs[351]=["የሥራ ቦታ","W O R K S H O P","#34363a","#f8e1b8"]
  signs[352]=["ሲኒማ","A D D I S    /    C I N E M A","#2b1419","#ffc29c"]
  signs[353]=["ትኬት","B O X    O F F I C E","#3c151e","#ffdfb0"]
  signs[354]=["ማዘውተሪያ","F I T N E S S","#203439","#d7eea0"]
  signs[355]=["ቤተ መጻሕፍት","L I B R A R Y","#332d29","#f4dda8"]
  signs[356]=["የንባብ ክፍል","R E A D I N G   R O O M","#194638","#e0ecc9"]
  signs[357]=["መጻሕፍት","P A G E    /    B O O K S","#294034","#f5ecc0"]
  signs[358]=["አበባ","P E T A L    /    F L O R I S T","#333e27","#fde1d1"]
  signs[359]=["ፈርጥ","G E M    /    A D D I S","#423333","#ffde9e"]
  signs[360]=["የወደፊት ጊዜ","T O M O R R O W    /    T E C H","#192b3c","#bbf0fb"]
  signs[361]=["ሥዕል","M E L K    /    A R T","#e0c8b2","#391c1a"]
  signs[362]=["ጫማ","S O L E    /    S T U D I O","#eeeee9","#242729"]
  signs[363]=["ቦርሳ","L E A T H E R    /    0 9","#402621","#f4c78b"]
  signs[364]=["ጥላ","S H A D E    /    L I G H T","#314356","#f6ebd4"]
  signs[365]=["ደብተር","S T A T I O N E R Y","#0c4355","#ceece7"]
  signs[366]=["ቤት","H O M E    /    D E S I G N","#d6c5b5","#322222"]
  signs[367]=["ልብስ","L I N E     /     A D D I S","#342735","#f5dbf3"]
  signs[368]=["ጉባኤ","C O N F E R E N C E","#4d2749","#ffdf9d"]
  signs[369]=["መድረክ","S T A G E","#38283b","#ffeab1"]
  signs[370]=["ሰገነት","B A L C O N Y","#30263a","#f3daaa"]
  signs[371]=["መውጫ","E X I T   →","#12483a","#e8f8ea"]
  signs[372]=["መውጫ","←   E X I T","#12483a","#e8f8ea"]
  signs[373]=["መዋኛ","S W I M M I N G    P O O L","#19384b","#cbf2fc"]
  signs[374]=["የእንግዳ ክፍሎች","G U E S T    R O O M S","#3f2f26","#f9e0a8"]
  signs[375]=["መዝናኛ","R O O F    G A R D E N","#1b3e38","#cfedc2"]
  signs[376]=["እስፓ","S P A    /    W E L L N E S S","#d8cab6","#48382b"]
  signs[377]=["ምግብ ቤት","F O O D    H A L L","#432e28","#f8dbb4"]
  signs[378]=["የጋራ መሥሪያ","S H A R E D   S T U D I O","#23303a","#e1e7dc"]
  signs[379]=["መስተንግዶ","G U E S T    S E R V I C E S","#3b2926","#ffe1a3"]
  signs[380]=["የሥራ ክፍል","E X E C U T I V E    O F F I C E","#342a31","#e5bc7f"]
  signs[381]=["ማረፊያ","S K Y    L O B B Y","#1e282c","#e8ba94"]
  signs[382]=["ትርዒት","A D D I S    /    2 0 5 7","#34213a","#ffe1b0"]
  signs[383]=["ቴክኒክ","T E C H N I C A L    S E R V I C E S","#253541","#ebecf3"]
  signs[384]=["ሂልተን አዲስ አበባ","H I L T O N   /   A D D I S   A B A B A","#202225","#fcdb9c"]
  signs[385]=["ሸራተን አዲስ","S H E R A T O N    A D D I S","#4b2229","#ffe0af"]
  signs[386]=["ስካይላይት ሆቴል","ETHIOPIAN SKYLIGHT HOTEL","#103c33","#f4e5b7"]
  signs[387]=["ኤድና ሞል","E D N A    M A L L","#422555","#f9dd94"]
  signs[388]=["ደምበል ሲቲ ሴንተር","D E M B E L   C I T Y   C E N T E R","#195564","#e7feff"]
  signs[389]=["ፊንፊኔ ቅርንጫፍ","C B E    /    F I N F I N E","#521c50","#f8d592"]
  signs[390]=["ራዲሰን ብሉ","R A D I S S O N     B L U","#173f77","#fcfcf3"]
  signs[391]=["ማሪዮት","MARRIOTT EXECUTIVE APARTMENTS","#3e2726","#ebd2a3"]
  signs[392]=["ሀያት ሪጀንሲ","H Y A T T    R E G E N C Y","#454342","#faf8f0"]
  signs[393]=["ጎልደን ቱሊፕ","G O L D E N    T U L I P","#1c2946","#ffcf62"]
  signs[394]=["ማፊ ሲቲ ሴንተር","M A F I    C I T Y    C E N T E R","#183a61","#fdfdf5"]
  signs[395]=["ልደታ መርካቶ","L I D E T A    M E R K A T O","#735038","#ffecd6"]
  signs[396]=["ዳብል ትሪ","D O U B L E T R E E    /    B O L E","#614332","#fff4d1"]
  signs[397]=["ጸደይ ባንክ","T S E D E Y    B A N K","#105653","#f6e5b2"]
  signs[398]=["መረጃ","I N F O R M A T I O N","#0e3c55","#e9f3ff"]
  signs[399]=["ትኬት","T I C K E T S","#642641","#ffdfa7"]
  signs[400]=["ሲኒማ","C I N E M A   /   2 0 5 7","#342639","#ffda98"]
  signs[401]=["መመገቢያ","F O O D   C O U R T","#284635","#f6edcd"]
  signs[402]=["ቁርስ","B R E A K F A S T","#432e2a","#fce0b0"]
  signs[403]=["ሻይ ቤት","T E A    L O U N G E","#724636","#fae8b6"]
  signs[404]=["የገንዘብ ልውውጥ","C U R R E N C Y    E X C H A N G E","#1c3849","#f3ece1"]
  signs[405]=["ራስ አገልግሎት","S E L F    S E R V I C E","#31404c","#fffbeb"]
  signs[406]=["ስብሰባ","M E E T I N G   R O O M S","#213147","#e5d7bb"]
  signs[407]=["ማረፊያ","R E S I D E N T S   L O U N G E","#333c36","#e2daca"]
  signs[408]=["ዝግጅቶች","E V E N T S    /    2 0 5 7","#513034","#ffdf99"]
  signs[409]=["ሱቆች","S H O P P I N G    G A L L E R Y","#314153","#f6e8dc"]
  signs[410]=["የጋራ ቢሮ","C O W O R K I N G","#0f4444","#e8eeee"]
  signs[411]=["የእቃ ማስቀመጫ","L U G G A G E","#383435","#f7dbb0"]
  signs[412]=["የደንበኞች አገልግሎት","C U S T O M E R    S E R V I C E","#172e41","#e0ecd4"]
  signs[413]=["ምድር ቤት","G R O U N D    F L O O R","#17394a","#f3dfbe"]
  signs[414]=["የመቀበያ አዳራሽ","G R A N D    L O B B Y","#29212c","#feeca9"]
  signs[415]=["አዲስ አበባ","A D D I S    /    2 0 5 7","#18363e","#ffd69e"]
  signs[271]=['የሕዝብ አገልግሎት','P U B L I C    S E R V I C E S','#212d34','#eee6dc']
  for(const s of services)signs[108+s.index]=[s.am,'KINF  '+String(s.index+1).padStart(2,'0')+'   /   '+s.name.toUpperCase(),'#0d3d3c','#f7e9c1']
  stops.forEach((stop,i)=>{
    signs[stationSign+i]=[stop.am||'የከተማ ባቡር',stop.name.toUpperCase(),stop.dist[0]>=0?'#13533c':'#164479','#fffff4']
  })
  const canvas=document.createElement('canvas')
  canvas.width=signColumns*signWidth
  canvas.height=4096
  const c=canvas.getContext('2d')!
  // The depth pass treats every letter panel as a solid signboard.
  c.fillStyle='#201d26'
  c.fillRect(0,0,canvas.width,canvas.height)
  c.scale(1,canvas.height/(signRows*signHeight))
  await Promise.all([document.fonts.load('bold 32px Amharic','ቦሌ'),document.fonts.load('800 32px Manrope')])
  c.textAlign='center'
  c.textBaseline='middle'
  signs.forEach(([top,bottom,bg,fg],i)=>{
    c.save()
    signCell(c,i)
    c.fillStyle=bg!
    c.fillRect(0,0,512,128)
    c.fillStyle=fg!
    c.font='700 58px Amharic, Manrope, sans-serif'
    c.fillText(top,256,42,469)
    c.font='800 28px Manrope, sans-serif'
    c.fillText(bottom,256,98,470)
    c.restore()
  })
  // Reserve panel 60 for woven flags. The panel is 4:1 and the fabric is
  // 2:1, so draw in unstretched 256 x 128 fabric coordinates.
  c.save()
  signCell(c,60)
  c.scale(2,1)
  for(const [i,color] of ['#078044','#ffda2a','#c92528'].entries()){
    c.fillStyle=color
    c.fillRect(0,i*128/3,256,43)
  }
  c.translate(128,64)
  c.fillStyle='#174a99'
  c.beginPath();c.arc(0,0,42.67,0,Math.PI*2);c.fill()
  c.strokeStyle='#ffda2a'
  for(let j=0;j<5;j++){
    c.lineWidth=2.8
    c.beginPath();c.moveTo(-29.74,-9.74);c.lineTo(29.74,-9.74);c.stroke()
    c.lineWidth=1.04
    c.beginPath();c.moveTo(0,15.2);c.lineTo(0,34.2);c.stroke()
    c.rotate(Math.PI*.4)
  }
  c.restore()
  // Long terminal nameplates use two independently sampled panels.
  for(const [j,title] of [
    'አዲስ አበባ ቦሌ','ዓለም አቀፍ አውሮፕላን ማረፊያ',
    'ADDIS ABABA  BOLE','INTERNATIONAL AIRPORT',
  ].entries()){
    const id=44+j
    c.save()
    signCell(c,id)
    c.fillStyle='#173435';c.fillRect(0,0,512,128)
    c.font=j<2?'700 38px Amharic':'760 36px Manrope'
    c.fillStyle='#fff7d7';c.scale(1,2.31)
    const w=c.measureText(title).width
    c.translate(256,28)
    c.scale(480/w,1)
    c.fillText(title,0,0)
    c.restore()
  }
  for(let j=0;j<11;j++){
    const id=48+j
    c.save()
    signCell(c,id)
    c.fillStyle='#193641';c.fillRect(0,0,512,128)
    c.fillStyle='#ffc14f';c.fillRect(0,0,17,128)
    c.font='800 56px Manrope'
    c.fillText('GATE',144,65)
    c.font='800 86px Manrope'
    c.fillStyle='#fff1dc';c.fillText('B'+(j+11),362,66)
    c.restore()
  }
  // Ge'ez-inspired pierced panels and a repeated word for wisdom.
  // Draw them lengthwise for better legibility at an oblique angle.
  for(const [j,text] of ['ጥበብ','WISDOM','ጥበብ   ።   ጥበብ','፨  ፠  ፨'].entries()){
    c.save()
    signCell(c,136+j)
    c.fillStyle=j<2?'#a69b86':'#cecec8'
    c.fillRect(0,0,512,128)
    c.fillStyle='#282d2d'
    c.font=j===1?'800 60px Manrope':'700 72px Amharic'
    c.fillText(text,256,60,413)
    for(let x=29;x<504;x+=14)for(const y of [9,118]){
      c.save();c.translate(x,y);c.rotate(Math.PI*.25);c.fillRect(-2,-2,5,5);c.restore()
    }
    for(const x of [10,502])for(let y=11;y<128;y+=16)c.fillRect(x-3,y-3,6,6)
    c.restore()
  }
  // Three 4:3 flags share each 4:1 panel at addresses 246–264.
  const flags=new Image()
  flags.src='/art/flags.png'
  await flags.decode()
  for(let j=0;j<19;j++){
    c.save()
    signCell(c,246+j)
    c.drawImage(flags,0,j*126,504,126,0,0,512,128)
    c.restore()
  }
  departureBoard(c)
  museumLight(c)
  repertoire(c)
  const texture=new T.CanvasTexture(canvas)
  texture.name='City type'
  texture.anisotropy=4
  texture.flipY=false
  return texture
}
