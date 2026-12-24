const WINS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
type Mark = '' | 'X' | 'O';

export const winning = (b: Mark[]) => WINS.find(([x, y, z]) => b[x] && b[x] === b[y] && b[x] === b[z]);
const free = (b: Mark[]) => b.flatMap((m, i) => (m ? [] : [i]));
const finishing = (b: Mark[], me: Mark) => free(b).find((i) => winning(b.with(i, me)));

/** Takes a win and blocks one, but does not look further ahead. So it can be beaten. */
export const reply = (b: Mark[], pick = Math.random) => {
  const now = finishing(b, 'O') ?? finishing(b, 'X') ?? (b[4] ? undefined : 4);
  const open = free(b);
  return now ?? open[Math.floor(pick() * open.length)];
};

export const start = (root: HTMLElement) => {
  const say = root.querySelector('.say')!;
  const cells = [...root.querySelectorAll<HTMLButtonElement>('[data-i]')];
  let board: Mark[] = Array(9).fill('');
  let over = false;
  const draw = () => {
    const line = winning(board);
    over = !!line || !free(board).length;
    cells.forEach((c, i) => {
      c.textContent = board[i];
      c.toggleAttribute('data-m', !!board[i]);
      if (board[i]) c.dataset.m = board[i];
      c.toggleAttribute('data-w', !!line?.includes(i));
      c.setAttribute('aria-label', `Square ${i + 1}, ${board[i] || 'empty'}`);
      c.setAttribute('aria-disabled', String(over || !!board[i]));
    });
    say.textContent = line ? (board[line[0]] === 'X' ? 'You win.' : 'You lose this one.') : over ? 'A draw.' : 'Your turn. You are X.';
  };
  cells.forEach((c, i) => c.addEventListener('click', () => {
    if (over || board[i]) return;
    board[i] = 'X';
    draw();
    if (!over) { board[reply(board)] = 'O'; draw(); }
  }));
  root.querySelector('.again')!.addEventListener('click', () => { board = Array(9).fill(''); draw(); cells[0].focus(); });
};
