/* =====================================================================
   수신자 관리 (FN-40)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);

  PO.page(async function (me, view) {
    var rows = (await sb.from('mail_recipients').select('*').order('created_at')).data || [];
    setHtml(view, html`
      ${head('수신자 관리', '발주가 접수되면 거래처별 내부 담당자와 아래 공통 수신자에게 발주서 메일이 발송됩니다.')}
      <form class="panel filters" id="add" novalidate>
        <div><label class="label" for="rn">이름</label><input class="input" id="rn" name="name" maxlength="50"></div>
        <div class="grow"><label class="label" for="re">이메일</label><input class="input" id="re" name="email" type="email" maxlength="254"></div>
        <button class="btn btn-primary">수신자 추가</button>
        <p class="msg grow" id="add-msg" hidden></p>
      </form>
      <div class="panel table-wrap mt"><table class="table"><thead><tr><th>이름</th><th>이메일</th><th>수신</th><th></th></tr></thead>
        <tbody>${rows.length ? rows.map(function (r) {
          return html`<tr><td>${r.name}</td><td>${r.email}</td><td>${r.is_active ? '받음' : html`<span class="sub">중지</span>`}</td>
            <td class="right"><div class="row row-end-x"><button type="button" class="btn btn-secondary btn-sm" data-toggle="${r.id}" data-on="${r.is_active ? '0' : '1'}">${r.is_active ? '중지' : '다시 받기'}</button>
            <button type="button" class="btn btn-danger btn-sm" data-del="${r.id}">삭제</button></div></td></tr>`;
        }) : html`<tr><td colspan="4" class="empty">공통 수신자가 없습니다.</td></tr>`}</tbody></table></div>`);
    $('#add').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = PO.formValues(e.target), m = $('#add-msg');
      if (!v.name) return PO.showMsg(m, 'error', '이름을 입력해 주세요.');
      if (!valid.email((v.email || '').toLowerCase())) return PO.showMsg(m, 'error', '이메일 형식이 올바르지 않습니다.');
      PO.busy($('button', e.target), '저장 중…', async function () {
        var r = await sb.from('mail_recipients').insert({ name: v.name.slice(0, 50), email: v.email.toLowerCase() });
        if (r.error) return PO.showMsg(m, 'error', r.error.code === '23505' ? '이미 등록된 이메일입니다.' : '저장하지 못했습니다.');
        location.reload();
      });
    });
    PO.on(view, 'click', '[data-toggle]', async function (e, t) { await sb.from('mail_recipients').update({ is_active: t.dataset.on === '1' }).eq('id', t.dataset.toggle); location.reload(); });
    PO.on(view, 'click', '[data-del]', async function (e, t) { if (confirm('수신자를 삭제할까요?')) { await sb.from('mail_recipients').delete().eq('id', t.dataset.del); location.reload(); } });
  }, { auth: true, menu: 'recipients.html' });
})();
