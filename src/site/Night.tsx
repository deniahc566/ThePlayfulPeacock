/** The city behind the sign: stepped towers, a few late offices, rain on the glass. Drawn once, same every time. */
function rand(seed: number) {
  let a = seed;
  return () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
}

function towers(seed: number, base: number, min: number, max: number, wide: [number, number], lit: number) {
  const r = rand(seed);
  let body = '';
  let lights = '';
  for (let x = -20; x < 1220; ) {
    const w = wide[0] + r() * (wide[1] - wide[0]);
    const h = min + r() * (max - min);
    const steps = h > (min + max) / 2 ? 2 + Math.floor(r() * 2) : 1;
    let left = x;
    let width = w;
    let top = base;
    for (let i = 0; i < steps; i++) {
      const part = (h / steps) * (i === 0 ? 1.25 : 0.88);
      body += `M${left.toFixed(0)} ${top.toFixed(0)}v${(-part).toFixed(0)}h${width.toFixed(0)}v${part.toFixed(0)}z`;
      // Windows sit on a grid; most of them are dark.
      for (let wy = top - part + 9; wy < top - 8; wy += 13)
        for (let wx = left + 7; wx < left + width - 8; wx += 11) if (r() < lit) lights += `M${wx.toFixed(0)} ${wy.toFixed(0)}h4v7h-4z`;
      top -= part;
      const inset = width * (0.13 + r() * 0.08);
      left += inset;
      width -= inset * 2;
    }
    if (steps > 2) body += `M${(left + width / 2 - 1.5).toFixed(0)} ${top.toFixed(0)}v-46h3v46z`;
    x += w + 3 + r() * 9;
  }
  return { body, lights };
}

const FAR = towers(77, 520, 130, 330, [54, 96], 0.05);
const NEAR = towers(1941, 520, 60, 210, [80, 150], 0.075);

export const Night = () => (
  <div class="night" aria-hidden="true">
    <svg class="city" viewBox="0 0 1200 680" preserveAspectRatio="xMidYMax slice">
      <path d={FAR.body} fill="#3a2944" />
      <path d={FAR.lights} fill="#c99a63" opacity=".55" />
      <path d={`${NEAR.body}M0 519h1200v161H0z`} fill="#1f1527" />
      <path d={NEAR.lights} fill="#f2c27c" opacity=".85" />
    </svg>
    <div class="rain" />
    <div class="rain near" />
  </div>
);
