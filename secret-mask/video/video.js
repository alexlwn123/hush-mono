// Draws any moment of the video. render(t) depends only on t, so frames can be made in any order.
import { CUES, CUTS, DURATION, ENTER, LINES, MESSAGES, MUFFLED, PASTE } from './timeline.js'
import { SCENES } from './scenes.js'

const COLORS = { share: '#ffd84d', shell: '#17181c', chat: '#ff8fb8', code: '#ffffff', end: '#007a5a' }
const COVER = 0.34 // how long the dots take to swallow a scene
const CELL = 120

const clamp = (x) => Math.min(1, Math.max(0, x))
const progress = (t, from, length) => clamp((t - from) / length)
const easeOut = (x) => 1 - (1 - x) ** 4
const $ = (selector, root = document) => root.querySelector(selector)
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]

const typedBy = (line, t) => line.filter(({ at }) => t + 1e-6 >= at).map(({ char }) => char).join('')

$('#stage').innerHTML = SCENES
const scenes = $$('.scene')
const canvas = $('#dots').getContext('2d')

function enter(element, t, from, rise = 40) {
  const p = easeOut(progress(t, from, 0.45))
  element.style.opacity = p
  element.style.transform = `translateY(${(1 - p) * rise}px)`
}

/** A caret stays solid while typing and blinks when it stops. */
function caretOn(line, t) {
  const last = line.findLast(({ at }) => t >= at)?.at ?? 0
  return t - last < 0.35 || Math.floor((t - last) / 0.5) % 2 === 1
}

function setLine(name, root, t, isDone = false) {
  const line = LINES[name]
  for (const element of $$(`[data-line="${name}"]`, root)) {
    const text = typedBy(line, t)
    if (element.textContent !== text) element.textContent = text
  }
  for (const caret of $$(`[data-caret="${name}"]`, root)) {
    caret.style.opacity = !isDone && caretOn(line, t) ? 1 : 0
  }
}

/** A short squeeze of the big line at the moment something is masked. */
function nudge(element, t, hits) {
  const push = hits.reduce((sum, at) => sum + Math.sin(Math.PI * progress(t, at, 0.2)), 0)
  element.style.transform = `scale(${1 + push * 0.025})`
}

function popIn(element, t, at) {
  const p = progress(t, at, 0.3)
  const overshoot = 1 + 0.08 * Math.sin(Math.PI * p)
  element.style.opacity = p > 0 ? 1 : 0
  element.style.transform = `scale(${easeOut(p) * overshoot})`
}

const draw = {
  hook(root, t) {
    const second = typedBy(LINES.hookEnd, t).length > 0
    setLine('hook', root, t, second)
    setLine('hookEnd', root, t, !second)
    nudge($('.big', root), t, [1.5])
  },
  share(root, t) {
    enter($('.window', root), t, CUTS.share, 160)
    setLine('share', root, t)
    nudge($('.big', root), t, [PASTE])
    const press = Math.sin(Math.PI * progress(t, PASTE - 0.09, 0.26))
    const keys = $('.keys', root)
    keys.style.opacity = progress(t, PASTE - 0.4, 0.12) * (1 - progress(t, PASTE + 0.7, 0.2))
    keys.style.setProperty('--lift', `${10 - press * 9}px`)
    $$('.toast', root).forEach((toast, i) => popIn(toast, t, MESSAGES.share[i]))
  },
  shell(root, t) {
    enter($('.window', root), t, CUTS.shell, 160)
    setLine('shell', root, t, t >= ENTER.shell)
    nudge($('.big', root), t, [9])
    for (const line of $$('.output', root)) line.style.visibility = t >= ENTER.shell + 0.15 ? 'inherit' : 'hidden'
  },
  chat(root, t) {
    enter($('.window', root), t, CUTS.chat, 160)
    setLine('chat', root, t, t >= ENTER.chat)
    nudge($('.big', root), t, [13])
    const times = [MESSAGES.chat[0], ENTER.chat, MESSAGES.chat[1]]
    $$('li', root).forEach((message, i) => {
      message.style.opacity = easeOut(progress(t, times[i], 0.2))
      message.style.transform = `translateY(${(1 - easeOut(progress(t, times[i], 0.3))) * 24}px)`
    })
  },
  code(root, t) {
    enter($('.window', root), t, CUTS.code, 160)
    setLine('code', root, t)
    nudge($('.big', root), t, [17])
  },
  end(root, t) {
    enter($('h1', root), t, CUTS.end, 60)
    enter($('h2', root), t, CUTS.end + 0.15, 40)
    enter($('.link', root), t, CUTS.end + 0.3, 40)
    setLine('link', root, t)
  },
}

/** Dots in the next scene's colour grow, left to right, until they cover this one. */
function drawDots(t) {
  canvas.clearRect(0, 0, 1920, 1080)
  const next = Object.entries(CUTS).find(([, at]) => t < at && t > at - COVER)
  if (!next) return
  const [name, at] = next
  const p = progress(t, at - COVER, COVER)
  canvas.fillStyle = COLORS[name]
  for (let x = CELL / 2; x < 1920; x += CELL) {
    for (let y = CELL / 2; y < 1080; y += CELL) {
      const wait = 0.5 * (x / 1920) + 0.1 * (y / 1080)
      const size = clamp((p - wait) / 0.36) ** 1.4
      canvas.beginPath()
      canvas.arc(x, y, size * CELL * 0.73, 0, Math.PI * 2)
      canvas.fill()
    }
  }
}

export function render(t) {
  const current = Object.entries(CUTS).findLast(([, at]) => t >= at)?.[0] ?? 'hook'
  for (const scene of scenes) scene.classList.toggle('on', scene.id === current)
  draw[current]($(`#${current}`), t)
  drawDots(t)
}

const loaded = Promise.all([document.fonts.load('400 40px "Hush Mono"'), document.fonts.load('700 40px "Hush Mono"')])
Object.assign(window, { render, DURATION, CUES, MUFFLED, ready: loaded.then(() => render(0)) })

// Open with #play to watch it in a browser.
if (location.hash === '#play') {
  const start = performance.now()
  const step = (now) => {
    render(((now - start) / 1000) % DURATION)
    requestAnimationFrame(step)
  }
  loaded.then(() => requestAnimationFrame(step))
}
