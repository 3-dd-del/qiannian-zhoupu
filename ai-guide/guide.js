import {guide} from './config.js';

const host = document.createElement('div');
host.id = 'zhoupu-guide';
document.body.append(host);
const root = host.attachShadow({mode: 'open'});
const assetBase = new URL('./', import.meta.url).href;
const apiBase = (document.querySelector('meta[name="zhoupu-api-base"]')?.content || '').replace(/\/+$/, '');

const ASSETS = {
  base: `${assetBase}art/spirit-front.png`,
  smile: `${assetBase}art/spirit-face-smile.png`,
  blink: `${assetBase}art/spirit-face-blink.png`,
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const LAUNCH_LABEL = '有什么问题可以点我哦';
const MIN_PANEL_HEIGHT = 430;

root.innerHTML = `<link rel="stylesheet" href="${assetBase}guide.css">
<button class="launch" type="button" aria-haspopup="dialog" aria-expanded="false" hidden>
  <span class="launch-halo" aria-hidden="true"></span>
  <span class="launch-ambient la1" aria-hidden="true"></span>
  <span class="launch-ambient la2" aria-hidden="true"></span>
  <span class="launch-spirit" aria-hidden="true">
    <span class="launch-bob">
      <img class="launch-base" src="${ASSETS.base}" width="478" height="558" alt="" draggable="false">
      <img class="launch-blink" src="${ASSETS.blink}" width="310" height="100" alt="" draggable="false">
    </span>
  </span>
  <span class="launch-shadow" aria-hidden="true"></span>
  <span class="launch-name"></span>
</button>
<dialog aria-labelledby="guide-title">
  <div class="bath">
    <span class="halo" aria-hidden="true"></span>
    <span class="ambient a1" aria-hidden="true"></span>
    <span class="ambient a2" aria-hidden="true"></span>
    <span class="ambient a3" aria-hidden="true"></span>
    <span class="ambient a4" aria-hidden="true"></span>
    <div class="pool-spirit" aria-hidden="true" title="戳戳脸，它会笑着躲开">
      <div class="lean-layer">
        <div class="idle-layer">
          <div class="action-layer">
            <div class="pose-layer">
              <img class="spirit-base" src="${ASSETS.base}" width="478" height="558" alt="" draggable="false">
              <img class="face-smile" src="${ASSETS.smile}" width="310" height="100" alt="" draggable="false">
              <img class="face-blink" src="${ASSETS.blink}" width="310" height="100" alt="" draggable="false">
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="egg-tip">戳戳我有彩蛋</div>
    <button class="icon close" type="button" title="收起导览" aria-label="收起导览"><i class="x"></i></button>
    <section class="liquid-frame" aria-label="舟谱 AI 导览对话">
      <span class="water-surface" aria-hidden="true"></span>
      <span class="water-sheen" aria-hidden="true"></span>
      <svg class="water-waves" viewBox="0 0 600 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 21 C 75 3, 140 38, 215 20 S 350 3, 425 21 S 545 37, 600 18"/>
        <path class="thin" d="M0 30 C 80 15, 145 44, 220 30 S 350 13, 430 30 S 550 42, 600 27"/>
      </svg>
      <span class="water-ripple r1" aria-hidden="true"></span>
      <span class="water-ripple r2" aria-hidden="true"></span>
      <span class="water-ripple r3" aria-hidden="true"></span>
      <span class="water-bubble b1" aria-hidden="true"></span>
      <span class="water-bubble b2" aria-hidden="true"></span>
      <span class="water-bubble b3" aria-hidden="true"></span>
      <span class="water-splash" aria-hidden="true"></span>
      <div class="frame-head" role="group" tabindex="0" aria-label="上下拖动调整聊天框高度" title="上下拖动调整聊天框高度，也可以用上下方向键">
        <h2 class="frame-title" id="guide-title"></h2>
        <span class="resize-grip" aria-hidden="true"></span>
      </div>
      <div class="scroll">
        <div class="messages" role="log" aria-live="polite"></div>
        <div class="prompts"></div>
      </div>
      <details class="privacy">
        <summary>AI 与隐私说明</summary>
        <p>提问内容会发送给 DeepSeek 以生成回答；涉及校园事实时会访问武汉理工大学官网。请勿输入身份证号、手机号、密码等敏感信息。聊天记录只保留在当前页面，刷新后清空。</p>
      </details>
      <form>
        <input aria-label="你的问题" placeholder="问问舟谱导览…" maxlength="500" autocomplete="off">
        <button class="icon send" type="submit" title="发送问题" aria-label="发送问题" disabled><i class="send-horizontal"></i></button>
      </form>
    </section>
  </div>
</dialog>`;

const $ = s => root.querySelector(s);
const panel = $('dialog');
const launch = $('.launch');
const input = $('input');
const send = $('.send');
const log = $('.messages');
const frameHead = $('.frame-head');
const bathEl = $('.bath');
const history = [];
let pending = null;

function icon(name) {
  const i = document.createElement('i');
  i.style.setProperty('--mask', `url('${assetBase}icons/${name}.svg')`);
  i.setAttribute('aria-hidden', 'true');
  return i;
}

for (const i of root.querySelectorAll('i')) i.replaceWith(icon(i.className));

$('.launch-name').textContent = LAUNCH_LABEL;
launch.title = '单击打开导览，按住拖动位置';
launch.setAttribute('aria-label', `${LAUNCH_LABEL}，打开${guide.name}，按住可拖动位置`);

const titleEl = $('.frame-title');
const titleText = (guide.name || '舟谱 AI 导览').replace(/\s+/g, '');
titleEl.replaceChildren(...[...titleText].map(ch => {
  const span = document.createElement('span');
  span.textContent = ch;
  return span;
}));
titleEl.setAttribute('aria-label', guide.name || '舟谱 AI 导览');

function bubble(text, user = false) {
  const p = document.createElement('div');
  p.className = user ? 'user' : 'answer';
  p.textContent = text;
  log.append(p);
  return p;
}

function scroll() {
  const area = $('.scroll');
  area.scrollTop = area.scrollHeight;
}

function setSend() {
  const label = pending ? '停止回复' : '发送问题';
  send.disabled = !pending && !input.value.trim();
  send.title = label;
  send.setAttribute('aria-label', label);
  send.replaceChildren(icon(pending ? 'square' : 'send-horizontal'));
}

function stop() {
  pending?.abort();
}

function action(label, glyph, href, handler) {
  const el = document.createElement(href ? 'a' : 'button');
  el.append(icon(glyph), document.createTextNode(label));
  if (href) {
    el.href = href;
    el.target = '_blank';
    el.rel = 'noopener noreferrer';
  } else {
    el.type = 'button';
    el.addEventListener('click', handler);
  }
  return el;
}

function exhibit(id, video) {
  panel.close();
  (video ? openVideo : openShip)(id, launch);
}

/* ---------- 精灵的眨眼、歪头与戳脸小动作 ---------- */

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function scheduleBlink(el, min, max) {
  if (reduceMotion) return;
  const tick = () => {
    el.classList.add('is-blinking');
    setTimeout(() => el.classList.remove('is-blinking'), 140);
    setTimeout(tick, rand(min, max));
  };
  setTimeout(tick, rand(min, max));
}

scheduleBlink(launch, 3200, 6200);
scheduleBlink($('.pool-spirit'), 3800, 7200);

const pool = $('.pool-spirit');
const poolLean = $('.pool-spirit .lean-layer');
const poolAction = $('.pool-spirit .action-layer');
const frame = $('.liquid-frame');
const poolActions = ['ripple', 'splash', 'bubble', 'squish'];
let actionTimer = null;
let smileTimer = null;
let splashTimer = null;

function faceHit(e) {
  const r = pool.getBoundingClientRect();
  const ux = (e.clientX - r.left) / r.width;
  const uy = (e.clientY - r.top) / r.height;
  const dx = (ux - 0.5) / 0.32;
  const dy = (uy - 0.535) / 0.11;
  return {ux, uy, onFace: dx * dx + dy * dy <= 1};
}

function playPoolAction(name, face = false) {
  poolAction.classList.remove(...poolActions, 'act-dodge-left', 'act-dodge-right');
  void poolAction.offsetWidth;
  poolAction.classList.add(`act-${name}`);
  clearTimeout(actionTimer);
  actionTimer = setTimeout(() => poolAction.classList.remove(`act-${name}`), 960);

  if (face) {
    pool.classList.add('is-smiling');
    clearTimeout(smileTimer);
    smileTimer = setTimeout(() => pool.classList.remove('is-smiling'), 940);
  }

  if (name === 'splash' || name === 'ripple' || name === 'dodge-left' || name === 'dodge-right') {
    frame.classList.remove('is-splashing');
    void frame.offsetWidth;
    frame.classList.add('is-splashing');
    clearTimeout(splashTimer);
    splashTimer = setTimeout(() => frame.classList.remove('is-splashing'), 980);
  }
}

pool.addEventListener('pointermove', e => {
  const r = pool.getBoundingClientRect();
  const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
  const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
  if (!reduceMotion) {
    poolLean.style.transform = `perspective(640px) rotateY(${(nx * 6).toFixed(2)}deg) rotateX(${(-ny * 4).toFixed(2)}deg) translate3d(${(nx * 2).toFixed(2)}px, ${(ny * 1.2).toFixed(2)}px, 0)`;
  }
  pool.classList.toggle('is-over-face', faceHit(e).onFace);
});

pool.addEventListener('pointerleave', () => {
  poolLean.style.transform = '';
  pool.classList.remove('is-over-face');
});

pool.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  const hit = faceHit(e);
  if (hit.onFace) {
    playPoolAction(hit.ux < 0.5 ? 'dodge-right' : 'dodge-left', true);
    return;
  }
  playPoolAction(poolActions[Math.floor(Math.random() * poolActions.length)]);
});

/* ---------- 拖动、开合与问答 ---------- */

let drag = null;
let position = null;
let suppressClick = false;
let customHeight = null;
let resize = null;
let pinnedBottom = null;
let pinnedRight = null;

function place(x, y) {
  if (launch.hidden) return;
  const {clientWidth: w, clientHeight: h} = document.documentElement;
  const rect = launch.getBoundingClientRect();
  position = {x: Math.max(0, Math.min(x, w - rect.width)), y: Math.max(0, Math.min(y, h - rect.height))};
  Object.assign(launch.style, {left: `${position.x}px`, top: `${position.y}px`, right: 'auto', bottom: 'auto'});
}

function keepInView() {
  if (position) place(position.x, position.y);
}

function maxPanelHeight() {
  const vh = document.documentElement.clientHeight;
  if (window.innerWidth <= 600) {
    const available = pinnedBottom === null ? vh : vh - pinnedBottom;
    return Math.max(360, Math.min(vh, available));
  }
  const available = pinnedBottom === null ? vh - 24 : vh - pinnedBottom - 12;
  return Math.max(360, Math.min(vh - 24, available));
}

function applyPanelHeight(height) {
  const max = maxPanelHeight();
  const min = Math.min(MIN_PANEL_HEIGHT, max);
  const next = Math.max(min, Math.min(height, max));
  customHeight = next;
  panel.style.setProperty('--panel-h', `${next}px`);
  return next;
}

function endResize(e) {
  if (!resize || e.pointerId !== resize.id) return;
  resize = null;
  panel.classList.remove('is-resizing');
  if (frameHead.hasPointerCapture?.(e.pointerId)) frameHead.releasePointerCapture(e.pointerId);
}

frameHead.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault();
  const rect = panel.getBoundingClientRect();
  pinnedBottom = Math.max(0, document.documentElement.clientHeight - rect.bottom);
  pinnedRight = Math.max(0, document.documentElement.clientWidth - rect.right);
  panel.style.right = `${pinnedRight}px`;
  panel.style.bottom = `${pinnedBottom}px`;
  resize = {id: e.pointerId, y: e.clientY, height: rect.height};
  frameHead.setPointerCapture?.(e.pointerId);
  panel.classList.add('is-resizing');
});

frameHead.addEventListener('pointermove', e => {
  if (!resize || e.pointerId !== resize.id) return;
  applyPanelHeight(resize.height - (e.clientY - resize.y));
});

frameHead.addEventListener('pointerup', endResize);
frameHead.addEventListener('pointercancel', endResize);
frameHead.addEventListener('lostpointercapture', e => {
  if (resize && resize.id === e.pointerId) {
    resize = null;
    panel.classList.remove('is-resizing');
  }
});

frameHead.addEventListener('keydown', e => {
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
  e.preventDefault();
  const height = panel.getBoundingClientRect().height;
  applyPanelHeight(height + (e.key === 'ArrowUp' ? 40 : -40));
});

window.addEventListener('resize', () => {
  keepInView();
  if (panel.open && pinnedBottom !== null) {
    pinnedBottom = null;
    pinnedRight = null;
    panel.style.right = '';
    panel.style.bottom = '';
  }
  if (customHeight !== null) applyPanelHeight(customHeight);
});

launch.ondragstart = e => e.preventDefault();
launch.onpointerdown = e => {
  if (e.button !== 0 || !e.isPrimary) return;
  e.preventDefault();
  launch.focus({preventScroll: true});
  const rect = launch.getBoundingClientRect();
  drag = {id: e.pointerId, x: e.clientX, y: e.clientY, left: rect.left, top: rect.top};
  suppressClick = false;
};

window.addEventListener('pointermove', e => {
  if (drag?.id !== e.pointerId) return;
  if (!(e.buttons & 1)) {
    drag = null;
    return;
  }
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  if (!suppressClick && Math.hypot(dx, dy) < 5) return;
  suppressClick = true;
  place(drag.left + dx, drag.top + dy);
}, true);

for (const type of ['pointerup', 'pointercancel']) {
  window.addEventListener(type, e => {
    if (drag?.id === e.pointerId) drag = null;
  }, true);
}

window.addEventListener('blur', () => {
  drag = null;
});

function sync() {
  launch.hidden = panel.open || !!document.querySelector('dialog[open]');
  launch.setAttribute('aria-expanded', String(panel.open));
  keepInView();
}

const observer = new MutationObserver(sync);
for (const d of document.querySelectorAll('dialog')) observer.observe(d, {attributes: true, attributeFilter: ['open']});

function show() {
  const anchor = launch.getBoundingClientRect();
  panel.style.setProperty('--anchor-right', `${document.documentElement.clientWidth - anchor.right}px`);
  panel.style.setProperty('--anchor-bottom', `${document.documentElement.clientHeight - anchor.bottom}px`);
  pinnedBottom = null;
  pinnedRight = null;
  panel.style.right = '';
  panel.style.bottom = '';
  if (customHeight !== null) applyPanelHeight(customHeight);
  panel.showModal();
  sync();
  input.focus({preventScroll: true});
}

launch.onclick = e => {
  if (!suppressClick || e.detail === 0) show();
  suppressClick = false;
};

$('.close').onclick = () => panel.close();
panel.addEventListener('click', e => {
  if (e.target === panel || e.target === bathEl) panel.close();
});
panel.onclose = () => {
  stop();
  sync();
  if (!launch.hidden) launch.focus({preventScroll: true});
};

input.oninput = setSend;

async function ask(q) {
  if (!q || pending) return;
  input.value = '';
  $('.prompts').hidden = true;
  bubble(q, true);
  const response = bubble('正在查询…');
  pending = new AbortController();
  setSend();
  scroll();
  let text = '';
  let done = false;
  try {
    const r = await fetch(`${apiBase}/api/chat`, {
      method: 'POST',
      signal: pending.signal,
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({question: q, history: history.slice(-8)}),
    });
    if (!r.ok) {
      const info = await r.json().catch(() => null);
      throw Error(info?.error || (r.status === 429 ? '提问有点频繁，请稍后再试。' : '本地服务暂时不可用，请稍后再试。'));
    }
    const stream = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    for (;;) {
      const part = await stream.read();
      if (part.done) break;
      buffer += part.value;
      let i;
      while ((i = buffer.indexOf('\n')) >= 0) {
        const e = JSON.parse(buffer.slice(0, i));
        buffer = buffer.slice(i + 1);
        if (e.error) throw Error(e.error);
        if (e.status && !text) response.textContent = e.status;
        if (e.text) {
          text += e.text;
          response.textContent = text;
        }
        if (e.done) {
          done = true;
          const bar = document.createElement('div');
          bar.className = 'actions';
          for (const s of e.sources || []) {
            if (/^https?:\/\//i.test(s.url)) bar.append(action(s.title, 'external-link', s.url));
          }
          if (SHIPS.some(s => s.id === e.ship)) {
            bar.append(action('三维船模', 'box', null, () => exhibit(e.ship, false)), action('动态海报', 'play', null, () => exhibit(e.ship, true)));
          }
          if (bar.childElementCount) response.append(bar);
        }
        scroll();
      }
    }
    if (!done) throw Error('连接中断，回复未完成。');
    history.push({role: 'user', content: q}, {role: 'assistant', content: text});
    if (history.length > 8) history.splice(0, history.length - 8);
  } catch (e) {
    response.textContent = (text ? text + '\n' : '') + (pending.signal.aborted ? '回复已停止。' : e.message);
  } finally {
    pending = null;
    setSend();
    scroll();
  }
}

$('form').onsubmit = e => {
  e.preventDefault();
  if (pending) {
    stop();
    return;
  }
  ask(input.value.trim());
};

bubble(guide.welcome);
for (const q of guide.prompts) {
  const b = action(q, 'arrow-up-right', null, () => ask(q));
  $('.prompts').append(b);
}
sync();
