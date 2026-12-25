# MIRAGE · Phase 1 field notes

These notes cover the free-flight phase. For the current game, including walking and character inspection, see the [launch guide](../README.md) and [controls](CONTROLS.md).

## Development queue

- [x] Finish the measured woodland distribution, remove visible shadow boundaries during climbs, improve planted ground and footpaths, and verify homes and market routes after regenerating the world.
- [x] Trace reservoirs against the survey and optical imagery. Align flat water with the terrain, add shore and reflection detail, and make the sites searchable.
- [ ] Improve nearby neighbourhoods with individually placed street furniture and walls, road-edge details, signs, greenery and differences between areas.
- [ ] Extend the geographic landmark collection, survey additional civic, religious and commercial sites and make the future skyline more varied.
- [ ] Improve everyday activity, human scale and transport at the street and station level.
- [ ] Review glazing, light, weather and altitude transitions on the target GPU.
- [ ] Refine navigation, map discovery, drone control and performance feedback. Profile real flights between districts.
- [x] Stop high-speed flight through building walls and roofs. Test sliding, narrow approaches, streamed geometry, jumps and saved views.
- [x] Give residential buildings a shared furnished layout that adapts to the surveyed outline. Align functional doorways with the exterior.
- [x] Implement shared stairs and working lifts. Keep the drone in the world while travelling between floors.
- [ ] Design distinct publicly visitable interiors for major landmarks. Track what is informed by public photography, what is inferred and what belongs to 2057.
- [ ] Inspect the routes at multiple times of day and quality levels. Recheck automated tests and the game served from the extracted web ZIP.

## Public interiors in the current build

- Abrehot Library has four reading floors around the garden.
- Commercial Bank of Ethiopia has four street approaches, a reception hall, working floors, an executive level, a café on 47 and an observation deck on 48. A second pair of buildings houses the galleria and the conference centre. Cross their covered bridge on level 1.
- Dashen, Nib, Zemen, Wegagen, Awash and Sengatera North have banking halls, circulation cores and upper floors. All 17 speculative 2057 towers have public entrances. The two Weavers towers also connect at levels 26 and 46.
- The directory matches 892 sites to navigable parcels. It includes 500 bank locations, 214 hotel addresses, 16 malls and 162 offices. Tenant labels, reconstructed lobbies and circulation are game content. The underlying maps do not establish floor plans or a forecast for 2057.
- Apartment and hotel wings use floor-specific suites and room numbers. Use the map to find a lobby or a particular illustrated room. The pilot can always take manual control.
- National Museum of Ethiopia has a lower fossil gallery, a history floor, an art gallery and an upper craft display. The two upper galleries share one atrium.
- Ethiopian National Theatre has a foyer, stalls, side galleries, an upper balcony and a stage. The house seats use shared geometry, with their own collision and audience layout.
- La Gare has a waiting room, a coffee counter, an upper reading gallery, an iron platform canopy and a passenger carriage with two open doors.
- Bole Terminal 2 has an arrivals hall, four working reclaim belts, a check-in hall, gate seating and an apron view. The three-dimensional model currently opens the main building. Its side wings and bridges are exterior models.
- Africa Hall has a visitor rotunda and exhibition, screening room and café. Above are a 458-seat plenary chamber, raised dais, galleries and a west-facing stained glass triptych. Visitors follow separate ground and upper floor routes.
- UNECA Secretariat has a marble foyer, registry and office exhibits, reading room, conference suites and work areas in two splayed wings. A covered stair connects the first upper level to Africa Hall.
- National Palace has three accessible levels, a red-carpeted return stair, a second stair and a lift. Both porticoes and the lower museum entrance open. The ceremonial rooms, library, map room and apartments use the restored building as a visual reference.
- Ethiopian Science Museum has a two-storey gallery around the garden, an open rotunda for the planets, the landscaped solar roof and a sequence of exhibits about flight, computing, agriculture, hydropower and climate.
- Dome Theatre has 214 seats, a central stepped aisle, a lift and a 132-second planetarium show viewed from inside the hemisphere.
- At the African Union the foyer links the 2,505-seat Nelson Mandela Hall to the 20-storey Commission Tower and three floors of press and meeting rooms. The older offices are a five-floor public archive in the fictional 2057 setting.
- Addis Ababa City Hall has a double-height foyer, public service desks, offices and a council chamber. Two five-level wings contain a municipal library, a café and a speculative city design studio. The rear theatre has an 850-seat auditorium with a balcony and a separate street entrance. There are four working stair and lift cores.
- Adwa Victory Memorial has a domed drum hall with a pair of curved staircases, a public gallery and an adjacent conference auditorium with 2,214 seats. The buildings have separate lifts. The arrangement of the exhibits and visitor paths is an artistic reconstruction.
- Arada Building has four street entrances, booksellers and a coffee counter, a photographic gallery, 12 office floors and a reading lounge. A single stair and lift align across the changing footprint.
- St George Cathedral has three entrances, a continuous public circuit, an enclosed sanctuary, hand-built chandeliers and daylight projected from arched stained glass. The windows, paintings, fabrics and objects are interpretations based on photographic reference.

## Validation

A surveyed outline does not establish room plans, occupancy, floor counts or façade finishes. Treat interiors as artistic reconstructions, and identify the basis for individual landmarks. Check exterior and interior access together. Keep the always-resident data small and allocate detailed rooms only near the drone.
