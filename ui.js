/* 清掃管理PRO - 画面部品 */
(function () {
  var s = function () { return CP.s; };
  CP.ui = { list: 'month' }; // 保存しない一時状態

  CP.yen = function (n) { return Math.round(n).toLocaleString('ja-JP') + '円'; };
  CP.num = function (n) { return Number(n).toLocaleString('ja-JP', { maximumFractionDigits: 1 }); };
  CP.esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  CP.vrow = function (id) { return s().vrates.filter(function (r) { return r.id === id; })[0]; };

  // キー: r:n=単価, a:n=月実績, p:n=月計画, それ以外は状態そのもの
  CP.get = function (k) {
    if (k.indexOf('r:') === 0) return s().rates[+k.slice(2)];
    if (k.indexOf('a:') === 0) return s().actual[+k.slice(2)];
    if (k.indexOf('p:') === 0) return s().plan[+k.slice(2)];
    if (k.indexOf('vp:') === 0) { var a = k.split(':'); return CP.vrow(+a[1]).prices[+a[2]]; } // 料金表 受注価格 vp:行ID:番号
    if (k.indexOf('vc:') === 0) return CP.vrow(+k.slice(3)).out;                                // 料金表 外注
    if (k.indexOf('vq:') === 0) return CP.vcartEntry(+k.slice(3)).qty;                        // 料金計算 数量
    if (k.indexOf('vu:') === 0) { var id = +k.slice(3); return CP.vunit(CP.vcartEntry(id), CP.vrow(id)); } // 料金計算 単価
    return s()[k];
  };
  CP.set = function (k, v) {
    if (k.indexOf('r:') === 0) s().rates[+k.slice(2)] = v;
    else if (k.indexOf('a:') === 0) s().actual[+k.slice(2)] = v;
    else if (k.indexOf('p:') === 0) s().plan[+k.slice(2)] = v;
    else if (k.indexOf('vp:') === 0) { var a = k.split(':'); CP.vrow(+a[1]).prices[+a[2]] = v; }
    else if (k.indexOf('vc:') === 0) CP.vrow(+k.slice(3)).out = v;
    else if (k.indexOf('vq:') === 0) CP.vcartEntry(+k.slice(3)).qty = v;
    else if (k.indexOf('vu:') === 0) CP.vcartEntry(+k.slice(3)).o = v;
    else s()[k] = v;
  };

  var esc = CP.esc, yen = CP.yen, num = CP.num;
  var b = CP.btn = function (t, a, primary, cls) {
    return '<button class="' + (primary ? 'primary ' : '') + (cls || '') + '" data-a="' + a + '">' + t + '</button>';
  };
  CP.sec = function (t, c, id) { return '<section' + (id ? ' id="' + id + '"' : '') + '><h3>' + t + '</h3>' + c + '</section>'; };
  CP.table = function (h, r) {
    return '<table><tr>' + h.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr>' +
      r.map(function (row) { return '<tr>' + row.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
  };

  // ＋−ボタン付きの数値入力（キーボード不要）
  CP.step = function (k, t, d, D, u, min, max) {
    if (d === undefined) d = 1; if (D === undefined) D = 10; if (u === undefined) u = ''; if (min === undefined) min = 0; if (max === undefined) max = 1e9;
    var p = function (v) { return 'inc|' + k + '|' + v + '|' + min + '|' + max; };
    var f = function (v) { return v >= 10000 && v % 10000 === 0 ? (v / 10000) + '万' : String(v); }; // ボタン表記のみ短縮（値は変わりません）
    return '<div class="field"><b>' + t + '</b><div class="step"><strong>' + num(CP.get(k)) + u + '</strong>' +
      b('−' + f(D), p(-D)) + b('−' + f(d), p(-d)) + b('＋' + f(d), p(d)) + b('＋' + f(D), p(D)) + '</div></div>';
  };

  CP.sel = function (k, labels, title) {
    return '<label class="field"><b>' + (title || '') + '</b><select data-k="' + k + '">' +
      labels.map(function (x, i) { return '<option value="' + i + '"' + (s()[k] === i ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label>';
  };

  CP.result = function (t, v, cls) { return '<div class="result ' + (cls || '') + '">' + t + '<strong>' + v + '</strong></div>'; };

  // 利益表示。色は目標利益率(緑)・最低利益率(オレンジ)・それ未満(赤)
  CP.profit = function (a, c) {
    var m = CP.margin(a, c), cls = '';
    if (a > 0) cls = (a - c) < 0 || m < s().minMargin ? 'red' : m < s().targetMargin ? 'orange' : 'green';
    return CP.result('外注費控除後粗利益', yen(a - c), cls) +
      '<p>受注 ' + yen(a) + ' ／ 外注 ' + yen(c) + '<br>粗利益率 ' + (a ? num(m) : 0) + '%　<span class="note">（目標 ' + s().targetMargin + '%／最低 ' + s().minMargin + '%）</span></p>' +
      '<small>材料費・交通費・固定費等は未控除</small>';
  };

  CP.check = function (id) {
    var items = CP.getList(id);
    return items.map(function (t, i) {
      return '<label class="check"><input type="checkbox" data-check="' + id + i + '"' + (s().checks[id + i] ? ' checked' : '') + '> ' + esc(t) + '</label>';
    }).join('') + b('チェックをリセット', 'checkreset|' + id, true);
  };

  CP.ratesTable = function () {
    var r = s().rates, k = s().outRate / 100;
    return CP.table(['作業', '受注', '外注目安'], [0, 1, 2, 3, 4, 6].map(function (i) {
      return [CP.RATE_NAMES[i], yen(r[i]), yen(i === 4 ? r[5] : r[i] * k)];
    }));
  };
  CP.ratesEditor = function () {
    return CP.RATE_NAMES.map(function (t, i) { return CP.step('r:' + i, t, i ? 500 : 10, i ? 1000 : 50, '円'); }).join('') +
      b('基本単価に戻す', 'reset|rates', true) + b('単価コピー', 'copy|rates', true);
  };

  CP.unknown = function () { return '<p class="note">その他の単価は未確定。表示中の料金案は正式決定ではありません。</p>'; };

  // 外注割合ごとの判断。目標利益率以上=標準以上、最低利益率以上=条件確認、未満=要見直し
  CP.judgment = function () {
    return CP.table(['外注割合', '粗利益率', '判断'], [60, 65, 70, 75, 80, 85].map(function (x) {
      var m = 100 - x;
      return [x + '%', m + '%', m >= s().targetMargin ? '標準以上' : m >= s().minMargin ? '条件確認' : '要見直し'];
    }));
  };
})();
