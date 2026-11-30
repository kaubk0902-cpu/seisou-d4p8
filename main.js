/* 清掃管理PRO - 画面切り替えと操作 */
(function () {
  var app = document.querySelector('#app'), page = 0;
  var s = function () { return CP.s; };
  var yen = CP.yen, num = CP.num, esc = CP.esc, b = CP.btn;

  function render(top) {
    var S = s(), y = window.scrollY;
    document.documentElement.style.setProperty('--fs', S.size + 'px');
    var title = '', body;
    if (!page) body = CP.renderTop();
    else if (page === 99) { title = '設定・変更'; body = CP.pages[99](); }
    else if (CP.pages[page]) { title = (S.menu.find(function (x) { return x.id === page; }) || {}).name || ''; body = CP.pages[page](); }
    else { var m = S.menu.find(function (x) { return x.id === page; }); title = m ? m.name : 'メモ'; body = CP.pageMemo(page); }
    app.innerHTML = (page ? b('← 目次に戻る', 'page|0', true) + '<h2>' + esc(title) + '</h2>' : '') + body + (page ? b('目次に戻る', 'page|0', true) : '') +
      '<p class="note"><small>Ver.' + CP.VERSION + '｜金額は原則税別｜料金案は正式決定ではありません</small></p>';
    window.scrollTo(0, top ? 0 : y);
    if (CP.pendingJump) { var el = document.getElementById(CP.pendingJump); CP.pendingJump = null; if (el) el.scrollIntoView({ block: 'start' }); }
  }
  CP.render = render;

  // 復元前に必ず直前の状態を保管
  function applyRestore(data) {
    if (!confirm('現在のデータをバックアップ内容で置き換えますか？\n（現在の状態は「直前の状態に戻す」に保管されます）')) return;
    CP.snapshot('復元前'); CP.s = CP.merge(data); CP.loadWarning = '';
  }

  // チェックリストを並べ替え・削除したとき、チェック状態を追従させる
  function remapChecks(id, mapper) {
    var old = {}, S = s();
    Object.keys(S.checks).forEach(function (k) { var m = k.match(/^([a-z]+)(\d+)$/); if (m && m[1] === id) { old[+m[2]] = S.checks[k]; delete S.checks[k]; } });
    Object.keys(old).forEach(function (i) { var n = mapper(+i); if (n !== null && old[i]) S.checks[id + n] = true; });
  }
  function editableList() {
    var id = CP.ui.list;
    if (!Array.isArray(s().lists[id])) s().lists[id] = CP.LISTS[id].items.slice();
    return s().lists[id];
  }

  var actions = {
    page: function (k) { page = +k; render(true); return 'nosave'; },
    jump: function (k) { var el = document.getElementById(k); if (el) el.scrollIntoView({ behavior: 'auto', block: 'start' }); return 'nosave'; },
    inc: function (k, v, min, max) { CP.set(k, Math.max(+min, Math.min(+max, CP.get(k) + +v))); },
    reset: function (k) {
      if (k === 'rates' && !confirm('単価をすべて初期値に戻しますか？')) return 'nosave';
      if (k === 'rates') CP.snapshot('単価リセット前');
      k.split(',').forEach(function (x) { s()[x] = CP.clone(CP.defaults()[x]); });
    },
    zero: function () { if (!confirm((s().month + 1) + '月の実績を0に戻しますか？')) return 'nosave'; CP.snapshot('月実績リセット前'); s().actual[s().month] = 0; },
    reflect: function () { s().order = CP.quote(); },
    checkreset: function (k) {
      if (!confirm('このチェックリストのチェックを全て外しますか？')) return 'nosave';
      Object.keys(s().checks).forEach(function (x) { var m = x.match(/^([a-z]+)(\d+)$/); if (m && m[1] === k) delete s().checks[x]; }); // 完全一致のみ（bid/bidjobの混同を防止）
    },
    move: function (k, v) { var i = +k, j = i + +v, m = s().menu; if (j >= 0 && j < m.length) { var t = m[i]; m[i] = m[j]; m[j] = t; } },
    toggle: function (k) { var m = s().menu[+k]; m.visible = !m.visible; },
    rename: function (k) { var m = s().menu[+k], n = prompt('新しいメニュー名', m.name); if (n && n.trim()) m.name = n.trim(); },
    delete: function (k) { if (!confirm('追加メニューを削除しますか？（メモも削除されます）')) return 'nosave'; CP.snapshot('メニュー削除前'); delete s().extra[s().menu[+k].id]; s().menu.splice(+k, 1); },
    add: function () { var n = document.querySelector('#newname').value.trim(); if (n) s().menu.push({ id: Date.now(), name: n, visible: true }); },
    // 空室清掃 料金計算（項目を押して合計）
    vpick: function (k) {
      var l = s().vcart, i = -1; l.forEach(function (c, n) { if (c.id === +k) i = n; });
      if (i >= 0) l.splice(i, 1); else l.push({ id: +k, qty: 1, pi: 0, o: null });
    },
    vsel: function (k, i) { var c = CP.vcartEntry(+k); c.pi = +i; c.o = null; },
    vuclear: function (k) { CP.vcartEntry(+k).o = null; },
    vcartclear: function () {
      if (!s().vcart.length && !s().vextra) return 'nosave';
      if (!confirm('選んだ項目をすべて解除しますか？')) return 'nosave';
      s().vcart = []; s().vextra = 0;
    },
    vtoprofit: function () {
      var t = CP.vquote().total; if (t <= 0) { alert('合計が0円です。項目を選んでください。'); return 'nosave'; }
      s().vacant = Math.round(t); CP.pendingJump = 'vcalc';
    },
    // 料金表（空室清掃・新築）
    vedit: function (k) { CP.ui.vedit = CP.ui.vedit === +k ? null : +k; },
    vadd: function (g) {
      var el = document.querySelector('#newv-' + g), n = el.value.trim(); if (!n) return 'nosave';
      var id = CP.nextVid(s().vrates);
      s().vrates.push({ id: id, g: g, name: n, unit: '', prices: [0], labels: [''], from: false, ask: false, plus: false, note: '', out: 0, draft: false });
      CP.ui.vedit = id;
    },
    vdel: function (k) { if (!confirm('この項目を削除しますか？')) return 'nosave'; CP.snapshot('料金表の項目削除前'); s().vrates = s().vrates.filter(function (r) { return r.id !== +k; }); s().vcart = s().vcart.filter(function (c) { return c.id !== +k; }); if (CP.ui.vedit === +k) CP.ui.vedit = null; },
    vmove: function (k, v) { // 同じ料金表の中で並べ替え
      var l = s().vrates, r = CP.vrow(+k), i = l.indexOf(r), d = +v, j = i + d;
      while (j >= 0 && j < l.length && l[j].g !== r.g) j += d;
      if (j >= 0 && j < l.length) { l[i] = l[j]; l[j] = r; }
    },
    vrename: function (k) { var r = CP.vrow(+k), n = prompt('項目名', r.name); if (n && n.trim()) r.name = n.trim(); },
    vunit: function (k) { var r = CP.vrow(+k), n = prompt('単位（例：1m、1個、1㎡。空欄で削除）', r.unit); if (n !== null) r.unit = n.trim(); },
    vnote: function (k) { var r = CP.vrow(+k), n = prompt('備考（例：シロッコファンまで。空欄で削除）', r.note); if (n !== null) r.note = n.trim(); },
    vflag: function (k, f) { var r = CP.vrow(+k); r[f] = !r[f]; },
    vpadd: function (k) { var r = CP.vrow(+k); if (r.prices.length < 5) { r.prices.push(0); r.labels.push(''); } },
    vlabel: function (k, i) { var r = CP.vrow(+k), n = prompt('この価格の名前（例：ノーマル。空欄で削除）', r.labels[+i] || ''); if (n !== null) r.labels[+i] = n.trim(); },
    vpdel: function (k, i) { var r = CP.vrow(+k); r.prices.splice(+i, 1); r.labels.splice(+i, 1); },
    vapply: function (k) {
      var r = CP.vrow(+k); if (!r.prices[0]) { alert('単価が未設定です。'); return 'nosave'; }
      if (r.g === 'new') { s().build = r.prices[0]; if (r.out) s().bcost = r.out; CP.pendingJump = 'bcalc'; }
      else { s().vacant = r.prices[0]; if (r.out) s().vcost = r.out; CP.pendingJump = 'vcalc'; }
    },
    vreset: function (g) {
      if (!confirm('この料金表を初期値に戻しますか？\n（現在の状態は「直前の状態に戻す」に保管されます）')) return 'nosave';
      CP.snapshot('料金表リセット前');
      var keep = s().vrates.filter(function (r) { return r.g !== g; });
      var defs = CP.clone(CP.VRATES_DEFAULT).filter(function (r) { return r.g === g; });
      var all = keep.concat(defs), seen = {}; all.forEach(function (r) { while (seen[r.id]) r.id = CP.nextVid(all); seen[r.id] = 1; });
      s().vrates = all; CP.ui.vedit = null;
      s().vcart = s().vcart.filter(function (c) { return !!CP.vrow(c.id); });
    },
    // チェックリスト編集
    lmove: function (k, v) { var l = editableList(), i = +k, j = i + +v; if (j < 0 || j >= l.length) return; var t = l[i]; l[i] = l[j]; l[j] = t; remapChecks(CP.ui.list, function (x) { return x === i ? j : x === j ? i : x; }); },
    ldel: function (k) { if (!confirm('この項目を削除しますか？')) return 'nosave'; var l = editableList(), i = +k; CP.snapshot('チェック項目削除前'); l.splice(i, 1); remapChecks(CP.ui.list, function (x) { return x === i ? null : x > i ? x - 1 : x; }); },
    ledit: function (k) { var l = editableList(), n = prompt('項目名', l[+k]); if (n && n.trim()) l[+k] = n.trim(); },
    ladd: function () { var el = document.querySelector('#newitem'), n = el.value.trim(); if (n) editableList().push(n); },
    lreset: function () { if (!confirm('このリストを初期項目に戻しますか？')) return 'nosave'; CP.snapshot('チェックリスト初期化前'); delete s().lists[CP.ui.list]; remapChecks(CP.ui.list, function () { return null; }); },
    undo: function (k) {
      var u = CP.undoList()[+k]; if (!u || CP.validate(u.data)) return 'nosave';
      if (!confirm('この状態に戻しますか？')) return 'nosave';
      CP.snapshot('戻す前'); CP.s = CP.merge(u.data);
    },
    export: async function () {
      s().lastBackup = Date.now();
      var d = new Date(), pad = function (n) { return ('0' + n).slice(-2); };
      var name = 'seisouprod-backup-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '.json';
      var text = JSON.stringify(CP.backupPayload(), null, 2);
      try {
        var file = new File([text], name, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
      } catch (e) { if (e && e.name === 'AbortError') { s().lastBackup = 0; return 'nosave'; } }
      var url = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    },
    copyBackup: async function () {
      s().lastBackup = Date.now();
      var text = JSON.stringify(CP.backupPayload());
      try { await navigator.clipboard.writeText(text); alert('バックアップをコピーしました。メモアプリなどに貼り付けて保管してください。'); }
      catch (e) { prompt('全選択してコピーしてください', text); }
    },
    restoreText: function () {
      var r = CP.parseBackup(document.querySelector('#restoretext').value);
      if (r.error) { alert(r.error); return 'nosave'; }
      applyRestore(r.data);
    },
    copy: async function (k) {
      var S = s(), t = {
        annual: S.actual.map(function (x, i) { return (i + 1) + '月 ' + x + '万円'; }).join('\n'),
        quote: '共用部見積もり\n面積 ' + S.area + '㎡\n税別 ' + yen(CP.quote()) + '\n税込 ' + yen(CP.quote() * 1.1),
        profit: ptext(S.order, CP.payout()), rates: CP.RATE_NAMES.map(function (n, i) { return n + ' ' + yen(S.rates[i]); }).join('\n'),
        vacant: ptext(S.vacant, S.vcost), vquote: CP.vquoteText(), ac: ptext(S.units * S.ac, S.units * S.acost), build: ptext(S.barea * S.build, S.barea * S.bcost)
      };
      try { await navigator.clipboard.writeText(t[k]); alert('コピーしました'); } catch (e) { prompt('コピーしてください', t[k]); }
      return 'nosave';
    }
  };
  function ptext(a, c) { return '受注 ' + yen(a) + '\n外注 ' + yen(c) + '\n粗利益 ' + yen(a - c) + '\n粗利益率 ' + (a ? num(CP.margin(a, c)) : 0) + '%'; }

  app.addEventListener('click', async function (e) {
    var el = e.target.closest('[data-a]'); if (!el) return;
    var p = el.dataset.a.split('|'), fn = actions[p[0]]; if (!fn) return;
    var r = await fn.apply(null, p.slice(1));
    if (r === 'nosave') return;
    CP.save(); render();
  });

  app.addEventListener('change', async function (e) {
    var t = e.target;
    if (t.dataset.ui) { CP.ui[t.dataset.ui] = t.value; render(); return; }
    if (t.dataset.k) { s()[t.dataset.k] = +t.value; if (t.dataset.k === 'kind' && !s().kind) s().kind = 2; }
    else if (t.dataset.check) s().checks[t.dataset.check] = t.checked;
    else if (t.id === 'restore' && t.files[0]) {
      var r = CP.parseBackup(await t.files[0].text());
      if (r.error) alert(r.error); else applyRestore(r.data);
      t.value = '';
    }
    CP.save(); render();
  });

  app.addEventListener('input', function (e) { if (e.target.dataset.note) { s().extra[e.target.dataset.note] = e.target.value; CP.save(); } });

  render(true);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(function () {});
})();
