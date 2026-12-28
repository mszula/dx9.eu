import type { ImageMetadata } from 'astro';
import auction from '../assets/shots/gearhead-auction.webp';
import paint from '../assets/shots/gearhead-paint.webp';
import carlot from '../assets/shots/gearhead-carlot.webp';
import junkyard from '../assets/shots/gearhead-junkyard.webp';
import wackiWalk from '../assets/shots/wacki-walk.png';
import wackiStreet from '../assets/shots/wacki-street.png';
import wackiTitle from '../assets/shots/wacki-title.png';
import oelModern from '../assets/shots/oel-modern.webp';
import oelThumb from '../assets/shots/oel-thumb.png';
import oelTitle from '../assets/shots/oel-c64-title.png';
import oelPrices from '../assets/shots/oel-c64-prices.png';
import sorting from '../assets/shots/visual-sorting.webp';
import sdr from '../assets/shots/sdretriever.webp';
import auctionClip from '../assets/clips/gearhead-auction.mp4';
import wackiClip from '../assets/clips/wacki-street.mp4';
import oelClip from '../assets/clips/oel-gusher.mp4';
import sortingClip from '../assets/clips/visual-sorting.mp4';
import sdrClip from '../assets/clips/sdretriever.mp4';

export interface Shot {
  src: ImageMetadata;
  /** Short name on the switch above the picture. */
  label: string;
  alt: string;
  /** A short silent loop that starts on this very picture and plays over it (src/assets/clips). */
  clip?: string;
}

export interface Project {
  /**
   * Also the anchor of the section and the name of two pictures: the one the logo reflects
   * (src/assets/reflect, 1024 x 1024, horizon a little above the middle) and the still logo
   * made from it with `npm run render` (src/assets/still).
   */
  id: string;
  name: string;
  /** One sentence, shown next to the logo and at the top of the section. */
  line: string;
  text: string;
  facts: [label: string, value: string][];
  /** Left out while there is nothing to open: the page then says "Not out yet". */
  action?: { label: string; href: string };
  /** The project's own page, if the action does not lead there. */
  site?: { label: string; href: string };
  shots: Shot[];
  /** The square thumbnail next to the logo; without it the first picture is used. */
  thumb?: ImageMetadata;
  /** Where on that picture the thumbnail is cut from. */
  focus?: string;
}

// Nothing in here that goes stale: no versions, dates of releases or counters.
export const projects: Project[] = [
  {
    id: 'gearhead-garage',
    name: 'Gearhead Garage',
    line: 'The 1999 car-repair game, rebuilt from scratch.',
    text: 'Win a wreck at the auction, take it apart, swap what is broken, paint it and sell it on. The game keeps the original’s bugs, and a switch in the pause menu fixes some of them.',
    facts: [
      ['You need', 'A browser: no CD, nothing to install'],
      ['Also runs on', 'Windows, macOS, Linux and handhelds, if you have the CD'],
    ],
    action: { label: 'Play in your browser', href: 'https://gearhead.dx9.eu/play/' },
    site: { label: 'About the rebuild', href: 'https://gearhead.dx9.eu/' },
    shots: [
      { src: auction, clip: auctionClip, label: 'Auction', alt: 'A yellow pickup on the auction ramp, rows of empty chairs in front of it and the current bid on the side' },
      { src: paint, label: 'Paint', alt: 'A car in the workshop with a green roof and a purple bonnet, next to a palette of paints' },
      { src: carlot, label: 'Car lot', alt: 'A grey coupe and a pink pickup parked on the car lot, with their costs below' },
      { src: junkyard, label: 'Junkyard', alt: 'Engine parts lying in a wooden crate in the junkyard' },
    ],
    focus: '30% 50%',
  },
  {
    id: 'wacki',
    name: 'Wacki',
    line: 'A cult Polish adventure game from 1998, running on today’s machines.',
    text: 'Two teenagers from a Polish housing estate help an alien look for the pieces of his machine. The engine was rebuilt from the original program, so closely that even the save files have the same layout.',
    facts: [
      ['You need', 'The original CD, and some Polish'],
      ['Runs on', 'Windows, macOS, Linux, Android, handhelds and the PlayStation 2'],
    ],
    action: { label: 'Download for your device', href: 'https://mszula.github.io/wacki/' },
    shots: [
      { src: wackiWalk, clip: wackiClip, label: 'In the game', alt: 'Two cartoon teenagers, one with a huge afro, on a street between grey blocks of flats' },
      { src: wackiTitle, label: 'Title screen', alt: 'The title screen: a green alien in a bow tie and the two heroes on an orange background' },
    ],
    thumb: wackiStreet,
    focus: '48% 78%',
  },
  {
    id: 'oel-pumpers',
    name: 'Oel Pumpers',
    line: 'The 1983 Commodore 64 oil game for 2 to 6 players.',
    text: 'Drill, pump, wait for a good price and sabotage the others. The rules come from the original BASIC listing. Play it with a modern look or on a C64 screen, and switch even in the middle of a game.',
    facts: [
      ['You need', 'A browser: no account, nothing to install'],
      ['Players', 'Friends on one screen or online, or the computer'],
    ],
    action: { label: 'Play in your browser', href: 'https://oelgame.com/' },
    shots: [
      { src: oelModern, clip: oelClip, label: 'Modern', alt: 'The game’s dark interface: oil fields, companies, an oil price chart and the ranking of three players' },
      { src: oelPrices, label: 'C64', alt: 'A chart of future oil prices in purple blocks on a Commodore 64 screen' },
      { src: oelTitle, label: 'Title screen', alt: 'The word OEL in huge purple blocks on a brown Commodore 64 screen' },
    ],
    thumb: oelThumb,
  },
  {
    id: 'visual-sorting',
    name: 'Visual Sorting',
    line: 'Sorting algorithms you can watch and hear.',
    text: 'Pick an algorithm and see the bars fall into place, each with a tone that matches its height. Race two algorithms on the same bars, or walk through one step by step.',
    facts: [
      ['You need', 'A browser, with the sound on'],
      ['Good for', 'Learning how sorting works, or just staring'],
    ],
    action: { label: 'Open in your browser', href: 'https://mszula.github.io/visual-sorting/' },
    shots: [{ src: sorting, clip: sortingClip, label: 'The app', alt: 'Over a hundred pale bars of random heights, with a list of algorithms and a green Start button below' }],
    focus: '40% 0%',
  },
  {
    id: 'sdretriever',
    name: 'SDRetriever',
    line: 'Plug in a radio receiver and see what transmits around you.',
    text: 'It sweeps the radio spectrum, works out what each signal is and reads what it says about itself: stations, aircraft, weather sensors, cell towers. You never tune to anything. It finds the signals and brings them to you, hence the dog.',
    facts: [
      ['You need', 'A HackRF or an RTL-SDR receiver, and Chrome or Edge'],
      ['Stays private', 'What you receive never leaves your computer'],
    ],
    action: { label: 'Open in your browser', href: 'https://sdretriever.dx9.eu/' },
    shots: [{ src: sdr, clip: sdrClip, label: 'The app', alt: 'A radio spectrum on an amber background with named signals, and below it lists of radio stations, TV channels and networks' }],
    focus: '26% 0%',
  },
];
