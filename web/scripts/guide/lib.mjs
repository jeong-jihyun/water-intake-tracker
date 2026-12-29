// 검수 안내 사진 도구: 앱을 실제로 눌러 가며 누를 곳에 번호를 붙여 찍고, 시나리오마다 한 장으로 붙인다
// 쓰기: node scripts/guide/stageN.mjs <저장 폴더> [주소]  (먼저 npm run build && npx next start)
// 다른 프로젝트에 옮길 때는 ready(화면이 다 떴는지 볼 요소)와 sheet의 배경색만 바꾼다
import { chromium } from 'playwright';
const out = process.argv[2] ?? 'guide';
export const base = process.argv[3] ?? 'http://localhost:3000';
export const b = await chromium.launch({ ...(process.env.CHROMIUM_PATH && { executablePath: process.env.CHROMIUM_PATH }), args: ['--lang=ko-KR'], env: { ...process.env, LANGUAGE: 'ko_KR', LANG: 'ko_KR.UTF-8' } });
export const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36', hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
export const p = await c.newPage();
export const btn = (n, o) => p.getByRole('button', { name: n, ...o });
const ready = '.quick button:not([disabled]), .sec, .nums, .sum';
export const go = async (u) => { await p.goto(base + u); await p.locator(ready).first().waitFor(); await p.waitForTimeout(1000); };
let shots = [];
/** 지금 화면을 찍는다. marks: [번호, 요소] = 누를 곳(주황), ['보기', 요소] = 결과가 보이는 곳(초록) */
export async function shot(text, marks = []) {
  if (marks[0]) await marks[0][1].evaluate((e) => { const r = e.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 90) e.scrollIntoView({ block: 'center' }); });
  await p.waitForTimeout(900);
  for (const [n, el] of marks) await el.evaluate((e, n) => {
    const r = e.getBoundingClientRect(), see = n === '보기', color = see ? '#1B7F5A' : '#E4570F', d = document.createElement('div');
    d.className = 'guide-mark';
    d.style.cssText = `position:fixed;left:${r.left - 5}px;top:${r.top - 5}px;width:${r.width + 10}px;height:${r.height + 10}px;border:3px solid ${color};border-radius:14px;z-index:99;pointer-events:none`;
    d.innerHTML = `<b style="position:absolute;${r.top < 40 ? 'bottom' : 'top'}:${see ? -26 : -15}px;${see ? 'right:-3px' : 'left:-8px'};min-width:28px;height:28px;padding:0 7px;border-radius:14px;background:${color};color:#fff;font:800 16px/28px Pretendard;text-align:center;white-space:nowrap">${see ? '결과' : n}</b>`;
    (document.querySelector('dialog[open]') ?? document.body).append(d);
    // 창은 움직이는 효과 때문에 fixed 기준이 달라질 수 있어 어긋난 만큼 옮긴다
    const q = d.getBoundingClientRect(); d.style.left = `${r.left - 5 + (r.left - 5 - q.left)}px`; d.style.top = `${r.top - 5 + (r.top - 5 - q.top)}px`;
  }, n);
  shots.push({ text, img: (await p.screenshot()).toString('base64') });
  await p.evaluate(() => document.querySelectorAll('.guide-mark').forEach((e) => e.remove()));
}
/** 모은 사진을 두 줄로 붙여 한 장으로 */
export async function sheet(name, title) {
  const q = await c.newPage();
  await q.setViewportSize({ width: 860, height: 800 });
  await q.setContent(`<style>body{margin:0;padding:24px;background:#123B56;font:600 21px/1.4 Pretendard,"Noto Sans KR","Noto Sans CJK KR",sans-serif;color:#fff;word-break:keep-all}h1{font-size:32px;margin:0 0 18px}main{display:grid;grid-template-columns:repeat(2,1fr);gap:22px 20px}figure{margin:0;display:grid;grid-template-rows:subgrid;grid-row:span 2;gap:10px}figcaption{align-self:end}img{width:100%;border-radius:20px;display:block}</style><h1>${title}</h1><main>${shots.map((s, i) => `<figure><figcaption>${i + 1}. ${s.text}</figcaption><img src="data:image/png;base64,${s.img}"></figure>`).join('')}</main>`);
  await q.screenshot({ path: `${out}/${name.replaceAll(" ", "_")}.png`, fullPage: true });
  await q.close(); shots = []; console.log(name);
}
