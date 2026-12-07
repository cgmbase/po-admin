/* =====================================================================
   이메일 템플릿 (FN-42)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);
  var TPL_VARS = {
    order_received: ['manager_name', 'order_no', 'order_date', 'partner_name', 'partner_code', 'item_count', 'admin_url'],
    partner_approved: ['company_name', 'contact_name', 'login_url'],
    partner_rejected: ['company_name', 'contact_name', 'reject_reason'],
  };

  PO.page(async function (me, view) {
    var rows = (await sb.from('email_templates').select('key, name, subject, body').order('key')).data || [];
    setHtml(view, html`
      ${head('이메일 템플릿', '본문은 일반 텍스트로 작성합니다. HTML 태그는 그대로 글자로 표시됩니다.')}
      <div class="grid cols-2">${rows.map(function (t) {
        return html`<form class="panel pad stack-sm" data-key="${t.key}" novalidate><h2>${t.name}</h2>
          <p class="xs sub">사용 가능한 변수: ${(TPL_VARS[t.key] || []).map(function (v) { return '{{' + v + '}}'; }).join(', ')}</p>
          <div><label class="label" for="s_${t.key}">제목</label><input class="input" id="s_${t.key}" name="subject" value="${t.subject}" maxlength="200"></div>
          <div><label class="label" for="b_${t.key}">본문</label><textarea class="input tall" id="b_${t.key}" name="body" maxlength="10000">${t.body}</textarea></div>
          <p class="msg" hidden></p><div><button type="submit" class="btn btn-primary">템플릿 저장</button></div></form>`;
      })}</div>`);
    $$('form[data-key]', view).forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = PO.formValues(f), m = $('.msg', f);
        if (!v.subject || !v.body) return PO.showMsg(m, 'error', '제목과 본문을 입력해 주세요.');
        PO.busy($('button', f), '저장 중…', async function () {
          var r = await sb.from('email_templates').update({ subject: v.subject, body: v.body, updated_at: new Date().toISOString(), updated_by: me.id }).eq('key', f.dataset.key);
          PO.showMsg(m, r.error ? 'error' : 'ok', r.error ? '저장하지 못했습니다.' : '템플릿을 저장했습니다.');
        });
      });
    });
  }, { auth: true, menu: 'templates.html' });
})();
