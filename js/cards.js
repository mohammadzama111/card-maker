/*
 * cards.js — templates for the majlis poster and the nikah / aqiqa card.
 * Each template knows its paper sizes, its fields and how to turn the filled
 * values into an A4/A3/A5 sheet node. The print engine does the rest.
 */
(function (global) {
  'use strict';

  var SITE = {
    name: 'Majlis aur Nikah Cards',
    url: 'card-maker-nu.vercel.app'
  };

  var BISMILLAH = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ';

  // detail labels, per language
  var LBL = {
    ur: { date: 'تاریخ', day: 'دن', time: 'وقت', place: 'مقام', speaker: 'خطاب', host: 'خاندان', names: 'نام' },
    hi: { date: 'तारीख', day: 'दिन', time: 'समय', place: 'जगह', speaker: 'तक़रीर', host: 'परिवार', names: 'नाम' },
    en: { date: 'Date', day: 'Day', time: 'Time', place: 'Venue', speaker: 'Speaker', host: 'Family', names: 'Name' }
  };

  var TEMPLATES = [
    {
      id: 'majlis',
      kind: 'poster',
      name: 'Majlis poster',
      note: 'A4 ya A3 me, deewar par lagane ke liye',
      sizes: [
        { id: 'a4', label: 'A4', wmm: 210, hmm: 297 },
        { id: 'a3', label: 'A3', wmm: 297, hmm: 420 }
      ],
      fields: [
        { id: 'title', form: 'Bada title', ur: 'عنوان', ph: 'مجلسِ عزاء', wide: true },
        { id: 'subject', form: 'Kis baare me', ur: 'موضوع', ph: 'شہادتِ حضرت فاطمہ زہرا سلام اللہ علیہا', wide: true },
        { id: 'date', form: 'Tareekh', ur: 'تاریخ', ph: '13 جمادی الثانی 1448 ھ' },
        { id: 'day', form: 'Din', ur: 'دن', ph: 'جمعرات، 24 دسمبر 2026' },
        { id: 'time', form: 'Waqt', ur: 'وقت', ph: 'شام 7:30 بجے' },
        { id: 'place', form: 'Jagah', ur: 'مقام', ph: 'حسینی منزل، اکبر پور' },
        { id: 'speaker', form: 'Khitaab karne wale', ur: 'خطاب', ph: 'مولانا سید محمد رضی زیدی' },
        { id: 'verse', form: 'Do misre / verse', ur: 'اشعار', ph: 'ایک یا دو مصرعے', wide: true, type: 'textarea' },
        { id: 'org', form: 'Committee / organisers', ur: 'اہتمام', ph: 'کمیٹی حسینی منزل', wide: true },
        { id: 'ask', form: 'Aakhri line', ur: 'گزارش', ph: 'تمام مومنین و مومنات سے شرکت کی گزارش ہے', wide: true }
      ]
    },
    {
      id: 'nikah',
      kind: 'invite',
      name: 'Nikah card',
      note: 'A5 landscape, print shop se card',
      sizes: [{ id: 'a5l', label: 'A5 landscape', wmm: 210, hmm: 148 }],
      fields: [
        { id: 'kicker', form: 'Upar ki line', ur: 'تقریب', ph: 'نکاح کی تقریب', wide: true },
        { id: 'name1', form: 'Pehla naam', ur: 'پہلا نام', ph: 'سید محمد زماں' },
        { id: 'name2', form: 'Dusra naam', ur: 'دوسرا نام', ph: 'فاطمہ بتول' },
        { id: 'date', form: 'Tareekh', ur: 'تاریخ', ph: '24 دسمبر 2026' },
        { id: 'time', form: 'Waqt', ur: 'وقت', ph: 'رات 8 بجے' },
        { id: 'place', form: 'Jagah', ur: 'مقام', ph: 'حسینی منزل، اکبر پور' },
        { id: 'host', form: 'Khandaan / hosts', ur: 'خاندان', ph: 'خاندانِ محمد علی حسینی', wide: true },
        { id: 'ask', form: 'Aakhri line', ur: 'گزارش', ph: 'آپ کی تشریف آوری ہمارے لیے باعثِ افتخار ہوگی', wide: true }
      ]
    },
    {
      id: 'aqiqa',
      kind: 'invite',
      name: 'Aqiqa card',
      note: 'A5 landscape, bachche ke naam se',
      sizes: [{ id: 'a5l', label: 'A5 landscape', wmm: 210, hmm: 148 }],
      fields: [
        { id: 'kicker', form: 'Upar ki line', ur: 'تقریب', ph: 'عقیقہ کی تقریب', wide: true },
        { id: 'name1', form: 'Bachche ka naam', ur: 'نام', ph: 'محمد حسن' },
        { id: 'name2', form: 'Walidain (optional)', ur: 'والدین', ph: 'سید محمد زماں و فاطمہ بتول' },
        { id: 'date', form: 'Tareekh', ur: 'تاریخ', ph: '24 دسمبر 2026' },
        { id: 'time', form: 'Waqt', ur: 'وقت', ph: 'دوپہر 1 بجے' },
        { id: 'place', form: 'Jagah', ur: 'مقام', ph: 'حسینی منزل، اکبر پور' },
        { id: 'host', form: 'Khandaan / hosts', ur: 'خاندان', ph: 'خاندانِ محمد علی حسینی', wide: true },
        { id: 'ask', form: 'Aakhri line', ur: 'گزارش', ph: 'آپ کی تشریف آوری ہمارے لیے باعثِ افتخار ہوگی', wide: true }
      ]
    }
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function v(values, id) { return String(values[id] || '').trim(); }

  function posterSheet(tpl, state) {
    var lang = state.lang;
    var L = LBL[lang] || LBL.ur;
    var vals = state.values;
    var rows = [
      ['date', L.date], ['day', L.day], ['time', L.time],
      ['place', L.place], ['speaker', L.speaker]
    ].filter(function (r) { return v(vals, r[0]); })
      .map(function (r) {
        return '<div class="p-row"><span class="k">' + esc(r[1]) + '</span>' +
          '<span class="v" dir="auto">' + esc(v(vals, r[0])) + '</span></div>';
      }).join('');

    var out = [];
    out.push('<div class="card poster size-' + state.size + '" data-lang="' + lang + '">');
    out.push('<div class="poster-frame"></div><div class="card-trim"></div>');
    out.push('<div class="card-safe">');
    out.push('<div class="p-head">');
    out.push('<div class="bismillah">' + BISMILLAH + '</div>');
    out.push('<div class="p-title" dir="auto">' + esc(v(vals, 'title') || 'مجلسِ عزاء') + '</div>');
    if (v(vals, 'subject')) out.push('<div class="p-sub" dir="auto">' + esc(v(vals, 'subject')) + '</div>');
    out.push('</div>');
    if (rows) out.push('<div class="p-panel">' + rows + '</div>');
    if (v(vals, 'verse')) out.push('<div class="p-verse" dir="auto">' + esc(v(vals, 'verse')).replace(/\n/g, '<br>') + '</div>');
    out.push('<div class="p-foot">');
    if (v(vals, 'org')) out.push('<div class="org" dir="auto">' + esc(v(vals, 'org')) + '</div>');
    if (v(vals, 'ask')) out.push('<div class="ask" dir="auto">' + esc(v(vals, 'ask')) + '</div>');
    out.push('</div></div></div>');
    return out.join('');
  }

  function inviteSheet(tpl, state) {
    var lang = state.lang;
    var L = LBL[lang] || LBL.ur;
    var vals = state.values;
    var details = [
      ['date', L.date], ['time', L.time], ['place', L.place]
    ].filter(function (r) { return v(vals, r[0]); })
      .map(function (r) {
        return '<div class="item"><span class="k">' + esc(r[1]) + '</span>' +
          '<span class="v" dir="auto">' + esc(v(vals, r[0])) + '</span></div>';
      }).join('');

    var out = [];
    out.push('<div class="card invite size-' + state.size + '" data-lang="' + lang + '">');
    out.push('<div class="invite-frame"></div><div class="card-trim"></div>');
    out.push('<div class="card-safe">');
    out.push('<div class="invite-top">');
    out.push('<div class="bismillah">' + BISMILLAH + '</div>');
    if (v(vals, 'kicker')) out.push('<div class="invite-kicker" dir="auto">' + esc(v(vals, 'kicker')) + '</div>');
    out.push('</div>');
    out.push('<div class="names">');
    out.push('<div class="name" dir="auto">' + esc(v(vals, 'name1')) + '</div>');
    if (v(vals, 'name2')) {
      out.push('<div class="amp">و</div>');
      out.push('<div class="name" dir="auto">' + esc(v(vals, 'name2')) + '</div>');
    }
    out.push('</div>');
    out.push('<div class="rule"><span class="dot"></span></div>');
    if (details) out.push('<div class="invite-details">' + details + '</div>');
    out.push('<div class="invite-foot">');
    if (v(vals, 'host')) out.push('<div class="invite-host" dir="auto">' + esc(v(vals, 'host')) + '</div>');
    if (v(vals, 'ask')) out.push('<div class="invite-ask" dir="auto">' + esc(v(vals, 'ask')) + '</div>');
    out.push('</div></div></div>');
    return out.join('');
  }

  function sheetHtml(tplId, state) {
    var tpl = TEMPLATES.filter(function (t) { return t.id === tplId; })[0] || TEMPLATES[0];
    return tpl.kind === 'poster' ? posterSheet(tpl, state) : inviteSheet(tpl, state);
  }

  global.Cards = {
    SITE: SITE,
    TEMPLATES: TEMPLATES,
    sheetHtml: sheetHtml
  };
})(window);
