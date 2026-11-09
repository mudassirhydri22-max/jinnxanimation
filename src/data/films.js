/* Screening room: open films by Blender Studio, shown as examples of the formats we make.
   None of these films is Jinnx work. Every one is released by the Blender Foundation under a
   Creative Commons Attribution licence, which allows reuse with credit; the credit line, the
   licence link and the "excerpt" note below are what that licence asks for, so keep them.

   Media for each film lives in public/media/films/ (built by render/films/build_films.sh):
   NAME-loop(.av1).mp4, NAME-poster.jpg, NAME-clip(.av1).mp4, NAME-still.jpg.
   `peertube` is the film's ID on video.blender.org, Blender's own video server, used for the
   full-film embed. `page` is the film's official page. `holder` is the copyright holder named in
   the credit (Blender Foundation unless set). */

const BY4 = { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' };
const BY3 = { name: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' };
const BY25 = { name: 'CC BY 2.5', url: 'https://creativecommons.org/licenses/by/2.5/' };

export const films = [
  {
    id: 'spring', title: 'Spring', year: 2019, runtime: '7:44', aspect: '2.39:1', ar: 2.39,
    genre: 'Painterly fantasy, 3D',
    note: 'A shepherd girl and her dog face ancient spirits to keep the cycle of life going.',
    format: 'Book trailer', forLabel: 'Book trailers and covers',
    licence: BY4, page: 'https://studio.blender.org/projects/spring/', peertube: '3d95fb3d-c866-42c8-9db1-fe82f48ccb95',
  },
  {
    id: 'sintel', title: 'Sintel', year: 2010, runtime: '14:48', aspect: '2.35:1', ar: 2.35,
    genre: 'Epic fantasy, 3D',
    note: 'A young woman sets out on a dangerous quest to find Scales, the baby dragon she befriended.',
    format: 'Book trailer', forLabel: 'Fantasy book trailers',
    licence: BY3, page: 'https://studio.blender.org/projects/sintel/', peertube: '0eb052d0-fd51-43e6-aa33-ecdbf77a5d40',
  },
  {
    id: 'charge', title: 'Charge', year: 2022, runtime: '4:23', aspect: '2.39:1', ar: 2.39,
    genre: 'Sci-fi action, 3D',
    note: 'In an energy-starved future, an old man breaks into a guarded plant and meets a deadly robot.',
    format: 'Game trailer', forLabel: 'Game trailers',
    licence: BY4, page: 'https://studio.blender.org/projects/charge/', peertube: '04da454b-9893-4184-98f3-248d00625efe',
  },
  {
    id: 'wingit', title: 'Wing It!', year: 2023, runtime: '3:58', aspect: '16:9', ar: 16 / 9,
    genre: 'Slapstick comedy, 3D',
    note: 'An uptight engineer gets an unwelcome visit from an eager wannabe pilot, and a home-made rocket takes them both for a ride.',
    format: 'Character animation', forLabel: 'Character animation',
    licence: BY4, page: 'https://studio.blender.org/projects/wing-it/', peertube: 'bd0084a5-1d26-4816-ab5e-1bad9e2fb990',
  },
  {
    id: 'hero', title: 'Hero', year: 2018, runtime: '3:57', aspect: '2.39:1', ar: 2.39,
    genre: 'Hand-drawn 2D action',
    note: 'A showcase for Grease Pencil, the tools for drawing and animating in 2D inside Blender.',
    format: 'Illustration', forLabel: 'Illustration in motion',
    licence: BY4, page: 'https://studio.blender.org/projects/hero/', peertube: '3eb93cab-79a2-4fd5-a636-d42e5c59ddea',
  },
  {
    id: 'coffee', title: 'Coffee Run', year: 2020, runtime: '3:04', aspect: '2.39:1', ar: 2.39,
    genre: 'Flat colour, fast cuts',
    note: 'Fuelled by caffeine, a young woman runs through the bittersweet memories of a past relationship.',
    format: 'Social motion', forLabel: 'Social motion',
    licence: BY4, page: 'https://studio.blender.org/projects/coffee-run/', peertube: 'ff8fe61b-026f-4f07-b66b-2a790d6f6ab1',
  },
  {
    id: 'sprite', title: 'Sprite Fright', year: 2021, runtime: '10:30', aspect: '2.39:1', ar: 2.39,
    genre: 'Comedy horror, 3D characters',
    note: 'Rowdy teenagers trek into a quiet forest and meet the mushroom sprites who live there.',
    format: 'Key art', forLabel: 'Characters and key art',
    licence: BY4, page: 'https://studio.blender.org/projects/sprite-fright/', peertube: 'a69d68a5-a0e0-4a80-9d66-49f093c97aaf',
  },
  {
    id: 'dweebs', title: 'The Daily Dweebs', year: 2017, runtime: '1:00', aspect: '16:9', ar: 16 / 9,
    genre: 'Cartoon series pilot, 3D',
    note: 'The pilot for a planned series about Dixey the pet and his shenanigans in 1950s American suburbia.',
    format: 'Short film or series', forLabel: 'Series pilots',
    licence: BY4, page: 'https://video.blender.org/videos/watch/7b2eff2a-35f2-4403-9d88-d0dd6e4b5ba1', peertube: '7b2eff2a-35f2-4403-9d88-d0dd6e4b5ba1',
  },
  {
    id: 'llamigos', title: 'Caminandes 3: Llamigos', year: 2016, runtime: '2:30', aspect: '16:9', ar: 16 / 9,
    genre: 'Cartoon gag, 3D',
    note: 'Winter in Patagonia: Koro the llama and a pesky penguin fight over the last berry.',
    format: 'Product promo', forLabel: 'Mascots and short promos',
    licence: BY3, page: 'https://studio.blender.org/projects/caminandes-3/', peertube: '23f3ef79-15dc-44c5-aa45-cf92e78a4509',
  },
  {
    id: 'glass', title: 'Glass Half', year: 2015, runtime: '3:13', aspect: '16:9', ar: 16 / 9,
    genre: 'Flat 2D-style comedy',
    note: 'Two gallery-goers see very different things in the same works of art.',
    format: 'Explainer', forLabel: 'Explainers',
    licence: BY4, page: 'https://studio.blender.org/projects/glass-half/', peertube: '64222c8a-c4c7-4b3b-9850-7fb2078edcf6',
  },
  {
    id: 'bbb', title: 'Big Buck Bunny', year: 2008, runtime: '9:56', aspect: '16:9', ar: 16 / 9,
    genre: 'Cartoon comedy, 3D',
    note: 'A gentle giant rabbit gets even with three bullying rodents.',
    format: 'Illustrated book', forLabel: 'Picture-book stories',
    licence: BY3, page: 'https://studio.blender.org/projects/big-buck-bunny/', peertube: 'bf1f3fb5-b119-4f9f-9930-8e20e892b898',
  },
  {
    id: 'elephants', title: 'Elephants Dream', year: 2006, runtime: '10:54', aspect: '16:9', ar: 16 / 9,
    genre: 'Surreal sci-fi, 3D',
    note: 'Two men wander an endless, shifting machine. The very first open movie, made in 2006.',
    format: '3D animation', forLabel: 'Surreal 3D worlds',
    holder: 'Netherlands Media Art Institute and Blender Foundation',
    licence: BY25, page: 'https://studio.blender.org/projects/elephants-dream/', peertube: 'cccc3e60-0291-4ecc-aa56-39b2e2c7d0d5',
  },
];

export const CLIP_SECONDS = 24;
export const holderOf = (f) => f.holder || 'Blender Foundation';
