/** Field corrections to the same OpenStreetMap extract. A compound node
 * or the mean of a U-shaped ring can land in a garden, a parking court
 * or an adjacent hotel. Use a point INSIDE the measured building and
 * direct the entrance to its actual drive. Edge numbers are checked
 * against the retained parcel, so a new extract cannot quietly reuse one. */
export const addresses={
  w383637412:{at:[-4,-4461],door:['2519-380',1,-9.826],name:'Sheraton Addis',am:'ሸራተን አዲስ',sign:385,color:0x572831},
  w674289542:{at:[3319,-809],door:['3086-832',20,-18.952],sign:386,color:0x11473b},
  w963995768:{at:[3226,-772],door:['3086-1340',7,0],name:'Ethiopian Skylight Hotel · West Wing',am:'ስካይላይት ሆቴል',sign:386,color:0x11473b},
  w51550170:{sign:384,color:0x28252a,am:'ሂልተን አዲስ አበባ'},
  w151357816:{sign:387,color:0x50235f},
  w42553504:{door:['2761-0',10,0],sign:388,color:0x1e575d},
  w48893697:{sign:389,color:0x56205d},
  w157915633:{sign:390,color:0x173c77},
  w58670010:{sign:391,color:0x482824},
  w678129398:{sign:392,color:0x464547},
  n4429346206:{sign:393,color:0x222f45},
  w151357830:{sign:394,color:0x183a61},
  w712340890:{sign:395,color:0x735038},
  w704868333:{sign:396,color:0x614332},
  n13870914575:{sign:397,color:0x105653},
  // The current headquarters are separately drawn visitor sites.
  n8491501817:{name:'Dashen Bank · Kirkos',am:'ዳሽን ባንክ'},
  n6435305085:{name:'Wegagen Bank · La Gare',am:'ወጋገን ባንክ'},
}
