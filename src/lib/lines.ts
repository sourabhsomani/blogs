export const LINE_IDS = ['python', 'build', 'csharp', 'web', 'ai'] as const;
export type LineId = (typeof LINE_IDS)[number];

// Every line has a colour and a letter, so colour is never the only clue.
export const LINES: Record<LineId, { name: string; letter: string; color: string; about: string }> = {
  python: { name: 'Python', letter: 'P', color: '#1D7446', about: 'Small Python programs, explained one step at a time.' },
  build: { name: 'Build', letter: 'B', color: '#7A2E5D', about: 'Things you can finish: games, menus, small apps and the parts behind them.' },
  csharp: { name: 'C#', letter: 'C', color: '#1B4BA0', about: 'C# from first collections to the corners of the language.' },
  web: { name: 'Web', letter: 'W', color: '#A95600', about: 'HTML, JavaScript and pages that load quickly.' },
  ai: { name: 'AI', letter: 'A', color: '#C8321A', about: 'Working with AI in real projects.' },
};
