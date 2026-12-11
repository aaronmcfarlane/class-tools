// Shared by the control page (previews) and the Raspberry Pi (printing).
const rand = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export const GENERATORS = {
  // settings: { ops: ["+","-"], maxDigits: 3, count: 5, title }
  "missing-terms": (s) => {
    const max = 10 ** (s.maxDigits || 3) - 1;
    const ops = s.ops?.length ? s.ops : ["+", "-"];
    const lines = [], answers = [];
    for (let i = 1; i <= (s.count || 5); i++) {
      const op = pick(ops);
      let a, b, c;
      if (op === "+") { c = rand(2, max); a = rand(1, c - 1); b = c - a; }
      else { a = rand(2, max); b = rand(1, a - 1); c = a - b; }
      const t = [a, b, c], k = rand(0, 2), ans = t[k];
      t[k] = "____";
      lines.push(`${i}) ${t[0]} ${op} ${t[1]} = ${t[2]}`);
      answers.push(`${i}) ${ans}`);
    }
    return { title: s.title || "Find the missing number", lines, answers };
  },
  // settings: { size: 4 | 6 | 9, clues, title }
  sudoku: (s) => {
    const n = [4, 6, 9].includes(s.size) ? s.size : 4;
    const [br, bc] = BOX[n];
    const clues = s.clues || { 4: 8, 6: 18, 9: 40 }[n];
    const sol = Array(n * n).fill(0);
    fill(sol, n, br, bc);
    const p = [...sol];
    for (const k of shuffled([...p.keys()])) {
      if (p.filter(Boolean).length <= clues) break;
      const keep = p[k]; p[k] = 0;
      if (countSolutions(p, n, br, bc) !== 1) p[k] = keep;   // keep the puzzle to one answer
    }
    const answers = [];
    for (let r = 0; r < n; r++) {
      let row = "";
      for (let c = 0; c < n; c++) row += sol[r * n + c] + ((c + 1) % bc === 0 && c < n - 1 ? " " : "");
      answers.push(row);
    }
    return { title: s.title || `Sudoku! Use 1-${n} once in each row, column and box.`, lines: [], pic: { kind: "sudoku", n, br, bc, cells: p }, answers };
  },
  // settings: { width, height, title } — a fresh maze every slip
  maze: (s) => {
    const w = s.width || 9, h = s.height || 9, n = w * h;
    const right = Array(n).fill(true), down = Array(n).fill(true), seen = Array(n).fill(false), stack = [0];
    seen[0] = true;
    while (stack.length) {
      const k = stack[stack.length - 1], x = k % w, y = Math.floor(k / w);
      const next = shuffled([[1, 0], [-1, 0], [0, 1], [0, -1]]).map(([dx, dy]) => [x + dx, y + dy])
        .find(([nx, ny]) => nx >= 0 && ny >= 0 && nx < w && ny < h && !seen[ny * w + nx]);
      if (!next) { stack.pop(); continue; }
      const [nx, ny] = next, j = ny * w + nx;
      seen[j] = true; stack.push(j);
      if (nx > x) right[k] = false; else if (nx < x) right[j] = false; else if (ny > y) down[k] = false; else down[j] = false;
    }
    return { title: s.title || "Find your way from START to FINISH!", lines: [], answers: [], pic: { kind: "maze", w, h, right, down } };
  },
  // settings: { curves, title } — a random scribble to turn into a drawing
  squiggle: (s) => {
    const pts = Array.from({ length: (s.curves || 2) * 3 + 1 }, () => [rand(40, 536), rand(20, 340)]);
    return { title: s.title || "Turn this squiggle into a drawing!", lines: [], answers: [], pic: { kind: "squiggle", pts } };
  },
  // items: messages to encode; settings: { shift, title }
  code: (s, items) => {
    const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", msg = pick(items).toUpperCase(), k = s.shift || rand(1, 5);
    const enc = (ch) => (A.includes(ch) ? A[(A.indexOf(ch) + k) % 26] : ch), spaced = (t) => t.split("").join(" ");
    const half = (h) => ["Code: " + spaced([...h].map(enc).join("")), "Real: " + spaced(h)];
    return { title: s.title || "Crack the secret code!", lines: [...half(A.slice(0, 13)), ...half(A.slice(13)), [...msg].map(enc).join("")], answers: [msg] };
  },
  // settings: { rows, maxBase, hidden, title } — each brick is the sum of the two below it
  pyramid: (s) => {
    const n = s.rows || 4, rows = [Array.from({ length: n }, () => rand(1, s.maxBase || 9))];
    while (rows[0].length > 1) rows.unshift(rows[0].slice(1).map((v, i) => v + rows[0][i]));
    const show = rows.map((r) => r.map(() => true)), target = s.hidden || Math.floor((n * (n + 1)) / 2 * 0.6);
    let hidden = 0;
    for (const [r, i] of shuffled(rows.flatMap((row, r) => row.map((_, i) => [r, i])))) {
      if (hidden >= target) break;
      show[r][i] = false;
      if (pyramidSolvable(show)) hidden++; else show[r][i] = true;   // only hide bricks kids can still work out
    }
    return { title: s.title || "Each brick is the sum of the two bricks below it. Fill in the missing bricks!", lines: [],
      answers: rows.map((r) => r.join("  ")), pic: { kind: "pyramid", rows: rows.map((r, ri) => r.map((v, i) => (show[ri][i] ? v : 0))) } };
  },
  // settings: { max, title } — an L-shape on a grid
  area: (s) => {
    const w = rand(4, s.max || 8), h = rand(3, Math.min(6, s.max || 8)), nw = rand(1, w - 2), nh = rand(1, h - 1);
    return { title: s.title || "Find the area and perimeter. Each square is 1 unit.", lines: ["Area = ______ square units", "Perimeter = ______ units"],
      answers: [`Area: ${w * h - nw * nh} square units`, `Perimeter: ${2 * (w + h)} units`], pic: { kind: "area", w, h, nw, nh } };
  },
  // settings: { minParts, maxParts, title }
  fraction: (s) => {
    const d = rand(s.minParts || 3, s.maxParts || 10), n = rand(1, d - 1);
    return { title: s.title || `Shade ${n}/${d} of the shape.`, lines: [], answers: [], pic: { kind: "fraction", d, shape: d <= 8 && Math.random() < 0.5 ? "circle" : "bar" } };
  },
  // settings: { max, maxTarget, title } — always has at least one solution
  target: (s) => {
    for (;;) {
      const nums = Array.from({ length: 4 }, () => rand(1, s.max || 9));
      let acc = nums[0], expr = String(nums[0]);
      for (const n of nums.slice(1)) {
        const op = pick(acc * n <= (s.maxTarget || 50) ? ["+", "-", "×"] : ["+", "-"]);
        if (op === "-" && acc <= n) { acc += n; expr = `(${expr} + ${n})`; continue; }
        acc = op === "+" ? acc + n : op === "-" ? acc - n : acc * n;
        expr = `(${expr} ${op} ${n})`;
      }
      if (acc < 5 || acc > (s.maxTarget || 50)) continue;
      return { title: s.title || "Use all four numbers once, with + - × ÷, to make the target!",
        lines: ["Numbers:  " + shuffled(nums).join("   "), `Target:  ${acc}`], answers: ["One way: " + expr.slice(1, -1) + " = " + acc] };
    }
  },
  // settings: { size, clues, title } — fill each row and column with 1 to size, obeying the < > signs
  futoshiki: (s) => {
    const n = s.size === 5 ? 5 : 4, sol = Array(n * n).fill(0);
    fill(sol, n, 1, n);
    const pairs = shuffled([...sol.keys()].flatMap((k) => [k % n < n - 1 ? [k, k + 1] : null, k < n * (n - 1) ? [k, k + n] : null]).filter(Boolean)).slice(0, n + 2);
    const p = [...sol];
    for (const k of shuffled([...p.keys()])) {
      if (p.filter(Boolean).length <= (s.clues ?? n + 2)) break;   // more starting numbers = easier
      const keep = p[k]; p[k] = 0;
      if (futoCount(p, n, pairs, sol) !== 1) p[k] = keep;
    }
    const answers = [];
    for (let r = 0; r < n; r++) answers.push(sol.slice(r * n, r * n + n).join(" "));
    return { title: s.title || `Use 1-${n} once in each row and column. Follow the < > signs!`, lines: [], answers, pic: { kind: "futoshiki", n, cells: p, signs: pairs.map(([a, b]) => [a, b, sol[a] > sol[b]]) } };
  },
  // settings: { title } — draw the other half
  symmetry: (s) => {
    const ys = shuffled([...Array(9).keys()]).slice(0, rand(5, 7)).sort((a, b) => a - b);
    const pts = ys.map((y, i) => [i === 0 || i === ys.length - 1 ? 0 : rand(1, 5), y]);
    return { title: s.title || "Finish the picture so both sides match the mirror line!", lines: [], answers: [], pic: { kind: "symmetry", pts } };
  },
  // settings: { size, ops, title } — cages show a target and an operation
  kenken: (s) => {
    const n = s.size === 5 ? 5 : 4, ops = s.ops?.length ? s.ops : ["+", "-"];
    for (let tries = 0; ; tries++) {
      const sol = Array(n * n).fill(0), cage = Array(n * n).fill(-1), cages = [];
      fill(sol, n, 1, n);
      for (const k of shuffled([...sol.keys()])) {
        if (cage[k] >= 0) continue;
        const cells = [k], want = pick([1, 2, 2, 2, 3]);
        cage[k] = cages.length;
        while (cells.length < want) {
          const nb = shuffled(cells.flatMap((c) => [c - n, c + n, c % n ? c - 1 : -1, c % n < n - 1 ? c + 1 : -1])).find((c) => c >= 0 && c < n * n && cage[c] < 0);
          if (nb === undefined) break;
          cage[nb] = cages.length; cells.push(nb);
        }
        const v = cells.map((c) => sol[c]);
        const op = cells.length === 1 ? "" : pick(cells.length === 2 ? ops.filter((o) => o !== "÷" || Math.max(...v) % Math.min(...v) === 0) : ops.filter((o) => o === "+" || o === "×")) || "+";
        cages.push({ cells, op, target: cageValue(op, v) });
      }
      if (kenCount(Array(n * n).fill(0), n, cage, cages) === 1 || tries > 40) {
        const answers = [];
        for (let r = 0; r < n; r++) answers.push(sol.slice(r * n, r * n + n).join(" "));
        return { title: s.title || `KenKen! Use 1-${n} once in each row and column. Each cage makes its number.`, lines: [], answers, pic: { kind: "kenken", n, cage, cages } };
      }
    }
  },
  // items: [["list", "one"], ["list", "two"], ...]; settings: { template: "Draw {0} that ... {1} ... {2}", title }
  // (The database can't store lists inside lists, so each list is saved as { list: [...] }.)
  combo: (s, items) => ({ title: s.title || "", lines: [items.reduce((t, l, i) => t.replace(`{${i}}`, pick(Array.isArray(l) ? l : l.list)), s.template || "")], answers: [] }),
  // items: [{ "words": ["CAT", "COT", "DOT", "DOG"] }, ...]
  ladder: (s, items) => {
    const { words } = pick(items);
    return { title: s.title || `Change one letter at a time to turn ${words[0]} into ${words.at(-1)}!`, lines: [], answers: [words.join(", ")], pic: { kind: "ladder", words } };
  },
  // items: [{ "name": "heart", "rows": ["..#..", ...] }, ...] — "#" squares get coloured in
  pixelart: (s, items) => {
    const { name, rows } = pick(items), L = "ABCDEFGHIJKL";
    const cells = rows.flatMap((r, y) => [...r].map((ch, x) => (ch === "#" ? L[x] + (y + 1) : null))).filter(Boolean);
    return { title: s.title || "Colour in each square to find the mystery picture!", lines: [cells.join("  ")], answers: [`It's a ${name}!`], pic: { kind: "coords", cols: rows[0].length, rows: rows.length } };
  },
  // items: ["a prompt", ...] or [{ "q": "question", "a": "answer" }, ...]
  bank: (s, items) => {
    const it = pick(items);
    return typeof it === "string" ? { title: s.title || "", lines: [it], answers: [] } : { title: s.title || "", lines: [it.q], answers: [it.a] };
  },
};

// ---- Sudoku helpers ----
const BOX = { 4: [2, 2], 6: [2, 3], 9: [3, 3] };   // box height, box width
const shuffled = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rand(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function fits(g, n, br, bc, r, c, v) {
  for (let i = 0; i < n; i++) if (g[r * n + i] === v || g[i * n + c] === v) return false;
  const r0 = r - (r % br), c0 = c - (c % bc);
  for (let i = 0; i < br; i++) for (let j = 0; j < bc; j++) if (g[(r0 + i) * n + c0 + j] === v) return false;
  return true;
}
function fill(g, n, br, bc) {
  const k = g.indexOf(0);
  if (k < 0) return true;
  for (const v of shuffled([...Array(n)].map((_, i) => i + 1))) {
    if (fits(g, n, br, bc, Math.floor(k / n), k % n, v)) { g[k] = v; if (fill(g, n, br, bc)) return true; g[k] = 0; }
  }
  return false;
}
function countSolutions(g, n, br, bc, limit = 2) {
  const k = g.indexOf(0);
  if (k < 0) return 1;
  let count = 0;
  for (let v = 1; v <= n && count < limit; v++) {
    if (fits(g, n, br, bc, Math.floor(k / n), k % n, v)) { g[k] = v; count += countSolutions(g, n, br, bc, limit - count); g[k] = 0; }
  }
  return count;
}
// Draws a grid with the standard Canvas 2D API, so the browser preview and the
// Pi's printed image come from the same code. Returns the height used.
// Draws any slip picture. Sizes are in printer dots (576 across); returns the height used.
export function drawPicture(ctx, pic, x, y, width, font = "sans-serif") {
  ctx.fillStyle = "#000"; ctx.strokeStyle = "#000"; ctx.lineJoin = "round";
  if (pic.kind === "sudoku") return drawGrid(ctx, pic, x, y, width, font);
  if (pic.kind === "squiggle") {
    const f = width / 576, [p0, ...rest] = pic.pts.map(([px, py]) => [x + px * f, y + py * f]);
    ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(...p0);
    for (let i = 0; i + 2 < rest.length; i += 3) ctx.bezierCurveTo(...rest[i], ...rest[i + 1], ...rest[i + 2]);
    ctx.stroke();
    return 360 * f;
  }
  if (pic.kind === "maze") {
    const { w, h, right, down } = pic, cell = Math.floor(Math.min(60, width / w));
    const x0 = Math.round(x + (width - cell * w) / 2), top = y + 34;
    ctx.font = `bold 24px ${font}`; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillText("START", x0, top - 8);
    ctx.textAlign = "right"; ctx.fillText("FINISH", x0 + w * cell, top + h * cell + 30);
    ctx.lineWidth = 4; ctx.lineCap = "square"; ctx.beginPath();
    ctx.moveTo(x0 + cell, top); ctx.lineTo(x0 + w * cell, top);           // top wall, open at START
    ctx.moveTo(x0, top); ctx.lineTo(x0, top + h * cell);                   // left wall
    for (let k = 0; k < w * h; k++) {
      const cx = x0 + (k % w) * cell, cy = top + Math.floor(k / w) * cell;
      if (right[k]) { ctx.moveTo(cx + cell, cy); ctx.lineTo(cx + cell, cy + cell); }
      if (down[k] && k !== w * h - 1) { ctx.moveTo(cx, cy + cell); ctx.lineTo(cx + cell, cy + cell); }  // open at FINISH
    }
    ctx.stroke();
    return 34 + h * cell + 40;
  }
  if (pic.kind === "pyramid") {
    const n = pic.rows.length, bw = Math.floor(Math.min(110, width / n)), bh = 60;
    ctx.lineWidth = 3; ctx.font = `bold 30px ${font}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    pic.rows.forEach((row, r) => row.forEach((v, i) => {
      const bx = x + (width - row.length * bw) / 2 + i * bw, by = y + 4 + r * bh;
      ctx.strokeRect(bx, by, bw, bh);
      if (v) ctx.fillText(String(v), bx + bw / 2, by + bh / 2 + 2);
    }));
    return n * bh + 12;
  }
  if (pic.kind === "area") {
    const { w, h, nw, nh } = pic, cell = Math.floor(Math.min(56, width / (w + 2))), x0 = Math.round(x + (width - cell * (w + 2)) / 2);
    ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i <= w + 2; i++) { ctx.moveTo(x0 + i * cell, y); ctx.lineTo(x0 + i * cell, y + (h + 2) * cell); }
    for (let j = 0; j <= h + 2; j++) { ctx.moveTo(x0, y + j * cell); ctx.lineTo(x0 + (w + 2) * cell, y + j * cell); }
    ctx.stroke();
    const P = (px, py) => [x0 + (px + 1) * cell, y + (py + 1) * cell];
    ctx.lineWidth = 6; ctx.beginPath();
    [[0, 0], [w - nw, 0], [w - nw, nh], [w, nh], [w, h], [0, h]].forEach(([px, py], i) => (i ? ctx.lineTo(...P(px, py)) : ctx.moveTo(...P(px, py))));
    ctx.closePath(); ctx.stroke();
    return (h + 2) * cell + 4;
  }
  if (pic.kind === "fraction") {
    const { d } = pic;
    ctx.lineWidth = 4; ctx.beginPath();
    if (pic.shape === "circle") {
      const r = 150, cx = x + width / 2, cy = y + r + 6;
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      for (let i = 0; i < d; i++) { const t = -Math.PI / 2 + (i * 2 * Math.PI) / d; ctx.moveTo(cx, cy); ctx.lineTo(cx + r * Math.cos(t), cy + r * Math.sin(t)); }
      ctx.stroke(); return 2 * r + 14;
    }
    const bw = width - 20;
    ctx.rect(x + 10, y + 4, bw, 110);
    for (let i = 1; i < d; i++) { ctx.moveTo(x + 10 + (i * bw) / d, y + 4); ctx.lineTo(x + 10 + (i * bw) / d, y + 114); }
    ctx.stroke(); return 122;
  }
  if (pic.kind === "futoshiki") {
    const { n, cells, signs } = pic, c = 70, g = 40, size = n * c + (n - 1) * g, x0 = x + (width - size) / 2, at = (k) => [x0 + (k % n) * (c + g), y + 4 + Math.floor(k / n) * (c + g)];
    ctx.lineWidth = 4; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `bold 40px ${font}`;
    cells.forEach((v, k) => { const [cx, cy] = at(k); ctx.strokeRect(cx, cy, c, c); if (v) ctx.fillText(String(v), cx + c / 2, cy + c / 2 + 2); });
    ctx.font = `bold 34px ${font}`;
    for (const [a, b, aBigger] of signs) {
      const [ax, ay] = at(a), across = b === a + 1;
      ctx.fillText(across ? (aBigger ? ">" : "<") : aBigger ? "∨" : "∧", across ? ax + c + g / 2 : ax + c / 2, across ? ay + c / 2 + 2 : ay + c + g / 2 + 2);
    }
    return size + 12;
  }
  if (pic.kind === "symmetry") {
    const cell = 50, x0 = x + (width - 10 * cell) / 2, mid = x0 + 5 * cell, P = ([px, py]) => [mid - px * cell, y + 4 + py * cell];
    ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i <= 10; i++) { ctx.moveTo(x0 + i * cell, y + 4); ctx.lineTo(x0 + i * cell, y + 4 + 8 * cell); }
    for (let j = 0; j <= 8; j++) { ctx.moveTo(x0, y + 4 + j * cell); ctx.lineTo(x0 + 10 * cell, y + 4 + j * cell); }
    ctx.stroke();
    ctx.lineWidth = 4; ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.moveTo(mid, y); ctx.lineTo(mid, y + 8 + 8 * cell); ctx.stroke(); ctx.setLineDash([]);
    ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(...P(pic.pts[0])); pic.pts.slice(1).forEach((pt) => ctx.lineTo(...P(pt))); ctx.stroke();
    return 8 * cell + 14;
  }
  if (pic.kind === "kenken") {
    const { n, cage, cages } = pic, cell = Math.floor(Math.min(110, width / n)), x0 = x + (width - cell * n) / 2, y0 = y + 4;
    ctx.lineWidth = 1.5; ctx.strokeRect(x0, y0, cell * n, cell * n);
    for (let k = 0; k < n * n; k++) {
      const cx = x0 + (k % n) * cell, cy = y0 + Math.floor(k / n) * cell;
      if (k % n < n - 1) { ctx.lineWidth = cage[k] === cage[k + 1] ? 1.5 : 6; ctx.beginPath(); ctx.moveTo(cx + cell, cy); ctx.lineTo(cx + cell, cy + cell); ctx.stroke(); }
      if (k < n * (n - 1)) { ctx.lineWidth = cage[k] === cage[k + n] ? 1.5 : 6; ctx.beginPath(); ctx.moveTo(cx, cy + cell); ctx.lineTo(cx + cell, cy + cell); ctx.stroke(); }
    }
    ctx.lineWidth = 7; ctx.strokeRect(x0, y0, cell * n, cell * n);
    ctx.font = `bold 24px ${font}`; ctx.textAlign = "left"; ctx.textBaseline = "top";
    for (const c of cages) { const k = Math.min(...c.cells); ctx.fillText(`${c.target}${c.op}`, x0 + (k % n) * cell + 8, y0 + Math.floor(k / n) * cell + 7); }
    return cell * n + 12;
  }
  if (pic.kind === "ladder") {
    const { words } = pic, L = words[0].length, b = 56, gap = 18, x0 = x + (width - L * b) / 2;
    ctx.lineWidth = 3; ctx.font = `bold 34px ${font}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    words.forEach((w, r) => {
      for (let i = 0; i < L; i++) {
        const bx = x0 + i * b, by = y + 4 + r * (b + gap);
        ctx.strokeRect(bx, by, b, b);
        if (r === 0 || r === words.length - 1) ctx.fillText(w[i], bx + b / 2, by + b / 2 + 2);
      }
    });
    return words.length * (b + gap) + 8;
  }
  if (pic.kind === "coords") {
    const { cols, rows } = pic, cell = Math.floor(Math.min(56, width / (cols + 1))), x0 = x + (width - cell * (cols + 1)) / 2 + cell, y0 = y + cell;
    ctx.font = `bold ${Math.round(cell * 0.5)}px ${font}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let i = 0; i < cols; i++) ctx.fillText("ABCDEFGHIJKL"[i], x0 + (i + 0.5) * cell, y + cell / 2);
    for (let j = 0; j < rows; j++) ctx.fillText(String(j + 1), x0 - cell / 2, y0 + (j + 0.5) * cell);
    ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= cols; i++) { ctx.moveTo(x0 + i * cell, y0); ctx.lineTo(x0 + i * cell, y0 + rows * cell); }
    for (let j = 0; j <= rows; j++) { ctx.moveTo(x0, y0 + j * cell); ctx.lineTo(x0 + cols * cell, y0 + j * cell); }
    ctx.stroke();
    return (rows + 1) * cell + 8;
  }
  return 0;
}

const cageValue = (op, v) => op === "+" ? v.reduce((a, b) => a + b, 0) : op === "×" ? v.reduce((a, b) => a * b, 1)
  : op === "-" ? Math.abs(v[0] - v[1]) : op === "÷" ? Math.max(...v) / Math.min(...v) : v[0];

// Counts KenKen solutions (stops at 2).
function kenCount(g, n, cage, cages, limit = 2) {
  const k = g.indexOf(0);
  if (k < 0) return 1;
  let count = 0;
  for (let v = 1; v <= n && count < limit; v++) {
    if (!fits(g, n, 1, n, Math.floor(k / n), k % n, v)) continue;
    g[k] = v;
    const c = cages[cage[k]], vals = c.cells.map((i) => g[i]);
    if (vals.includes(0) || cageValue(c.op, vals) === c.target) count += kenCount(g, n, cage, cages, limit - count);
    g[k] = 0;
  }
  return count;
}

// Counts Futoshiki solutions (stops at 2): rows and columns unique, signs obeyed.
function futoCount(g, n, pairs, sol, limit = 2) {
  const k = g.indexOf(0);
  if (k < 0) return 1;
  let count = 0;
  for (let v = 1; v <= n && count < limit; v++) {
    if (!fits(g, n, 1, n, Math.floor(k / n), k % n, v)) continue;
    g[k] = v;
    const ok = pairs.every(([a, b]) => !g[a] || !g[b] || (g[a] > g[b]) === (sol[a] > sol[b]));
    if (ok) count += futoCount(g, n, pairs, sol, limit - count);
    g[k] = 0;
  }
  return count;
}

// True if kids could fill every brick using "two known bricks give the third".
function pyramidSolvable(show) {
  const k = show.map((r) => [...r]);
  for (let changed = true; changed; ) {
    changed = false;
    for (let r = 0; r < k.length - 1; r++) for (let i = 0; i <= r; i++) {
      const t = [[r, i], [r + 1, i], [r + 1, i + 1]];
      if (t.filter(([a, b]) => k[a][b]).length === 2) { t.forEach(([a, b]) => (k[a][b] = true)); changed = true; }
    }
  }
  return k.every((r) => r.every(Boolean));
}

export function drawGrid(ctx, grid, x, y, width, font = "sans-serif") {
  const { n, br, bc, cells } = grid;
  const cell = Math.floor(Math.min(100, width / n)), size = cell * n;
  const x0 = Math.round(x + (width - size) / 2);
  ctx.fillStyle = "#000"; ctx.strokeStyle = "#000"; ctx.lineCap = "square";
  for (let i = 0; i <= n; i++) {
    for (const [isRow, step] of [[true, br], [false, bc]]) {
      ctx.lineWidth = i === 0 || i === n ? 6 : i % step === 0 ? 5 : 2;
      ctx.beginPath();
      if (isRow) { ctx.moveTo(x0, y + i * cell); ctx.lineTo(x0 + size, y + i * cell); }
      else { ctx.moveTo(x0 + i * cell, y); ctx.lineTo(x0 + i * cell, y + size); }
      ctx.stroke();
    }
  }
  ctx.font = `bold ${Math.round(cell * 0.6)}px ${font}`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  cells.forEach((v, k) => { if (v) ctx.fillText(String(v), x0 + (k % n + 0.5) * cell, y + (Math.floor(k / n) + 0.55) * cell); });
  return size;
}

export function makeSlip(activity) {
  const gen = GENERATORS[activity.type];
  if (!gen) throw new Error(`Unknown activity type: ${activity.type}`);
  const slip = gen(activity.settings || {}, activity.items || []);
  slip.code = (activity.name || "X")[0].toUpperCase() + "-" + rand(1000, 9999);
  return slip;
}
