/* 附件內容：存在這個瀏覽器的 IndexedDB，案件資料只記檔名與代號（fid）。沒有伺服器，所以別人的瀏覽器拿不到。 */
(function (root) {
  'use strict';
  const DB = 'esign-files' + (new URLSearchParams(location.search).has('uitest') ? '-test' : ''), STORE = 'blobs';
  let opening;
  const open = () => opening ||= new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => { const d = r.result, off = () => { opening = null; }; d.onclose = off; d.onversionchange = () => { d.close(); off(); }; ok(d); }; r.onerror = () => { opening = null; no(r.error); }; });
  /* 閒置太久時瀏覽器可能關閉連線，這時重新連線再做一次，不必重新整理 */
  const run = async (mode, fn) => { try { return await once(mode, fn); } catch (e) { if (e?.name !== 'InvalidStateError') throw e; opening = null; return once(mode, fn); } };
  const once = async (mode, fn) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(STORE, mode), r = fn(t.objectStore(STORE)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
  const put = (id, blob) => run('readwrite', s => s.put(blob, id)), get = id => run('readonly', s => s.get(id)), clear = () => run('readwrite', s => s.clear());
  /* 清掉沒有公文或草稿在用的檔案；一天內的先保留，避免影響另一個分頁正在填的內容 */
  async function sweep(used) { const keys = await run('readonly', s => s.getAllKeys()), old = keys.filter(k => !used.has(k) && Number(String(k).split('-')[1]) < Date.now() - 864e5); if (old.length) await run('readwrite', s => { old.forEach(k => s.delete(k)); }); }
  const newId = () => `f-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  const safe = s => String(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+/, '_').replace(/[. ]+$/, '').slice(0, 150) || '未命名';
  /* 同名檔案加上編號，不互相覆蓋（Windows 不分大小寫） */
  function unique() { const used = new Set(); return (dir, name) => { const n = safe(name), i = n.lastIndexOf('.'), a = i > 0 ? n.slice(0, i) : n, b = i > 0 ? n.slice(i) : ''; let p = dir + n, k = 2; while (used.has(p.toLowerCase())) p = `${dir}${a} (${k++})${b}`; used.add(p.toLowerCase()); return p; }; }

  const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc32 = u => { let c = 0xffffffff; for (const b of u) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  /* 最小的 ZIP：不壓縮，檔名用 UTF-8。entries：[{ path, data: Blob 或文字 }] */
  async function zip(entries, now = new Date()) {
    const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, date = Math.max(0, now.getFullYear() - 1980) << 9 | now.getMonth() + 1 << 5 | now.getDate(), parts = [], dir = []; let at = 0;
    for (const e of entries) {
      const name = new TextEncoder().encode(e.path), body = new Uint8Array(await new Blob([e.data]).arrayBuffer()), crc = crc32(body);
      const head = (sig, size) => { const v = new DataView(new ArrayBuffer(size)), c = size === 46 ? 2 : 0; v.setUint32(0, sig, true); if (c) v.setUint16(4, 20, true); v.setUint16(4 + c, 20, true); v.setUint16(6 + c, 0x800, true); v.setUint16(10 + c, time, true); v.setUint16(12 + c, date, true); v.setUint32(14 + c, crc, true); v.setUint32(18 + c, body.length, true); v.setUint32(22 + c, body.length, true); v.setUint16(26 + c, name.length, true); return v; };
      const central = head(0x02014b50, 46); central.setUint32(42, at, true); dir.push(central, name);
      parts.push(head(0x04034b50, 30), name, body); at += 30 + name.length + body.length;
    }
    const size = dir.reduce((n, x) => n + x.byteLength, 0); if (at + size > 0xfffffffe || entries.length > 65534) throw new Error('附件太大，無法打包成一個 ZIP，請逐一下載');
    const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
    return new Blob([...parts, ...dir, end], { type: 'application/zip' });
  }
  const sha256 = async blob => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('');
  function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = safe(name); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
  root.Files = { put, get, clear, sweep, newId, safe, unique, crc32, zip, sha256, save };
})(window);
