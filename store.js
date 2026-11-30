/* 清掃管理PRO - データ保存・バックアップ・復元 */
(function () {
  var K = CP.KEYS;
  var warned = false;
  var isNum = function (x) { return typeof x === 'number' && isFinite(x); };
  var isObj = function (x) { return x && typeof x === 'object' && !Array.isArray(x); };

  CP.clone = function (x) { return JSON.parse(JSON.stringify(x)); };

  // 不正なデータなら理由を返す。問題なければ null
  CP.validate = function (d) {
    if (!isObj(d)) return '形式';
    var D = CP.defaults();
    if (!Array.isArray(d.rates) || d.rates.length !== 7 || !d.rates.every(function (x) { return isNum(x) && x >= 0; })) return '単価';
    if (!Array.isArray(d.actual) || d.actual.length !== 12 || !d.actual.every(isNum)) return '月次実績';
    if (d.plan !== undefined && (!Array.isArray(d.plan) || d.plan.length !== 12 || !d.plan.every(isNum))) return '月次計画';
    if (!Array.isArray(d.menu) || !d.menu.every(function (m) { return m && typeof m.name === 'string' && isNum(m.id); })) return 'メニュー';
    for (var k in D) if (typeof D[k] === 'number' && d[k] !== undefined && !isNum(d[k])) return k;
    if (d.checks !== undefined && !isObj(d.checks)) return 'チェック';
    if (d.extra !== undefined && !isObj(d.extra)) return 'メモ';
    if (d.vrates !== undefined && (!Array.isArray(d.vrates) || !d.vrates.every(function (r) {
      if (!r || typeof r.name !== 'string' || (r.out !== undefined && !(isNum(r.out) && r.out >= 0))) return false;
      if (r.labels !== undefined && !(Array.isArray(r.labels) && r.labels.every(function (x) { return typeof x === 'string'; }))) return false;
      if (Array.isArray(r.prices)) return r.prices.length <= 6 && r.prices.every(function (p) { return isNum(p) && p >= 0; });
      return isNum(r.order) && r.order >= 0; // Ver.1.3 の旧形式
    }))) return '空室料金表';
    if (d.vcart !== undefined && (!Array.isArray(d.vcart) || !d.vcart.every(function (c) {
      return c && isNum(c.id) && isNum(c.qty) && c.qty >= 1 && isNum(c.pi) && c.pi >= 0 && (c.o === null || c.o === undefined || (isNum(c.o) && c.o >= 0));
    }))) return '料金計算の選択';
    if (d.lists !== undefined) {
      if (!isObj(d.lists)) return 'チェックリスト';
      for (var id in d.lists) if (!Array.isArray(d.lists[id]) || !d.lists[id].every(function (t) { return typeof t === 'string'; })) return 'チェックリスト';
    }
    return null;
  };

  CP.nextVid = function (list) { return list.reduce(function (m, r) { return Math.max(m, r.id || 0); }, 0) + 1; };
  // 料金表の行を新形式にそろえる（旧形式 order→prices、id・グループ補完）
  CP.normVrates = function (list) {
    var used = {}, maxId = list.reduce(function (m, r) { return isNum(r.id) ? Math.max(m, r.id) : m; }, 0);
    return list.map(function (r) {
      var id = isNum(r.id) && !used[r.id] ? r.id : ++maxId; used[id] = 1;
      var prices = Array.isArray(r.prices) ? r.prices.slice(0, 6) : [isNum(r.order) ? r.order : 0];
      var labels = prices.map(function (_, i) { return Array.isArray(r.labels) && typeof r.labels[i] === 'string' ? r.labels[i] : ''; });
      return { id: id, g: typeof r.g === 'string' ? r.g : 'base', name: r.name, unit: typeof r.unit === 'string' ? r.unit : '',
        prices: prices, labels: labels,
        from: !!r.from, ask: !!r.ask, plus: !!r.plus, note: typeof r.note === 'string' ? r.note : '', out: isNum(r.out) ? r.out : 0, draft: !!r.draft };
    });
  };

  // 初期値に重ねる（Ver.1.1のデータもそのまま引き継ぐ）
  CP.merge = function (d) {
    var s = Object.assign(CP.defaults(), CP.clone(d));
    var oldFormat = Array.isArray(d.vrates) && d.vrates.length > 0 && d.vrates.every(function (r) { return !Array.isArray(r.prices); });
    if (oldFormat) {
      var sig = function (l) { return JSON.stringify(l.map(function (r) { return [r.name, r.order, r.out, !!r.draft]; })); };
      if (sig(d.vrates) === sig(CP.OLD_VRATES)) s.vrates = CP.clone(CP.VRATES_DEFAULT); // 未編集なら新しい初期料金へ
      else { // 編集済みなら内容を残し、新グループだけ補う
        s.vrates = CP.normVrates(d.vrates);
        ['option', 'new'].forEach(function (g) {
          CP.VRATES_DEFAULT.filter(function (r) { return r.g === g; }).forEach(function (r) { var c = CP.clone(r); c.id = CP.nextVid(s.vrates); s.vrates.push(c); });
        });
      }
    } else s.vrates = CP.normVrates(s.vrates);
    s.menu.forEach(function (m) {
      m.visible = m.visible !== false;
      var i = CP.OLD_MENU_NAMES.indexOf(m.name);
      if (i >= 0 && m.id === i + 1) m.name = CP.MENU_NAMES[i];
    });
    return s;
  };

  CP.load = function () {
    var raw = null;
    try { raw = localStorage.getItem(K.state); } catch (e) { CP.storageOk = false; }
    if (!raw) return CP.defaults();
    try {
      var d = JSON.parse(raw), err = CP.validate(d);
      if (err) throw new Error(err);
      return CP.merge(d);
    } catch (e) {
      try { localStorage.setItem(K.corrupt, raw); } catch (_) {}
      CP.loadWarning = '保存データを読み込めなかったため、初期状態で起動しました。元データは端末内に退避しています。';
      return CP.defaults();
    }
  };

  CP.save = function () {
    try { localStorage.setItem(K.state, JSON.stringify(CP.s)); CP.storageOk = true; }
    catch (e) {
      CP.storageOk = false;
      if (!warned) { warned = true; alert('この環境では保存できません。Safariで公開URLを開き、ホーム画面に追加してお使いください。'); }
    }
  };

  // 破壊的操作の前に直前の状態を最大5件まで退避
  CP.snapshot = function (reason) {
    try {
      var u = CP.undoList();
      u.unshift({ t: Date.now(), reason: reason, data: CP.clone(CP.s) });
      localStorage.setItem(K.undo, JSON.stringify(u.slice(0, 5)));
    } catch (e) {}
  };
  CP.undoList = function () {
    try { var u = JSON.parse(localStorage.getItem(K.undo) || '[]'); return Array.isArray(u) ? u : []; }
    catch (e) { return []; }
  };

  CP.backupPayload = function () {
    return { app: '清掃管理PRO', version: 2, appVersion: CP.VERSION, exportedAt: new Date().toISOString(), data: CP.s };
  };

  // バックアップ文字列を解析。成功時は {data}、失敗時は {error}
  CP.parseBackup = function (text) {
    try {
      var o = JSON.parse(text);
      if (!isObj(o) || (o.version !== 1 && o.version !== 2) || !isObj(o.data)) return { error: 'バックアップ形式が正しくありません' };
      var err = CP.validate(o.data);
      if (err) return { error: 'バックアップの内容に問題があります（' + err + '）' };
      return { data: o.data };
    } catch (e) { return { error: 'バックアップ形式が正しくありません' }; }
  };

  CP.getList = function (id) {
    var custom = CP.s.lists[id];
    return Array.isArray(custom) ? custom : CP.LISTS[id].items;
  };

  CP.s = CP.load();
})();
