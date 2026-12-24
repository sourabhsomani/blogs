import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createWorld } from '../world/world.js';

declare global { interface Window { __ride?: { frame: (head: number, atEnd?: boolean) => void; world: ReturnType<typeof createWorld>; state: { head: number } } } }

export const start = async () => {
  gsap.registerPlugin(ScrollTrigger);
  const root = document.documentElement;
  const posts = JSON.parse(document.getElementById('world-data')!.textContent!);
  const journey = document.getElementById('journey')!, footer = document.getElementById('last-stop')!;
  const canvas = document.querySelector<HTMLCanvasElement>('.scene canvas')!;
  if (!posts.length) throw new Error('No posts yet');
  await Promise.all(['600', '700'].flatMap((w) => ['Aa', 'अ'].map((t) => document.fonts.load(`${w} 40px Khand`, t))));
  const narrow = matchMedia('(max-width: 860px)');
  const world = createWorld(canvas, posts, { small: narrow.matches });
  narrow.addEventListener('change', () => location.reload());

  const state = { head: world.stops[0] };
  let inJourney = true, inFooter = false;

  // Native scrolling sets the time. The card of each station is on screen while the train waits there.
  let line: gsap.core.Timeline | undefined;
  const build = () => {
    line?.scrollTrigger?.kill();
    line?.kill();
    state.head = world.stops[0];
    const view = innerHeight, total = Math.max(1, journey.offsetHeight - view);
    line = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: journey, start: 'top top', end: () => `+=${total}`, scrub: 0.4 } });
    let from = 0;
    [...journey.querySelectorAll<HTMLElement>('[data-stop]')].slice(1).forEach((s, i) => {
      const arrive = s.offsetTop, leave = Math.min(total, s.offsetTop + s.offsetHeight - view);
      line!.to(state, { head: world.stops[i + 1] - 1.2, duration: arrive - from, ease: 'sine.inOut' }, from);
      if (leave > arrive) line!.to(state, { head: world.stops[i + 1] + 1.2, duration: leave - arrive }, arrive);
      from = Math.max(arrive + 1, leave);
    });
    if (from < total) line.to(state, { head: state.head, duration: total - from }, from);
  };
  let width = 0, height = 0;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    // Phones change the height while the address bar hides. Small changes there must not rebuild the ride.
    if (w === width && Math.abs(h - height) < 1) return;
    const real = w !== width || Math.abs(h - height) > 160;
    width = w; height = h;
    world.resize(w, h);
    if (real) { build(); ScrollTrigger.refresh(); }
   
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  new IntersectionObserver(([e]) => { inJourney = e.isIntersecting; }).observe(journey);
  new IntersectionObserver(([e]) => { inFooter = e.isIntersecting; }).observe(footer);
  const mark = () => root.classList.toggle('away', scrollY > innerHeight * 0.7 && inJourney);
  addEventListener('scroll', mark, { passive: true });
  mark();

  const frame = (head: number, atEnd = false, time = performance.now() / 1000) => world.draw(head, time, atEnd);
  let before = 0, late = 0, count = 0;
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    if (document.hidden || !(inJourney || inFooter)) { before = 0; return; }
    const atEnd = inFooter && !inJourney;
    frame(atEnd ? world.end : state.head, atEnd, now / 1000);
    chuff(state.head);
    // If many frames are late, draw fewer pixels, then drop shadows.
    if (before) { late += now - before; if (++count === 45) { if (late / count > 24) world.slower(); late = count = 0; } }
    before = now;
  };
  frame(state.head);
  root.classList.add('moving');
  window.__ride = { frame, world, state };
  requestAnimationFrame(loop);
  setTimeout(() => { world.go(); }, 2600);

  /* Sound is on unless the visitor turned it off: a soft chuff for every few metres of track.
     Browsers keep a page silent until the first tap, click or key press, so it starts then. */
  let audio: AudioContext | undefined, on = true, lastBeat = 0;
  try { on = localStorage.getItem('sound') !== 'off'; } catch { /* private window */ }
  const button = document.querySelector<HTMLButtonElement>('[data-sound]')!;
  const chuff = (head: number) => {
    const beat = Math.floor(head / 3.4);
    if (!on || audio?.state !== 'running' || beat === lastBeat) return;
    lastBeat = beat;
    const t = audio.currentTime, noise = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
    noise.buffer = hiss; filter.type = 'bandpass'; filter.frequency.value = beat % 2 ? 520 : 760; filter.Q.value = 0.8;
    gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(0.16, t + 0.02); gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    noise.connect(filter).connect(gain).connect(audio.destination); noise.start(t, 0, 0.24);
  };
  let hiss: AudioBuffer;
  const label = () => {
    const playing = on && audio?.state === 'running';
    button.setAttribute('aria-pressed', String(playing));
    button.textContent = playing ? 'Sound on' : on ? 'Tap for sound' : 'Sound off';
  };
  const wake = () => {
    if (!audio) {
      audio = new AudioContext();
      audio.onstatechange = label;
      hiss = audio.createBuffer(1, audio.sampleRate / 4, audio.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    audio.resume().then(label, () => {});
  };
  const first = (e: Event) => {
    if (on && audio?.state !== 'running' && !button.contains(e.target as Node)) wake();
  };
  for (const type of ['pointerup', 'keydown']) addEventListener(type, first);
  button.addEventListener('click', () => {
    // While the browser is still holding the sound back, a press starts it instead of turning it off.
    on = !(on && audio?.state === 'running');
    try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch { /* private window */ }
    if (on) wake();
    label();
  });
  if (on) wake();
  label();
};
