/* 清掃管理PRO - 計算式
 * Ver.1.1の計算式をそのまま維持しています（変更する場合は必ず報告・承認のうえで）。 */
(function () {
  var S = function () { return CP.s; };
  // 面積・階段基準
  CP.base = function () { var s = S(); return s.area * s.rates[0] + s.stairs * s.systems * s.rates[s.kind]; };
  // 見積もり（税別）= 面積・階段基準(重度汚れ+20%)、人工基準、最低料金 の最大値
  CP.quote = function () { var s = S(); return Math.round(Math.max(CP.base() * (s.heavy ? 1.2 : 1), s.days * s.rates[4], s.rates[6])); };
  // 外注額
  CP.payout = function () { var s = S(); return Math.round(s.mode ? s.labor * s.rates[5] : s.order * s.ratio / 100); };
  CP.total = function () { return S().actual.reduce(function (a, b) { return a + b; }, 0); };
  CP.margin = function (a, c) { return a ? (a - c) / a * 100 : 0; };

  // ---- Ver.1.5 追加：空室清掃の料金計算（既存の計算式は変更していません）----
  CP.vcartEntry = function (id) { return S().vcart.filter(function (c) { return c.id === id; })[0]; };
  // 単価 = この見積だけ変えた金額(o) があればそれ、なければ料金表の選択中の価格（0は未確定）
  CP.vunit = function (c, r) { return c.o !== null && c.o !== undefined ? c.o : (r.prices[c.pi < r.prices.length ? c.pi : 0] || 0); };
  CP.vquote = function () {
    var lines = [], total = 0, atLeast = false, ask = false, unset = false;
    S().vcart.forEach(function (c) {
      var r = CP.vrow(c.id); if (!r) return;
      var unit = CP.vunit(c, r), amount = unit * c.qty;
      total += amount;
      if (r.from && (c.o === null || c.o === undefined)) atLeast = true; // 「〜」の項目は最低金額
      if (r.ask) ask = true;
      if (!unit) unset = true;
      lines.push({ row: r, c: c, unit: unit, amount: amount });
    });
    total += S().vextra;
    return { lines: lines, total: total, atLeast: atLeast, ask: ask, unset: unset };
  };
})();
