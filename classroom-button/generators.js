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
  // items: ["prompt one", "prompt two", ...]
  bank: (s, items) => ({ title: s.title || "", lines: [pick(items)], answers: [] }),
};

export function makeSlip(activity) {
  const gen = GENERATORS[activity.type];
  if (!gen) throw new Error(`Unknown activity type: ${activity.type}`);
  const slip = gen(activity.settings || {}, activity.items || []);
  slip.code = (activity.name || "X")[0].toUpperCase() + "-" + rand(1000, 9999);
  return slip;
}
