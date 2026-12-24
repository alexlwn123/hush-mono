// When everything happens, in seconds. The music runs at 120 beats a minute, so a beat is 0.5 s.
// Picture and sound both read this file.
export const DURATION = 23.5

const spread = (text, from, to) =>
  [...text].map((char, i) => ({ char, at: from + ((to - from) * i) / Math.max(1, text.length - 1) }))

export const CUTS = { share: 3, shell: 7, chat: 11, code: 15, end: 19 }

export const LINES = {
  hook: [...spread('password: ', 0.25, 0.8), ...spread('hunter2', 0.95, 1.5)],
  hookEnd: spread('in this font.', 1.7, 2.25),
  share: [
    ...spread('API_KEY=', 3.5, 3.95),
    ...[...'sk-EXAMPLE9f3c2b7a1'].map((char) => ({ char, at: 4.5, pasted: true })),
  ],
  // The font masks a password in a URL when the @ shows that it is one.
  shell: [
    ...spread('psql postgres://admin:', 7.4, 8.3),
    ...spread('hunter2', 8.36, 8.7),
    { char: '@', at: 9 },
    ...spread('db', 9.14, 9.26),
  ],
  chat: [...spread('password: ', 12, 12.45), ...spread('hunter2', 12.55, 13)],
  // "await" is masked as a possible secret until the space after it shows that it is code.
  code: [
    ...spread('token = ', 15.5, 15.85),
    ...spread('await', 15.95, 16.3),
    { char: ' ', at: 17 },
    ...spread('getToken()', 17.12, 17.7),
  ],
  link: spread('hushmono.lwn.lol', 19.75, 20.5),
}

export const PASTE = 4.5
export const ENTER = { shell: 9.6, chat: 13.3 }
export const MESSAGES = { share: [5.5, 6.25], chat: [11.3, 14] }

/** Moments that something is masked or shown, with a sound for each. */
const HITS = [1.5, PASTE, 9, 13]
const REVEAL = 17

/** While these secrets are on their way in, the music is muffled too. */
export const MUFFLED = [[0.95, 1.7], [PASTE, 5.4], [9, 9.6], [12.55, 13.3], [15.95, REVEAL]]

const typed = Object.values(LINES)
  .flat()
  .filter((key) => !key.pasted)
  .map(({ char, at }) => ({ kind: char === ' ' ? 'space' : 'key', at }))

export const CUES = [
  ...typed,
  { kind: 'paste', at: PASTE },
  ...HITS.map((at) => ({ kind: 'hush', at })),
  { kind: 'reveal', at: REVEAL },
  ...Object.values(ENTER).map((at) => ({ kind: 'enter', at })),
  ...Object.values(MESSAGES).flat().map((at) => ({ kind: 'pop', at })),
  ...Object.values(CUTS).map((at) => ({ kind: 'cut', at })),
  { kind: 'done', at: 20.5 },
].sort((a, b) => a.at - b.at)
