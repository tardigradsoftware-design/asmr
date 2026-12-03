// YouTube title, description and hashtags for each video, varied by the seed so
// uploads do not read as copies of each other.

const pick = (arr, seed) => arr[Math.abs(seed) % arr.length];

const KIND_WORD = { color: 'color', flag: 'country', player: 'player', name: 'name' };

const vs = (names) => names.join(' vs ');
const EXTRA = {
  lab: ({ brand }) => ({
    titles: ['Every crushed ball comes back as more… until it bursts 🤯', 'From 1 ball to thousands in seconds', 'This machine never stops multiplying balls', 'Wait for the burst… 💥'],
    desc: `One ball, one machine. Every ball it crushes comes back as several copies, until the arena can't hold them anymore. Wait for the burst!\n\nNew video every day on ${brand}.`,
    tags: ['#satisfying', '#oddlysatisfying', '#simulation', '#physics', '#asmr', '#shorts'],
  }),
  press: ({ brand }) => ({
    titles: ['Every crushed ball splits into 3… how many fit?', 'From 1 ball to 10,000 in 30 seconds', 'Can the glass hold them all? 🤯', 'This press never stops splitting balls'],
    desc: `Every ball the press crushes bursts into 3 smaller balls. 1, 3, 9… until the glass is full. Guess the final number before the end!\n\nNew video every day on ${brand}.`,
    tags: ['#satisfying', '#hydraulicpress', '#simulation', '#oddlysatisfying', '#asmr', '#shorts'],
  }),
  escape: ({ word, names, info, brand }) => ({
    titles: [`Every bounce = +1 ball. Which ${word} escapes first?`, `${vs(names)} | Ball Escape Race`, `Can 100 balls escape the spinning ring?`, `This ring keeps multiplying balls…`],
    desc: `Each bounce clones the ball. Slip out of the gap to score. First to the goal wins.\n\nNew race every day on ${brand}.`,
    tags: ['#satisfying', '#simulation', '#bouncingball', '#asmr', '#oddlysatisfying', '#shorts'],
  }),
  melody: ({ info, brand }) => ({
    titles: ['Guess the song from the bouncing ball', 'Every bounce plays one note. Name this song!', 'Only real music fans get this one', 'Can you name the tune before the last ring?'],
    desc: `Every bounce plays the next note of a classic tune. Write the song in the comments before the reveal!\n\nAll tunes are public domain.\n\nNew song every day on ${brand}.`,
    tags: ['#guessthesong', '#satisfying', '#music', '#bouncingball', '#asmr', '#shorts'],
  }),
  sort: ({ info, brand }) => ({
    titles: [`AI solves the color sort puzzle in ${info.moves} moves`, 'Could you solve it in fewer moves?', 'The most satisfying ball sort ever', 'Watch AI sort every ball perfectly'],
    desc: `A solver sorts every tube one move at a time: ${info.moves} moves. Think you can beat it? Tell us in the comments.\n\nNew puzzle every day on ${brand}.`,
    tags: ['#satisfying', '#ballsort', '#puzzle', '#asmr', '#oddlysatisfying', '#shorts'],
  }),
  merge: ({ brand }) => ({
    titles: ['Can it merge all the way to RAINBOW?', 'The most satisfying merge ever 🌈', 'Same colors merge… until RAINBOW', 'Red to rainbow in one jar'],
    desc: `Two balls of the same color merge into the next color of the rainbow. Can it reach RAINBOW?\n\nNew merge every day on ${brand}.`,
    tags: ['#satisfying', '#merge', '#rainbow', '#asmr', '#oddlysatisfying', '#shorts'],
  }),
  sand: ({ info, brand }) => ({
    titles: ['Guess the picture before the sand runs out', 'Only 1% guess it before 50%', 'Sand art: what is it?', 'Pause when you know it!'],
    desc: `Colored sand builds a picture from the bottom up. Write your guess in the comments before the reveal!\n\nNew sand picture every day on ${brand}.`,
    tags: ['#satisfying', '#sandart', '#guess', '#pixelart', '#asmr', '#shorts'],
  }),
  zoom: ({ info, brand }) => ({
    titles: ['Wait for the ending… 🤯', 'What is it part of? Keep zooming out…', 'From an eye to the whole galaxy', 'This zoom never ends…'],
    desc: `Every picture is just one pixel of something bigger. Guess what comes next before it zooms out! Watch till the end…\n\nNew zoom every day on ${brand}.`,
    tags: ['#infinitezoom', '#pixelart', '#satisfying', '#loop', '#asmr', '#shorts'],
  }),
  evolution: ({ info, brand }) => ({
    titles: ['AI learns to walk: Gen 1 vs Gen 100', `From flopping to ${info.answer} in 100 generations`, 'Watch evolution teach this creature to walk', 'Generation 1 can\'t walk. Generation 100…'],
    desc: `A tiny creature evolves with a genetic algorithm. Generation 1 flops; generation 100 walks ${info.answer}.\n\nWhat should it learn next? Comment below.\n\nNew experiment every day on ${brand}.`,
    tags: ['#ai', '#evolution', '#simulation', '#satisfying', '#science', '#shorts'],
  }),
};

export function makeMeta({ mode, kind, entities, round, seed, info, brand }) {
  let titles, desc, tags;
  if (mode === 'pixelcut') {
    titles = [
      'Can you guess the fruit before the last cut?',
      'Guess the fruit from 1 pixel to 2,000+',
      'Only 1% guess this fruit before the end',
      'Pixel by pixel: what fruit is this?',
    ];
    desc = `Every cut doubles the detail. Pause when you know the answer and write it in the comments before the reveal.\n\nA new pixel puzzle every day on ${brand}.`;
    tags = ['#satisfying', '#asmr', '#guessthefruit', '#pixelart', '#puzzle', '#shorts'];
  } else if (EXTRA[mode]) {
    const word = KIND_WORD[kind] || 'team';
    const names = (entities || []).slice(0, 4).map((e) => e.name.charAt(0) + e.name.slice(1).toLowerCase());
    ({ titles, desc, tags } = EXTRA[mode]({ word, names, round, info, brand, entities, kind }));
    if (kind === 'flag') tags.push('#countries');
    if (kind === 'player') tags.push('#football');
    if (kind === 'name' && entities && entities.length) desc += '\n\nWant your name in the next one? Comment it below.';
  } else {
    const word = KIND_WORD[kind] || 'team';
    const names = entities.slice(0, 4).map((e) => e.name.charAt(0) + e.name.slice(1).toLowerCase());
    titles = [
      `Which ${word} wins the Line War? Round ${round}`,
      `${names.join(' vs ')} | Line War Round ${round}`,
      `Last ${word} standing wins! Line War #${round}`,
      `Who cuts the most lines? ${names.slice(0, 2).join(' vs ')}`,
    ];
    desc = `Each wall hit adds new lines. Cross an enemy line and you cut it. Lose all your lines and you are out.\n\nRound ${round}: ${entities.map((e) => e.name).join(', ')}.\nPick your winner in the comments before the end!` +
      (kind === 'name' ? '\n\nWant your name in the next round? Comment it below.' : '') +
      `\n\nNew round every day on ${brand}.`;
    tags = ['#satisfying', '#simulation', '#linewar', '#whowins', '#asmr', '#shorts'];
    if (kind === 'flag') tags.push('#countries');
    if (kind === 'player') tags.push('#football');
  }
  return { title: pick(titles, seed) + ' ' + tags.slice(0, 2).join(' '), titles, description: desc + '\n\n' + tags.join(' '), tags };
}
