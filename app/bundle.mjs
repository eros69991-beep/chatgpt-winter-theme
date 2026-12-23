// 把 src/ 和 app/ 打成一段脚本、一段样式。图片另外传
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); const r = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
export function bundle() {
  const js = ['src/config', 'src/layout', 'src/brain', 'src/fx', 'src/dragon', 'src/snowcap', 'src/loop', 'src/stage', 'app/page', 'app/watch', 'app/decor', 'app/adapter'].map(f => r(f + '.js')).join('\n').replace(/^if \(typeof module.*$/gm, '');
  const th = r('src/theme.css').split('\n').filter(l => /^\.xm(\[data-t=night\])?\{/.test(l)); if (th.length !== 2) throw new Error('theme.css 里的颜色没找到');
  const vars = th.map((l, i) => l.replace(/^[^{]+/, i ? 'html[data-xm=night]' : 'html[data-xm]').replace(/color-scheme:[^;}]+;?/, '').replace(/;color:var\(--ink\)/, '').replace(/url\(\.\.\/assets\/([\w-]+)\.webp\)/g, '__IMG_$1__')).join('\n');
  const css = vars + '\n' + r('src/stage.css').replace(/^\.nomove[^\n]*$/m, '') + '\n' + r('app/skin.css');
  const code = `(()=>{globalThis.__xm?.stop();const A=globalThis.__xmA||(globalThis.__xmA=new Map());${js}
globalThis.__xm={put(n,b){if(A.has(n))URL.revokeObjectURL(A.get(n));const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);A.set(n,URL.createObjectURL(new Blob([u],{type:'image/webp'})))},
start(css,mem){this.stop();this.w=new Winter(n=>A.get(n)||'',css.replace(/__IMG_([\\w-]+)__/g,(m,n)=>'url('+A.get(n)+')'),mem||{});return true},
stop(){if(this.w){this.w.destroy();this.w=null}document.getElementById('xm-root')?.remove();document.getElementById('xm-css')?.remove()},
ok(){return!!(this.w&&document.getElementById('xm-root')&&document.getElementById('xm-css'))},status(){const w=this.w;return w&&{...w.state,first:w.state.first?1:0,at:w.at,want:w.want,tier:w.layout.tier,theme:w.root.dataset.t,mem:w.memory()}}};return true})()`;
  return { code, css };
}
export const assets = () => fs.readdirSync(path.join(ROOT, 'assets')).filter(f => f.endsWith('.webp')).map(f => [f.slice(0, -5), path.join(ROOT, 'assets', f)]);
if (process.argv[1] === fileURLToPath(import.meta.url)) process.stdout.write(JSON.stringify({ ...bundle(), assets: assets() }));
