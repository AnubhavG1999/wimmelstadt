// The clubs of the 2026–27 Premier League and their kits, Liverpool's squad,
// the club's legends, the people on the touchline, the officials and the
// ball: the data the matches are played with. Taken from
// docs/districts/research/anfield-the-league.md and anfield-the-people.md,
// both researched on 30 November 2026, and checked against the pictures in
// references/anfield/people/ and references/anfield/league/.
// Nothing in this file draws anything.
//
// Colours are what reads from across a stadium: a kit's thin pinstripes,
// tonal prints and trims are left out, and a pattern is kept only where it is
// what a fan would know the shirt by. Where the research found nothing (most
// visiting goalkeepers, the coaches' looks) the choice is the builder's, and
// says so.

/** A kit, as it reads from across a stadium: its colours and its pattern. Colours are CSS colours. */
export interface Kit {
  shirt: string;
  /** A second colour for the pattern, and the sleeves if they differ. */
  second?: string;
  /** A third colour, for a pattern of two colours on the shirt (Crystal Palace's red and blue sash). */
  accent?: string;
  sleeves?: string;
  /**
   * How the second colour lies on the shirt: `stripes` upright, `hoops` across,
   * `halves` down one side, `sash` from the left shoulder to the right hip,
   * `chequers`, `fade` low on the shirt, `yoke` across the shoulders, and
   * `band` one broad stripe down the middle.
   */
  pattern?: 'plain' | 'stripes' | 'hoops' | 'halves' | 'sash' | 'chequers' | 'fade' | 'yoke' | 'band';
  shorts: string;
  socks: string;
  /** The tops of the socks, where they are another colour. */
  sockTop?: string;
  /** The colour of the numbers and names on the back. */
  number: string;
  /** A goalkeeper's gloves. */
  gloves?: string;
}

/** A club that visits Anfield. */
export interface Club {
  id: string;
  /** Its name, as the league writes it in full. */
  name: string;
  /** The league's short name, as on a fixture list. */
  short: string;
  /** The three letters on a television score graphic, as LIV. */
  code: string;
  /** The club's two colours, for its fans' scarves and flags. */
  colours: [string, string];
  home: Kit;
  away: Kit;
  third?: Kit;
  keeper: Kit;
  /** The kit it wears at Anfield, where Liverpool wear red. */
  atAnfield: 'home' | 'away' | 'third';
  /** Whether a visit is one of the big days: the derby, or another great rivalry. */
  rival?: 'derby' | 'big';
}

/** How a player looks from across the ground. */
export interface Look {
  /** Skin and hair as CSS colours; hair `none` for a shaved head. */
  skin: string;
  hair: string;
  /** `braids` hang behind, `tied` is a bun or a knot, `long` reaches the collar or the shoulders. */
  hairStyle?: 'short' | 'long' | 'curly' | 'bald' | 'tied' | 'afro' | 'braids';
  beard?: boolean;
  /** A moustache and a chin beard, without a full beard. */
  goatee?: boolean;
  moustache?: boolean;
  /** The colour of the beard, where it is not the hair's: dark under bleached hair. */
  facial?: string;
  /** Height in metres. */
  height: number;
}

/** The finishes a player is known for, which the match plays as his moments. */
export type Finish = 'freekick' | 'edge' | 'header' | 'longshot' | 'ownhalf' | 'dink' | 'solo';
/** The celebrations a player is known for. */
export type Celebration = 'arms-out' | 'knee-slide' | 'fists' | 'finger' | 'arms-up' | 'fists-high' | 'sky' | 'jump';

/** What a player is known for, that a match can show: how he scores, how he celebrates, a save. */
export interface Signature {
  finish?: Finish;
  celebrate?: Celebration;
  /** A great diving save, tipped round the post. */
  save?: boolean;
  /** Wobbling his legs on the line in a penalty shoot-out. */
  wobble?: boolean;
  /** Where the moment comes from, in the people note. */
  note?: string;
}

/** A player in a match. */
export interface Player {
  name: string;
  number: number;
  position: 'GK' | 'DF' | 'MF' | 'FW';
  look: Look;
  /** Wears the captain's armband. */
  captain?: boolean;
  signature?: Signature;
}

/** Someone on the touchline: a head coach, a coach. */
export interface Staff {
  name: string;
  role: string;
  look: Look;
  dress: Dress;
}

/** What someone on the touchline wears. */
export interface Dress {
  top: string;
  trousers: string;
  shoes: string;
  /** A long coat, to the knee. */
  coat?: boolean;
  /** A cap, in this colour. */
  cap?: string;
  glasses?: boolean;
}

// ---------------------------------------------------------------------------
// Skin and hair
// ---------------------------------------------------------------------------

const S = {
  pale: '#f1d1b6', fair: '#e8c19e', light: '#dfb08a', olive: '#cc9a6e', tan: '#bb8559',
  lightBrown: '#a56d46', brown: '#87563a', darkBrown: '#62402a', deep: '#4a2e1f', eastAsian: '#e4bf98',
};
const H = {
  black: '#16120e', dark: '#2c1e14', brown: '#4f3423', mid: '#6b4a2f', lightBrown: '#8b6a47', sandy: '#9d7a50',
  fairBrown: '#b4936a', blond: '#c9a560', paleBlond: '#d9c38e', platinum: '#e6e2d6', ginger: '#a3532c', greyBlond: '#b5a78c',
};

// ---------------------------------------------------------------------------
// Liverpool
// ---------------------------------------------------------------------------

/**
 * Liverpool's kits for 2026–27 (people note, section 3; pictures 01 to 14).
 * The home shirt is adidas's "active maroon", drawn by Wikipedia as #8F1E32;
 * under floodlights it reads brighter, and its white slashes lighten it from
 * afar, so it is a little brighter here. The socks carry a white band at the
 * top of the calf in the match pictures. The away kit is white with red
 * shorts and white socks hooped in red; the third is black with a blotchy
 * dark-maroon chequerboard and silver lettering. The goalkeeper's home kit is
 * the home design in teal green, and the away goalkeeper's purple with black
 * sleeves.
 */
export const LIVERPOOL: { home: Kit; away: Kit; third: Kit; keeper: Kit; awayKeeper: Kit; colours: [string, string] } = {
  home: { shirt: '#a41d34', shorts: '#a41d34', socks: '#a41d34', sockTop: '#ffffff', number: '#ffffff' },
  away: { shirt: '#f6f4ef', shorts: '#b3192c', socks: '#f6f4ef', sockTop: '#b3192c', number: '#b3192c' },
  third: { shirt: '#19181b', second: '#4f1626', pattern: 'chequers', shorts: '#19181b', socks: '#19181b', number: '#c3c7cc' },
  keeper: { shirt: '#226a60', sleeves: '#226a60', shorts: '#1d5a52', socks: '#226a60', number: '#ffffff', gloves: '#eef3f2' },
  awayKeeper: { shirt: '#6e2b78', sleeves: '#17161a', shorts: '#17161a', socks: '#6e2b78', number: '#ffffff', gloves: '#eef3f2' },
  colours: ['#c8102e', '#ffffff'],
};

// ---------------------------------------------------------------------------
// The nineteen visitors
// ---------------------------------------------------------------------------

/**
 * The nineteen other clubs of 2026–27, from the league note's section 2. Their
 * kit at Anfield is what they wore there this season where they have been
 * (Forest, Fulham, Spurs, City, Brighton, Chelsea, Arsenal and United), and
 * otherwise the note's reasoning from the colours. Spurs wore their navy away
 * kit at Anfield in the League Cup; the note expects white for the league
 * visit on 19 December. A goalkeeper's kit is what was seen at Anfield where
 * it was; where the note found none, the colour is chosen to stand apart from
 * both sides, and the comment says so.
 */
export const CLUBS: Club[] = [
  {
    id: 'arsenal', name: 'Arsenal', short: 'Arsenal', code: 'ARS', colours: ['#ef0107', '#ffffff'],
    // red with white raglan sleeves; navy away; pale yellow third, worn at Anfield with navy shorts and pale yellow socks
    home: { shirt: '#e2091c', sleeves: '#ffffff', shorts: '#ffffff', socks: '#e2091c', number: '#ffffff' },
    away: { shirt: '#1e2a4e', shorts: '#1e2a4e', socks: '#1e2a4e', number: '#f2cf3a' },
    third: { shirt: '#f5eeb0', shorts: '#16213f', socks: '#f5eeb0', sockTop: '#16213f', number: '#16213f' },
    keeper: { shirt: '#8ec3e8', shorts: '#8ec3e8', socks: '#8ec3e8', number: '#16213f', gloves: '#f5f5f5' },
    atAnfield: 'third',
  },
  {
    id: 'aston-villa', name: 'Aston Villa', short: 'Aston Villa', code: 'AVL', colours: ['#670e36', '#95bfe5'],
    // all claret with sky-blue shorts; black away; icy light-blue third with claret shorts and socks
    home: { shirt: '#6c1131', shorts: '#a9cdef', socks: '#a9cdef', number: '#a9cdef' },
    away: { shirt: '#151515', shorts: '#151515', socks: '#151515', number: '#d4af37' },
    third: { shirt: '#cfe4f4', shorts: '#6c1131', socks: '#6c1131', number: '#6c1131' },
    // not found: chosen to stand apart
    keeper: { shirt: '#f08a24', shorts: '#f08a24', socks: '#f08a24', number: '#151515', gloves: '#f5f5f5' },
    atAnfield: 'third',
  },
  {
    id: 'bournemouth', name: 'AFC Bournemouth', short: 'Bournemouth', code: 'BOU', colours: ['#da291c', '#000000'],
    // wide red and black stripes; purple-lilac away; off-white third
    home: { shirt: '#d7261b', second: '#141414', pattern: 'stripes', shorts: '#141414', socks: '#141414', number: '#ffffff' },
    away: { shirt: '#7c519f', shorts: '#69408d', socks: '#69408d', number: '#ffffff' },
    third: { shirt: '#efe9dc', shorts: '#141414', socks: '#efe9dc', number: '#1c2742' },
    // not found: chosen to stand apart
    keeper: { shirt: '#b5df3c', shorts: '#b5df3c', socks: '#b5df3c', number: '#141414', gloves: '#f5f5f5' },
    atAnfield: 'away',
  },
  {
    id: 'brentford', name: 'Brentford', short: 'Brentford', code: 'BRE', colours: ['#e30613', '#ffffff'],
    // red and white stripes; deep navy away; yellow third, all yellow
    home: { shirt: '#ffffff', second: '#e30613', pattern: 'stripes', shorts: '#141414', socks: '#141414', number: '#141414' },
    away: { shirt: '#1c2341', shorts: '#1c2341', socks: '#1c2341', number: '#efe5cc' },
    third: { shirt: '#ffd411', shorts: '#ffd411', socks: '#ffd411', number: '#141414' },
    // not found: chosen to stand apart
    keeper: { shirt: '#3b9e4b', shorts: '#3b9e4b', socks: '#3b9e4b', number: '#ffffff', gloves: '#f5f5f5' },
    atAnfield: 'third',
  },
  {
    id: 'brighton', name: 'Brighton & Hove Albion', short: 'Brighton', code: 'BHA', colours: ['#0057b8', '#ffffff'],
    // royal blue, worn at Anfield with blue shorts and blue socks topped in white; white away; deep teal third
    home: { shirt: '#0b57b5', shorts: '#0b57b5', socks: '#0b57b5', sockTop: '#ffffff', number: '#ffffff' },
    away: { shirt: '#ffffff', shorts: '#ffffff', socks: '#0b57b5', number: '#0b57b5' },
    third: { shirt: '#0c5664', shorts: '#0c5664', socks: '#0c5664', number: '#3fe0d0' },
    // not seen at Anfield: chosen to stand apart
    keeper: { shirt: '#f4d01c', shorts: '#f4d01c', socks: '#f4d01c', number: '#141414', gloves: '#f5f5f5' },
    atAnfield: 'home',
  },
  {
    id: 'chelsea', name: 'Chelsea', short: 'Chelsea', code: 'CHE', colours: ['#034694', '#ffffff'],
    // bright blue with white socks, as at Anfield in October; black and gold away; white third
    home: { shirt: '#1f4fcf', shorts: '#1f4fcf', socks: '#ffffff', number: '#ffffff' },
    away: { shirt: '#141414', shorts: '#141414', socks: '#c9a43a', number: '#c9a43a' },
    third: { shirt: '#ffffff', shorts: '#ffffff', socks: '#ffffff', number: '#1f4fcf' },
    // Penders in bright green at Anfield
    keeper: { shirt: '#4fd23a', shorts: '#4fd23a', socks: '#4fd23a', number: '#141414', gloves: '#f5f5f5' },
    atAnfield: 'home', rival: 'big',
  },
  {
    id: 'coventry', name: 'Coventry City', short: 'Coventry City', code: 'COV', colours: ['#62b5e5', '#ffffff'],
    // sky-blue and white stripes, worn with navy shorts; off-white away; purple third fading to orange-red
    home: { shirt: '#ffffff', second: '#62b5e5', pattern: 'stripes', shorts: '#1c2a4d', socks: '#62b5e5', sockTop: '#ffffff', number: '#1c2a4d' },
    away: { shirt: '#f4f1ec', shorts: '#f4f1ec', socks: '#f4f1ec', number: '#1c2a4d' },
    third: { shirt: '#3d1f57', second: '#e3572f', pattern: 'fade', shorts: '#3d1f57', socks: '#3d1f57', number: '#ffffff' },
    // not found: chosen to stand apart
    keeper: { shirt: '#ff7b1c', shorts: '#ff7b1c', socks: '#ff7b1c', number: '#141414', gloves: '#f5f5f5' },
    atAnfield: 'home',
  },
  {
    id: 'crystal-palace', name: 'Crystal Palace', short: 'Crystal Palace', code: 'CRY', colours: ['#1b458f', '#c4122e'],
    // white with the "Eagle Sash" of red and blue from the left shoulder to the right hip; black away; red and blue third
    home: { shirt: '#f3f4f6', second: '#c4122e', accent: '#1b458f', pattern: 'sash', shorts: '#f3f4f6', socks: '#f3f4f6', number: '#1b458f' },
    away: { shirt: '#161616', shorts: '#161616', socks: '#161616', number: '#ffffff' },
    third: { shirt: '#1b458f', second: '#c4122e', pattern: 'stripes', shorts: '#1b458f', socks: '#1b458f', number: '#ffffff' },
    // not found: chosen to stand apart
    keeper: { shirt: '#39b54a', shorts: '#39b54a', socks: '#39b54a', number: '#141414', gloves: '#f5f5f5' },
    atAnfield: 'home',
  },
  {
    id: 'everton', name: 'Everton', short: 'Everton', code: 'EVE', colours: ['#003399', '#ffffff'],
    // royal blue with white shorts; white away with royal-blue shorts; sage-green third
    home: { shirt: '#1a3c9e', shorts: '#ffffff', socks: '#1a3c9e', number: '#ffffff' },
    away: { shirt: '#ffffff', shorts: '#1a3c9e', socks: '#ffffff', number: '#0f1d4f' },
    third: { shirt: '#a0b28c', shorts: '#2f4a30', socks: '#a0b28c', number: '#e3742a' },
    // the home goalkeeper's lime green
    keeper: { shirt: '#a6d65c', shorts: '#a6d65c', socks: '#a6d65c', number: '#141414', gloves: '#f5f5f5' },
    atAnfield: 'home', rival: 'derby',
  },
  {
    id: 'fulham', name: 'Fulham', short: 'Fulham', code: 'FUL', colours: ['#ffffff', '#000000'],
    // white with black shorts and black-topped white socks, as at Anfield; red-and-black chequered away; sky-blue third
    home: { shirt: '#ffffff', shorts: '#141414', socks: '#ffffff', sockTop: '#141414', number: '#141414' },
    away: { shirt: '#cf1f2e', second: '#141414', pattern: 'chequers', shorts: '#cf1f2e', socks: '#cf1f2e', number: '#ffffff' },
    third: { shirt: '#a3d5ee', shorts: '#a3d5ee', socks: '#a3d5ee', number: '#1c2742' },
    // light blue at Anfield
    keeper: { shirt: '#8bc4ea', shorts: '#8bc4ea', socks: '#8bc4ea', number: '#141414', gloves: '#f5f5f5' },
    atAnfield: 'home',
  },
  {
    id: 'hull', name: 'Hull City', short: 'Hull City', code: 'HUL', colours: ['#f5a12d', '#000000'],
    // amber with broad black stripes and white shorts; white away with black and amber over the shoulders; royal-blue third
    home: { shirt: '#f4a02c', second: '#151515', pattern: 'stripes', shorts: '#ffffff', socks: '#151515', sockTop: '#f4a02c', number: '#151515' },
    away: { shirt: '#ffffff', second: '#151515', pattern: 'yoke', shorts: '#151515', socks: '#ffffff', number: '#151515' },
    third: { shirt: '#2c5bd5', shorts: '#ffffff', socks: '#2c5bd5', number: '#ffffff' },
    // the home goalkeeper's dark green
    keeper: { shirt: '#1f5a34', shorts: '#1f5a34', socks: '#1f5a34', number: '#ffffff', gloves: '#f5f5f5' },
    atAnfield: 'home',
  },
  {
    id: 'ipswich', name: 'Ipswich Town', short: 'Ipswich Town', code: 'IPS', colours: ['#0044a9', '#ffffff'],
    // royal blue with white shorts; cream away with black shorts and socks; black third
    home: { shirt: '#0b41a8', shorts: '#ffffff', socks: '#0b41a8', sockTop: '#ffffff', number: '#ffffff' },
    away: { shirt: '#f2e8cf', shorts: '#151515', socks: '#151515', number: '#151515' },
    third: { shirt: '#161616', shorts: '#161616', socks: '#161616', number: '#d4af37' },
    // the goalkeepers' lilac
    keeper: { shirt: '#b49ddb', shorts: '#b49ddb', socks: '#b49ddb', number: '#151515', gloves: '#f5f5f5' },
    atAnfield: 'home',
  },
  {
    id: 'leeds', name: 'Leeds United', short: 'Leeds', code: 'LEE', colours: ['#ffffff', '#1d428a'],
    // white, its thin blue and yellow stripes too fine to read; yellow away with navy shorts; carbon third
    home: { shirt: '#ffffff', shorts: '#ffffff', socks: '#ffffff', number: '#1d428a' },
    away: { shirt: '#f6d118', shorts: '#1b2440', socks: '#f6d118', number: '#1b2440' },
    third: { shirt: '#2e3033', shorts: '#2e3033', socks: '#2e3033', number: '#c3c7cc' },
    // the home goalkeeper's was not found; the pink of the goalkeepers' second kit
    keeper: { shirt: '#ef6a9a', shorts: '#ef6a9a', socks: '#ef6a9a', number: '#141414', gloves: '#f5f5f5' },
    atAnfield: 'home',
  },
  {
    id: 'man-city', name: 'Manchester City', short: 'Man City', code: 'MCI', colours: ['#6cabdd', '#ffffff'],
    // sky blue fading to white, with white shorts and pale socks, as at Anfield; black away with yellow socks; white third with a navy band
    home: { shirt: '#98c5e9', second: '#eef6fc', pattern: 'fade', shorts: '#ffffff', socks: '#ffffff', sockTop: '#98c5e9', number: '#1c2c5b' },
    away: { shirt: '#151515', shorts: '#151515', socks: '#f3c623', number: '#f0d88a' },
    third: { shirt: '#ffffff', second: '#1c2c5b', pattern: 'band', shorts: '#1c2c5b', socks: '#1c2c5b', number: '#1c2c5b' },
    // not seen at Anfield: the first of the three goalkeeper shirts, orange
    keeper: { shirt: '#f47d0e', shorts: '#1a1a1a', socks: '#f47d0e', number: '#1a1a1a', gloves: '#f5f5f5' },
    atAnfield: 'home', rival: 'big',
  },
  {
    id: 'man-utd', name: 'Manchester United', short: 'Man Utd', code: 'MUN', colours: ['#da291c', '#000000'],
    // red with white shorts and black socks; royal-blue away; off-white third, worn at Anfield with dark-topped white socks
    home: { shirt: '#da291c', shorts: '#ffffff', socks: '#141414', number: '#ffffff' },
    away: { shirt: '#1f4fbf', shorts: '#1f4fbf', socks: '#1f4fbf', number: '#ffffff' },
    third: { shirt: '#f4f1e8', shorts: '#f4f1e8', socks: '#ffffff', sockTop: '#2b2a2e', number: '#5b1e2a' },
    // all in yellow with black stripes at Anfield
    keeper: { shirt: '#f5d20a', second: '#141414', pattern: 'stripes', shorts: '#f5d20a', socks: '#f5d20a', number: '#141414', gloves: '#f5f5f5' },
    atAnfield: 'third', rival: 'big',
  },
  {
    id: 'newcastle', name: 'Newcastle United', short: 'Newcastle', code: 'NEW', colours: ['#241f20', '#ffffff'],
    // black and white "barcode" stripes with black shorts and socks; night-navy away; powder-plum third
    home: { shirt: '#ffffff', second: '#151515', pattern: 'stripes', shorts: '#151515', socks: '#151515', number: '#151515' },
    away: { shirt: '#17233b', shorts: '#17233b', socks: '#17233b', number: '#ffffff' },
    third: { shirt: '#cab9d9', shorts: '#cab9d9', socks: '#cab9d9', number: '#4b2b5b' },
    // grey
    keeper: { shirt: '#8b9097', shorts: '#8b9097', socks: '#8b9097', number: '#151515', gloves: '#f5f5f5' },
    atAnfield: 'home',
  },
  {
    id: 'nottm-forest', name: 'Nottingham Forest', short: "Nott'm Forest", code: 'NFO', colours: ['#dd0000', '#ffffff'],
    // red with white shorts; dark-green away; light-blue third, worn at Anfield with white shorts and socks
    home: { shirt: '#d70926', shorts: '#ffffff', socks: '#d70926', number: '#ffffff' },
    away: { shirt: '#0c3125', shorts: '#0c3125', socks: '#0c3125', number: '#ffffff' },
    third: { shirt: '#9fcaea', shorts: '#ffffff', socks: '#ffffff', number: '#1c2742' },
    // all orange at Anfield
    keeper: { shirt: '#ff8a1e', shorts: '#ff8a1e', socks: '#ff8a1e', number: '#141414', gloves: '#f5f5f5' },
    atAnfield: 'third',
  },
  {
    id: 'sunderland', name: 'Sunderland', short: 'Sunderland', code: 'SUN', colours: ['#eb172b', '#ffffff'],
    // red and white stripes with black shorts; pink away with a black yoke; deep-blue third
    home: { shirt: '#ffffff', second: '#e8192c', pattern: 'stripes', shorts: '#151515', socks: '#151515', sockTop: '#e8192c', number: '#151515' },
    away: { shirt: '#f4a3c4', second: '#161616', pattern: 'yoke', shorts: '#f4a3c4', socks: '#f4a3c4', number: '#161616' },
    third: { shirt: '#1b2a7c', shorts: '#141d5a', socks: '#141d5a', number: '#c47c4c' },
    // the bright yellow away goalkeeper's shirt, from shop listings
    keeper: { shirt: '#f2e21a', shorts: '#f2e21a', socks: '#f2e21a', number: '#161616', gloves: '#f5f5f5' },
    atAnfield: 'away',
  },
  {
    id: 'tottenham', name: 'Tottenham Hotspur', short: 'Spurs', code: 'TOT', colours: ['#132257', '#ffffff'],
    // white with navy shorts; very dark navy away, worn at Anfield; purple third
    home: { shirt: '#ffffff', shorts: '#132257', socks: '#ffffff', number: '#132257' },
    away: { shirt: '#161c31', shorts: '#161c31', socks: '#161c31', number: '#ffffff' },
    third: { shirt: '#6c40a2', shorts: '#4b2c74', socks: '#6c40a2', number: '#ffffff' },
    // bright pink
    keeper: { shirt: '#ff4fa2', shorts: '#ff4fa2', socks: '#ff4fa2', number: '#161c31', gloves: '#f5f5f5' },
    atAnfield: 'away',
  },
];

// ---------------------------------------------------------------------------
// The squad
// ---------------------------------------------------------------------------

/**
 * Liverpool's first team on 30 November 2026: 31 players (people note,
 * section 1, and the club's portraits in pictures 15 and 16). Salah,
 * Robertson, Konaté and Curtis Jones left in the summer, and No. 20 is retired
 * in memory of Diogo Jota.
 *
 * Within each position the starters come first: the side that drew at Everton
 * on 29 November, Alisson; Frimpong, Jacquet, Van Dijk, Kerkez; Szoboszlai,
 * Mac Allister, Wirtz; Ngumoha, Isak, Barcola. Played as a 4-3-3, the
 * defenders are right to left, and so are the forwards.
 *
 * Van Dijk's hair is drawn as it is in the pictures of 22 November, pulled back
 * into a small knot, rather than short as the note has it from his portrait.
 */
export const SQUAD: Player[] = [
  // goalkeepers
  { name: 'Alisson', number: 1, position: 'GK', look: { skin: S.light, hair: H.dark, hairStyle: 'long', beard: true, height: 1.93 }, signature: { save: true, note: "his save against Napoli, 2018; his header at West Brom, 2021" } },
  { name: 'Mamardashvili', number: 25, position: 'GK', look: { skin: S.olive, hair: H.black, hairStyle: 'short', beard: true, height: 1.97 } },
  { name: 'Woodman', number: 28, position: 'GK', look: { skin: S.fair, hair: H.mid, hairStyle: 'short', height: 1.88 } },
  { name: 'Jaroš', number: 56, position: 'GK', look: { skin: S.pale, hair: H.fairBrown, hairStyle: 'short', beard: true, height: 1.9 } },
  { name: 'Davies', number: 95, position: 'GK', look: { skin: S.fair, hair: H.brown, hairStyle: 'short', beard: true, height: 1.9 } },
  // defenders
  { name: 'Frimpong', number: 30, position: 'DF', look: { skin: S.darkBrown, hair: H.black, hairStyle: 'braids', goatee: true, height: 1.71 } },
  { name: 'Jacquet', number: 5, position: 'DF', look: { skin: S.darkBrown, hair: H.black, hairStyle: 'braids', moustache: true, height: 1.9 } },
  { name: 'Van Dijk', number: 4, position: 'DF', captain: true, look: { skin: S.brown, hair: H.black, hairStyle: 'tied', beard: true, height: 1.95 }, signature: { finish: 'header', celebrate: 'fists', note: 'the captain, rising for corners' } },
  { name: 'Kerkez', number: 6, position: 'DF', look: { skin: S.fair, hair: H.mid, hairStyle: 'short', height: 1.8 } },
  { name: 'Gomez', number: 2, position: 'DF', look: { skin: S.darkBrown, hair: H.black, hairStyle: 'curly', beard: true, height: 1.88 } },
  { name: 'Bradley', number: 12, position: 'DF', look: { skin: S.fair, hair: H.brown, hairStyle: 'short', beard: true, height: 1.8 } },
  { name: 'Leoni', number: 15, position: 'DF', look: { skin: S.fair, hair: H.dark, hairStyle: 'short', height: 1.96 } },
  { name: 'Tsimikas', number: 21, position: 'DF', look: { skin: S.olive, hair: H.dark, hairStyle: 'tied', goatee: true, height: 1.79 } },
  { name: 'Araújo', number: 33, position: 'DF', look: { skin: S.brown, hair: H.platinum, hairStyle: 'short', goatee: true, facial: H.black, height: 1.91 } },
  { name: 'Chambers', number: 44, position: 'DF', look: { skin: S.fair, hair: H.dark, hairStyle: 'short', height: 1.81 } },
  // midfielders
  { name: 'Szoboszlai', number: 8, position: 'MF', look: { skin: S.fair, hair: H.dark, hairStyle: 'tied', beard: true, height: 1.86 }, signature: { finish: 'freekick', note: 'his free kick from 32 yards against Arsenal, 31 August 2025' } },
  { name: 'Mac Allister', number: 10, position: 'MF', look: { skin: S.fair, hair: H.lightBrown, hairStyle: 'short', beard: true, height: 1.76 }, signature: { finish: 'edge', celebrate: 'arms-out', note: 'the strike from the edge of the box against Spurs that shook the ground, 27 April 2025' } },
  { name: 'Wirtz', number: 7, position: 'MF', look: { skin: S.fair, hair: H.lightBrown, hairStyle: 'short', height: 1.76 } },
  { name: 'Endo', number: 3, position: 'MF', look: { skin: S.eastAsian, hair: H.black, hairStyle: 'short', height: 1.78 } },
  { name: 'Gravenberch', number: 38, position: 'MF', look: { skin: S.brown, hair: H.black, hairStyle: 'short', goatee: true, height: 1.9 } },
  { name: 'Nyoni', number: 42, position: 'MF', look: { skin: S.darkBrown, hair: H.black, hairStyle: 'short', height: 1.8 } },
  { name: 'McConnell', number: 53, position: 'MF', look: { skin: S.fair, hair: H.lightBrown, hairStyle: 'curly', height: 1.75 } },
  // forwards
  { name: 'Ngumoha', number: 73, position: 'FW', look: { skin: S.darkBrown, hair: H.black, hairStyle: 'braids', height: 1.7 } },
  { name: 'Isak', number: 9, position: 'FW', look: { skin: S.darkBrown, hair: H.black, hairStyle: 'short', goatee: true, height: 1.9 } },
  { name: 'Barcola', number: 29, position: 'FW', look: { skin: S.lightBrown, hair: H.blond, hairStyle: 'braids', goatee: true, facial: H.dark, height: 1.82 } },
  { name: 'Gakpo', number: 18, position: 'FW', look: { skin: S.brown, hair: H.black, hairStyle: 'short', beard: true, height: 1.93 } },
  { name: 'Ekitike', number: 22, position: 'FW', look: { skin: S.lightBrown, hair: H.blond, hairStyle: 'curly', goatee: true, facial: H.dark, height: 1.9 } },
  { name: 'Víctor M.V.', number: 23, position: 'FW', look: { skin: S.pale, hair: H.ginger, hairStyle: 'curly', height: 1.73 } },
  { name: 'Chiesa', number: 14, position: 'FW', look: { skin: S.fair, hair: H.brown, hairStyle: 'short', height: 1.75 } },
  { name: 'Koumas', number: 67, position: 'FW', look: { skin: S.fair, hair: H.brown, hairStyle: 'curly', height: 1.82 } },
  { name: 'Danns', number: 76, position: 'FW', look: { skin: S.lightBrown, hair: H.dark, hairStyle: 'long', goatee: true, height: 1.83 } },
];

// ---------------------------------------------------------------------------
// The legends
// ---------------------------------------------------------------------------

/**
 * The legends who play the Legends match, in their prime, with the numbers
 * they are known by (people note, sections 4 and 5, and the club's header
 * photographs in pictures 29 to 38). Only the living: Keegan, who died in July
 * 2026, Clemence, Hunt, St John, Yeats, Hughes, Smith and Liddell are not
 * here, and nor is Diogo Jota, honoured at his memorial and never as a figure.
 *
 * Within each position those who start come first, so that the first eleven
 * play the first half: Dudek; Carragher, Hyypiä, Hansen, Agger; Gerrard,
 * Alonso, Barnes; Dalglish, Rush, Torres. Suárez, Fowler and Salah come on at
 * half-time, with others from the bench.
 *
 * Agger and Glen Johnson are among the legends who play these matches today
 * (section 7); their looks and numbers are from memory, as are Reina's look,
 * Souness's and McManaman's heights and Kuyt's height.
 */
export const LEGENDS: Player[] = [
  // goalkeepers
  { name: 'Dudek', number: 1, position: 'GK', look: { skin: S.fair, hair: H.dark, hairStyle: 'short', height: 1.88 }, signature: { save: true, wobble: true, note: 'Istanbul, 25 May 2005: the double save, and the wobbling legs in the shoot-out' } },
  { name: 'Grobbelaar', number: 1, position: 'GK', look: { skin: S.light, hair: H.dark, hairStyle: 'short', moustache: true, height: 1.85 }, signature: { wobble: true, note: "the spaghetti legs, Rome, 30 May 1984" } },
  { name: 'Reina', number: 25, position: 'GK', look: { skin: S.olive, hair: H.dark, hairStyle: 'short', height: 1.88 } },
  // defenders
  { name: 'Carragher', number: 23, position: 'DF', look: { skin: S.fair, hair: H.dark, hairStyle: 'short', height: 1.85 } },
  { name: 'Hyypiä', number: 4, position: 'DF', look: { skin: S.pale, hair: H.paleBlond, hairStyle: 'short', height: 1.93 }, signature: { finish: 'header', celebrate: 'finger', note: 'pointing a finger to the sky' } },
  { name: 'Hansen', number: 6, position: 'DF', look: { skin: S.fair, hair: H.dark, hairStyle: 'long', height: 1.88 } },
  { name: 'Agger', number: 5, position: 'DF', look: { skin: S.pale, hair: H.lightBrown, hairStyle: 'short', height: 1.91 } },
  { name: 'Johnson', number: 2, position: 'DF', look: { skin: S.darkBrown, hair: H.black, hairStyle: 'short', height: 1.82 } },
  // midfielders
  { name: 'Gerrard', number: 8, position: 'MF', captain: true, look: { skin: S.fair, hair: H.brown, hairStyle: 'short', height: 1.85 }, signature: { finish: 'longshot', celebrate: 'fists', note: 'the half-volley against Olympiacos, 8 December 2004; both fists clenched' } },
  { name: 'Alonso', number: 14, position: 'MF', look: { skin: S.light, hair: H.dark, hairStyle: 'short', beard: true, height: 1.83 }, signature: { finish: 'ownhalf', celebrate: 'arms-out', note: 'from inside his own half, at Luton and against Newcastle, 2006' } },
  { name: 'Barnes', number: 10, position: 'MF', look: { skin: S.darkBrown, hair: H.black, hairStyle: 'short', height: 1.81 }, signature: { finish: 'solo', note: 'the solo run from halfway against QPR, 1987' } },
  { name: 'Souness', number: 11, position: 'MF', look: { skin: S.fair, hair: H.dark, hairStyle: 'curly', moustache: true, height: 1.8 } },
  { name: 'McManaman', number: 17, position: 'MF', look: { skin: S.fair, hair: H.brown, hairStyle: 'curly', height: 1.83 } },
  { name: 'Henderson', number: 14, position: 'MF', look: { skin: S.fair, hair: H.brown, hairStyle: 'short', beard: true, height: 1.83 } },
  // forwards
  { name: 'Dalglish', number: 7, position: 'FW', look: { skin: S.fair, hair: H.sandy, hairStyle: 'short', height: 1.73 }, signature: { finish: 'dink', celebrate: 'arms-up', note: 'the dink at Wembley, 10 May 1978; both arms straight up, grinning' } },
  { name: 'Rush', number: 9, position: 'FW', look: { skin: S.fair, hair: H.dark, hairStyle: 'short', moustache: true, height: 1.8 } },
  { name: 'Torres', number: 9, position: 'FW', look: { skin: S.fair, hair: H.fairBrown, hairStyle: 'long', height: 1.86 }, signature: { celebrate: 'finger', note: 'wheeling away with a finger raised' } },
  { name: 'Suárez', number: 7, position: 'FW', look: { skin: S.olive, hair: H.dark, hairStyle: 'short', height: 1.82 }, signature: { celebrate: 'knee-slide', note: 'the knee slide with both arms flung wide' } },
  { name: 'Fowler', number: 9, position: 'FW', look: { skin: S.fair, hair: H.dark, hairStyle: 'short', height: 1.75 }, signature: { celebrate: 'fists-high', note: 'both fists high' } },
  { name: 'Salah', number: 11, position: 'FW', look: { skin: S.lightBrown, hair: H.black, hairStyle: 'curly', beard: true, height: 1.75 }, signature: { celebrate: 'sky', note: 'one arm pointing to the sky' } },
  { name: 'Owen', number: 10, position: 'FW', look: { skin: S.fair, hair: H.dark, hairStyle: 'short', height: 1.73 } },
  { name: 'Kuyt', number: 18, position: 'FW', look: { skin: S.pale, hair: H.paleBlond, hairStyle: 'curly', height: 1.84 } },
  { name: 'Firmino', number: 9, position: 'FW', look: { skin: S.tan, hair: H.dark, hairStyle: 'short', height: 1.81 } },
  { name: 'Mané', number: 10, position: 'FW', look: { skin: S.deep, hair: H.black, hairStyle: 'short', height: 1.75 } },
  { name: 'Origi', number: 27, position: 'FW', look: { skin: S.darkBrown, hair: H.black, hairStyle: 'tied', height: 1.89 }, signature: { celebrate: 'arms-out', note: 'arms spread wide' } },
];

// ---------------------------------------------------------------------------
// The touchline
// ---------------------------------------------------------------------------

/**
 * Andoni Iraola, head coach since 4 June 2026 (people note, section 2;
 * pictures 15, 17 and 18): short dark-brown hair swept to one side, a lean
 * face, dark stubble and a moustache. At Everton on 29 November he wore a long
 * black padded coat with a hood over a black zip top.
 */
export const HEAD_COACH: Staff = {
  name: 'Iraola', role: 'head coach',
  look: { skin: S.fair, hair: H.dark, hairStyle: 'short', moustache: true, height: 1.81 },
  dress: { top: '#17181b', trousers: '#1b1c20', shoes: '#141414', coat: true },
};

/**
 * Three of the coaches who came with him from Bournemouth. The club's staff
 * portraits are placeholders, so their looks are the builder's; they wear the
 * club's black track jacket.
 */
export const COACHES: Staff[] = [
  { name: 'De la Torre', role: 'assistant coach', look: { skin: S.light, hair: H.dark, hairStyle: 'short', beard: true, height: 1.78 }, dress: { top: '#1a1b1f', trousers: '#1a1b1f', shoes: '#141414' } },
  { name: 'Elphick', role: 'first-team coach', look: { skin: S.fair, hair: H.brown, hairStyle: 'short', height: 1.87 }, dress: { top: '#1a1b1f', trousers: '#1a1b1f', shoes: '#141414' } },
  { name: 'Cooper', role: 'first-team coach', look: { skin: S.fair, hair: H.mid, hairStyle: 'bald', beard: true, height: 1.83 }, dress: { top: '#1a1b1f', trousers: '#1a1b1f', shoes: '#141414' } },
];

/**
 * Jürgen Klopp, who led the legends' touchline with Dalglish in March 2026 and
 * did his fist pumps before the Kop (people note, sections 4, 5 and 7;
 * pictures 24 to 26): dark-rimmed glasses, a trimmed grey-blond beard, a dark
 * cap and a training top.
 */
export const KLOPP: Staff = {
  name: 'Klopp', role: 'manager',
  look: { skin: S.fair, hair: H.greyBlond, hairStyle: 'short', beard: true, height: 1.91 },
  dress: { top: '#252a33', trousers: '#1b1c20', shoes: '#151515', cap: '#151517', glasses: true },
};

// ---------------------------------------------------------------------------
// The officials and the ball
// ---------------------------------------------------------------------------

/**
 * The referees' kits. They wore black at Anfield on 25 October 2026 (league
 * note, section 6). That they change to another colour when black would
 * clash, and which colours they have, is from memory: the match picks the
 * first that stands apart from both sides.
 */
export const REFEREE_KITS: Kit[] = [
  { shirt: '#18181b', shorts: '#18181b', socks: '#18181b', number: '#ffffff' },
  { shirt: '#f2d21b', shorts: '#18181b', socks: '#18181b', number: '#18181b' },
  { shirt: '#25b3a4', shorts: '#18181b', socks: '#18181b', number: '#18181b' },
  { shirt: '#e0457b', shorts: '#18181b', socks: '#18181b', number: '#18181b' },
];

/** An assistant referee's flag. */
export const FLAG = '#f6b81c';

/** The league's ball: a base colour and the colours of its graphics. */
export interface Ball { base: string; graphics: string[] }

/**
 * Puma's ball for 2026–27 (league note, section 6): white with swirling
 * purple, pink and blue graphics, and by 22 November a yellow winter ball
 * with the same graphics. That the winter ball is used from November to
 * February is from memory.
 */
export const BALL: { usual: Ball; winter: Ball } = {
  usual: { base: '#f4f4f1', graphics: ['#6e3fa3', '#e2489a', '#2f6bd6'] },
  winter: { base: '#f4d51e', graphics: ['#6e3fa3', '#e2489a', '#2f6bd6'] },
};

/** The ball in use on a day. */
export function ballFor(d: Date): Ball {
  const month = d.getMonth();
  return month >= 10 || month <= 1 ? BALL.winter : BALL.usual;
}
