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
- Forever Bound faces north, across Anfield Road to the park. In life its face looks across the walking route; facing the stand here, the Anfield Road Stand's roof would hide it from every view.
- The Hillsborough Memorial stands against the Main Stand's podium on 97 Avenue, near the middle of the stand, as in the 2022 photograph; the deep recess of 2019 is not drawn.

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
- The matchday, as the director runs it: the crowd comes (28 s), the teams walk out and play two halves of 36 s with 9 s at half-time, the crowd goes (30 s), and a quiet spell (45 s). Walton Breck Road closes 20 s before the crowd comes and opens at kick-off; it closes again with twenty minutes to go and opens as the last of the crowd leaves.
