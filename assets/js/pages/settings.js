/* =====================================================================
   기본 설정 (FN-47)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);

  PO.page(async function (me, view) {
    var rows = (await sb.from('system_settings').select('key, value')).data || [];
    function get(k) { var r = rows.find(function (x) { return x.key === k; }); return (r && r.value) || {}; }
    var c = get('company'), o = get('order_options');
    function f(k, label, max) { return html`<div><label class="label" for="c_${k}">${label}</label><input class="input" id="c_${k}" name="${k}" value="${c[k] || ''}" maxlength="${max}"></div>`; }
    function ta(k, label) { return html`<div><label class="label" for="o_${k}">${label}</label><textarea class="input tall" id="o_${k}" name="${k}">${(o[k] || []).join('\n')}</textarea><p class="hint">한 줄에 하나씩</p></div>`; }
    setHtml(view, html`
      ${head('기본 설정')}
      <form id="bs" class="stack" novalidate>
        <section class="panel pad stack"><h2>회사 정보 (Footer)</h2>
          <div class="grid cols-2">${f('name', '회사명', 100)}${f('ceo', '대표자', 50)}${f('biz_no', '사업자등록번호', 12)}${f('phone', '대표 전화', 20)}${f('email', '대표 이메일', 254)}</div>
          ${f('address', '주소', 200)}</section>
        <section class="panel pad stack"><h2>발주서 입력 옵션</h2>
          <div class="grid cols-3">${ta('countries', '납품 국가')}${ta('shipping_methods', '출고 방법')}${ta('warehouses', '출하창고')}</div>
          <p class="xs sub">브랜드 목록은 제품 관리에 등록된 브랜드로 자동 구성됩니다.</p></section>
        <p class="msg" id="bs-msg" hidden></p><div><button type="submit" class="btn btn-primary">설정 저장</button></div>
      </form>`);
    $('#bs').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = PO.formValues(e.target), m = $('#bs-msg');
      function lines(s) { return Array.from(new Set(String(s || '').split('\n').map(function (x) { return x.trim().slice(0, 50); }).filter(Boolean))).slice(0, 100); }
      var options = { countries: lines(v.countries), shipping_methods: lines(v.shipping_methods), warehouses: lines(v.warehouses) };
      if (!v.name) return PO.showMsg(m, 'error', '회사명을 입력해 주세요.');
      if (v.email && !valid.email(v.email)) return PO.showMsg(m, 'error', '대표 이메일 형식이 올바르지 않습니다.');
      if (!options.countries.length || !options.shipping_methods.length || !options.warehouses.length) return PO.showMsg(m, 'error', '납품 국가·출고 방법·출하창고를 각각 1개 이상 입력해 주세요.');
      var company = { name: v.name.slice(0, 100), ceo: (v.ceo || '').slice(0, 50), address: (v.address || '').slice(0, 200), biz_no: (v.biz_no || '').replace(/\D/g, '').slice(0, 10), phone: (v.phone || '').slice(0, 20), email: v.email || '' };
      PO.busy($('button[type=submit]', e.target), '저장 중…', async function () {
        var now = new Date().toISOString();
        var r = await sb.from('system_settings').upsert([{ key: 'company', value: company, updated_at: now, updated_by: me.id }, { key: 'order_options', value: options, updated_at: now, updated_by: me.id }]);
        PO.showMsg(m, r.error ? 'error' : 'ok', r.error ? '저장하지 못했습니다.' : '기본 설정을 저장했습니다.');
      });
    });
  }, { auth: true, menu: 'settings.html' });
})();
