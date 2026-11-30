# Anfield

Liverpool Football Club's ground, filling the tile, with what stands right round it. The research is in `docs/districts/research/anfield-the-stadium.md`, `anfield-the-people.md`, `anfield-the-league.md` and `anfield-the-kop-and-the-crest.md`, researched on 30 November 2026. The plan is `plan.ts`.

## The collector's decisions

On 29 and 30 November 2026 the collector asked for the tile ("this one needs to be perfect") and answered eight questions:

- **Anfield front and centre.** "I want ANFIELD in all its glory, the most detailed model possible", the stadium filling "the whole or the majority of the tile", with "some of the stadium adjacent things".
- **Matchdays in turn against every Premier League club.** Extra stories and mechanics for the tight rivalries, City and United above all, and for Everton. Home and away kits mixed up now and then. He then asked for the matches to come round often enough that someone watching casually sees a couple of them play out.
- **People.** Today's players by name and number, and the club's legends round the tile, the great ones (he named Salah, Suárez, Gerrard and Torres) each with a moment of his own.
- **Every Premier League club**, with more iconography for the rivals.
- **The club's own marks.** "I want logos for Liverpool, the liverbird etc", recreated as faithfully as we can, "as true to spec as possible". The house rule was changed for this: [ADR 0013](../../../../docs/adr/0013-a-tile-may-carry-real-marks-and-portray-real-people.md).
- **The Kop's banners**: real ones, found and pulled down from image searches.
- **The screen's own picture**: left to the builder.
- **"Surprise me, go above and beyond"**, with creative freedom.
- **Diogo Jota is honoured quietly**, at his memorial and on his mural, never as a figure, and never in a story: "Yes, with care".

On the map that followed, he accepted the builder's picks:

- **The ground is turned 40 degrees**, so that the Kop and the Sir Kenny Dalglish Stand, the two lowest, face the side the view opens from. The view looks over the Kop's back into the bowl, with the Main Stand behind; the Kop's own face is a turn of the view away, and its goalmouth is behind its roof from the opening view.
- **The ground at its own true proportions**, about 1:143 in plan and in height, so that it fills the tile and its crowd fits its rows. Its people are 1.2 units tall; the city's are 2.3 elsewhere. A hero at 1:64 parked outside looks a size up.
- **The roads true to life.** Anfield Road behind its stand stays closed to cars. The traffic drives a U round the ground, and Walton Breck Road closes on matchdays and fills with fans.
- **Kits as worn**, with the maker's and the sponsor's marks.
- **The Anfield Road Stand hides about 4 units** of whichever tile is dealt behind it on the board.
- **Murals** of the club's people on the terraces' gable ends, after the real ones near the ground.

## Liberties

- The ground is turned, as above. North on the board is not north in life.
- Alroy Road is brought in to run along the board's west edge, beside a narrowed 97 Avenue, so that the traffic has a way down the west side.
- Walton Breck Road is drawn straight and parallel to the Kop. In life it runs at about 20 degrees to the Kop's back wall.
- The terraces across Walton Breck Road and along Skerries Road are brought in to the board's edge.
- The Paisley Gateway's leaves, the players' yard gate and a gap in the bollards at Anfield Road's east end stand open, as on a matchday, so that the crowd and the team coach can pass.
- Forever Bound faces north, across Anfield Road to the park. In life its face looks across the walking route; facing the stand here, the Anfield Road Stand's roof would hide it from every view.
- The Hillsborough Memorial stands against the Main Stand's podium on 97 Avenue, near the middle of the stand, as in the 2022 photograph; the deep recess of 2019 is not drawn.
- The scoreboard's block stands across the mouth of the passage between the Sir Kenny Dalglish Stand and the Kop, out over the corner of the pitch's surround. In life it stands further back, behind the corner's lower seats; on the tile the Kop's seats run on there behind the Dalglish Stand's end, and the two roofs would hide it from almost every view.

## Care

- The Hillsborough Memorial, Forever 20 and Forever Bound are drawn with care, as they are, and nothing plays at them.
- No song's or chant's words are written anywhere on the tile: a song is named by its title, and no more.
- Nothing political is shown, on a banner or anywhere else.
- Players appear as the public knows them on the pitch: no injuries, controversies or private lives.

## For the engine

- **A mark fixed on a wall with nothing round it.** The engine's signs are opaque boards drawn in their own colour, so a crest on brick shows as a panel. `decal` in `marks.ts` draws a canvas with a transparent ground on a quad of its own (a mesh per mark, in `k.group`).
- **Stops on a route** (added to the engine for this tile, 30 November 2026). A route may have `stops`, places where its vehicles wait while the place is shut; a vehicle too near to stop when one shuts goes on through, as on amber. Anfield's are in `cordon.ts`: the police lines that close Walton Breck Road, and its three zebra crossings.
- **Lamps kept off a place.** `lampsAlong` takes a test of places to leave out, which Anfield uses to keep lamps off the ends of its crossings.

## The work so far

- 30 November 2026: the blockout. The ground, the U of streets with one route there and back and a loop to turn in at each north end, the paving, and a box with a name over it for every stand and building. On every load of the development server the checks say that no road crosses another or runs through anything built, that nothing stands in a street, and that the opening view sees everything it is to see but the Kop's own goal, behind the Kop's roof.
- 30 November 2026, the night after: the stands, the pitch and the club's marks; the memorials; the director of the matchdays (`show.ts`) with the scoreboard, the LED boards round the pitch (`boards.ts`) and the groundstaff (`groundstaff.ts`: sprinklers before kick-off and at half-time, mowers on a quiet day); the police lines and crossings of Walton Breck Road (`cordon.ts`); black cabs among the traffic. Helpers built the terraces with their murals (`terraces.ts`), with Forever 20 on the Skerries Road gable added after, and the rest of the tile's parts in their own files: the Kop's forecourt and The Albert (`walton.ts`), 97 Avenue and Anfield Road (`avenue.ts`), the crowd (`crowd.ts`), the matches and the kits (`match.ts`, `kits.ts`), the street life (`life.ts`) and the Kop's banners (`banners.ts`).
- The same night, the rest: the light show from the roofs at a night match's walk-out (`lightshow.ts`), stewards, photographers and ball kids round the pitch (`pitchside.ts`), grow lights over the pitch on a quiet night, buses among the traffic, the scoreboard naming the two derbies, and the club's crests on the forecourt's placeholders and the Shankly Gates' badge. The Albert stands as the photographs show it, its front on Walton Breck Road and its screen gable facing the forecourt.
- The matchday, as the director runs it: the crowd comes (28 s), the teams walk out and play two halves of 36 s with 9 s at half-time, the crowd goes (30 s), and a quiet spell (45 s). Walton Breck Road closes 20 s before the crowd comes and opens at kick-off; it closes again with twenty minutes to go and opens as the last of the crowd leaves.
- A whole matchday takes about four and a half minutes, and the first walk-out comes about fifteen seconds after the page opens. The first day's road stays open until the last twenty minutes, since the cars already on it when the page opens would hold it shut past kick-off.
- Cost, measured on 30 November 2026: the tile's own updates take about 0.4 to 0.6 ms a frame on a matchday; the crowd is 84,154 triangles in one draw and the street life at most 80,000; the banners' textures take about 20 MB; the tile's code is 140 KB compressed. On the full board of nine the page's updates take about 2.8 ms a frame. No surfaces flicker.

## Open for the collector

- The Kop's banners, flags, giant flag and mosaics face the pitch, so from the opening view the Kop's own roof hides them; they show from the north side and from the pitch.
- Banners held up on poles in the Kop's front rows hide a few fans for a moment, as in the photographs; deleting the `held` list in `banners.ts` takes them away.
- The Shankly Gates stay shut.

## The fidelity pass (1 December 2026)

The collector liked the crowds and the density, and asked for a truer ground: stands that do not float, brick with texture, an exterior with more detail, girders as they are, and sides that come down over the ends of the stands. What changed:

- **Brick and cladding.** Walls are dressed by colour (`dress` in `index.ts`, through `GeoBuilder.dress` in the engine): every red-brown wall on the tile is drawn as brick, with courses, mortar and the odd darker brick close up and a mottle from afar, and the stands' two claddings as ribbed sheeting.
- **A file to each stand** (`stand-kop.ts`, `stand-main.ts`, `stand-dalglish.ts`, `stand-anfield-road.ts`) over a kit they share (`standkit.ts`), each rebuilt by a helper from the photographs in `references/anfield/stadium/`, among them the two the collector sent (45 and 46). The seats did not change. Each stand lists the crest and lettering on its walls (`MARKS`) and the signs it hangs (`SIGNS`).
- **The Main Stand**: a translucent strip up to the line of the arched truss, a nearly level white roof behind it that folds down in facets at the back and both ends, lattice towers at the ends, and on 97 Avenue glass behind brick piers, the red glazed band and the podium with its stairs.
- **The Kop**: a nearly level roof with rooflights under its own steel, a truss a third of the way back with frames across the roof and lattice legs at the ends; closed ends; on Walton Breck Road the rake overhanging on struts over brick piers, turnstile fronts and five banners.
- **The Sir Kenny Dalglish Stand**: a lattice girder lying along the roof with a frame at every post; a back of ribbon windows, brick stair towers, turnstiles G to K and a brick middle block with two banners.
- **The Anfield Road Stand**: a white roof that folds down to the eaves at the back and the ends, with no steel above it; the upper tier's underside leaning out on raking struts over a brick and glass base with turnstiles; closed ends, and the corner tower rising through the fold.
- After the first pictures, two corrections to the Anfield Road Stand: its north-east brick corner sweeps round in a curve with the silver crest on it, as the photograph of the finished stand shows, and its west end has a recess in which the Main Stand's north tower stands free.
- **The scoreboard**, after the collector saw it cut through the Kop's fascia. It had hung on a rod across the south corner at the upper tier's height, and both its ends ran into the stands. It is now fixed flat on a block of its own (`scoreboard.ts`), as photographs 11 and 13 show it: a clad prow at the level of the band between the Sir Kenny Dalglish Stand's tiers, wrapped round the pier at that stand's front corner, which carries it, and run in under the Kop's fascia, with a row of windows over the screen. The screen is red with white lettering: the two names one over the other (the visitors by the league's short name), each side's goals, and the clock as 58:20, then HT and FT; before kick-off the fixture, and the day's name on the two derbies. A half lasts 36 seconds, so the clock's seconds go in twenties.
- Open: the Anfield Road Stand's gate letters other than M and N are a guess; the Main Stand's north tower touches the wall beside the Anfield Road Stand's seats.
