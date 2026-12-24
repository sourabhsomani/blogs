// Turns text into SVG shapes with HarfBuzz, so Hindi letters join the way they should.
import { readFileSync } from 'node:fs';
import * as hb from 'harfbuzzjs';

const open = (name: string) => {
  const file = readFileSync(`src/og-fonts/${name}.ttf`);
  const face = new hb.Face(new hb.Blob(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer));
  return { font: new hb.Font(face), upem: face.upem };
};
const fonts = { bold: open('Khand-Bold'), text: open('Mukta-SemiBold') };

export const outline = (text: string, size: number, which: keyof typeof fonts = 'bold') => {
  const { font, upem } = fonts[which], buffer = new hb.Buffer(), k = size / upem;
  buffer.addText(text);
  buffer.guessSegmentProperties();
  hb.shape(font, buffer);
  const at = buffer.getGlyphPositions();
  let x = 0, shapes = '';
  buffer.getGlyphInfos().forEach((g, i) => {
    const d = font.glyphToPath(g.codepoint);
    if (d) shapes += `<path transform="translate(${((x + at[i].xOffset) * k).toFixed(2)} ${(-at[i].yOffset * k).toFixed(2)}) scale(${k} ${-k})" d="${d}"/>`;
    x += at[i].xAdvance;
  });
  return { width: x * k, svg: (px: number, py: number, align = 0) => `<g transform="translate(${px - x * k * align} ${py})">${shapes}</g>` };
};
