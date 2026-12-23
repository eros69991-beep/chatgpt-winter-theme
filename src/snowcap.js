// 输入框顶上的积雪，按宽度画。起伏的大小照这三排数字轮着来，看着才不整齐
const SNOW_BUMPS = [7, 4, 8, 5, 3, 7, 6];
const SNOW_DRIPS = [16, 20, 15, 23, 17, 14, 19];
const SNOW_WIDTHS = [54, 76, 46, 88, 62, 70, 50];

function snowCap(boxWidth) {
  const width = boxWidth - 24;
  const pick = (list, i) => list[i % list.length];

  // 上边：从左往右
  let top = 'M0 14C2 8 8 7 14 7';
  for (let x = 14, i = 0; x < width - 60; i++) {
    const step = Math.min(pick(SNOW_WIDTHS, i), width - 14 - x);
    top += `q${step / 2} ${pick(SNOW_BUMPS, i) - 9} ${step} 0`;
    x += step;
  }
  top += `L${width - 14} 7C${width - 6} 7 ${width - 1} 9 ${width} 14`;

  // 下边：从右往左，垂下来的雪
  let bottom = '';
  for (let x = width, i = 0; x > 40; i++) {
    const step = Math.min(pick(SNOW_WIDTHS, i + 3) * .62, x);
    bottom += `q${-step / 2} ${pick(SNOW_DRIPS, i) - 9} ${-step} 0`;
    x -= step;
  }

  const shape = `${top}${bottom}L0 14z`;
  return `<path d="${shape}" fill="var(--snow2)" transform="translate(0 1.500)"/>`
    + `<path d="${shape}" fill="var(--snow)"/>`;
}
if (typeof module !== 'undefined') module.exports = { snowCap };
