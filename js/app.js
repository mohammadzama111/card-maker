/* app.js — template picker, form, live preview, PDF download for the cards. */
(function () {
  'use strict';

  var STORE = 'majlis_cards_v1';
  var state = { tpl: 'majlis', size: 'a4', lang: 'ur', values: {} };

  var el = {
    host: document.getElementById('sheetHost'),
    scale: document.getElementById('previewScale'),
    fit: document.getElementById('previewFit'),
    viewport: document.getElementById('previewViewport'),
    fitNote: document.getElementById('fitNote'),
    tplPicker: document.getElementById('tplPicker'),
    sizePicker: document.getElementById('sizePicker'),
    langGroup: document.getElementById('langGroup'),
    formFields: document.getElementById('formFields'),
    pdfBtn: document.getElementById('pdfBtn'),
    printBtn: document.getElementById('printBtn'),
    printTop: document.getElementById('printTop'),
    resetAll: document.getElementById('resetAll'),
    toast: document.getElementById('toast'),
    grid: document.getElementById('appGrid')
  };

  function tpl() {
    return Cards.TEMPLATES.filter(function (t) { return t.id === state.tpl; })[0] || Cards.TEMPLATES[0];
  }
  function sizeSpec() {
    var t = tpl();
    var s = t.sizes.filter(function (x) { return x.id === state.size; })[0] || t.sizes[0];
    return s;
  }

  var toastTimer = null;
  function toast(msg, ms) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove('show'); }, ms || 2600);
  }

  /* ---------- pickers ---------- */
  function renderPickers() {
    el.tplPicker.innerHTML = Cards.TEMPLATES.map(function (t) {
      return '<button type="button" class="pick' + (t.id === state.tpl ? ' is-active' : '') +
        '" data-tpl="' + t.id + '">' + t.name + '<small>' + t.note + '</small></button>';
    }).join('');

    var t = tpl();
    if (!t.sizes.some(function (s) { return s.id === state.size; })) state.size = t.sizes[0].id;
    el.sizePicker.innerHTML = t.sizes.map(function (s) {
      return '<button type="button" class="pick' + (s.id === state.size ? ' is-active' : '') +
        '" data-size="' + s.id + '">' + s.label + '</button>';
    }).join('');
  }

  /* ---------- form ---------- */
  function renderForm() {
    var fields = tpl().fields;
    el.formFields.innerHTML = fields.map(function (f) {
      var tag = f.type === 'textarea' ? 'textarea' : 'input';
      var html = '<div class="field' + (f.wide ? ' wide' : '') + '">';
      html += '<label class="lbl" for="f_' + f.id + '">' + f.form + '</label>';
      if (tag === 'textarea') {
        html += '<textarea class="inp" id="f_' + f.id + '" data-field="' + f.id + '" rows="2" maxlength="220" placeholder="' + f.ph + '"></textarea>';
      } else {
        html += '<input class="inp" id="f_' + f.id + '" data-field="' + f.id + '" type="text" maxlength="90" placeholder="' + f.ph + '">';
      }
      html += '</div>';
      return html;
    }).join('');
    var inputs = el.formFields.querySelectorAll('[data-field]');
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].value = state.values[inputs[i].getAttribute('data-field')] || '';
    }
  }

  /* ---------- render ---------- */
  var renderTimer = null;
  function scheduleRender() {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(render, 60);
  }

  function render() {
    var spec = sizeSpec();
    el.host.innerHTML = Cards.sheetHtml(state.tpl, state);
    var sheet = el.host.querySelector('.card');
    if (!sheet) return;
    sheet.style.width = spec.wmm + 'mm';
    sheet.style.height = spec.hmm + 'mm';
    el.fitNote.textContent = spec.label + ' · ' + spec.wmm + '×' + spec.hmm + ' mm';
    syncPreview(sheet);
    document.fonts.ready.then(function () { syncPreview(sheet); });
  }

  function syncPreview(sheet) {
    el.scale.innerHTML = '';
    el.scale.appendChild(sheet.cloneNode(true));
    scalePreview();
  }

  function scalePreview() {
    var vp = el.viewport;
    if (!vp || !vp.clientWidth) return;
    var card = el.scale.querySelector('.card');
    if (!card) return;
    var W = card.offsetWidth;
    var H = card.offsetHeight;
    if (!W || !H) return;
    var avail = Math.max(120, vp.clientWidth - 24);
    var s = Math.min(1, avail / W);
    el.scale.style.transform = 'scale(' + s + ')';
    // the sizer takes the scaled size so the sheet is centred and the page
    // height is right for A4, A3 and the landscape cards alike
    el.fit.style.width = Math.round(W * s) + 'px';
    el.fit.style.height = Math.round(H * s) + 'px';
    vp.style.height = 'auto';
  }

  /* ---------- storage ---------- */
  var saveTimer = null;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {}
    }, 350);
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (!s || typeof s !== 'object') return;
      state.tpl = s.tpl || 'majlis';
      state.size = s.size || 'a4';
      state.lang = s.lang || 'ur';
      state.values = s.values || {};
    } catch (e) {}
  }

  /* ---------- pdf ---------- */
  var busy = false;
  function downloadPdf() {
    if (busy) return;
    var sheet = el.host.querySelector('.card');
    if (!sheet) return;
    var spec = sizeSpec();
    busy = true;
    el.pdfBtn.setAttribute('disabled', 'disabled');
    var label = el.pdfBtn.textContent;
    el.pdfBtn.textContent = 'PDF ban raha hai…';
    document.fonts.ready
      .then(function () { return new Promise(function (r) { setTimeout(r, 40); }); })
      .then(function () {
        return PrintEngine.toPdf(sheet, {
          scale: 2.6,
          quality: 0.93,
          cssHref: 'css/card.css',
          page: { wmm: spec.wmm, hmm: spec.hmm },
          background: state.tpl === 'majlis' ? '#0b1b3a' : '#f8f2e4'
        });
      })
      .then(function (out) {
        // keep the file name ASCII so phones and print shops save it as is
        var base = state.tpl + '-' + spec.id;
        var nm = (state.values.name1 || state.values.title || '').toString().trim()
          .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        if (nm) base += '-' + nm;
        PrintEngine.saveBlob(out.blob, base + '.pdf');
        toast('PDF taiyar hai, print shop ko dein', 3000);
      })
      .catch(function (err) {
        console.error(err);
        toast('PDF nahi ban paya, "Print" se "Save as PDF" chunein', 4500);
      })
      .then(function () {
        busy = false;
        el.pdfBtn.removeAttribute('disabled');
        el.pdfBtn.textContent = label;
      });
  }

  /* ---------- wiring ---------- */
  function wire() {
    el.tplPicker.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tpl]');
      if (!b) return;
      state.tpl = b.getAttribute('data-tpl');
      state.values = {};
      renderPickers(); renderForm(); render(); scheduleSave();
    });

    el.sizePicker.addEventListener('click', function (e) {
      var b = e.target.closest('[data-size]');
      if (!b) return;
      state.size = b.getAttribute('data-size');
      renderPickers(); render(); scheduleSave();
    });

    el.langGroup.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-lang]');
      if (!b) return;
      state.lang = b.getAttribute('data-lang');
      var buttons = el.langGroup.querySelectorAll('button');
      for (var i = 0; i < buttons.length; i++) buttons[i].classList.toggle('is-active', buttons[i] === b);
      render(); scheduleSave();
    });

    el.formFields.addEventListener('input', function (e) {
      var id = e.target.getAttribute('data-field');
      if (!id) return;
      state.values[id] = e.target.value;
      scheduleRender(); scheduleSave();
    });

    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function (e) {
        var t = e.currentTarget.getAttribute('data-tab');
        el.grid.setAttribute('data-tab', t);
        document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('is-active', b === e.currentTarget); });
        if (t === 'preview') { setTimeout(scalePreview, 30); el.grid.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      });
    }

    el.pdfBtn.addEventListener('click', downloadPdf);
    el.printBtn.addEventListener('click', function () { PrintEngine.print(); });
    el.printTop.addEventListener('click', function () { PrintEngine.print(); });

    el.resetAll.addEventListener('click', function () {
      if (!confirm('Sab field khaali ho jayengi. Pakka?')) return;
      state.values = {};
      try { localStorage.removeItem(STORE); } catch (e) {}
      renderForm(); render(); toast('Sab khaali');
    });

    var rt = null;
    window.addEventListener('resize', function () {
      clearTimeout(rt); rt = setTimeout(scalePreview, 120);
    });
  }

  function init() {
    load();
    var buttons = el.langGroup.querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle('is-active', buttons[i].getAttribute('data-lang') === state.lang);
    }
    renderPickers();
    renderForm();
    wire();
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
