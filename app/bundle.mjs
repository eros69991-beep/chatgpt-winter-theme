// 把 src/ 和 app/ 打成一段脚本、一段样式。图片另外传
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(ROOT, 'assets');
const SCRIPTS = [
  'src/config', 'src/layout', 'src/brain', 'src/fx', 'src/dragon', 'src/snowcap', 'src/loop', 'src/stage',
  'app/page', 'app/watch', 'app/decor', 'app/adapter', 'app/entry',
];
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

function script() {
  // 每个文件最后那行 module.exports 是给测试用的，页面里不要
  const code = SCRIPTS.map(name => read(name + '.js')).join('\n').replace(/^if \(typeof module.*$/gm, '');
  // 先停掉旧的，再换新的，不然两份一起跑
  return `(() => {\nglobalThis.__xm?.stop();\n${code}\nreturn true;\n})()`;
}

// 从 theme.css 里取出一组颜色变量，图片先留个记号，贴的时候再换成真的网址
function colors(themeCss, selector) {
  const start = themeCss.indexOf(`\n${selector} {\n`);
  if (start < 0) throw new Error(`theme.css 里没找到 ${selector} 的颜色`);
  const block = themeCss.slice(start, themeCss.indexOf('\n}', start));
  return block.split('\n')
    .filter(line => line.trim().startsWith('--'))
    .join('\n')
    .replace(/url\(\.\.\/assets\/([\w-]+)\.webp\)/g, '__IMG_$1__');
}

function style() {
  const theme = read('src/theme.css');
  return [
    `html[data-xm] {\n${colors(theme, '.xm')}\n}`,
    `html[data-xm='night'] {\n${colors(theme, ".xm[data-t='night']")}\n}`,
    read('src/stage.css'),
    read('app/skin.css'),
  ].join('\n');
}

export const bundle = () => ({ code: script(), css: style() });

// [图名, 文件] 的列表
export function assets() {
  return fs.readdirSync(ASSETS)
    .filter(file => file.endsWith('.webp'))
    .map(file => [path.basename(file, '.webp'), path.join(ASSETS, file)]);
}

// 直接运行时，把打好的内容打印出来，给测试用
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.stdout.write(JSON.stringify({ ...bundle(), assets: assets() }));
}
