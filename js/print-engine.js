/*
 * print-engine.js — reusable "one HTML sheet -> print-ready A4 PDF" engine.
 *
 * Shared by the Rishta Biodata maker today and by the majlis / nikah card
 * maker next. It knows nothing about biodata: give it any DOM node that is
 * laid out at exactly A4 size and it will
 *   1. rasterise it with the browser's own text engine (so Urdu Nastaliq is
 *      shaped and ordered correctly, exactly like the on-screen preview),
 *   2. wrap the pixels in a real one-page A4 PDF (595.28 x 841.89 pt),
 *   3. or hand it to the browser's print dialog with no headers/footers.
 *
 * No server, no upload: everything happens in the page.
 */
(function (global) {
  'use strict';

  var MM_PER_IN = 25.4;
  var PT_PER_IN = 72;
  var PX_PER_IN = 96; // CSS px

  // Named print formats. A sheet node must be laid out at page.wpx x page.hpx.
  var FORMATS = {
    a4: { wmm: 210, hmm: 297 },
    a4l: { wmm: 297, hmm: 210 },
    a3: { wmm: 297, hmm: 420 },
    a5: { wmm: 148, hmm: 210 },
    a5l: { wmm: 210, hmm: 148 },
    sq: { wmm: 210, hmm: 210 },
    '4x6': { wmm: 152.4, hmm: 101.6 },
    '5x7': { wmm: 177.8, hmm: 127 }
  };

  function page(spec) {
    var m = spec || {};
    var wmm = m.wmm || 210;
    var hmm = m.hmm || 297;
    return {
      wmm: wmm,
      hmm: hmm,
      wpx: wmm / MM_PER_IN * PX_PER_IN,
      hpx: hmm / MM_PER_IN * PX_PER_IN,
      wpt: wmm / MM_PER_IN * PT_PER_IN,
      hpt: hmm / MM_PER_IN * PT_PER_IN
    };
  }

  var A4 = page({ wmm: 210, hmm: 297 });

  var cssCache = {};
  var fontCache = {};

  function fetchText(url) {
    if (cssCache[url]) return Promise.resolve(cssCache[url]);
    return fetch(url, { cache: 'force-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('CSS load failed: ' + url);
        return r.text();
      })
      .then(function (t) { cssCache[url] = t; return t; });
  }

  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { reject(fr.error || new Error('read failed')); };
      fr.readAsDataURL(blob);
    });
  }

  // Fonts must be inlined as data URLs: an SVG loaded from a data: URL has an
  // opaque origin, so relative url() inside it can never be fetched.
  function inlineFont(url) {
    if (fontCache[url]) return Promise.resolve(fontCache[url]);
    return fetch(url, { cache: 'force-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('font load failed: ' + url);
        return r.blob();
      })
      .then(blobToDataUrl)
      .then(function (d) { fontCache[url] = d; return d; });
  }

  function inlineCssUrls(cssText, baseUrl) {
    var re = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
    var urls = {};
    var m;
    while ((m = re.exec(cssText))) {
      var u = m[2];
      if (/^data:/.test(u)) continue;
      urls[new URL(u, baseUrl).href] = true;
    }
    var list = Object.keys(urls);
    return Promise.all(list.map(inlineFont)).then(function (datas) {
      var map = {};
      list.forEach(function (u, i) { map[u] = datas[i]; });
      return cssText.replace(re, function (full, q, u) {
        if (/^data:/.test(u)) return full;
        var abs = new URL(u, baseUrl).href;
        return 'url("' + map[abs] + '")';
      });
    });
  }

  /**
   * Render one A4 node to a canvas.
   * @param {HTMLElement} node  the sheet (already laid out, A4 sized)
   * @param {Object} opts {scale, cssHref, cssText, background}
   */
  function renderCanvas(node, opts) {
    opts = opts || {};
    var scale = opts.scale || 2.6;
    // offsetWidth/Height: layout size, unaffected by the preview's transform
    var w = Math.round(node.offsetWidth);
    var h = Math.round(node.offsetHeight);
    if (!w || !h) {
      var rect = node.getBoundingClientRect();
      w = Math.round(rect.width);
      h = Math.round(rect.height);
    }
    if (!w || !h) return Promise.reject(new Error('sheet has no size'));

    var cssHref = opts.cssHref || 'css/print.css';
    var cssReady = opts.cssText
      ? Promise.resolve(opts.cssText)
      : fetchText(cssHref).then(function (t) {
          // relative url() inside the CSS resolve against the CSS file itself
          return inlineCssUrls(t, new URL(cssHref, location.href).href);
        });

    return cssReady.then(function (cssText) {
      var clone = node.cloneNode(true);
      // ids are not needed inside the snapshot and can collide
      clone.removeAttribute('id');
      var walker = clone.querySelectorAll('[id]');
      for (var i = 0; i < walker.length; i++) walker[i].removeAttribute('id');

      var xml = new XMLSerializer().serializeToString(clone);
      var wrapper = 'width:' + w + 'px;height:' + h + 'px;';
      var svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
        '<foreignObject x="0" y="0" width="' + w + '" height="' + h + '">' +
        '<div xmlns="http://www.w3.org/1999/xhtml" style="' + wrapper + '">' +
        '<style>' + cssText + '</style>' + xml +
        '</div></foreignObject></svg>';

      var src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () {
          var canvas = document.createElement('canvas');
          canvas.width = Math.round(w * scale);
          canvas.height = Math.round(h * scale);
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = opts.background || '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas);
        };
        img.onerror = function () {
          reject(new Error('sheet rasterise failed'));
        };
        img.src = src;
      });
    });
  }

  function canvasToJpeg(canvas, quality) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob) return reject(new Error('jpeg encode failed'));
        blob.arrayBuffer().then(function (buf) { resolve(new Uint8Array(buf)); }, reject);
      }, 'image/jpeg', quality || 0.92);
    });
  }

  /**
   * Minimal, dependency-free single-image PDF writer.
   * A4 page, one JPEG XObject drawn full bleed.
   */
  function buildPdf(jpegBytes, pxW, pxH, pg) {
    var pageSpec = pg || A4;
    var enc = new TextEncoder();
    var chunks = [];
    var pos = 0;
    function put(b) {
      var bytes = typeof b === 'string' ? enc.encode(b) : b;
      chunks.push(bytes);
      pos += bytes.length;
    }
    var offsets = [];
    function obj(n, body) {
      offsets[n] = pos;
      put(n + ' 0 obj\n' + body + '\nendobj\n');
    }

    put('%PDF-1.4\n%\u00E2\u00E3\u00CF\u00D3\n');

    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pageSpec.wpt + ' ' + pageSpec.hpt +
      '] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>');

    var stream = 'q\n' + pageSpec.wpt + ' 0 0 ' + pageSpec.hpt + ' 0 0 cm\n/Im0 Do\nQ\n';
    var streamBytes = enc.encode(stream);
    offsets[4] = pos;
    put('4 0 obj\n<< /Length ' + streamBytes.length + ' >>\nstream\n');
    put(streamBytes);
    put('\nendstream\nendobj\n');

    offsets[5] = pos;
    put('5 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + pxW + ' /Height ' + pxH +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
      jpegBytes.length + ' >>\nstream\n');
    put(jpegBytes);
    put('\nendstream\nendobj\n');

    var xref = pos;
    var count = 6;
    var table = 'xref\n0 ' + count + '\n0000000000 65535 f \n';
    for (var i = 1; i < count; i++) {
      table += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    }
    put(table);
    put('trailer\n<< /Size ' + count + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');

    return new Blob(chunks, { type: 'application/pdf' });
  }

  /** Full pipeline: A4 node -> {blob, width, height} */
  function toPdf(node, opts) {
    opts = opts || {};
    var pg = opts.page ? page(opts.page) : null;
    return renderCanvas(node, opts).then(function (canvas) {
      return canvasToJpeg(canvas, opts.quality).then(function (jpeg) {
        return {
          blob: buildPdf(jpeg, canvas.width, canvas.height, pg),
          width: canvas.width,
          height: canvas.height,
          page: pg || A4
        };
      });
    });
  }

  function saveBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      a.remove();
    }, 4000);
  }

  /**
   * Print the sheet on its own. The page's @media print rules hide the app
   * chrome and drop the preview transform; @page margin 0 keeps the browser
   * from printing its own header/footer band.
   */
  function print() {
    window.print();
  }

  /**
   * Auto-fit: shrink the sheet's text scale until its content fits one page.
   * Expects the node to expose .sheet-body and a --fit custom property.
   */
  function fitToPage(node, opts) {
    opts = opts || {};
    var min = opts.min || 0.72;
    var max = opts.max || 1;
    var body = node.querySelector('.sheet-body');
    if (!body) return max;
    var avail = body.clientHeight;
    if (!avail) return max;
    var lo = min, hi = max, best = min;
    for (var i = 0; i < 7; i++) {
      var mid = (lo + hi) / 2;
      node.style.setProperty('--fit', String(mid));
      // force layout
      var need = body.scrollHeight;
      if (need <= avail) { best = mid; lo = mid; } else { hi = mid; }
    }
    node.style.setProperty('--fit', String(best));
    return best;
  }

  global.PrintEngine = {
    A4: A4,
    FORMATS: FORMATS,
    page: page,
    toPdf: toPdf,
    renderCanvas: renderCanvas,
    buildPdf: buildPdf,
    saveBlob: saveBlob,
    print: print,
    fitToPage: fitToPage
  };
})(window);
