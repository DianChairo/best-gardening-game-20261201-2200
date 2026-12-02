// A tiny seeded random generator, so the screenshot scenes and the weather
// rolls play the same way every time they are staged.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one key of a { key: weight } table by a roll from `rand`. */
export function weightedPick(table, rand) {
  let total = 0;
  for (const key of Object.keys(table)) total += table[key].weight;
  let roll = rand() * total;
  for (const key of Object.keys(table)) {
    roll -= table[key].weight;
    if (roll <= 0) return key;
  }
  return Object.keys(table)[0];
}
