/* Our work: animated shorts, storybook films and promos made by Jinnx Animations, with AI tools in the
   pipeline. Animation only: the studio's movie-style (cinematic) samples live on jinnxbookpress.com's
   Book Trailers page instead. Unlike films.js (Blender Studio's open films, always credited),
   everything here is the studio's own.

   Media for each piece lives in public/media/work/ (built by render/own/build_own.sh from the masters):
   ID-loop(.av1).mp4 and ID-poster.jpg for the card, ID-film.mp4 and ID-still.jpg for the player.
   `fullId` names a longer cut of the same piece: the card plays the short one, and the player offers
   "Watch the full film" with the longer one. `ar` is the aspect the player frames it at. */

export const work = [
  {
    id: 'delivery', title: 'Special Delivery', kind: 'Animated short', runtime: '4:47', ar: 16 / 9, group: 'films',
    note: 'A 3D animated short: a delivery, a city and a pigeon with opinions.',
    format: 'Short film or series',
  },
  {
    id: 'twohomes', title: 'Two Homes, One Child', kind: 'Storybook film', runtime: '0:30', ar: 16 / 9, group: 'films',
    fullId: 'twohomes-full', fullRuntime: '4:10', clipLabel: 'trailer',
    note: 'A crochet-style story about Tuku, a boy growing up between two homes. The card plays the trailer; the player has the full film.',
    format: 'Short film or series',
  },
  {
    id: 'cookie', title: 'The Cookie', kind: 'Holiday short', runtime: '0:30', ar: 16 / 9, group: 'films',
    note: 'A Christmas elf, one cookie under a glass dome, and a plan.',
    format: '3D animation',
  },
  {
    id: 'ragab', title: 'Ragab’s Glasses', kind: 'Animated short', runtime: '0:15', ar: 16 / 9, group: 'films',
    note: 'An old optician’s shop in a busy market street, in warm stylised 3D.',
    format: 'Character animation',
  },
  {
    id: 'promo', title: 'Character promo', kind: 'Promo', runtime: '0:20', ar: 16 / 9, group: 'films',
    note: 'A cast of 3D characters in a grand old room: the look of a brand film or a launch teaser.',
    format: 'Product promo',
  },
  {
    id: 'market-day', title: 'Market Day', kind: 'Animated scene', runtime: '0:30', ar: 16 / 9, group: 'films',
    note: 'A boy, a girl and a masked stranger in a crowded market, in stylised 3D.',
    format: 'Character animation',
  },
];

export const workGroups = {
  films: 'Animated shorts and promos',
};
