// YouTube title, description and hashtags for each video, varied by the seed so
// uploads do not read as copies of each other.

const pick = (arr, seed) => arr[Math.abs(seed) % arr.length];

const KIND_WORD = { color: 'color', flag: 'country', player: 'player', name: 'name' };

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
