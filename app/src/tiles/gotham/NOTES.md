# Gotham City: notes

This file records what a later reader cannot see in the code.

**Where the tile stands.** Built on the branch `claude/gotham-tile`, as the tenth tile. The plan, the ground, the roads, the elevated railway, the ordinary buildings and what stands over the roads (`blocks.ts`), the life of the paving, the stage and the show's director are the tile session's. The districts, the figures, the machines, the animals, the air, the traffic's kinds and the stories are builders' files, each from the brief `tile-gotham-builders-brief.md` and a task sheet of its own in the shared notes folder, judged and mended by the tile session.

**The merge.** Merged into `main` on 21 November 2026, at the collector's word, as it stood at `eeae366`. The bigger Batmobile followed the same day, as the branch stood at `7ada09b`, and the README's two pictures with the car in them were taken again. The drawbridge of two leaves followed that, as the branch stood at `f86bf61`, and the picture of the chase was taken once more, at body time 9.0. The main session gave it its place in `ORDER` in `app/src/tiles/index.ts`, the tenth; its postcard for the picker, which is taken at night with the Signal lit, since that is the picture of the tile; and its section and pictures in the README. With ten tiles built, every load leaves one in the box, and Gotham City is as likely to be that one as any other.

## The collector's decisions

These were his, on 20 and 21 November 2026, and the tile is built on them. Where he is quoted, the words are his.

- **Named characters are portrayed**, as on the Iron Rain: "Batman and his rogues gallery", and "add as much and more references cgharacters stories as you can find": the Joker, the Justice League as a gimmick, the rogues, Ra's al Ghul, the Robins. Fifty-eight are in the cast.
- **Batman is black with a yellow chest emblem**, the Batmobile a modern one, and the Batcave is behind a waterfall.
- **The engine as it is**, with the mood curated: the Arkham games' mood of levels and distinct towers, taken in kind and drawn as the tile's own.
- **Dense, and on levels.** The first layout had too much water: "something like the urban design of chicago and newyork where it's super dense with multi levels". Then the west bank: roads that "flow through a building or two", after "the underground roads in chicago next to the river".
- **A Batwing** "like the bat from the nolan movies", as "a coo lflying elemtn alongside batmans logo and the justice league members (who can fly, occasionally ofc)". It is "black and bat themed", flown by "a robin ... or bats himself occasionally". Nothing sticks out under it: "the sleek black body flying through the sky will look cool, when it lands it can land on its belly almost hovering down".
- **The railway loops**, "maybe under and over".
- **Wayne Tower is tall**, as tall as the America tile's towers, and carries Wayne Enterprises' sign after a picture he sent: the name over a block W with wings, "not in gold but silver/gray", "the shape of the W too". Of three shapes for the foot of its dark panel he chose the plain chevron.
- **A helicopter at Wayne Tower** "which bruce wayne will get into and he'll go to wayne manor".
- **Wayne Manor is grand, and the Batcave is hidden under it**: "think of a cool way to keep the batcave hidden too, i want wayne manot to look nice and grand as well, arkham gives off admirable energy".
- **Not everything has to be seen from the opening side**: "some things can be findable by tilting the view".
- **The Batmobile is his own design.** He first sent two pictures of other people's cars, chose a dart over a wedge of two sketches ("think batmans f1 car with its own bag of tricks"), and then sent two renders of a car he had modelled himself: "LEt's do this design oh my god I'm in love just modeled it myself try to be as faithful as possible". How it drives is his too: "two plumes of flame behind and accelerating behavior too, think BATMAN energy".
- **The Batmobile is a tenth bigger than his renders measure**: "let's just slightly increase it's size to make it more in line with the diecasts". It is part of Gotham's show and not one of his heroes: "I want everyone to have the batmobile and i want them to look for it not just beable to 'follow' it". Its wing is seen both ways, flat and folded up: "i do like the fla mode slightly more but i love the fact we see both". And: "Just as long as nothing collissions or anything we're gucci".
- **The Batmobile patrols, and its stories are one** (23 November): "I want the batmobile driving around as ordinary traffic almost in autonomous patrol mode (during it just driving aorund have it fold the wings up and down occasionally and other stuff), when the story needs to start the batmobiule comwes to wayne manor and enters the waterfall, batman gets in then they both leave and yopu can link the story so the chase story also links upo". He had asked where it goes after the cave, since it seemed to "drive into a tunela dn disaPPEAR".
- **He watches for clipping.** When the bigger car first stopped under Kane Street's viaduct he saw it at once: "batmans head is clipping through". It stood in the viaduct's parapet. The drawbridge's hinge was moved out onto a lip of the quay for it, and the show's check now asks about heads.
- **Nothing passes through the drawbridge.** Told that the Jokermobile's tail went through the leaf's far end as it came down, and that the car came to rest with its back wheels out over the cut: "lets fix the drawbridge so no clippoing". The bridge is two leaves for it.

## Sources and rights

DC's comics, as three research notes read them: [the city](../../../../docs/districts/research/gotham-the-city.md), [Batman and his rogues](../../../../docs/districts/research/gotham-batman-and-rogues.md) and [the wider cast](../../../../docs/districts/research/gotham-the-wider-cast.md). A source given in a file's comment rests on those notes. Nothing is taken from a film, a game or a television series as its own design: where the collector asked for something he knew from one (the Batwing, the sign on Wayne Tower, the mood of the Arkham games), it is taken in kind and drawn as the tile's own. The sign is plain strokes: five letters and a block W. The Batmobile is the collector's own design, built after his renders, and follows them line for line. Every emblem on a figure is a plain patch of colour in a plain shape. No building is a copy of one in a film.

Nobody dies and nobody is hurt: a fight stops at the clash, a chase ends in an escape, nobody carries a gun, and no blade is drawn but in a duel between two who both have one.

## The things on the tile

**The upper city, on its terraces** (`towers.ts`, `civic.ts`):
1. Wayne Tower, with its sign, its helipad and its forecourt.
2. The Kane Building. 3. The Elliot Tower. 4. Gotham Cathedral. 5. The Wayne Foundation.
6. Gotham University and its quad. 7. Police headquarters, with the Bat-Signal's lamp on its roof. 8. City Hall. 9. The Public Library. 10. The Courthouse.

**The west quay and the river** (`waterfront.ts`, `blocks.ts`):
11. The Diamond District's two jewellers. 12. Gotham National Bank and Bank Square, with the screen the Joker has borrowed. 13. The Iceberg Lounge. 14. The pier, with the Riddler's booth and maze. 15. The river row: three buildings on piers over the west quay's road, with the railway running through them. 16. The two bascule bridges over the Sprang.

**Robinson Park** (`park.ts`): 17. Finger Castle on its knoll. 18. The Botanical Garden. 19. The lawn, the lake and the Alice group.

**Lower Gotham and Tricorner** (`bayside.ts`, `tricorner.ts`, `blocks.ts`):
20. The building over Grand Avenue's ramp, in three steps, and the gatehouse on the bastion. 21. The Underground Highway's boarded mouth. 22. The Clock Tower. 23. The Gotham Gazette, with a typewriter on its roof. 24. The fish market and its jetty. 25. Tricorner Yards: a hull on its slip, a floating dock, two cranes, a gasholder, the light at the point. 26. Rows of ordinary buildings laid out by rule.

**The east bank** (`uptown.ts`, `eastend.ts`, `docks.ts`, `blocks.ts`):
27. River Street's terrace, and four towers against its wall with bridges between them. 28. The tower over Kane Street's ramp. 29. Otisburg. 30. The Bowery. 31. Amusement Mile: the wheel, the coaster, Haly's Circus, the boardwalk. 32. The goods yard and the wharf. 33. The tenements. 34. The Gotham Museum. 35. The old cinema on Park Row, and the court beside it. 36. The Thomas Wayne Clinic. 37. The fire house, and the ball court behind it. 38. Ace Chemicals. 39. The cold store. 40. The Monarch Playing Card Co. 41. The dock cut and its drawbridge, the cranes, the freighter.

**The harbour** (`bay.ts`): 42. The Cobblepot Bridge. 43. The Iceberg Casino. 44. The Statue of Justice. 45. Blackgate.

**Bristol** (`bristol.ts`): 46. Wayne Manor on the cliff's edge. 47. The grotto and its waterfall. 48. The pool garden, whose mirror pool is the lid of the Batcave's lift. 49. The entrance court, the gates and the drive, the helicopter's ring. 50. The Kane Memorial Bridge.

**Mercey Island** (`arkham.ts`): 51. Arkham Asylum on its crag. 52. Its gate. 53. The Trigate Bridge.

**What runs through it**: 54. The elevated railway, a loop with two stations.

What moves is under its own headings below.

## How the tile is put together

- `plan.ts` is the tile as numbers, and imports nothing: the levels, the lands, the roads, the railway's loop, the lots, the places for heroes, the stages of the stories, what the view must see, and the rule that lays out the ordinary buildings (`FILLS`, `fill`).
- `land.ts` lays the ground on its levels, with upright walls between them. `space.ts` answers where there is room.
- `roads.ts` lays the streets, the decks, the lanes and the elevated railway with its stations. `blocks.ts` builds what stands over the roads and the ordinary buildings. `life.ts` furnishes the paving last of all.
- `regions.ts` lists the builders' files of districts. `city.ts` builds each lot by its model, or as a plain box with its name if its model fails, and runs the checks on every load.
- `figures.ts`, `machines.ts`, `beasts.ts`, `air.ts` and `traffic.ts` are builders' files that move.
- `stage.ts` is what a story is written with, `show.ts` its director and its check, `stories.ts` the cast and the book, `stories-west.ts` and `stories-east.ts` the two chapters.

## The ground

Five levels and the water (`Y` in plan.ts): the quays at 0, Bristol's shelf at 4, River Street's terrace at 6, the upper city at 8 with the Crown at 13 on it, Crest Hill at 10 and Arkham's crag at 9. The Sprang River runs up the middle of the view from the harbour to the Trigate, where the Gotham River crosses it; about a sixth of the board is water. The first layout had twice as much, and the collector had it laid out again.

The Batcave is not on the ground at all. Two things are cut into Crest Hill: the shaft of its lift, under the pool garden's lid, and the grotto under the Manor's tower, which the Manor's terrace roofs.

The waterfall and the grotto's mouth are about seven wide (`FALL_HALF` in plan.ts), wider than a fall under a tower eight wide would be for looks alone. A car that comes out of a cliff across a lane five deep and turns along it needs the room: at 4.4 to 6.1 wide the first Batmobile's nose swung 1.8 past the service lane's edge, into the river road, and a passing car drove through it. Nothing on the traffic's side could mend that: its cars fill their lanes, and a tile cannot hold them back.

## Roads

One long route drives every street's outer lanes there and back without crossing itself, and two short rounds drive the Sprang's ring and the canal. A junction over water (the Trigate), a viaduct and a suspension bridge (the Cobblepot), a ramp along the upper city's wall with a building over it, and a street that climbs through a tower (Kane Street). Lanes that are the show's own, which no traffic enters but the Batmobile: the service lane under Crest Hill's cliff and the docks' apron.

The elevated railway is a loop at 11.5: along River Street over the line between its lanes, down Kane Street over its west kerb, along Harbour Road's south sidewalk, over the Sprang on a truss, through the river row and back over the Sprang. Its stations are the tile's own build of the engine's (see "For the engine").

## Places for a hero

Six (`HERO_SPOTS`): a stone stand on the lawn by the Manor's pool garden, where the Batwing rises before it; the Manor's entrance court; Wayne Tower's forecourt; the Battery, before the Iceberg Lounge; the prize turntable on the Iceberg Casino's deck; Amusement Mile's boardwalk.

The first plan had a place inside the open Batcave. A hidden cave cannot show a car: from the opening view, at 38 degrees, a cliff six high shows about three units of floor inside a mouth. So that place moved up to the lawn.

## What moves

- **Traffic** (`traffic.ts`): the tile's own kinds in its dark paint: police cruisers and vans, yellow cabs, an armoured car, a news van, Ace's tanker, an ice lorry, old sedans and coupes. On the harbour the Blackgate launch crosses between the pier and the isle, a tug tows a barge round, and a police boat patrols; they are timed so that they never meet.
- **The elevated railway**: a train of two cars round the loop, stopping at both stations.
- **The air** (`air.ts`): the Bat-Signal on its cloud, which can show a bat, a question mark or a pumpkin; searchlights; the waterfall's curtain, which parts; fog on the water, steam from the streets, smoke.
- **Machines** (`machines.ts`), each the tile's own drawing but the Batmobile: the Batwing, Wayne Enterprises' helicopter, the Jokermobile with its glove, plank and cards, the Joker's rowing boat, Wonder Woman's invisible plane, the Red Hood's motorcycle. Built and in no story yet: the Batboat, the Batplane, the Batgyro, the Batcycle and the police helicopter.
- **The Batmobile** is the collector's own design, built after twelve renders of a car he modelled himself. A very short, very wide open-wheeled racing car in matte black: 5.94 long and 4.22 wide as built, on bare slicks, its shell a pointed nose between the front tyres, low shoulders, a narrow waist and one wing right across the back, with a red strip along the wing's whole trailing edge. Its plan, its size and the line of its top were measured from the renders and are right to a hundredth. Three things are his asks after the renders and are not in them: a canopy of amber-yellow glass flush with the shell, rear wheels a little larger and set further back, and lamps. In the renders' measure it is 5.4 by 3.84; at his word it is built a tenth bigger than that (`BAT_SCALE` in machines.ts), about 95 hundredths of his diecasts' scale. Its tow strap reaches 0.2 further forward than half its length: it is 6.12 over all. With its wing flat it is wider than the old tunnel's mouth (4.1) and nearly as wide as the dock tunnel's (4.4): it passes both with its wing folded up, 3.87 across its front tyres.
  - Its bag of tricks, by name (`trick(name, f)`): `jet`, two plumes of flame from its two outlets and their glow on the road; `brake`, two air-brake flaps in the wing; `chutes`, two brake parachutes; `smoke`, a smoke screen; `hookL` and `hookR`, a grapnel fired sideways; `canopy`, its lid lifting; and `party`.
  - By itself: it works out its own speed from how it is moved, squats when it gains speed fast and dips its nose when it loses it, and its flames grow with the push; its red strip brightens when it brakes; with its lamps on it throws a bat's shape of light on the road ahead.
  - Its party trick (`party`): the manta wing folds up into two tall fins, as a Batmobile used to have, its lamps and canopy brighten, the bat on the road doubles, and pilot flames light at its outlets. The collector's word for it: "chefs kiss". Both ways of the wing are seen: flat as it comes out of the fall, rests, brakes and stands; folded up at speed and through both tunnels' mouths.
  - Its riders are never seen in it: the canopy's glass is not seen through. In the chase its lid lifts and Batman stands up in it, and when it is back at the Manor he and Robin both do.
  - **On patrol** (`patrol.ts`) it drives the long route among the traffic whenever no story has it, with nobody in it. It is the tile's `Guest` (`tile.ts` in the engine): the engine drives it, so that it queues, slows for bends and keeps its distance as everything does, and the tile draws it. A lap of the city takes it about two and a half minutes. Where there is room, and where the opening view sees it past what is built, it shows something about every half minute: a run (it drops back, folds up and lights its pilot flames, closes the gap on its jets, and brakes with its parachutes out), its wing folded up and down, its grapnel on the Trigate's island as it swings round the ring, a short smoke screen, and in a queue its air brakes. It folds its wing besides where the lane is narrow, on River Street and at Harbour Road's corner. Its lamps are low on the ring, where the bat they throw would lie out over the parapet, and it stands up to 0.2 higher where a ramp begins or ends, where the road would come up through its floor.
  - It comes off its road and onto it by itself. Called home, it waits at `TURN_X` on the river road until its story takes it, and keeps its place in the traffic while it turns in, so that whoever follows waits. Coming back, it waits at the service lane's edge for a gap and takes a smaller one the longer it waits; whoever comes next slows and lets it in.
- **Animals** (`beasts.ts`): Titus, Bat-Cow and Alfred the cat on the Manor's lawn, Catwoman's cat, Harley's hyenas, Aquaman's seahorse; and flocks: the cave's bats, the Scarecrow's crows, pigeons, gulls, fish.
- **The Manor's pool and lift** (`buildHatch` in bristol.ts) and **the docks' drawbridge** (`buildDrawbridge` in docks.ts). The drawbridge is two leaves that meet at the cut's middle, each 4.7 long and level with the quay when down: the west one hinged at the edge of a lip of the quay 0.6 out over the cut, the east one at the far quay's edge (`DRAWBRIDGE`). Each turns about the outer edge of its deck's top, so no part of it swings back over the quay, and a car stopped before the west leaf has its front out from under the viaduct. In the chase only the west leaf goes up: it is the Jokermobile's ramp, and the car's back wheels land on the east one. It was one leaf right across the cut at first; the far quay is six deep and the Jokermobile 8.45 long, so the car came to rest under the leaf it had leapt from, with its tail through it on the way down.
- **Two doors that roll up**, each a shutter hung from its doorway's head as a mesh of its own, with a dark doorway behind it: the steel door at the grotto's back, for the Batmobile (`door` of `buildHatch`), and the card company's, for the Jokermobile (`rollerDoor` in docks.ts). Before they were made to open, each car showed itself halfway through a shut door.

## The cast and the stories

Fifty-eight named figures (`LOOKS` in figures.ts) and a few kinds of unnamed ones. Each named figure has a post where it rests in a way of its own, and the director (`show.ts`) plays up to four stories at once, each holding its stage and whatever only one story may have (`holds`: the sky, the Signal, a machine). A figure that a story calls from far off swings in on a line, flies, or walks out of sight and in again where it is wanted (`WAYS` in stories.ts). A story can wait for something to come by (`now` says when, `soon` keeps its cast and stages free before it, and `ready` holds its cast at their marks), and can go on into another (`then`), which takes over whoever and whatever the two have in common. The Batmobile's three do both.

**The west bank and Bristol** (`stories-west.ts`), eighteen: the Signal; out of the Batcave (the Batmobile comes by on patrol, turns off the river road straight in through the parted waterfall, and the fall closes behind it; Batman and Robin, who have waited for it on the terrace walk, dive in after it; the door at the grotto's back rolls up, and it creeps out again, turns onto the service lane inside its own five units, stands a beat while its wing folds into fins, and launches into the old tunnel under two plumes of flame), from which it goes on to the chase on the docks, and from the chase to the way home (out of the old tunnel again and to a stand under the cliff; its lid lifts, Batman and Robin are off on their lines, and it pulls out into the traffic): the three are one, about six minutes apart; the Batwing's patrol, with Robin, Damian, Nightwing or Batman flying it by turns; the Cat and the Bat at the jeweller's; the Riddler's row of question marks on the pier; Two-Face's coin, with two endings by turns; Ivy's vines on Finger Castle, and Harley; the Scarecrow's crows; the League looks in; the Mad Hatter's tea; the Talon on Wayne Tower; the night of the pumpkin; the League's fly-bys, a different flyer each time; and Bruce Wayne's helicopter home and back to work.

**The east bank, Lower Gotham, the harbour and Arkham** (`stories-east.ts`), sixteen: the Jokermobile's chase on the docks, over the rising drawbridge, which the Batmobile comes to from the Manor by the tunnel under the river; the Laughing Fish; the Penguin's umbrella at the museum; Mr. Freeze's cold snap; Bane's crate; Killer Croc in the Sprang; Arkham's night out; the Demon's heir (Damian's duel with Ra's al Ghul); Man-Bat over the Clock Tower; the race across the roofs; the lamp on Park Row; Clayface at the pictures; Firefly and the fire house; Killer Moth at the light; Kite Man; Harley rings the bell.

Each story's source is in a comment over it, as the research notes give it. The show's check (`gothamShow.check(id)` on the development server, and at load) plays a story through offline every tenth of a second and says where a figure stands inside something built, in the air, sunk into what it stands on, or within 0.7 of another. It asks at a figure's middle and, since 21 November, at its crown: a figure three tall under a parapet has its middle clear and its head in the stone.

The check knows figures only. For the machines there is `gothamShow.checkMachines(ids)`: it plays each story through the director itself and asks of every machine that is shown whether a vertex of its drawn body lies under a face that looks up, or beyond the board's edge, and of the story's figures whether they leave the board. A face that looks up over a car is something it has driven into, or a deck or a doorway it is passing under: the check says how far above the nearest one was, and the reader tells the two apart.

## How high things stand

| | Top |
| --- | --- |
| Wayne Tower (its mast a little over) | 148 |
| The Kane Building | 80 |
| The Elliot Tower | 68 |
| Gotham Cathedral | 58 |
| The Clock Tower (its finial to 59.5) | 56 |
| The East End's four towers | 42 to 54 |
| The tower over Kane Street | 48 |
| The river row | 28 to 48 |
| The gatehouse over Grand Avenue | 40 |
| Police headquarters | 32 |
| Ace Chemicals' stack | 30 |
| Arkham Asylum | 30 |
| The Statue of Justice | 29.5 |
| The Cobblepot Bridge's cables (its towers 23) | 29.4 |
| Amusement Mile's wheel | 28.6 |
| The Kane Memorial Bridge | 28 |
| The elevated railway's rails | 11.5 |

Wayne Tower stood at 100 at first. The America tile's towers stand between 100 and 166, and the collector wanted it to look tall beside them: its stages are now shares of its height. Gotham's towers are not real ones, so no height in life stands beside these.

**What the towers hide.** The view hides about 1.3 times a thing's height to its north-north-west. What is tall stands along the west edge, where what it hides falls off the board: on the board of nine, Old Gotham's towers hide part of whichever tile stands west of this one, as every tile's towers do. Along the north edge things keep under `ceilingAt` in space.ts, but for the top of the Manor's tower and of Arkham's.

## Names on boards

Every name is a place of the comics as the research gives it, in plain capitals: Wayne Tower, Kane Building, Elliot Tower, Gotham Cathedral, Wayne Foundation, Gotham University, G.C.P.D., City Hall, Public Library, Courthouse, Diamond District, Gotham National Bank, Iceberg Lounge, Underground Highway, Clock Tower, Gotham Gazette, Robinson Park, Finger Castle, Botanical Garden, Amusement Mile, Otisburg, The Bowery, Thomas Wayne Clinic, Gotham Museum, Park Row, Fire House, Ace Chemicals, Cold Store, Monarch Playing Card Co., Wayne Manor, Kane Memorial Bridge, Arkham Asylum, Trigate Bridge, Blackgate, Statue of Justice, Iceberg Casino, Cobblepot Bridge, Fish Market, Tricorner Yards. Fire House, Cold Store, Fish Market, Public Library, Courthouse and City Hall are plain words. Nothing names the Batcave.

Names looked up beyond the research, by Uptown's builder with a web search: NOONAN'S (Sean Noonan's bar in Hitman, first in The Demon Annual 2, 1993) and FINNIGAN'S (the police's bar in Gotham Central; some sources spell it Finnegan's). HALY'S CIRCUS, DR. THOMPKINS and PATENT PENDING (a nod to the Laughing Fish) are from the research. The rest of the lettering is trades and wares: PAWN, OYSTERS, LOCKSMITH, BAIL BONDS, DELI, LAUNDRY, ICE, COAL & COKE and the like.

## Liberties taken with the comics

- **The city is one board.** The comics' Gotham is three islands and a mainland; here it is two banks of the Sprang with the Gotham River across the north, Arkham on its island in the north-west corner, Bristol on the north shore, and Tricorner and the harbour in the south. Places keep their neighbours where the research gives them (Ace Chemicals beside the Monarch Playing Card Co., the clinic on Park Row, the Bowery's taverns), and little else of the map.
- **Every era at once.** Four Robins, Batgirl, Batwoman and the rest of the family, rogues from 1940 to 2011, and the League on its visits stand on one tile.
- **Bruce Wayne and Batman are both in the cast**, and are never in sight together: where one goes in, the other comes out.
- **Looks the comics do not give** are the tile's own drawing, and each builder's file says which: nearly every building, the Batwing, the helicopter, Wayne Tower's sign, the Manor, the pool that opens.
- **Wayne Manor stands on a cliff over the river**, with the waterfall under its tower. The research has the Manor on a hill with the cave under it and a river in the cave; the cliff, the grotto, the fall and the pool's lid are the tile's, to the collector's wishes.
- **The Batwing** is flown by a Robin, Nightwing or Batman by turns, and lives under the Manor's pool.
- **Nobody is hurt**, so the Joker's crimes are a chase and a laugh, Bane's strength is a crate thrown into the dock, and Mr. Freeze freezes a pipe.

## What it costs

On the development server, a second one with hot reload off, the pane not in front, the window 1024 by 768, each tile alone and one straight after the other in the same tab, three runs of `wimmel.bench()` at 14 and at 21 o'clock:

| | A frame, ms | Draw calls | Triangles that stand still |
| --- | --- | --- | --- |
| Gotham, with its show | 6.2 to 8.0 | about 310 | 134,500 |
| Blackwater Bay | 5.8 to 8.9 | about 100 | 94,000 |
| The Iron Rain | 7.9 to 9.1 | 160 to 295 | 78,000 |

Gotham has more standing still than any tile before it: the towers 10,800, the Manor and Bristol 11,000, Arkham 11,000, the ordinary buildings and what stands over the roads 14,600, the roads and the railway 14,300, and the other districts between 3,500 and 10,000 each. The life of the paving is 3,500. The machines are 13,200 between them, of which the Batmobile is 5,400; a machine is drawn only while a story shows it. (Gotham and Blackwater Bay were measured again in one minute once the Batmobile was in; the Iron Rain's figures are from the afternoon.) The still tile alone draws in about 3 ms with the pane in front. The first place to look if it must cost less: the towers' gargoyles and the railway's sleepers.

## What was checked

On the development server, the tile alone and without heroes unless it says so, on 20 November 2026 and in the first hour of the 21st; and on the morning of the 21st, after the Batmobile was made bigger, everything that it touches and every story's figures again.

- **Flicker**: `wimmel.fights('gotham')` is empty, by day and by night. With the bigger Batmobile it was asked every tenth of a second through `chase` and `batcave`, by day and by night, and found nothing; and through `chase` again, both ways, with the bridge of two leaves.
- **Roads and lanes**: the road check at load says nothing, and `gotham.lanes()` is empty: no lane crosses another or runs through anything built.
- **Sight, from the opening view**: at load, by the plan's boxes, the one thing said is that the quad is behind City Hall, which is meant. Of what is built, `wimmel.seen` was asked about every point of `SIGHT`, every hero's place at its middle and at eight points round it, and the middle of every stage: 111 of 114 are seen. The three that are not are meant: the inside of the Clock Tower's belfry, the docks' apron under the viaduct, and the grotto.
- **The cast at rest**: of the 60 that have a post, 59 are seen from the opening view, Harley at her booth between the wheel's cars as they come round. Ivy by the Botanical Garden's door is behind police headquarters and is found by turning the view, which the collector allows: "some things can be findable by tilting the view". Hush stood at the Elliot Tower's south door, in an alley two wide behind a building 24 high, where no turn of the view found him, and was moved to the Crown's terrace.
- **Traffic**, after `main` was merged in: twenty minutes in steps of a twentieth of a second, the tile still (`gotham=still`). Without heroes: 53 drive, the nearest two come is 4.97, nothing stands, and each follows the one ahead at 12.8 or more. With fourteen heroes driving among them: nearest 4.97, an ordinary car stood for 1.3 s at most, behind a hero at its trick, a hero for 3.7 s, the least distance along the long route was 6.5, a car close behind a hero, and all 67 were moving at the end.
- **The boats**: at load each boat's outline is taken round its way against the plan's shores, the casino, the freighter, the jetty and the pier, and against the other boats. Against what is built, with `Solid`: only the Blackgate launch's outline comes over anything, at her two berths, where she lies alongside, and at the corners of her outline where she rounds the Cobblepot Bridge's east abutment, where her hull is pointed and is clear.
- **The stories' figures**: the show's check is clean for all 34, story by story with `gothamShow.check(id)` and all together at load. Since it asks about heads it found three that it had passed before, each a fraction of a second long: Bruce Wayne walked through the board at the porch's corner with his head, and Batman's line came down through a roof on his way to the League's ledge and into the belfry's gallery. Bruce now walks round the board, Batman perches on the eave over the League, and in the Man-Bat's story he stands on the belfry's roof.
- **The whole show**: thirty minutes of it with the director choosing, a tenth of a second at a time, with the collector's Batmobile in. It ran at night, as the hour was, and 33 of the 34 stories came up; Kite Man flies only by day and was played by day after. The console stayed free of errors, no step took longer than 13 ms, and `wimmel.fights('gotham')`, asked every two seconds, found nothing. An earlier run of fifteen minutes had found three things in one plane that the still tile does not have: the court's chalk under the Red Hood's lamp, Bane's splash on the dock's water, and two cars' pools of lamplight in the chase. All three were mended. (This run was before the Batmobile was made bigger; after it, its two stories were played alone, and every story's own checks were run again.)
- **The stories' machines, at the level of what is drawn**: `gothamShow.checkMachines()` plays each story through the director and asks about the machines' own vertices (see "The cast and the stories"). Of all 34 stories it says two things, and both are meant: the Batmobile is under a face that looks up while it comes out of the hill behind the grotto's door and while it goes into the old tunnel, and again on the docks' apron, where the road's viaduct is four over it. No machine and no figure leaves the board.
- **The Batmobile's way out of the Batcave**, as it is now built, from its own drawn triangles at every thirtieth of a second against every standing triangle near its way: its southmost point is at z -80.18, inside the service lane and 0.85 clear of the widest car that drives the river road; it passes the mouth's rock with 0.19 to spare, the plinths of the cliff's piers with 0.27, and the old tunnel's jambs with 0.12 either side, its wing folded up. One thing touches: coming down the ford's step, which is 0.42 high, the skirt on the inner side of its turn dips 0.11 into the step's edge for a tenth of a second, and its splitter 0.04 into the lane as its nose comes down. Its belly is 0.11 over the road, and only lifting it off its wheels there would clear the step. It is on the side away from the opening view.
- **The chase, both cars against both leaves of the drawbridge**: from the cars' drawn triangles and the leaves' own boxes at every sixtieth of a second of the story, both ways round: what the leaves are made of against each car's lowest and highest surface over a grid of a twentieth, and each car's corners against the leaves' boxes. Nothing of either car is in a leaf at any moment, and neither car is in the quay. The Jokermobile's tyres roll on the west leaf and come down on the east one; its body is never nearer to the west leaf than 0.20 (the underside of its nose as its front wheels take the leaf, which is then at 6 degrees), its plank never nearer than 1.06, and its glove passes 0.22 from the underside of the standing leaf. The Batmobile's tow strap stops 0.12 from the west leaf's hinge. A trial with the cars set into a leaf and into the quay on purpose was found by every one of these, so they are not blind.
- **The Batmobile's way in**: a right-hand sweep of 6 off the lane and straight in, its wing flat, nowhere nearer than 0.4 to anything that stands. The ford's sill is 0.42 high: its front wheels come up onto it as they reach it and the rear ones a little sooner, so that its belly clears the edge.
- **The Batmobile on patrol**, on 23 November: its body, its fins and its flat wing (folded where the lane is narrow) swept along the whole long route through every standing triangle, and the car itself driven round and looked at where it stood, 1,680 times, against the road's own surface too: it touches nothing. Then in traffic with the show going, by the outlines of all that drives: 25 minutes, and 25 more with nine stand-ins for heroes on the road, with four rounds of its stories in each. It touched nobody. In 20 minutes the nearest any two on the route came, nose to tail, was 1.2, as it pulled out, and nobody was brought to a stand.
- **Found while it was measured, and mended**: a column of the railway stood in River Street's lane at its west end, 0.96 from the lane's middle, and everything that drove there passed through it (`toLane` left out lanes on a terrace); one at Harbour Road's corner stood so near the lane that a bus's side went into it; and the spur's rock is drawn a unit narrower than the plan has it, in cells of 2, so that the Batmobile's right side showed beside the old tunnel as it went in. The columns stand about three further along the track, and the tunnel has a side wall of its own.
- **The Batmobile on the docks besides**: the dock tunnel's jambs are 0.27 from its front tyres either side, its wing folded up, and the viaduct is four over it. Batman, standing up in it, has his cowl 0.20 from the viaduct's parapet.
- **The machines' check knows the leaves**: each leaf says what it is made of (`userData.boxes`), and `gothamShow.checkMachines()` asks about every vertex of a machine near it. For all 34 stories it says the same two meant things as before; with a leaf's deck made thicker for a trial, it said so of both cars.
- **Weather and sides**: rain by day and by night, snow by day and at dusk, and the four sides by day and by night were looked at.
- **Cost**: under "What it costs".
- `npm run typecheck` and `npm run build` pass.

## What the collector may still turn

- **Which stories play, and how often**: each story's `weight` in the two chapters, and `AT_ONCE` in show.ts (four at once now). `PAUSED` in stories.ts leaves a story out.
- **How tall Wayne Tower is**: the `wayne-tower` lot's height in plan.ts. Its stages, its sign and its helipad follow.
- **The sign**: `wayneSign` in towers.ts. Its silver, its panel's shape (`cut`), the letters' strokes.
- **How many drive**: one number per route at the end of roads.ts. The long route is reckoned for more heroes than drive today.
- **How much stands on the paving**: `MOST` and `STEP` in life.ts, and the weights in `FIXTURES`.
- **The pool's water**: `MIRROR` in bristol.ts.
- **The Batmobile**: its maker in machines.ts. Its glass is one colour there, its size is `BAT_SCALE` over the maker's own numbers (`SIZES.batmobile` says what that comes to), and each trick is a few lines. Which story uses which trick is in `batcave` (stories-west.ts) and `chase` (stories-east.ts). It cannot grow again as the tile stands: the old tunnel's mouth (`OLD_TUNNEL` in bristol.ts) fills its spur at 4.1 and the car's front tyres are 3.87 across, the dock tunnel is 4.4, and on the docks the room between the viaduct's parapet and the drawbridge's hinge is all that lets Batman stand up in it.
- **How wide the waterfall is**: `FALL_HALF` in plan.ts. The mouth, the ford and the curtain follow; the Batmobile's way out was fitted to what is there, so make it wider, not narrower.

## Views for the pictures

`gotham.aim(x, y, z, az, elev)` with `zoom` gives each, on the development server; az 42 and elev 38 are the opening side. `gothamShow.only(id)` plays one story, and `wimmel.advance(seconds)` brings it to its moment.

- The opening view, by day and by night. By night with the Signal lit (`gothamShow.only('signal')`) is the picture of the tile.
- The whole tile from straight above, as a map: az 0, elev 89, zoom 236.
- Wayne Tower's sign: `gotham.aim(-71, 84, 30, 42, 26)`, zoom 64, by day and at 22.
- The helipad and the helicopter: `gotham.aim(-61, 65.5, 28, 42, 30)`, zoom 34. With Bruce Wayne on his way to it: `gothamShow.only('heliHome')`, body time 8.5.
- Wayne Manor: `gotham.aim(34, 16, -92)`, zoom 86, by day and at 22. The grotto and the fall: `gotham.aim(40, 12, -86, 42, 30)`, zoom 50. The pool open with the lift up: `gothamHatch.open(1)`, `gothamHatch.lift(1)`, `gotham.aim(14, 11, -93)`, zoom 50.
- The Batmobile out of the Batcave, by night: `gothamShow.only('batcave')`, which sets the car down at its turning: body time 2.4 (turning in), 15.4 (out through the fall, the bat of light on the road), 17.8 (the sweep), 20.5 (the wing folded, pilot flames), 21.05 (the launch). Aim at the car, which is small: the page will not zoom closer than 34, so take a large picture (4800 by 3200) and keep its middle quarter. At rest: `gothamShow.hold()` and `gothamPatrol.park()`, then `gothamMachines.at('batmobile', 81, 10.09, -91, 0)` stands it on the Manor's ring. On patrol: `gothamPatrol.put(208, 11)` sets it down on the east quay and `gothamPatrol.move('run')` has it make a run there; `put(1360, 11)` and `move('swing')` for the Trigate.
- The chase over the drawbridge, by night: `gothamShow.only('chase')`; about `gotham.aim(93, 3, 45)`, zoom 50. Body time 9.0 has the most in it: the west leaf standing, the Jokermobile across on the east leaf and the quay with its glove out, and Batman up in the Batmobile and pointing (he stands from 7.4 to 15.3). 5.95 is the leap, the car at the top of it with its plank out.
- The East End under the railway: `gotham.aim(60, 8, 2)`, zoom 92. The docks and Ace's vats at night: `gotham.aim(78, 6, 36)`, zoom 100, hour 22.
- Amusement Mile at night: `gotham.aim(88, 12, -30)`, zoom 96, hour 22.
- The harbour, with the bridge, the casino, Justice and Blackgate: `gotham.aim(66, 8, 76)`, zoom 130.
- Lower Gotham, with the Clock Tower and the Gazette's typewriter: `gotham.aim(-76, 14, 86)`, zoom 110.
- The police roof and the Signal's lamp: `gotham.aim(-52, 33, 18)`, zoom 44.
- Rain at night and snow by day, from the opening view.

## For the next tile

- **Show the collector the blockout early, and expect to lay it out again.** This tile was laid out three times: he wanted half the water, then the west bank denser. What made it dense: buildings that stand over their roads on piers (a lot whose `base` is its underside), streets on terraces, and a railway overhead.
- **When he sends a picture, build the choice.** The sign's panel was settled in one message once three shapes stood side by side in a picture; a switch in the page's address made the three quick to render.
- **A place for a hero cannot be inside something hidden.** From the opening view a mouth six high shows three units of floor. Decide what "hidden" means for such a place before building it.
- **Ask `wimmel.seen` of everything once all of it stands**, not of the plan: a jetty lay behind a neighbour's iceberg and a bridge's tower, a whole yard behind a terrace's wall, and a story's seat behind the railway. The plan's boxes knew none of it, and each builder had checked only its own.
- **Ask every story builder for a ray check of every post**, and give it the stages only after the buildings stand.
- **Reckon a car's way out of a wall before the wall is built.** A body L long and w wide turns from a mouth a wide into a lane b deep only if (a - w cos t) / sin t + (b - w sin t) / cos t is at least L at every angle t; at 45 degrees that is a + b of at least 0.71 L + 1.41 w. The first Batmobile, 9.6 by 3.4, could not turn out of a mouth 5.1 wide into a lane 5 deep by 1.7, whatever way it took, and the waterfall had to be built wider.
- **Whatever a car comes out of must open.** Two builders drew a shut door and drove a car through it. A shutter hung from the doorway's head as a mesh of its own, scaled towards its top, with a dark patch on the wall behind it, is fifteen lines.
- **The show's check knows figures, not machines.** Ask about the machines' own vertices (`checkMachines` in show.ts): it found the Jokermobile's tail sunk in the quay at the drawbridge's hinge, its nose in the far quay as it landed, and an oar in a landing stage.
- **The show's check must ask about heads.** It asked whether a figure's middle is inside something. The collector saw Batman's head in a parapet before the check did; asked at the crown as well, it found three more.
- **A line cannot land a figure under a roof, or at the foot of a wall from behind it.** `lineLeg` arcs over what is built and comes down at its end: under an eave or a deck, the end of the arc is inside it. Such a figure wants a place under the open sky, and the roof itself is usually the better one.
- **A mesh that moves is in nobody's check.** The drawbridge's leaves are meshes of their own, and `Solid` does not know them. Give such a mesh its boxes (`userData.boxes`) and `checkMachines` asks about them; and for what a check of corners cannot see, draw each machine's lowest and highest surface into a grid and lay the mesh's substance against it.
- **Reckon where a car comes to rest before building what it leaps from.** What it leaps from has to end at least the car's tail's length short of where the car's middle comes down, or its tail comes down through it; and where it comes to rest has to be as long as the car. The Jokermobile is 8.45 long and its far quay six deep: one leaf right across the cut could not be leapt cleanly whatever the path, and a short leaf with a second one under the landing could.
- **Roll a wheel as a circle.** A car set on a slope by the height under each axle sinks its wheels into the slope, by the wheel's radius times (1 / cos of the slope, less 1) and by more as the car leans. `ride` in stories-east.ts rests each wheel's circle on what is under it and goes round a few times.
- **Making a machine bigger moves its riders.** A tenth bigger, the Batmobile's seat stood 0.17 further back and 0.07 higher at the same stop, which put its rider's head into a parapet.
- **A check of vertices misses what lies between them.** A belly's flat plate over a step's edge has no vertex near the edge. Draw the machine's underside into a grid from below and lay it against the ground's heights.
- **`Solid.inside` can be fooled.** It takes the first face over a place: under a string course built as one box with an underside right across a building, nothing in that building counts as inside.
- **Ask for flicker while the show plays**, and not only of the still tile: what a story lays on the ground or the water for a few seconds lies in one plane with it unless somebody lifted it.
- **The page will not zoom closer than 34.** A machine five long is a speck at that. Take a render of 4800 by 3200 and keep the middle sixth of it, and stand the machine somewhere open: on a helicopter's ring, or just off the board's rim.
- **Measure a model from its true views.** From two perspective renders the Batmobile's plan was guessed as a delta and its length as 7.4; from a true side view and a view from above it was 5.4 long with shoulders, a waist and a plank of a wing. Ask for the side, top, front and rear views first, take the tyre's diameter as the unit, and give the builder a table of numbers.
- **A builder cannot see a picture the collector sends in the chat.** Ask him for the file the moment he sends one, and stop sketching when he sends a model of his own.
- **A story can stall the page.** The show checks every story at load; when Bristol was planned afresh, one written for the old places never came back, and no tab loaded. A list of stories to leave out (`PAUSED`), a way to load without the check (`?gotham=unchecked`) and a check of one story at a time (`gothamShow.check(id)`) found it in a minute.
- **Things that chapters share by number collide**: two chapters drew on the same eight rings. Give each its own.
- **Keep one tab of your own open at all times.** When the pane's last tab closes, its tab numbers begin again, and a builder that closes "its" tab by an old number closes yours.
- **Builders on Opus take 25 to 45 minutes each**, and six at once on one development server worked, each with a stub whose exports were whole from the first save. Judge on a second server with hot reload off.
- **Write a patch script with the editor's own tools, not in the shell**: a script pasted into the shell loses its backticks.
- **The edges between districts are yours.** A bridge's anchor blocks, a station's stairs, a lamp before a museum's steps: each builder flagged what it met, and none could mend it.

## For the engine

- **A station whose stairs can be told where to go.** `station` in rail.ts runs its stairs straight on from the platform's far end down to height 0 as solid steps. On Gotham that was into the river at the docks and into a terrace six up on River Street. The tile has its own (`elStation` in roads.ts): it takes the ground's height, an end to leave from, and whether the flights turn back on a landing.
- **Furnishing ground that is dark, or not at height 0.** `furnish` reads only pale stone lying at height 0. Gotham's ground is dark and on five levels, so `life.ts` finds its own bare ground the same way, from the triangles that are built, and uses the engine's fixtures with `placed` to stand them at any height. A colour test and a level that a tile can set would let `furnish` do it.
- **A parked car is not seen by a tile's own checks.** Gotham keeps its parked cars eight clear of every stage and place of a story, since a figure would otherwise walk through one unnoticed.
- **A lamp that can be put out.** A story could not darken a street lamp that a builder had built; it draws its own instead.
- **A tile cannot ask where its traffic is, or hold it back.** A story's car that has to cross a lane, or swing its nose into one, cannot be made safe from the tile: Gotham widened a waterfall instead. A way to ask where the vehicles on a stretch of lane are, or to close a stretch for a few seconds as a hero's trick does, would let a story wait for a gap.
- **Things that move are at the tile's middle until the first frame.** The boats' meshes lie at (0, 0) until their first update, so `wimmel.fights` asked straight after a load in a hidden pane finds the barge on the launch. Let a frame pass first.
