// Turns ```csharp title="Program.cs" {2,4-6} into a code block with a file name,
// highlighted lines and a copy button. The button is wired up in PostLayout.
const ranges = (raw) => {
  const lines = new Set();
  for (const part of (raw.match(/\{([\d,\s-]+)\}/)?.[1] ?? '').split(',')) {
    const [from, to = from] = part.split('-').map(Number);
    if (from) for (let n = from; n <= to; n++) lines.add(n);
  }
  return lines;
};
const el = (tagName, properties, children) => ({ type: 'element', tagName, properties, children });
const text = (value) => ({ type: 'text', value });

export const codeFrame = () => ({
  name: 'next-stop:code-frame',
  line(node, line) {
    if (ranges(this.options.meta?.__raw ?? '').has(line)) this.addClassToHast(node, 'marked');
  },
  root(root) {
    const raw = this.options.meta?.__raw ?? '';
    const name = raw.match(/title="([^"]+)"/)?.[1] ?? this.options.lang;
    root.children = [
      el('figure', { class: 'code' }, [
        el('figcaption', {}, [
          el('span', {}, [text(name)]),
          el('button', { type: 'button', class: 'copy', 'data-copy': '' }, [text('Copy')]),
        ]),
        ...root.children,
      ]),
    ];
  },
});
