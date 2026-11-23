import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const engine = read('dist/decision-engine.js');
const ui = read('dist/decision-ui.js');
const tokens = read('src/ui/tokens.css');

for (const [name, code] of [['engine', engine], ['ui', ui]]) {
  if (/<\/script/i.test(code)) throw new Error(`${name} bundle contains </script>, cannot inline safely.`);
}

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>One Decision · 人生事件模拟试用版（单文件离线版）</title>
<style>
${tokens}
body{margin:0;padding:24px;background:var(--od-paper);color:var(--od-ink);font-family:var(--od-sans)}
main{max-width:1100px;margin:0 auto}
h1{font-size:20px;margin:0 0 4px;font-family:var(--od-serif)}
.sub{color:var(--od-secondary);font-size:13px;margin-bottom:16px}
.theme-toggle{position:fixed;top:12px;right:16px;font:inherit;font-size:13px;color:var(--od-ink);background:var(--od-paper);border:1px solid var(--od-tick);border-radius:6px;padding:4px 10px;cursor:pointer}
.guide{border:1px solid var(--od-line);border-radius:8px;padding:10px 14px;margin-bottom:16px;font-size:13px;color:var(--od-secondary)}
.guide summary{cursor:pointer;color:var(--od-ink);font-weight:600}
.guide ol{margin:8px 0 0;padding-left:20px}
.guide li{margin-top:4px}
footer{margin-top:20px;color:var(--od-muted);font-size:12px}
</style>
</head>
<body>
<button class="theme-toggle" id="theme">切换夜航主题</button>
<main>
  <h1>One Decision · 人生事件模拟试用版</h1>
  <p class="sub">单文件离线版 v0.3.0 · 36 个月 · 人民币税后口径 · 双击本文件即可使用，无需服务器或网络。</p>
  <details class="guide" open>
    <summary>试用指引</summary>
    <ol>
      <li>默认载入两条虚构演示路线：A 留在深圳做互联网产品经理，B 回广州准备公务员考试。</li>
      <li>在路线参数卡片的「人生事件」区点「＋ 添加事件」，选择类型（职业 / 考试 / 生活）、发生月份（1-36）与影响参数。</li>
      <li>修改任意参数或事件后结果自动重算；月份越界或金额为负会给出校验提示。</li>
      <li>结果面板可查看第 36 月末状态、年度快照、事件时间线，展开「36 个月逐月明细」追溯每个事件的影响。</li>
      <li>页面底部为两条路线的存款 / 安全性对比与机会成本。</li>
      <li>「What If · 探索另一种可能」面板：选择路线 A 或 B，点「＋ 探索另一种可能」，修改财务参数或人生事件后生成独立分支；原路线始终保留。分支以虚线航线与原路线对比，标注分叉月份；支持多分支切换、删除与返回原始路线。分支保存在浏览器本地，刷新后自动重算恢复（离线版无 AI 提议，手动创建不受影响）。</li>
    </ol>
  </details>
  <od-simulator id="sim"></od-simulator>
  <footer>所有默认参数与事件均为虚构演示情景，不代表真实就业数据、薪酬统计或考试概率。计算全部在本地浏览器完成。</footer>
</main>
<script>
${engine}
</script>
<script>
${ui}
</script>
<script>
  document.getElementById('theme').addEventListener('click', () => {
    const el = document.documentElement;
    el.dataset.theme = el.dataset.theme === 'night' ? '' : 'night';
  });
</script>
</body>
</html>
`;

writeFileSync(join(root, 'dist/one-decision-trial.html'), html);
console.log('dist/one-decision-trial.html written:', (html.length / 1024).toFixed(1) + 'kb');