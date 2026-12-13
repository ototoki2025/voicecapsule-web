/* ===== ボイスカプセル 共通の仕組み（デモ版） =====
   記憶した音声・動画は、この端末のブラウザの中（IndexedDB）に保存します。
   ページを移動しても、ブラウザを閉じても残ります。
   ※デモ版なので、サーバーには送りません。別の端末からは再生できません。 */

const VC = (() => {
  // 公式LINEのURLが決まったら、ここに入れてください（空のままだと「準備中」と表示）
  const LINE_URL = '';

  const DB_NAME = 'voicecapsule';
  const STORE = 'memory';
  const KEY = 'current';

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function tx(mode, fn) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const store = t.objectStore(STORE);
      const req = fn(store);
      t.oncomplete = () => resolve(req && req.result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  }

  // { blob, type, name, savedAt }
  const save = (record) => tx('readwrite', (s) => s.put(record, KEY));
  const load = () => tx('readonly', (s) => s.get(KEY)).catch(() => null);
  const clear = () => tx('readwrite', (s) => s.delete(KEY));

  function toast(msg, ms = 2200) {
    let el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      (document.querySelector('.screen') || document.body).appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), ms);
  }

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  // 確認カード（alertの代わり）
  function confirmCard(message, okLabel, cancelLabel = 'やめる') {
    return new Promise((resolve) => {
      const ov = document.createElement('div');
      ov.className = 'overlay show';
      ov.innerHTML = `<div class="card"><p></p>
        <button class="pill ghost" data-v="0"></button><button class="pill" data-v="1"></button></div>`;
      ov.querySelector('p').textContent = message;
      ov.querySelector('[data-v="0"]').textContent = cancelLabel;
      ov.querySelector('[data-v="1"]').textContent = okLabel;
      ov.addEventListener('click', (e) => {
        const v = e.target.dataset && e.target.dataset.v;
        if (v === undefined) return;
        ov.remove();
        resolve(v === '1');
      });
      (document.querySelector('.screen') || document.body).appendChild(ov);
    });
  }

  // デモのリセット：右上の OtoToki ロゴを長押し（約1.5秒）／URLに ?reset を付けて開く
  async function resetFlow() {
    const ok = await confirmCard('デモ用に記憶した思い出を消去して、最初からやり直しますか？', '消去する');
    if (!ok) return;
    await clear();
    location.href = 'index.html';
  }

  function setupReset() {
    if (new URLSearchParams(location.search).has('reset')) {
      clear().then(() => location.replace('index.html'));
      return;
    }
    const logo = document.getElementById('logo');
    if (!logo) return;
    let timer = null;
    const start = (e) => {
      e.preventDefault();
      timer = setTimeout(() => { timer = null; resetFlow(); }, 1500);
    };
    const cancel = () => { if (timer) clearTimeout(timer); timer = null; };
    logo.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => logo.addEventListener(ev, cancel));
    logo.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function setupLine() {
    document.querySelectorAll('[data-line]').forEach((a) => {
      if (LINE_URL) {
        a.href = LINE_URL;
        a.target = '_blank';
        a.rel = 'noopener';
      } else {
        a.addEventListener('click', (e) => { e.preventDefault(); toast('公式LINEは準備中です'); });
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupReset();
    setupLine();
  });

  return { save, load, clear, toast, fmt, confirmCard };
})();
