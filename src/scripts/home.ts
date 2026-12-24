const root = document.documentElement;
const base = root.dataset.base!;
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- Departure board: today's label, then the letters flip into place ---- */
const latest = document.querySelector<HTMLElement>('.dep [data-day]');
if (latest) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const word = latest.dataset.day === today ? 'New today' : 'Latest';
  [...latest.children].forEach((c, i) => (c.textContent = word[i] ?? ' '));
  const label = latest.closest('a')!.querySelector('.sr')!;
  label.textContent = label.textContent!.replace(/(New today|Latest)\.$/, `${word}.`);
}
if (!calm) {
  const letters = 'ABCDEFGHKLMNPRSTUW0123456789';
  document.querySelectorAll<HTMLElement>('.dep a').forEach((row, r) => row.querySelectorAll('i').forEach((cell, i) => {
    const last = cell.textContent;
    if (!last?.trim()) return;
    let left = 4 + ((i * 7 + r * 3) % 9) + r * 3;
    const flip = setInterval(() => {
      cell.textContent = left-- > 0 ? letters[Math.floor(Math.random() * letters.length)] : last;
      if (left < 0) { cell.textContent = last; clearInterval(flip); }
    }, 55);
  }));
}

/* ---- All stations: search, line filter, pages of 40 ---- */
type Row = [string, string, string, string, string, string[], number, number, string];
const LINES = JSON.parse($('#line-data').textContent!);
const list = $('#stops'), found = $('[data-found]'), more = $('[data-more]'), q = $<HTMLInputElement>('#q');
let rows: Row[] | undefined, hay: string[] = [], line = '', shown = 20;
const load = async () => {
  if (rows) return;
  const res = await fetch(`${base}stations.json`);
  if (!res.ok) throw new Error(String(res.status));
  rows = await res.json();
  hay = rows!.map((r) => [r[1], r[2], r[3], r[8], ...r[5].map((l) => LINES[l].name)].join(' ').toLowerCase());
};
const make = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
const date = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
const draw = async () => {
  try { await load(); } catch { found.textContent = 'The list could not load. Check your connection and try again.'; return; }
  const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = rows!.filter((r, i) => (!line || r[5].includes(line)) && words.every((w) => hay[i].includes(w)));
  const out = document.createDocumentFragment();
  let month = '', ul: HTMLElement;
  for (const r of hits.slice(0, shown)) {
    const m = date(r[4], { month: 'long', year: 'numeric' });
    if (m !== month) { month = m; out.append(make('h3', 'month', m), (ul = make('ul', 'stops'))); }
    const a = make('a', 'row') as HTMLAnchorElement;
    a.href = `${base}posts/${r[0]}/${root.dataset.index ?? ''}`;
    a.dataset.post = '';
    const t = make('span', 't', r[1]);
    if (r[7]) t.append(make('small', '', 'On C# Corner'));
    const time = make('time', '', date(r[4], { day: 'numeric', month: 'short' }));
    time.setAttribute('datetime', r[4]);
    const badges = make('span', 'badges');
    for (const l of r[5]) {
      const b = make('span', 'badge'), letter = make('b', '', LINES[l].letter);
      letter.ariaHidden = 'true';
      b.style.setProperty('--line', LINES[l].color);
      b.append(letter, LINES[l].name);
      badges.append(b);
    }
    a.append(time, t, badges, make('span', 'm', `${r[6]} min`));
    const li = document.createElement('li');
    li.append(a);
    ul!.append(li);
  }
  list.replaceChildren(out);
  const on = line ? ` on the ${LINES[line].name} line` : '';
  found.textContent = hits.length ? `${hits.length} ${hits.length === 1 ? 'post' : 'posts'}${on}` : words.length ? `No posts match “${q.value.trim()}”${on}. Try a shorter word.` : `No posts${on} yet.`;
  more.hidden = hits.length <= shown;
};
q.addEventListener('focus', () => load().catch(() => {}));
q.addEventListener('input', () => { shown = 40; draw(); });
$('[data-find]').addEventListener('submit', (e) => { e.preventDefault(); draw(); });
more.addEventListener('click', async () => {
  const from = list.querySelectorAll('a').length;
  shown += 40;
  await draw();
  list.querySelectorAll('a')[from]?.focus({ preventScroll: true });
});

/* ---- Line map ---- */
const told = $('[data-told]'), hint = told.textContent;
document.querySelectorAll<HTMLButtonElement>('[data-line]').forEach((b) => b.addEventListener('click', () => {
  line = b.dataset.line!;
  document.querySelectorAll('[data-line]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  document.querySelectorAll<SVGElement>('[data-map] [data-on]').forEach((g) => g.classList.toggle('off', !!line && !g.dataset.on!.split(' ').includes(line)));
  shown = 40;
  draw().then(() => {
    if (!line) { told.textContent = hint; return; }
    const link = make('a', '', 'Go to the list') as HTMLAnchorElement;
    link.href = '#all-stations';
    told.replaceChildren(`${found.textContent} `, link);
  });
}));

/* ---- Ticket ---- */
const paper = $('[data-paper]');
document.querySelector('[data-rss]')?.addEventListener('click', async () => {
  const feed = $<HTMLInputElement>('#feed'), note = $('.ticket-band .note');
  try { await navigator.clipboard.writeText(feed.value); note.textContent = 'Link copied.'; paper.classList.add('done'); }
  catch { feed.select(); note.textContent = 'The link is selected. Copy it from here.'; }
});
document.querySelector<HTMLFormElement>('[data-ticket]')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget as HTMLFormElement, note = form.querySelector('.note')!, button = form.querySelector('button')!;
  button.disabled = true;
  note.textContent = 'Sending…';
  try {
    // Only a clear "saved" from the service punches the ticket.
    const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error();
    paper.classList.add('done');
    note.textContent = 'Subscribed. New posts will come to your email.';
    form.reset();
  } catch { note.textContent = 'That did not go through, so you are not subscribed. Try again in a minute, or use the RSS link in the footer.'; }
  button.disabled = false;
});
document.querySelector('#email')?.addEventListener('input', (e) => {
  $('[data-name]').textContent = (e.target as HTMLInputElement).value || 'Your email';
  paper.classList.remove('done');
});

/* ---- The ride ---- */
const toggle = $('[data-ride]');
const save = (v: string) => { try { localStorage.setItem('ride', v); } catch { /* private window */ } };
let chosen = '';
try { chosen = localStorage.getItem('ride') ?? ''; } catch { /* private window */ }
if (root.classList.contains('ride')) {
  toggle.addEventListener('click', () => { save('off'); scrollTo(0, 0); location.reload(); });
  import('./ride').then((m) => m.start()).catch((e) => { console.warn('3D is not available', e); root.classList.remove('ride', 'moving', 'away'); });
} else if (chosen === 'off' && !calm) {
  toggle.textContent = 'Ride in 3D';
  toggle.parentElement!.classList.add('back');
  toggle.addEventListener('click', () => { save('on'); scrollTo(0, 0); location.reload(); });
}
