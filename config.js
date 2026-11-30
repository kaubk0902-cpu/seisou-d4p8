/* 清掃管理PRO - 設定・初期データ
 * 料金・計算の初期値はここに集約。Ver.1.1の値をそのまま引き継いでいます。 */
window.CP = {};
CP.VERSION = '1.5.0';
CP.KEYS = { state: 'cpd-v1', undo: 'cpd-v1-undo', corrupt: 'cpd-v1-corrupt' };

CP.MENU_NAMES = ['経営計画・売上目標', '清掃料金表', '共用部清掃管理', '空室清掃管理', '業務用エアコン管理', '新築・リフォーム美装管理', '法人営業・新規顧客開拓', '公共入札', '経営戦略・新規事業'];
// Ver.1.1 の旧メニュー名(未編集の場合のみ新名称へ自動更新)
CP.OLD_MENU_NAMES = ['経営計画・売上目標', '清掃料金表', '共用部清掃', '空室清掃', '業務用エアコン', '新築・リフォーム美装', '法人営業', '公共入札', '経営戦略'];

// 月別売上計画（案）万円。合計0
CP.TARGETS = [0,0,0,0,0,0,0,0,0,0,0,0];

// [0]床洗浄/㎡ [1]狭い階段 [2]普通の階段 [3]広い階段 [4]受注人工 [5]外注人工 [6]最低料金
CP.RATE_NAMES = ['床洗浄／㎡', '狭い階段／階分', '普通の階段／階分', '広い階段／階分', '受注人工', '外注人工', '最低料金'];
CP.RATE_DEFAULTS = [0,0,0,0,0,0,0];

CP.OUTLOOK_2026 = 0; // 2026年売上見込み（万円）

// ---- 料金表（空室清掃・新築）の初期行 ----
// prices=受注単価（複数可） out=外注単価（0は未確定） from=「〜」 ask=「ASK」 plus=「＋」 unit=単位 note=備考 draft=「案」
CP.VGROUPS = [
  { g: 'base', title: '基本料金（間取り別）' },
  { g: 'option', title: 'オプション料金' },
  { g: 'new', title: '新築戸建・マンション' }
];
(function () {
  var id = 100;
  var vr = function (g, name, prices, o) {
    o = o || {};
    return { id: ++id, g: g, name: name, unit: o.unit || '', prices: prices, labels: o.labels || prices.map(function () { return ''; }), from: !!o.from, ask: !!o.ask, plus: !!o.plus, note: o.note || '', out: o.out || 0, draft: !!o.draft };
  };
  CP.VRATES_DEFAULT = [
    vr('base', '1R・1K', [0], { from: true }),
    vr('base', '1LDK', [0], { from: true }),
    vr('base', '2LDK', [0], { from: true }),
    vr('base', '3LDK', [0], { from: true }),
    vr('base', '4LDK', [0], { from: true }),
    vr('base', '戸建', [0], { ask: true, plus: true }),
    vr('base', '戸建プラス', [0], { plus: true, from: true }),
    vr('option', 'オプション', [], { ask: true }),
    vr('option', 'エアコン', [0, 0], { labels: ['ノーマル', 'お掃除機能付き'] }),
    vr('option', 'レンジフード', [0], { note: 'シロッコファンまで' }),
    vr('option', 'エプロン', [0]),
    vr('option', '鏡磨き', [0], { from: true }),
    vr('option', '酷い汚れ1箇所', [0], { from: true }),
    vr('option', '酷い汚れ', [], { note: '追加料金あり' }),
    vr('option', 'クロスクリーニング', [0], { from: true }),
    vr('option', 'コーキング', [0], { unit: '1m' }),
    vr('option', '網戸', [0, 0, 0]),
    vr('option', '剥離', [0], { unit: '1平米' }),
    vr('option', 'パッキン', [0], { unit: '1個' }),
    vr('new', '新築戸建・マンション', [0], { unit: '1㎡' }),
    vr('new', '戸建', [0], { plus: true })
  ];
})();
// Ver.1.3.0 の初期行（未編集かどうかの判定用）
CP.OLD_VRATES = [
  { name: '1K＋AC既存', order: 24000, out: 20000, draft: true },
  { name: '2LDK＋AC既存', order: 38000, out: 0, draft: false },
  { name: '1K案', order: 25000, out: 17500, draft: false }
];

CP.LISTS = {
  month: { title: '月次管理', items: ['売上実績', '翌月受注予定', '案件別利益', '外注費・経費', '既存先追加提案', '品質確認', '入金確認', '翌月目標'] },
  site: { title: '現地調査（共用部）', items: ['廊下・エントランス・踊り場面積', '階段幅・階数・系統', '床材・汚れ', '散水栓・ホース', '電源・排水', 'エレベーター', '駐車・搬入', '住民告知', '必要人工'] },
  vac: { title: '空室清掃の現地確認', items: ['間取り・面積', '水回り', 'エアコン', 'レンジフード', '床・ワックス', '窓・ベランダ', '残置物', '電気・水道', '駐車場', '引渡し日'] },
  ac: { title: '業務用エアコンの現地確認', items: ['型式・台数', '設置高さ', '電源', '汚れ', '洗浄場所・排水', '営業時間', '動作確認', '写真'] },
  build: { title: '美装の現地確認', items: ['図面・面積', '新築・改修', '窓・建具', '養生', '接着剤・粉じん', '残工事', '電気・水道', '駐車', '引渡し日'] },
  sales: { title: '営業管理', items: ['候補10社選定', '募集根拠・窓口確認', '重複確認', 'メール作成・確認', '返信・商談', '見積もり', 'フォロー'] },
  bid: { title: '公共入札の参加準備', items: ['参加資格', '個人事業主の条件', '納税証明', '実績資料', '申請書類', '電子入札環境', '申請・登録'] },
  bidjob: { title: '公共入札の案件確認', items: ['仕様書', '履行期間', '資格・人員', '再委託可否', '現地調査', '積算・利益', '提出期限'] },
  strategy: { title: '経営基盤', items: ['標準料金', '見積もり精度', '施工品質', '協力業者', '新規営業', '定期契約', '資金繰り', '採算検証'] }
};

CP.defaults = function () {
  return {
    rates: CP.RATE_DEFAULTS.slice(), actual: Array(12).fill(0), goal: 0, month: 0,
    area: 100, stairs: 0, kind: 2, systems: 1, days: 1, heavy: 0,
    order: 0, ratio: 70, labor: 1, mode: 0,
    vacant: 0, vcost: 0, ac: 0, acost: 0, units: 1,
    build: 0, bcost: 0, barea: 100, contacts: 0,
    checks: {}, menu: CP.MENU_NAMES.map(function (n, i) { return { id: i + 1, name: n, visible: true }; }).slice(0, 6), // 配布用：公共入札・法人営業・経営戦略は除外
    extra: {}, size: 18, own: 95, outs: 30, simrate: 30, simdays: 22,
    // Ver.1.2 追加項目
    plan: CP.TARGETS.slice(), lists: {}, targetMargin: 30, minMargin: 25, outRate: 70, lastBackup: 0,
    // Ver.1.3 追加項目
    vrates: JSON.parse(JSON.stringify(CP.VRATES_DEFAULT)),
    // Ver.1.5 追加項目（空室清掃の料金計算：選んだ項目と調整額）
    vcart: [], vextra: 0
  };
};
