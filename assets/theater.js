/* ============================================================
   theater.js · 신규 대학 페이지 공용 동작
   window.PAGE_DATA = { uni, cases:[...] } 를 읽어 렌더링
   ============================================================ */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }

  function init() {
    var D = window.PAGE_DATA || {};
    var CASES = D.cases || [];

    var listEl = $('tQueue');
    var imgEl = $('tImage');
    var paperEl = $('tPaper');
    var viewerEl = $('tViewer');
    var stageTitle = $('tStageTitle');

    var current = 0;
    var scale = 1;

    /* ---------- 탭 ---------- */
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.t-tab'));
    tabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        tabs.forEach(function (b) {
          b.setAttribute('aria-selected', String(b === btn));
        });
        document.querySelectorAll('.t-panel').forEach(function (p) {
          p.classList.toggle('is-active', p.id === btn.dataset.target);
        });
        if (btn.dataset.target === 'panelTheater') {
          // 레이아웃이 잡힌 뒤 이미지가 제대로 보이도록 스크롤 초기화
          setTimeout(function () { if (viewerEl) { viewerEl.scrollTop = 0; viewerEl.scrollLeft = 0; } }, 40);
        }
      });
      btn.addEventListener('keydown', function (e) {
        var i = tabs.indexOf(btn);
        if (e.key === 'ArrowRight') { tabs[(i + 1) % tabs.length].focus(); tabs[(i + 1) % tabs.length].click(); }
        if (e.key === 'ArrowLeft') { tabs[(i - 1 + tabs.length) % tabs.length].focus(); tabs[(i - 1 + tabs.length) % tabs.length].click(); }
      });
    });

    if (!CASES.length || !listEl) return;

    /* ---------- 큐시트 ---------- */
    function renderQueue() {
      listEl.innerHTML = CASES.map(function (c, i) {
        var kind = c.kind || 'guide';
        return '<button type="button" class="t-case" data-i="' + i + '" aria-current="' + (i === current) + '">' +
          '<span class="t-kind is-' + kind + '">' + esc(c.kindLabel || '') + '</span>' +
          '<span class="t-pill">' + esc(c.label) + '</span>' +
          '<span class="t-pill">' + esc(c.page) + '</span>' +
          '<b>' + esc(c.dept) + '<br>' + esc(c.title) + '</b>' +
        '</button>';
      }).join('');
    }

    listEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.t-case');
      if (!btn) return;
      setCase(Number(btn.dataset.i));
    });

    /* ---------- 사례 전환 ---------- */
    function setCase(i) {
      if (i < 0 || i >= CASES.length) return;
      current = i;
      resetZoom();
      var c = CASES[i];

      renderQueue();

      if (stageTitle) stageTitle.textContent = c.dept + ' · ' + c.page;
      if (imgEl) {
        imgEl.alt = c.dept + ' ' + c.page + ' 원문';
        imgEl.src = c.image;
      }

      $('tTags').innerHTML =
        '<span class="t-kind is-' + (c.kind || 'guide') + '">' + esc(c.kindLabel || '') + '</span>' +
        '<span class="t-tag is-key">' + esc(c.label) + '</span>' +
        (c.metric ? '<span class="t-tag">' + esc(c.metric) + '</span>' : '') +
        '<span class="t-tag">' + esc(c.page) + '</span>' +
        (c.tags || []).map(function (t) { return '<span class="t-tag">' + esc(t) + '</span>'; }).join('');

      $('tTitle').textContent = c.title;
      $('tSummary').textContent = c.summary;

      $('tRead').innerHTML = (c.read || []).map(function (r, n) {
        return '<div class="t-rc"><h4>' + (n + 1) + '. ' + esc(r[0]) + '</h4><p>' + esc(r[1]) + '</p></div>';
      }).join('');

      $('tLesson').innerHTML = (c.lesson || []).map(function (r) {
        return '<div class="t-rc is-lesson"><h4>' + esc(r[0]) + '</h4><p>' + esc(r[1]) + '</p></div>';
      }).join('');

      $('tQuestion').innerHTML = '<b>상담 질문</b>' + esc(c.q || '');

      if (viewerEl) { viewerEl.scrollTop = 0; viewerEl.scrollLeft = 0; }

      // 모바일에서는 사례를 고르면 원문이 바로 보이도록 이동
      if (window.matchMedia('(max-width: 1179px)').matches) {
        var stage = document.querySelector('.t-stage');
        if (stage) stage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    /* ---------- 확대 / 축소 ---------- */
    function applyZoom() {
      if (!paperEl) return;
      paperEl.style.width = (100 * scale) + '%';
      paperEl.style.maxWidth = scale > 1 ? 'none' : '1100px';
    }
    function zoom(d) {
      scale = Math.min(3, Math.max(1, +(scale + d).toFixed(2)));
      applyZoom();
    }
    function resetZoom() {
      scale = 1;
      applyZoom();
      if (viewerEl) { viewerEl.scrollTop = 0; viewerEl.scrollLeft = 0; }
    }

    var bIn = $('tZoomIn'), bOut = $('tZoomOut'), bReset = $('tZoomReset'), bFull = $('tFull');
    if (bIn) bIn.addEventListener('click', function () { zoom(0.25); });
    if (bOut) bOut.addEventListener('click', function () { zoom(-0.25); });
    if (bReset) bReset.addEventListener('click', resetZoom);

    /* ---------- 원문 크게 보기 ---------- */
    if (bFull) {
      bFull.addEventListener('click', function () {
        var c = CASES[current];
        if (!c) return;
        var url = new URL(c.image, location.href).href;
        window.open(url, '_blank', 'noopener');
      });
    }

    /* ---------- 키보드 ---------- */
    document.addEventListener('keydown', function (e) {
      if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target.tagName || ''))) return;
      if (document.querySelector('.pk-sheet.open')) return;
      if (e.key === 'ArrowDown' || e.key === 'j') { setCase(Math.min(current + 1, CASES.length - 1)); }
      if (e.key === 'ArrowUp' || e.key === 'k') { setCase(Math.max(current - 1, 0)); }
      if (e.key === '+' || e.key === '=') zoom(0.25);
      if (e.key === '-') zoom(-0.25);
      if (e.key === '0') resetZoom();
    });

    /* ---------- 이미지 로딩 실패 대비 ---------- */
    if (imgEl) {
      imgEl.addEventListener('error', function () {
        if (stageTitle) stageTitle.textContent = '원문 이미지를 불러오지 못했습니다 (img 폴더 확인)';
      });
    }

    setCase(0);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
