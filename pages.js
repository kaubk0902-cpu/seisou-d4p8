/* 清掃管理PRO - 各ページの画面
 * ページを追加する場合: CP.pages[ID] = function(){ return 'HTML' } を追加し、
 * メニューのIDと対応させます。 */
(function () {
  var s = function () { return CP.s; };
  var yen = CP.yen, num = CP.num, esc = CP.esc, sec = CP.sec, table = CP.table, step = CP.step, sel = CP.sel,
    result = CP.result, b = CP.btn, check = CP.check, profit = CP.profit;
  CP.pages = {};

  // ---- トップ（目次） ----
  CP.renderTop = function () {
    var S = s(), warn = '';
    if (CP.loadWarning) warn += '<p class="warn">' + CP.loadWarning + '</p>';
    if (!S.lastBackup) warn += '<p class="note">バックアップ未実施です。「設定・変更」から書き出しておくと安心です。</p>';
    return result('2027年 年商目標', num(S.goal) + '万円') +
      '<p>年間実績 ' + num(CP.total()) + '万円 ／ 達成率 ' + num(S.goal ? CP.total() / S.goal * 100 : 0) + '%<br>月間平均目標 ' + num(S.goal / 12) + '万円</p>' + warn +
      '<nav>' + S.menu.filter(function (x) { return x.visible; }).map(function (x) { return b(esc(x.name), 'page|' + x.id); }).join('') + b('設定・メニュー編集', 'page|99') + '</nav>';
  };

  // ---- 1 経営計画・売上目標 ----
  CP.pages[1] = function () {
    var S = s();
    var planSum = S.plan.reduce(function (a, c) { return a + c; }, 0);
    var planNote = planSum !== S.goal ? '<p class="note">計画合計 ' + num(planSum) + '万円（年間目標との差 ' + num(S.goal - planSum) + '万円）。目標を変更した場合は月別計画も調整してください。</p>' : '';
    return result('年間売上実績', num(CP.total()) + '万円') +
      sec('売上目標・実績',
        step('goal', '年間目標', 10, 100, '万円', 10) +
        '<p>月間平均目標 ' + num(S.goal / 12) + '万円　／　2026年売上見込み ' + num(CP.OUTLOOK_2026) + '万円</p>' +
        sel('month', CP.TARGETS.map(function (_, i) { return i + 1 + '月'; }), '対象月') +
        step('a:' + S.month, '月間実績', 1, 10, '万円') +
        step('p:' + S.month, '月間計画（案）', 5, 10, '万円') +
        '<p>達成率 ' + num(S.goal ? CP.total() / S.goal * 100 : 0) + '%</p>' +
        table(['月', '計画案（万）', '実績（万）'], S.plan.map(function (t, i) { return [i + 1 + '月', t, S.actual[i]]; })) + planNote +
        b('実績コピー', 'copy|annual', true) + b('選択月リセット', 'zero', true)) +
      sec('事業別年間目標（案）', table(['事業', '万円'], [['空室', 450], ['共用部', 360], ['業務用AC', 300], ['美装', 240], ['その他', 150]])) +
      sec('月間シミュレーター',
        step('own', '自社売上', 5, 10, '万円') + step('outs', '外注売上', 5, 10, '万円') +
        step('simrate', '外注粗利益率', 1, 5, '%', 0, 100) + step('simdays', '自社施工日数', 1, 5, '日', 1, 31) +
        result('月商', num(S.own + S.outs) + '万円') +
        '<p>年商換算 ' + num((S.own + S.outs) * 12) + '万円<br>外注粗利益 ' + num(S.outs * S.simrate / 100) + '万円<br>自社日商 ' + yen(S.own * 10000 / S.simdays) + '</p>') +
      sec('四半期計画案', table(['期間', '万円'], [['1〜3月', 300], ['4〜6月', 355], ['7〜9月', 385], ['10〜12月', 460]])) +
      sec('月次管理', check('month'));
  };

  // ---- 2 清掃料金表 ----
  CP.pages[2] = function () {
    return sec('共用部料金表', CP.ratesTable()) +
      sec('空室清掃', '<h4>基本料金（間取り別）</h4>' + CP.vgroupTable('base') + '<h4>オプション料金</h4>' + CP.vgroupTable('option') +
        '<p class="note">料金の変更は「空室清掃管理」で行えます。</p>' + CP.unknown()) +
      sec('業務用AC・美装（案）', table(['内容', '受注', '外注'], [['天カセ4方向', '30,000円', '21,000円'], ['新築戸建／㎡', '500円', '350円']]) + CP.unknown()) +
      sec('新築戸建・マンション', CP.vgroupTable('new') + '<p class="note">料金の変更は「新築・リフォーム美装管理」で行えます。</p>') +
      sec('特殊床（案）', table(['内容／㎡', '受注', '外注'], [['高圧洗浄', 400, 260], ['長尺床洗浄', 400, 260], ['洗浄＋ワックス', 450, 290], ['剥離＋ワックス', 900, 580]])) +
      sec('利益率基準', CP.judgment());
  };

  // ---- 3 共用部清掃管理（10項目） ----
  var KYOYO_JUMP = ['1 見積もり', '2 利益計算', '3 基本料金', '4 階段早見', '5 人工早見', '6 利益率', '7 現地調査', '8 受注ルール', '9 単価まとめ', '10 単価変更'];
  CP.pages[3] = function () {
    var S = s(), r = S.rates;
    var jump = '<div class="jump">' + KYOYO_JUMP.map(function (t, i) { return b(t, 'jump|k' + (i + 1)); }).join('') + '</div>';
    return jump +
      sec('1. 簡単見積もり',
        result('税別見積もり', yen(CP.quote())) + '<p>税込 ' + yen(CP.quote() * 1.1) + '</p>' +
        step('area', '床面積', 10, 50, '㎡') + step('r:0', '平米単価', 10, 50, '円') +
        sel('kind', ['選択なし', '狭い階段', '普通の階段', '広い階段'], '階段の種類') +
        step('stairs', '階段数', 1, 5, '階分') + step('systems', '階段系統数', 1, 2, '系統', 1) +
        sel('heavy', ['通常汚れ', '重度汚れ＋20%'], '汚れ') + step('days', '施工人工', .5, 1, '人工') +
        table(['基準', '金額'], [['面積・階段', yen(CP.base() * (S.heavy ? 1.2 : 1))], ['人工', yen(S.days * r[4])], ['最低料金', yen(r[6])]]) +
        b('外注計算に反映', 'reflect', true) + b('見積もりコピー', 'copy|quote', true) + b('見積もりリセット', 'reset|area,stairs,kind,systems,days,heavy', true), 'k1') +
      sec('2. 外注利益計算',
        step('order', '受注額', 1000, 10000, '円') + sel('mode', ['割合で計算', '人工で計算'], '計算方法') +
        (S.mode ? step('labor', '外注人工', .5, 1, '人工') : step('ratio', '外注割合', 5, 10, '%', 0, 100)) +
        profit(S.order, CP.payout()) + b('利益コピー', 'copy|profit', true) + b('リセット', 'reset|order,ratio,labor,mode', true), 'k2') +
      sec('3. 基本料金表', CP.ratesTable(), 'k3') +
      sec('4. 階段早見表', table(['階分', '狭い', '普通', '広い'], Array.from({ length: 10 }, function (_, i) { return [i + 1, yen((i + 1) * r[1]), yen((i + 1) * r[2]), yen((i + 1) * r[3])]; })), 'k4') +
      sec('5. 人工早見表', table(['人工', '受注', '外注'], [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map(function (n) { return [n, yen(n * r[4]), yen(n * r[5])]; })), 'k5') +
      sec('6. 利益率基準', CP.judgment(), 'k6') +
      sec('7. 現地調査', check('site'), 'k7') +
      sec('8. 受注ルール', '面積・階段基準、人工基準、最低料金の最大値を採用。重度汚れは面積・階段基準を20%増し。外注粗利益率' + S.targetMargin + '%目標、' + S.minMargin + '%最低目安。特殊作業は別見積もり。', 'k8') +
      sec('9. 基本単価まとめ', CP.ratesTable(), 'k9') +
      sec('10. 単価変更設定', CP.ratesEditor(), 'k10');
  };

  // ---- 料金表（空室清掃・新築）----
  // 表示用の料金文字列。例: 25,000円〜 / ASK ＋10,000円 / 7,000円 ／ 14,000円。0円は「未確定」
  CP.vpriceText = function (r) {
    var parts = [];
    if (r.ask) parts.push('ASK');
    if (r.prices.length) {
      parts.push(r.prices.map(function (p, i) {
        var lb = r.labels && r.labels[i] ? esc(r.labels[i]) + ' ' : '';
        return lb + (p ? (r.plus ? '＋' : '') + yen(p) + (r.from ? '〜' : '') : '未確定');
      }).join(' ／ '));
    } else if (!r.ask) parts.push('未確定');
    return parts.join(' ');
  };
  var vname = function (r) { return esc(r.name) + (r.unit ? '（' + esc(r.unit) + '）' : ''); };
  var vstep = function (v) { return v < 5000 ? [100, 1000] : [500, 5000]; }; // 小さい金額は細かく、大きい金額は粗く
  var vflagBtn = function (r, flag, onLabel, offLabel) { return b(r[flag] ? offLabel : onLabel, 'vflag|' + r.id + '|' + flag); };

  CP.vitem = function (r) {
    var open = CP.ui.vedit === r.id;
    var h = '<div class="vrow"><div class="vhead"><b>' + vname(r) + '</b>' + (r.draft ? ' <span class="tag">案</span>' : '') + '</div>' +
      '<div class="vprice">' + CP.vpriceText(r) + '</div>' +
      (r.note ? '<p class="note">※' + esc(r.note) + '</p>' : '') +
      (r.out ? '<p class="note">外注 ' + yen(r.out) + (r.prices[0] ? '（粗利益率 ' + num(CP.margin(r.prices[0], r.out)) + '%）' : '') + '</p>' : '') +
      '<div class="mbtns">' + b(open ? '閉じる' : '編集', 'vedit|' + r.id) + '</div>';
    if (open) {
      var e = '<div class="vedit">';
      r.prices.forEach(function (p, i) {
        var z = vstep(p);
        var title = (r.labels && r.labels[i]) ? esc(r.labels[i]) : (r.prices.length > 1 ? '価格' + (i + 1) : '価格');
        e += step('vp:' + r.id + ':' + i, title, z[0], z[1], '円');
        e += '<div class="mbtns">' + b('名前を付ける', 'vlabel|' + r.id + '|' + i) + (r.prices.length > 1 ? b('この価格を削除', 'vpdel|' + r.id + '|' + i) : '') + '</div>';
      });
      if (r.prices.length < 5) e += '<div class="mbtns">' + b('価格を追加', 'vpadd|' + r.id) + '</div>';
      var zo = vstep(r.out);
      e += step('vc:' + r.id, '外注単価（0円は未確定）', zo[0], zo[1], '円');
      e += '<div class="mbtns">' + vflagBtn(r, 'from', '「〜」を付ける', '「〜」を外す') + vflagBtn(r, 'ask', '「ASK」を付ける', '「ASK」を外す') + vflagBtn(r, 'plus', '「＋」を付ける', '「＋」を外す') + b(r.draft ? '確定にする' : '案にする', 'vflag|' + r.id + '|draft') + '</div>';
      e += '<div class="mbtns">' + b('名前', 'vrename|' + r.id) + b('単位', 'vunit|' + r.id) + b('備考', 'vnote|' + r.id) + '</div>';
      var canApply = r.g === 'base' ? (!r.plus && !r.ask && r.prices.length && r.prices[0]) : (r.g === 'new' && /㎡/.test(r.unit) && r.prices[0]);
      e += '<div class="mbtns">' + (canApply ? b('計算に反映', 'vapply|' + r.id) : '') + b('↑', 'vmove|' + r.id + '|-1') + b('↓', 'vmove|' + r.id + '|1') + b('削除', 'vdel|' + r.id) + '</div></div>';
      h += e;
    }
    return h + '</div>';
  };

  // グループごとの編集画面（行の追加・初期値に戻す付き）
  CP.vgroupEditor = function (g) {
    var rows = s().vrates.filter(function (r) { return r.g === g; });
    return rows.map(CP.vitem).join('') + (rows.length ? '' : '<p class="note">まだ項目がありません。</p>') +
      '<input id="newv-' + g + '" type="text" placeholder="追加する項目名">' + b('項目を追加', 'vadd|' + g, true) + b('この料金表を初期値に戻す', 'vreset|' + g, true);
  };

  // 清掃料金表ページ用の閲覧表示（編集は各管理ページ）
  CP.vgroupTable = function (g) {
    return table(['内容', '料金'], s().vrates.filter(function (r) { return r.g === g; }).map(function (r) {
      return [vname(r), CP.vpriceText(r) + (r.out ? '<br><small>外注 ' + yen(r.out) + '</small>' : '') + (r.note ? '<br><small>※' + esc(r.note) + '</small>' : '')];
    }));
  };

  // ---- 空室清掃 料金計算（項目ボタンを押して合計を出す）----
  CP.vquoteHtml = function () {
    var S = s(), q = CP.vquote(), sel = {};
    S.vcart.forEach(function (c) { sel[c.id] = true; });
    var mark = (q.atLeast || q.ask) ? '〜' : '';
    var flags = [];
    if (q.atLeast) flags.push('「〜」の項目を含むため、最低金額です');
    if (q.ask) flags.push('「ASK」の項目は別途見積もりです');
    if (q.unset) flags.push('金額が未確定の項目があります');
    var head = result('合計（税別）', yen(q.total) + mark, 'sticky') +
      '<p>税込 ' + yen(q.total * 1.1) + mark + (flags.length ? '<br><span class="note">' + flags.join('<br>') + '</span>' : '') + '</p>';
    var picker = [['base', '基本料金'], ['option', 'オプション']].map(function (g) {
      return '<h4>' + g[1] + '（押すと選択、もう一度押すと解除）</h4><div class="pick">' +
        S.vrates.filter(function (r) { return r.g === g[0]; }).map(function (r) {
          return b(vname(r) + '<small class="pp">' + CP.vpriceText(r) + '</small>', 'vpick|' + r.id, false, sel[r.id] ? 'on' : '');
        }).join('') + '</div>';
    }).join('');
    var lines = q.lines.map(function (l) {
      var r = l.row, c = l.c;
      var h = '<div class="vline"><h4>' + vname(r) + (c.o != null ? ' <span class="tag">単価変更</span>' : '') + '</h4>';
      if (r.prices.length > 1) {
        h += '<div class="pick">' + r.prices.map(function (p, i) {
          var lb = (r.labels && r.labels[i]) ? esc(r.labels[i]) : '価格' + (i + 1);
          return b(lb + '<small class="pp">' + (p ? yen(p) : '未確定') + '</small>', 'vsel|' + r.id + '|' + i, false, (c.o == null && c.pi === i) ? 'on' : '');
        }).join('') + '</div>';
      }
      var z = vstep(l.unit);
      h += step('vu:' + r.id, '単価（この見積もりだけ変更できます）', z[0], z[1], '円');
      if (c.o != null) h += '<div class="mbtns">' + b('料金表の価格に戻す', 'vuclear|' + r.id) + '</div>';
      h += step('vq:' + r.id, '数量' + (r.unit ? '（' + esc(r.unit) + '単位）' : ''), 1, 5, '', 1, 99);
      h += '<p>小計 <b>' + (l.unit ? yen(l.amount) + (r.from && c.o == null ? '〜' : '') : '金額未確定') + '</b>' + (r.note ? '<br><span class="note">※' + esc(r.note) + '</span>' : '') + '</p>';
      return h + '</div>';
    }).join('');
    return head + picker +
      (lines ? '<h4>選んだ項目</h4>' + lines : '<p class="note">項目を押すと、ここに内訳が出ます。</p>') +
      step('vextra', '値引き・追加調整（−は値引き）', 1000, 5000, '円', -1000000, 1000000) +
      b('利益計算に反映', 'vtoprofit', true) + b('料金計算をコピー', 'copy|vquote', true) + b('選択をすべて解除', 'vcartclear', true);
  };

  CP.vquoteText = function () {
    var q = CP.vquote(), mark = (q.atLeast || q.ask) ? '〜' : '';
    var L = q.lines.map(function (l) {
      var r = l.row;
      return r.name + (r.unit ? '（' + r.unit + '）' : '') + ' ' + (l.unit ? yen(l.unit) : '金額未確定') + (l.c.qty > 1 ? ' ×' + l.c.qty : '') + (l.unit ? ' = ' + yen(l.amount) : '');
    });
    if (s().vextra) L.push('調整 ' + yen(s().vextra));
    return '空室清掃 料金計算\n' + L.join('\n') + '\n合計（税別）' + yen(q.total) + mark + '\n税込 ' + yen(q.total * 1.1) + mark;
  };

  CP.pages[4] = function () {
    var S = s();
    return sec('空室清掃 料金計算', CP.vquoteHtml(), 'vquote') +
      sec('空室清掃 基本料金表（間取り別）', CP.vgroupEditor('base') + CP.unknown()) +
      sec('空室清掃 オプション料金', CP.vgroupEditor('option')) +
      sec('空室清掃利益計算', step('vacant', '受注額', 1000, 5000, '円') + step('vcost', '外注額（案件ごとにボタンで変更。初期値は案）', 1000, 5000, '円') + profit(S.vacant, S.vcost) + b('コピー', 'copy|vacant', true) + b('リセット', 'reset|vacant,vcost', true), 'vcalc') +
      sec('既存実績', '1K＋AC 24,000円（5〜6時間）<br>2LDK＋AC 38,000円' + CP.unknown()) +
      sec('現地確認', check('vac'));
  };

  // ---- 5 業務用エアコン ----
  CP.pages[5] = function () {
    var S = s();
    return sec('業務用エアコン計算（初期単価は案）', step('units', '台数', 1, 5, '台') + step('ac', '受注単価', 1000, 5000, '円') + step('acost', '外注単価', 1000, 5000, '円') + profit(S.units * S.ac, S.units * S.acost) + b('コピー', 'copy|ac', true) + b('リセット', 'reset|units,ac,acost', true)) +
      sec('現地確認', check('ac')) + CP.unknown();
  };

  // ---- 6 新築・リフォーム美装 ----
  CP.pages[6] = function () {
    var S = s();
    return sec('新築戸建・マンション 基本料金表', CP.vgroupEditor('new')) +
      sec('美装計算（初期単価は案）', step('barea', '面積', 1, 10, '㎡') + step('build', '受注平米単価', 10, 50, '円') + step('bcost', '外注平米単価', 10, 50, '円') + profit(S.barea * S.build, S.barea * S.bcost) + b('コピー', 'copy|build', true) + b('リセット', 'reset|barea,bcost,build', true), 'bcalc') +
      sec('現地確認', check('build')) + CP.unknown();
  };

  // ---- 7 法人営業 ----
  CP.pages[7] = function () {
    var S = s();
    return sec('月間営業目標10社', step('contacts', '営業済み', 1, 5, '社') + '<p>達成率 ' + S.contacts * 10 + '%</p>' + b('翌月リセット', 'reset|contacts', true)) +
      sec('重点営業先', '管理会社・不動産／工務店・建設会社／リフォーム会社／飲食・医療・保育') +
      sec('営業管理', check('sales'));
  };

  // ---- 8 公共入札 ----
  CP.pages[8] = function () {
    return sec('公共入札', '参加準備と案件確認のチェックリストです。') +
      sec('参加準備', check('bid')) + sec('案件確認', check('bidjob')) +
      '';
  };

  // ---- 9 経営戦略・新規事業 ----
  CP.pages[9] = function () {
    return       sec('経営戦略', '既存先維持・新規開拓・定期契約・外注体制・適正価格') +
      sec('経営基盤', check('strategy'));
  };

  // ---- 自由メモ（追加メニュー） ----
  CP.pageMemo = function (page) {
    return sec('自由メモ', '<textarea rows="12" data-note="' + page + '">' + esc(s().extra[page] || '') + '</textarea><p>入力内容は自動保存します。</p>');
  };

  // ---- 99 設定・変更 ----
  CP.pages[99] = function () {
    var S = s();
    var menu = S.menu.map(function (x, i) {
      return '<div class="mrow"><b>' + esc(x.name) + (x.visible ? '' : '（非表示）') + '</b><div class="mbtns">' +
        b('↑', 'move|' + i + '|-1') + b('↓', 'move|' + i + '|1') + b('名前', 'rename|' + i) + b(x.visible ? '隠す' : '表示', 'toggle|' + i) + (x.id > 100 ? b('削除', 'delete|' + i) : '') + '</div></div>';
    }).join('');
    var ids = Object.keys(CP.LISTS).filter(function (k) { return ['sales', 'bid', 'bidjob', 'strategy'].indexOf(k) < 0; }), cur = CP.ui.list, items = CP.getList(cur);
    var listSel = '<label class="field"><b>編集するリスト</b><select data-ui="list">' + ids.map(function (id) { return '<option value="' + id + '"' + (id === cur ? ' selected' : '') + '>' + CP.LISTS[id].title + '</option>'; }).join('') + '</select></label>';
    var listRows = items.map(function (t, i) {
      return '<div class="mrow"><b>' + esc(t) + '</b><div class="mbtns">' + b('↑', 'lmove|' + i + '|-1') + b('↓', 'lmove|' + i + '|1') + b('編集', 'ledit|' + i) + b('削除', 'ldel|' + i) + '</div></div>';
    }).join('');
    var undo = CP.undoList().map(function (u, i) {
      return '<div class="mrow"><span>' + new Date(u.t).toLocaleString('ja-JP') + '　' + esc(u.reason) + '</span><div class="mbtns">' + b('この状態に戻す', 'undo|' + i) + '</div></div>';
    }).join('') || '<p class="note">まだありません。復元・リセットなどの前に自動で保管されます。</p>';
    return sec('文字サイズ', step('size', '本文サイズ', 1, 2, 'px', 15, 25)) +
      sec('目標・利益率', step('goal', '年間売上目標', 10, 100, '万円', 10) + '<p>月間平均目標 ' + num(S.goal / 12) + '万円（年間目標÷12）。月別の計画は「経営計画・売上目標」で変更できます。</p>' +
        step('targetMargin', '目標利益率', 1, 5, '%', 0, 100) + step('minMargin', '最低利益率（これ未満は赤）', 1, 5, '%', 0, 100) +
        step('outRate', '外注目安割合（料金表の外注目安）', 1, 5, '%', 0, 100)) +
      sec('単価変更', CP.ratesEditor()) +
      sec('メニュー編集', menu + '<input id="newname" type="text" placeholder="追加するメニュー名">' + b('メニュー追加', 'add', true)) +
      sec('チェックリスト編集', listSel + listRows + '<input id="newitem" type="text" placeholder="追加する項目">' + b('項目を追加', 'ladd', true) + b('このリストを初期項目に戻す', 'lreset', true)) +
      sec('バックアップ・復元',
        '<p>最終バックアップ：' + (S.lastBackup ? new Date(S.lastBackup).toLocaleString('ja-JP') : '未実施') + '</p>' +
        b('バックアップを書き出す（ファイルに保存）', 'export', true) + b('バックアップをテキストでコピー', 'copyBackup', true) +
        '<p>復元するJSONファイルを選択</p><input type="file" id="restore" accept=".json,application/json">' +
        '<p>またはコピーしたテキストを貼り付けて復元</p><textarea id="restoretext" rows="4" placeholder="ここに貼り付け"></textarea>' + b('テキストから復元', 'restoreText', true) +
        '<p><small>データはこの端末内だけに保存されます。機種変更・Safariのデータ消去の前に必ずバックアップしてください。</small></p>') +
      sec('直前の状態に戻す', undo) +
      sec('このアプリについて',
        '<p>清掃管理PRO Ver.' + CP.VERSION + '<br>保存状態：' + (CP.storageOk === false ? '<span class="warnt">保存できません</span>' : '端末内に自動保存中') + '<br>' +
        '<small>Ver.1.1は試作版で、元Ver.2.1との完全一致は未確認です。金額は原則税別。料金案は正式決定ではありません。</small></p>');
  };
})();
