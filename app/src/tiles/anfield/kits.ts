// The clubs of the 2026–27 Premier League and their kits, Liverpool's squad,
// and the club's legends: the data the matches are played with. Taken from
// docs/districts/research/anfield-the-league.md and anfield-the-people.md.
// Nothing in this file draws anything.

/** A kit, as it reads from across a stadium: its colours and its pattern. Colours are CSS colours. */
export interface Kit {
  shirt: string;
  /** A second colour for the pattern, and the sleeves if they differ. */
  second?: string;
  sleeves?: string;
  pattern?: 'plain' | 'stripes' | 'hoops' | 'halves' | 'sash' | 'chequers';
  shorts: string;
  socks: string;
  /** The colour of the numbers and names on the back. */
  number: string;
}

/** A club that visits Anfield. */
export interface Club {
  id: string;
  name: string;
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
  hairStyle?: 'short' | 'long' | 'curly' | 'bald' | 'tied' | 'afro';
  beard?: boolean;
  /** Height in metres. */
  height: number;
}

/** A player in a match. */
export interface Player {
  name: string;
  number: number;
  position: 'GK' | 'DF' | 'MF' | 'FW';
  look: Look;
}

/** Liverpool's kits for 2026–27. */
export const LIVERPOOL: { home: Kit; away: Kit; third: Kit; keeper: Kit; colours: [string, string] } = {
  home: { shirt: '#c8102e', shorts: '#c8102e', socks: '#c8102e', number: '#ffffff' },
  away: { shirt: '#ffffff', shorts: '#c8102e', socks: '#ffffff', number: '#c8102e' },
  third: { shirt: '#1b1b1d', shorts: '#1b1b1d', socks: '#1b1b1d', number: '#c0c4c8' },
  keeper: { shirt: '#2f8f4e', shorts: '#2f8f4e', socks: '#2f8f4e', number: '#ffffff' },
  colours: ['#c8102e', '#ffffff'],
};

/** The nineteen other clubs of the season. To be filled from the research. */
export const CLUBS: Club[] = [];

/** Liverpool's first-team squad. To be filled from the research. */
export const SQUAD: Player[] = [];

/** The legends who play the Legends match. To be filled from the research. */
export const LEGENDS: Player[] = [];
