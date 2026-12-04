/* FRACTURE | authored route atlas. Y increases up; x is the left edge of
   solids, their y is the top, while entity x is center and entity y is feet.
   State masks: 1 Verdant, 2 Hollow, 3 shared. Layout helpers are not runtime generation. */
const FRACTURE_V=1, FRACTURE_H=2, FRACTURE_B=3;
const FRACTURE_F=(x,w,mask=3,y=0)=>({x,y,w,h:2.0,mask});
const FRACTURE_P=(id,x,y,w,mask=3,extra={})=>({id,x,y,w,h:.46,mask,one:true,...extra});
const FRACTURE_N=(x,y,type,key,title,text,mask=3,extra={})=>({x,y,mask,type,key,title,text,...extra});
const FRACTURE_G=(x,ability,other={})=>({x,y:7.2,w:.75,h:10,mask:3,ability,...other});
const FRACTURE_E=(x,y,mask,type)=>({x,y,mask,type});
const FRACTURE_HZ=(x,w,mask=3,y=-1.7)=>({x,y,w,h:1,mask});
const FRAC_OUT=(side,to,at,cond={})=>({side,to,at,...cond});

const ROOMS=[
 {
  id:0,theme:0,chapter:'Observatory',name:'Verdant Observatory',w:41,start:[2.8,0],
  plats:[
   FRACTURE_F(0,12),FRACTURE_F(12,8,1),FRACTURE_F(16.8,10.2,2),FRACTURE_F(25.7,1.50),FRACTURE_F(35.1,5.9),
   FRACTURE_P('fern-loft',4.4,1.38,4.5,1),FRACTURE_P('lens-flare',10,2.47,4.5,2),
   FRACTURE_P('bracket-step',22.3,1.28,3.5,2),FRACTURE_P('bracket-a',26.1,2.57,3.4),
   FRACTURE_P('lensway-verdant',30.12,2.23,2.96,1),FRACTURE_P('lensway-return',34.72,1.14,3.68),
   FRACTURE_P('bracket-b',29.94,3.86,3.7,2),FRACTURE_P('archive-loft',34.0,5.14,5.4,2),
  ],
  nodes:[
   FRACTURE_N(3.8,0,'checkpoint','cp0','Terraced iris','A return point. The telescope is still measuring a second sky.'),
   FRACTURE_N(9.7,0,'lore','phase-lesson','Broken light table','A single footprint, two shadows. Shift while standing on shared stone. Amber masonry exists only in the Hollow.'),
   FRACTURE_N(19.2,0,'lore','split-lesson','The far rail','The two rails overlap here. Cross the seam by shifting to the other timeline.'),
   FRACTURE_N(27.40,2.57,'checkpoint','cp0-beam','Meridian span','A safe place to retry the lensway. The next footbridge exists in the Verdant.'),
   FRACTURE_N(24.2,1.28,'lore','lensway-lesson','The broken meridian','Climb the amber bracket. Shift while standing on the next shared beam to see the green lensway.',2),
   FRACTURE_N(35.65,5.14,'secret','signal-petal','I / Signal petal','The roots turned toward something that had never been a sun.',2),
   FRACTURE_N(36.7,0,'portal',3,'Sealed return sluice','A maintenance conduit into the submerged valveworks.',3,{link:'sluice',at:[4.4,0]}),
  ],
  gates:[], exits:[FRAC_OUT('right',1,[2.7,0])], enemies:[],
  hazards:[FRACTURE_HZ(12,14.4),FRACTURE_HZ(27.2,7.9)],
 },
 {
  id:1,theme:1,chapter:'Canopy',name:'Root Gallery',w:44,start:[2.7,0],
  plats:[
   FRACTURE_F(0,10.15),FRACTURE_F(21.2,22.8),
   FRACTURE_P('takeoff',8.15,.95,2.0),
   FRACTURE_P('catch-hollow',12.15,1.4,2.2,2),FRACTURE_P('catch-verdant',16.28,2.35,2.15,1),FRACTURE_P('landing-hollow',20.03,1.50,3.7,2),
   FRACTURE_P('root arch step',24.6,1.25,3.6,1),FRACTURE_P('root arch',26.35,2.43,3.2,1),FRACTURE_P('root twin',29.9,3.71,4.5,1),
   FRACTURE_P('root-ring',36.5,1.36,3.25,2),
  ],
  nodes:[
   FRACTURE_N(3.2,0,'checkpoint','cp1','The root cradle','Reach the amber ledge, then jump again and shift back to land on the green shelf.'),
   FRACTURE_N(7.7,0,'lore','air-lesson','An unfinished crossing','Jump toward each spectral ledge and shift before landing. Both rails are absent between platforms.'),
   FRACTURE_N(24.05,0,'checkpoint','cp1-east','Farroot shrine','Rest here after crossing between the shelves.'),
   FRACTURE_N(24.7,0,'ability','echo','Echo Sight','Reveal the absent timeline and trace its hidden seams.'),
   FRACTURE_N(31.4,3.71,'secret','root-imprint','II / Root imprint','Two separate bodies remember one shared heartbeat.',1),
  ],
  gates:[FRACTURE_G(39.1,'echo')],exits:[FRAC_OUT('left',0,[39,0]),FRAC_OUT('right',2,[2.7,0],{ability:'echo'})],
  enemies:[FRACTURE_E(32.9,0,1,'keeper'),FRACTURE_E(36.0,0,2,'wraith')],
  hazards:[FRACTURE_HZ(10.15,11.05)],
 },
 {
  id:2,theme:2,chapter:'Aqueduct',name:'Glass Aqueduct',w:49,start:[2.7,0],
  plats:[
   FRACTURE_F(0,13),FRACTURE_F(13,7.15,1),FRACTURE_F(22.6,9.15,2,.65),FRACTURE_F(31.05,17.95),
   FRACTURE_P('spilled-glass',17.35,1.7,2.2,1),FRACTURE_P('mirror-sill',23.2,2.8,2.9,2),
   FRACTURE_P('dry-step',32.0,1.24,2.5),FRACTURE_P('dry-pier',33.7,2.54,4.4),FRACTURE_P('roof-1',38.8,3.82,3.7,2),FRACTURE_P('roof-2',43.3,5.04,4.4,1),
  ],
  nodes:[
   FRACTURE_N(3.2,0,'checkpoint','cp2','Canal mooring','Mirror water does not hold you. The green footing has an amber twin across the spill.'),
   FRACTURE_N(11.4,0,'lore','echo-lesson','The flooded survey','Use Echo to sight the unoccupied rail; shift over the spillway before your feet reach it.'),
   FRACTURE_N(34.75,0,'portal',7,'Drowned survey dock','A warm draft links this dock to the upper spire.',3,{link:'spireRoute',at:[16,0]}),
   FRACTURE_N(43.85,0,'portal',10,'Intake service hatch','An optional descent into the glass reservoir.',3,{ability:'echo',at:[2.8,0]}),
   FRACTURE_N(45.2,5.04,'secret','reed-glyph','III / Reed glyph','The canal keepers marked each flood twice, once here and once elsewhere.',1),
  ],
  gates:[],exits:[FRAC_OUT('left',1,[42,0]),FRAC_OUT('right',3,[2.8,0])],
  enemies:[FRACTURE_E(28.15,.65,2,'wraith'),FRACTURE_E(39.4,0,1,'keeper')],
  hazards:[FRACTURE_HZ(13,18.8)],
 },
 {
  id:3,theme:2,chapter:'Aqueduct',name:'Sluice Valveworks',w:52,start:[2.8,0],
  plats:[
   FRACTURE_F(0,10.35),FRACTURE_F(10.35,5.7,2),FRACTURE_F(15.4,36.6),
   FRACTURE_P('drain-awning',9.6,1.18,3.6,1),FRACTURE_P('valve-step',13.36,2.42,3.85,2),FRACTURE_P('valve-platform',17.15,3.66,4.2,2),
   FRACTURE_P('piston bridge',29.5,1.05,4.3,3,{move:{axis:'y',a:4.5,s:1.5,link:'sluice'}}),
   FRACTURE_P('pump-awning',34.2,4.4,6.0,2),FRACTURE_P('spill-rafter',40.7,5.68,4.65,1),
  ],
  nodes:[
   FRACTURE_N(2.7,0,'checkpoint','cp3','Drain witness','Climb the amber valve platforms. Releasing the sluice powers the long-distance tram.'),
   FRACTURE_N(4.4,0,'portal',0,'Observatory bypass','Return to the observatory through the drained conduit.',3,{link:'sluice',at:[36.7,0]}),
   FRACTURE_N(12.18,0,'lore','drain-log','Waterline record','Only the Hollow valve still clears the pressure jam. The handle sits above the second amber stair.',2),
   FRACTURE_N(19,3.66,'switch','sluice','Open the sluice','Pressure drops. The gate, pump lift, and transit feed share this one linkage.',2),
   FRACTURE_N(43,5.68,'secret','pressure-seal','IV / Pressure seal','The missing valve was never broken on this side.',1),
  ],
  gates:[FRACTURE_G(26.9,undefined,{link:'sluice'})],
  exits:[FRAC_OUT('left',2,[47,0]),FRAC_OUT('right',4,[2.7,0],{link:'sluice'})],
  enemies:[FRACTURE_E(22.6,0,2,'keeper'),FRACTURE_E(37.2,0,1,'keeper'),FRACTURE_E(46.2,0,2,'wraith')],
  hazards:[FRACTURE_HZ(10.35,5.1)],
 },
 {
  id:4,theme:2,chapter:'Aqueduct',name:'Lattice Foundry',w:50,start:[2.7,0],
  plats:[
   FRACTURE_F(0,19.35),FRACTURE_F(26.0,24),
   FRACTURE_P('molten lip',16.45,1.12,2.9),
   FRACTURE_P('falling scale',20.6,-.9,1.05,2),FRACTURE_P('landing press',25.15,1.12,4.25,3),
   FRACTURE_P('ingot rack',29.85,2.42,5.3,1),FRACTURE_P('caster',36.9,3.70,4.1,2),FRACTURE_P('chimney bracket',41.7,4.96,6.0,2),
  ],
  nodes:[
   FRACTURE_N(3.65,0,'checkpoint','cp4','Tempering pool','The foundry crossing is wider than a jump. The air-dash module is up ahead.'),
   FRACTURE_N(10.1,0,'ability','dash','Air Dash','Jump at a gap, then dash to hold a sharp straight line through the air.'),
   FRACTURE_N(18.20,1.12,'checkpoint','cp4-lip','Furnace lip','Jump from the edge, then dash near the apex.'),
   FRACTURE_N(17.05,0,'lore','dash-log','Travel beyond the lip','The near ledge gets your feet above the furnace. Jump out and dash late so you do not waste horizontal reach.'),
   FRACTURE_N(44.7,4.96,'secret','annealed-lattice','V / Annealed lattice','The spacing between these bars measured fractures, not temperature.',2),
  ],
  gates:[FRACTURE_G(13.6,'dash'),FRACTURE_G(15.5,undefined,{w:.4,membrane:true})],
  exits:[FRAC_OUT('left',3,[50,0]),FRAC_OUT('right',5,[2.7,0],{ability:'dash'})],
  enemies:[FRACTURE_E(32.8,0,1,'keeper'),FRACTURE_E(40.8,0,2,'wraith')],
  hazards:[FRACTURE_HZ(18.95,7.05,3,-1.12)],
 },
 {
  id:5,theme:3,chapter:'City',name:'Ash Crucible',w:55,start:[2.7,0],
  plats:[
   FRACTURE_F(0,55),
   FRACTURE_P('warding balcony',8.3,1.43,4.85,1),FRACTURE_P('vent-dry',15.25,1.43,4.2,2),
   FRACTURE_P('ash-left',21.6,1.45,4.85,1),FRACTURE_P('ash-right',33.3,1.45,4.75,2),
   FRACTURE_P('smoke rest',44.7,1.25,5.0),
  ],
  nodes:[
   FRACTURE_N(4,0,'checkpoint','cp5','Crucible threshold','The sentinel guards both layers. In the Hollow, strike as it winds up or right after it swings.'),
   FRACTURE_N(12,0,'lore','ash-memory','Cinder inscription','The furnace kept records of every traveler the boundary took. Not every keeper agreed to remember.'),
  ],
  gates:[FRACTURE_G(46.5,undefined,{boss:'sentinel'})],
  exits:[FRAC_OUT('left',4,[48,0]),FRAC_OUT('right',6,[2.7,0],{boss:'sentinel'})],
  enemies:[FRACTURE_E(29.1,0,3,'sentinel')],hazards:[],
 },
 {
  id:6,theme:3,chapter:'City',name:'Hollow Transit',w:55,start:[2.7,0],
  plats:[
   FRACTURE_F(0,18,3),FRACTURE_F(26.45,5.25,1),FRACTURE_F(31.1,23.9,3),
   FRACTURE_P('relay stair',10.3,1.37,5.8,1),
   FRACTURE_P('anchor-tram',17.2,.25,4.25,2,{anchor:true,move:{axis:'x',a:5.25,s:1.18,link:'sluice'}}),
   FRACTURE_P('phantom platform',23.8,1.48,4.7,1),
   FRACTURE_P('transit bay',30.4,1.25,5.1),FRACTURE_P('colored terminals',37.25,2.49,4.7,2),
   FRACTURE_P('running plate',43.1,3.77,4.85,2),FRACTURE_P('attic berth',48.7,5.05,4.3,1),
  ],
  nodes:[
   FRACTURE_N(3.7,0,'checkpoint','cp6','Tram mooring','The active pressure feed moves the Hollow tram. Match speed; its origin is the west shore.'),
   FRACTURE_N(8.8,0,'ability','anchor','Temporal Anchor','Press R near the marked tram to pin its current position and hold it in both timelines.'),
   FRACTURE_N(16.5,0,'lore','tram-log','Scheduled crossing','Board while Hollow. Pin the tram toward the east shore; then shift to the green platform without losing your footing.'),
   FRACTURE_N(33.1,0,'checkpoint','cp6-east','East transit shrine','A place to rest after the tram crossing.'),
   FRACTURE_N(50.2,5.05,'secret','transit-token','VI / Transit token','Stamped with the date the second rail stopped moving.',1),
  ],
  gates:[FRACTURE_G(13,'anchor'),FRACTURE_G(34,undefined,{link:'sluice'})],
  exits:[FRAC_OUT('left',5,[53.2,0]),FRAC_OUT('right',7,[2.7,0],{ability:'anchor',link:'sluice'})],
  enemies:[FRACTURE_E(38,0,2,'wraith')],hazards:[FRACTURE_HZ(18,8.45)],
 },
 {
  id:7,theme:3,chapter:'City',name:'Split Spire',w:53,start:[2.7,0],
  plats:[
   FRACTURE_F(0,20.5),FRACTURE_F(29.5,23.5),
   FRACTURE_P('spire low-out',18.15,1.25,3.6,3),FRACTURE_P('spire amber',23.8,2.65,2.65,2),
   FRACTURE_P('spire fern',28.25,3.3,3.6,1),FRACTURE_P('spire loft',33.6,4.55,4.05,2),FRACTURE_P('return stair lower',31.4,1.04,3.55),FRACTURE_P('return stair upper',30.65,2.12,2.95),
   FRACTURE_P('sun balcony',40.2,1.45,4.9,1),FRACTURE_P('bell beam',45.2,2.72,5.3,2),
  ],
  nodes:[
   FRACTURE_N(3.8,0,'checkpoint','cp7','Lift house','Three shadow heights. Look for the platform below the opposite bell.'),
   FRACTURE_N(13.25,0,'switch','spireRoute','Open the survey dock','This cable bypass reconnects the Aqueduct on both layers.'),
   FRACTURE_N(16.0,0,'portal',2,'Aqueduct cable return','Ride down to the survey dock.',3,{link:'spireRoute',at:[34.75,0]}),
   FRACTURE_N(48.65,0,'portal',11,'Windglass belfry','A bell train dead-ended above the skyline. Find what the spire’s keepers left behind.',3,{ability:'anchor',at:[2.8,0]}),
   FRACTURE_N(34.95,4.55,'lore','spire-log','A city marked twice','The summit was deliberately split. The old surveyors wanted a world where every loss had somewhere to go.',2),
  ],
  gates:[],exits:[FRAC_OUT('left',6,[53.0,0]),FRAC_OUT('right',8,[2.7,0])],
  enemies:[FRACTURE_E(39.6,0,2,'wraith'),FRACTURE_E(46.3,0,1,'keeper')],hazards:[FRACTURE_HZ(20.5,9)],
 },
 {
  id:8,theme:4,chapter:'Core',name:'Threshold Library',w:58,start:[2.7,0],
  plats:[
   FRACTURE_F(0,23.7),FRACTURE_F(35.9,22.1),
   FRACTURE_P('paper loft',9.9,1.42,6.1,1),FRACTURE_P('glass indexes',18.5,1.2,4.65,2),
   FRACTURE_P('converge-1',24.5,1.0,2.1,0,{converge:true}),
   FRACTURE_P('converge-2',28.3,2.19,2.23,0,{converge:true}),
   FRACTURE_P('converge-3',32,2.76,2.81,0,{converge:true}),
   FRACTURE_P('converge-return-high',34.4,1.85,2.80,0,{converge:true}),FRACTURE_P('converge-return-low',35.40,.91,2.45,0,{converge:true}),
   FRACTURE_P('librarian shelf',40.25,1.33,5.2,3),FRACTURE_P('closed stacks',46.5,2.61,4.4,2),
   FRACTURE_P('final ledger',52.5,4.98,4.25,1),FRACTURE_P('ledger-step',51.2,3.77,2.9,2),
  ],
  nodes:[
   FRACTURE_N(3.75,0,'checkpoint','cp8','Index plinth','The two sets of shelves are real when they are read together.'),
   FRACTURE_N(12.5,0,'ability','converge','Convergence','Press C to stabilize marked surfaces for seven seconds. The fracture can then be walked at its seam.'),
   FRACTURE_N(20.8,0,'lore','converge-log','An absent bridge','The drifting shelves cannot bear weight alone. Converge them before crossing, and follow the rising shelf line.'),
   FRACTURE_N(54.6,4.98,'secret','last-catalogue','VII / Last catalogue','In the final entry, neither world is listed as original.',1),
  ],
  gates:[FRACTURE_G(17.4,'converge')],
  exits:[FRAC_OUT('left',7,[51,0]),FRAC_OUT('right',9,[2.7,0],{ability:'converge'})],
  enemies:[FRACTURE_E(43.2,0,2,'wraith')],hazards:[FRACTURE_HZ(23.7,12.2)],
 },
 {
  id:9,theme:4,chapter:'Core',name:'Fracture Core',w:57,start:[2.7,0],finishY:3.65,
  plats:[
   FRACTURE_F(0,57),
   FRACTURE_P('core left canopy',14.8,1.34,5.9,1),FRACTURE_P('core right canopy',37,1.34,5.5,2),
   FRACTURE_P('core union perch',26.4,1.38,4.4,0,{converge:true}),
   FRACTURE_P('finial left',43.6,1.24,3.15,1),FRACTURE_P('finial right',47.15,2.45,3.5,2),
   FRACTURE_P('meridian release',51.04,3.65,5.95)
  ],
  nodes:[
   FRACTURE_N(4,0,'checkpoint','cp9','The last witness','Wait for a swing, then strike its recovery in the Hollow. When it sheds its shell, use Convergence to hold its defenses open.'),
   FRACTURE_N(10.05,0,'lore','fray-log','The blueprint is signed','The Architect expected to choose between two worlds. Neither was ready to be discarded.'),
   FRACTURE_N(41.9,0,'lore','release-instructions','The meridian dial','After the Architect steps aside, climb the green finial, phase to the amber step and reach the dial above.'),
   FRACTURE_N(52.9,3.65,'finish','restore','Restore the observatory','Both skies are home. Return the first lens to its cradle.',3,{boss:'architect'}),
  ],
  gates:[FRACTURE_G(47.6,undefined,{boss:'architect'})],
  exits:[FRAC_OUT('left',8,[56,0])],
  enemies:[FRACTURE_E(28.6,0,3,'architect')],
  hazards:[],
 },
 {
  id:10,theme:2,chapter:'Aqueduct',name:'Glass Reservoir',w:43,start:[2.8,0],
  plats:[
   FRACTURE_F(0,43),
   FRACTURE_P('wet gantry west',7.4,1.15,3.5,1),
   FRACTURE_P('pressure manifold',11.08,2.40,5.2,2),
   FRACTURE_P('drain cage lift',21.45,.52,3.25,3,{move:{axis:'y',a:5.25,s:1.02,link:'reservoirValve'}}),
   FRACTURE_P('anaerobic glass',27.05,3.06,4.1,2),
   FRACTURE_P('seed bank roof',26.80,5.36,12.05,1),
   FRACTURE_P('discharge baffle',30.45,1.2,4.62,3),FRACTURE_P('clearwater sill',38,1.35,3.7,1),
  ],
  nodes:[
   FRACTURE_N(3.9,0,'checkpoint','cp10','Reservoir mooring','Optional survey: drain the chamber in Hollow, then rise toward the green archive.'),
   FRACTURE_N(5.9,0,'portal',2,'Aqueduct intake return','Leave the reservoir without draining it.',3,{at:[43.85,0]}),
   FRACTURE_N(8.6,0,'lore','reservoir-instructions','Irrigation plan','Climb the green intake. Shift just as your boots leave it to catch the Hollow manifold. Its counterweight still opens this gate.'),
   FRACTURE_N(13.72,2.4,'switch','reservoirValve','Bleed the reservoir','The weight descends. The bulkhead and the vertical cage share the returning water pressure.',2),
   FRACTURE_N(20.5,0,'lore','reservoir-lift','Seed vault height','Board the cage while it is low. Ride above the water mark. At the top, the seed bank has no Hollow twin.'),
   FRACTURE_N(31.15,5.36,'secret','last-seed-bank','VIII / Last seed bank','They hid cuttings in the archive, not gold. Even the folded city was expected to grow again.',1),
   FRACTURE_N(36.6,5.36,'portal',2,'Intake overlook return','The high walkway rejoins the Aqueduct.',1,{link:'reservoirValve',at:[43.85,0]}),
  ],
  gates:[FRACTURE_G(18.15,undefined,{link:'reservoirValve'})],
  exits:[],enemies:[FRACTURE_E(39.2,0,2,'wraith')],
  hazards:[{...FRACTURE_HZ(25.1,4.2,2,.28),unless:'reservoirValve'}],
 },
 {
  id:11,theme:3,chapter:'City',name:'Windglass Belfry',w:45,start:[2.8,0],
  plats:[
   FRACTURE_F(0,12.65),FRACTURE_P('bell lift',11.77,.47,4.24,2,{anchor:true,move:{axis:'y',a:3.46,s:1.37}}),
   FRACTURE_P('windglass reach',22.75,2.61,10.75,1),
   FRACTURE_P('catch ledge lower',23.6,.40,2.55,1),
   FRACTURE_P('catch ledge upper',23.95,1.54,2.85,1),
   FRACTURE_P('belfry ring gallery',34.60,3.86,8.70,1),
  ],
  nodes:[
   FRACTURE_N(3.8,0,'checkpoint','cp11','Bell keepers’ stair','Optional survey: ride the Hollow cage, pin it high, then shift and dash across.'),
   FRACTURE_N(6.1,0,'portal',7,'Spire arcade return','Back to the spire without ringing its last bell.',3,{at:[48.65,0]}),
   FRACTURE_N(9.8,0,'lore','belfry-instructions','The silent bell','Board the Hollow cage. Wait for its crest, anchor it, and shift on its deck. Jump and dash toward the green balcony.'),
   FRACTURE_N(25.35,2.61,'checkpoint','cp11-east','Resonant balcony','The last membrane guards a surviving record. Dash right through it.'),
   FRACTURE_N(29.05,2.61,'lore','belfry-membrane','The broken bell skin','The dividing membrane is part of the bell itself. Dash through it; a phase change alone will not help.'),
   FRACTURE_N(37.0,3.86,'secret','bell-tongue','IX / Bell tongue','When the phase bells answered each other, the keepers could count time without choosing a sky.',1),
   FRACTURE_N(40.55,3.86,'portal',7,'Bell arcade return','Take the upper bell path back to Split Spire.',1,{at:[48.65,0]}),
  ],
  gates:[FRACTURE_G(30.85,undefined,{w:.44,membrane:true})],
  exits:[],enemies:[],
  hazards:[FRACTURE_HZ(12.65,31.0,3,-1.55)],
 },
];
