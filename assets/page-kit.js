/* ============================================================
   page-kit.js  ·  모든 대학 페이지 공용 기능
   - 상단 홈 바 + 권장과목 시트 주입
   - 기존 중복 버튼 정리
   - 새 창(window.open) 상대경로 이미지 깨짐 보정
   - iOS 100vh 보정
   ============================================================ */
(function () {
  'use strict';

  var UNI = (document.documentElement.getAttribute('data-uni') || '').trim();
  var HOME = document.documentElement.getAttribute('data-home') || '../index.html';
  var STATUS = (document.documentElement.getAttribute('data-status') || '').trim();
  var STATUS_NOTE = (document.documentElement.getAttribute('data-note') || '').trim();

  var TAIL = { 'case':'사례분석 몰입극장', 'example':'기재 예시 극장',
               'story':'합격 수기 극장', 'none':'평가 기준 원문 극장' };
  var LABEL_TAIL = (document.documentElement.getAttribute('data-tab') || '').trim()
                   || TAIL[STATUS] || '사례분석 몰입극장';

  var STATUS_TEXT = {
    'case': ['ok', '이 가이드북에는 <b>실제 평가사례가 수록</b>되어 있습니다.',
             '대학이 실제 지원자의 학생부를 놓고 평가한 기록입니다.'],
    'example': ['warn', '이 가이드북에는 <b>실제 평가사례가 없습니다.</b>',
             '대학이 만든 학생부 기재 예시입니다. 실제 지원자의 기록이 아닙니다.'],
    'story': ['warn', '이 가이드북에는 <b>실제 평가사례가 없습니다.</b>',
             '합격생 수기·인터뷰이므로 평가 결과가 아닌 준비 과정 참고자료로 봐 주세요.'],
    'none': ['none', '이 가이드북에는 <b>학생부 사례가 수록되어 있지 않습니다.</b>',
             '아래는 대학이 제시한 평가 기준 원문입니다.']
  };

  /* 사이트 표기명 → COURSE_DATA 대학명 매핑 */
  var ALIAS = {
    '한양대 ERICA': '한양대(ERICA)',
    '한양대': '한양대',
    '서울과기대': '서울과기대',
    '서울과학기술대': '서울과기대',
    '광주교대': '광주교육대',
    '강원대': '강원대 (춘천)',
    '단국대': '단국대'
  };

  /* ---------- 1. window.open 상대경로 보정 ---------- */
  (function patchOpen() {
    var native = window.open;
    if (!native) return;
    window.open = function (url) {
      var w;
      try { w = native.apply(window, arguments); } catch (e) { return null; }
      if (!w) return w;
      if (!url || url === '' || url === 'about:blank') {
        try {
          var writeFn = w.document.write.bind(w.document);
          var base = '<base href="' + location.href.replace(/"/g, '&quot;') + '">';
          w.document.write = function (html) {
            html = String(html);
            if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, function (m) { return m + base; });
            else if (/<html[^>]*>/i.test(html)) html = html.replace(/<html[^>]*>/i, function (m) { return m + '<head>' + base + '</head>'; });
            else html = base + html;
            writeFn(html);
          };
        } catch (e) { /* cross-origin 등 무시 */ }
      }
      return w;
    };
  })();

  /* ---------- 2. iOS 뷰포트 높이 보정 ---------- */
  function setVH() {
    document.documentElement.style.setProperty('--pk-vh', window.innerHeight * 0.01 + 'px');
  }
  setVH();
  window.addEventListener('resize', setVH);
  window.addEventListener('orientationchange', function () { setTimeout(setVH, 220); });

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }

  function init() {
    /* ---------- 0. 후순위 보정 스타일 ----------
       page-kit.css 는 <head> 앞쪽에 들어가 각 페이지의 자체 <style> 에 밀리므로,
       레이아웃 깨짐을 막는 규칙만 문서 맨 뒤에 다시 주입해 우선순위를 확보한다. */
    var fix = document.createElement('style');
    fix.id = 'pk-late-fix';
    fix.textContent =
      /* 목록형 버튼은 내용만큼 늘어나야 글자가 다음 항목 위로 넘치지 않는다 */
      '.caseBtn,.casebtn,.case,.qItem,.q-item,.t-case,.caseCard{' +
        'height:auto !important;min-height:0 !important;overflow:visible !important;' +
        'flex:0 0 auto !important;white-space:normal !important;}' +
      /* 목록이 flex 컨테이너면 항목이 내용보다 작게 눌리지 않도록 */
      '.qList,.qlist,.caseList,.q-list,.queue-list{overflow-y:auto !important;}' +
      '.qList>*,.qlist>*,.caseList>*,.q-list>*,.queue-list>*{flex:0 0 auto !important;}' +
      '.caseBtn *,.casebtn *,.qItem *,.t-case *{white-space:normal !important;overflow:visible !important;' +
        'text-overflow:clip !important;height:auto !important;}' +
      /* 헤더는 제목 줄수만큼 늘어나야 아래 요소를 덮지 않는다 */
      'header,.header,.site-header,.top,.topbar{flex:0 0 auto !important;height:auto !important;min-height:0 !important;}' +
      'h1,h2,h3{white-space:normal !important;overflow:visible !important;text-overflow:clip !important;}';
    document.head.appendChild(fix);

    /* ---------- 3. 기존 중복 버튼/팝업 제거 ---------- */
    ['.series-home-btn', '.rc-fab', '.course-fab', '#rcWindow', '#courseDrawer', '#courseDim', '.rc-window'].forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) { el.remove(); });
    });

    /* ---------- 4. 상단 바 ---------- */
    var bar = document.createElement('div');
    bar.className = 'pk-topbar';
    bar.innerHTML =
      '<a class="pk-home" href="' + esc(HOME) + '">⌂ <span class="pk-word">대학 목록</span></a>' +
      '<a class="pk-brand" href="' + esc(HOME) + '" aria-label="모두의진학 홈">' +
        '<img src="../assets/logo.png" alt="모두의진학" width="248" height="48" decoding="async">' +
      '</a>' +
      '<div class="pk-label">' + esc(UNI ? UNI + '편 · ' + LABEL_TAIL : LABEL_TAIL) + '</div>' +
      '<button type="button" class="pk-course">📚 <span class="pk-word">권장과목</span></button>';
    document.body.insertBefore(bar, document.body.firstChild);

    /* ---------- 4-2. 자료 성격 고지 (기존 페이지용) ---------- */
    if (STATUS && STATUS_TEXT[STATUS] && !document.querySelector('.t-notice')) {
      var s = STATUS_TEXT[STATUS];
      var nb = document.createElement('div');
      nb.className = 'pk-notice is-' + s[0];
      nb.innerHTML = '<em class="hd">' + s[1] + '</em><span>' + (STATUS_NOTE || s[2]) + '</span>';
      bar.insertAdjacentElement('afterend', nb);
    }

    /* ---------- 5. 권장과목 시트 ---------- */
    var dim = document.createElement('div');
    dim.className = 'pk-dim';

    var sheet = document.createElement('section');
    sheet.className = 'pk-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', '대학별 권장과목');
    sheet.innerHTML =
      '<div class="pk-sheet-head">' +
        '<div style="flex:1;min-width:0">' +
          '<h2>권장과목 확인</h2>' +
          '<p>대학과 모집단위를 고르면 핵심과목·권장과목을 바로 봅니다.</p>' +
        '</div>' +
        '<button type="button" class="pk-sheet-close" aria-label="닫기">×</button>' +
      '</div>' +
      '<div class="pk-sheet-ctrl">' +
        '<div><label for="pkUni">대학</label><select id="pkUni"></select></div>' +
        '<div><label for="pkMajor">모집단위</label><select id="pkMajor"><option value="">전체 모집단위</option></select></div>' +
        '<input id="pkQ" type="search" placeholder="학과·과목 검색 (예: 컴퓨터, 미적분)" autocomplete="off">' +
      '</div>' +
      '<div class="pk-sheet-body">' +
        '<div class="pk-src"><b>출처</b> 2028학년도 권역별 대학별 권장과목(어디가). 핵심과목은 필수적 이수 권장, 권장과목은 가급적 이수 권장 과목입니다.</div>' +
        '<div id="pkList"></div>' +
      '</div>';

    document.body.appendChild(dim);
    document.body.appendChild(sheet);

    var DATA = window.COURSE_DATA || [];
    var selUni = sheet.querySelector('#pkUni');
    var selMajor = sheet.querySelector('#pkMajor');
    var inpQ = sheet.querySelector('#pkQ');
    var list = sheet.querySelector('#pkList');

    var unis = Object.keys(DATA.reduce(function (a, r) { a[r['대학']] = 1; return a; }, {}))
      .sort(function (a, b) { return a.localeCompare(b, 'ko'); });

    selUni.innerHTML = '<option value="">대학 선택</option>' +
      unis.map(function (u) { return '<option>' + esc(u) + '</option>'; }).join('');

    function fillMajor() {
      var u = selUni.value;
      var ms = Object.keys(DATA.filter(function (r) { return !u || r['대학'] === u; })
        .reduce(function (a, r) { if (r['모집단위']) a[r['모집단위']] = 1; return a; }, {}))
        .sort(function (a, b) { return a.localeCompare(b, 'ko'); });
      selMajor.innerHTML = '<option value="">전체 모집단위</option>' +
        ms.map(function (m) { return '<option>' + esc(m) + '</option>'; }).join('');
      render();
    }

    function render() {
      var u = selUni.value, m = selMajor.value, q = inpQ.value.trim().toLowerCase();
      var rows = DATA.filter(function (r) {
        return (!u || r['대학'] === u) && (!m || r['모집단위'] === m);
      });
      if (q) {
        rows = rows.filter(function (r) {
          return [r['대학'], r['모집단위'], r['단과대'], r['핵심과목'], r['권장과목'], r['비고']]
            .join(' ').toLowerCase().indexOf(q) > -1;
        });
      }
      var head = '<div class="pk-count">' + rows.length.toLocaleString() + '개 항목' +
        (rows.length > 300 ? ' (상위 300개 표시)' : '') + '</div>';
      if (!rows.length) {
        list.innerHTML = head + '<div class="pk-empty">조건에 맞는 권장과목 정보가 없습니다.<br>대학 또는 검색어를 다시 선택해 주세요.</div>';
        return;
      }
      list.innerHTML = head + rows.slice(0, 300).map(function (r) {
        return '<article class="pk-item">' +
          '<h3>' + esc(r['모집단위'] || r['단과대'] || '모집단위') + '</h3>' +
          '<div class="pk-badges"><span class="pk-badge">' + esc(r['대학']) + '</span>' +
            (r['단과대'] ? '<span class="pk-badge">' + esc(r['단과대']) + '</span>' : '') + '</div>' +
          '<div class="pk-row"><b>핵심과목</b><span>' + esc(r['핵심과목'] || '-') + '</span></div>' +
          '<div class="pk-row"><b>권장과목</b><span>' + esc(r['권장과목'] || '-') + '</span></div>' +
          (r['비고'] && r['비고'] !== '-' ? '<div class="pk-note">' + esc(r['비고']) + '</div>' : '') +
        '</article>';
      }).join('');
    }

    var lastFocus = null;
    function openSheet() {
      lastFocus = document.activeElement;
      var mapped = ALIAS[UNI] || UNI;
      if (mapped && unis.indexOf(mapped) > -1) { selUni.value = mapped; fillMajor(); }
      else { render(); }
      sheet.classList.add('open');
      dim.classList.add('open');
      setTimeout(function () { inpQ.focus(); }, 60);
    }
    function closeSheet() {
      sheet.classList.remove('open');
      dim.classList.remove('open');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    bar.querySelector('.pk-course').addEventListener('click', openSheet);
    sheet.querySelector('.pk-sheet-close').addEventListener('click', closeSheet);
    dim.addEventListener('click', closeSheet);
    selUni.addEventListener('change', fillMajor);
    selMajor.addEventListener('change', render);
    inpQ.addEventListener('input', render);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sheet.classList.contains('open')) {
        e.stopPropagation();
        closeSheet();
      }
    }, true);

    render();

    /* ---------- 6. 제작자 푸터 ---------- */
    if (!document.querySelector('.pk-credit')) {
      var cf = document.createElement('footer');
      cf.className = 'pk-credit';
      cf.innerHTML =
        '<img src="../assets/logo.png" alt="모두의진학" width="248" height="48" decoding="async">' +
        '<div class="pk-credit-txt">' +
          '<b>Copyright@All Teachers</b>' +
          '<span>IDEA COLLABORATION · (남양주) 다산고 이용휘 · (광명) 광문고 고승준<br>' +
          'CINEMA DESIGN &amp; DEVELOPMENT · (춘천) 강원사대부고 박상근</span>' +
        '</div>';
      document.body.appendChild(cf);
    }

    /* ---------- 7. 뷰포트 메타 누락 보정 ---------- */
    if (!document.querySelector('meta[name="viewport"]')) {
      var mv = document.createElement('meta');
      mv.name = 'viewport';
      mv.content = 'width=device-width, initial-scale=1, viewport-fit=cover';
      document.head.appendChild(mv);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
