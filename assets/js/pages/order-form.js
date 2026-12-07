/* =====================================================================
   발주서 양식 관리 (FN-41)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);
  var HEADER_VARS = ['order_no', 'order_date', 'partner_code', 'partner_name', 'biz_no', 'contact_name', 'country', 'brand', 'shipping_method', 'warehouse', 'recipient', 'recipient_phone', 'zipcode', 'address', 'delivery_request', 'customer_request', 'status', 'item_count', 'total_qty'];
  var ITEM_VARS = ['item.no', 'item.name', 'item.category', 'item.qty', 'item.sample', 'item.custom'];

  PO.page(async function (me, view) {
    var rows = (await sb.from('order_form_templates').select('*').order('created_at', { ascending: false })).data || [];
    var anyActive = rows.some(function (t) { return t.is_active; });
    function state(on) { return on ? html`<strong class="blue-text">사용 중</strong>` : html`<span class="sub">대기</span>`; }
    setHtml(view, html`
      ${head('발주서 양식 관리', '발주가 접수되면 \'사용 중\' 양식으로 EXCEL 발주서를 만들어 메일에 첨부합니다.')}
      <div class="grid split">
        <div class="panel table-wrap"><table class="table"><thead><tr><th>양식</th><th>등록일</th><th>상태</th><th></th></tr></thead><tbody>
          <tr><td>기본 양식 (시스템 제공)</td><td class="sub">-</td><td>${state(!anyActive)}</td>
            <td class="right">${anyActive ? html`<button type="button" class="btn btn-secondary btn-sm" data-use="default">사용</button>` : ''}</td></tr>
          ${rows.map(function (t) {
            return html`<tr><td>${t.name}</td><td class="num">${fmt.dateTime(t.created_at)}</td><td>${state(t.is_active)}</td>
              <td class="right"><div class="row row-end-x">${t.is_active ? '' : html`<button type="button" class="btn btn-secondary btn-sm" data-use="${t.id}">사용</button>`}
              <button type="button" class="btn btn-danger btn-sm" data-del="${t.id}" data-path="${t.storage_path}">삭제</button></div></td></tr>`;
          })}</tbody></table></div>
        <section class="panel pad stack-sm"><h2>양식 업로드</h2>
          <form id="up" class="stack-sm" novalidate>
            <input class="input" name="name" maxlength="100" placeholder="양식 이름 (예: 2026 표준 발주서)" aria-label="양식 이름">
            <input class="input" type="file" name="file" accept=".xlsx" aria-label="양식 파일">
            <p class="msg" id="up-msg" hidden></p><div><button type="submit" class="btn btn-primary">양식 업로드</button></div></form>
          <div class="divider-top xs sub stack-sm">
            <p class="strong footer-name">양식 작성 방법</p>
            <p>첫 번째 시트의 셀에 아래 변수를 입력하면 발주 내용으로 바뀝니다.</p>
            <p class="pre">${HEADER_VARS.map(function (v) { return '{{' + v + '}}'; }).join(' ')}</p>
            <p>품목 행은 한 줄만 만들고 아래 변수를 넣으면 품목 수만큼 행이 늘어납니다.</p>
            <p class="pre">${ITEM_VARS.map(function (v) { return '{{' + v + '}}'; }).join(' ')}</p></div>
        </section>
      </div>`);
    PO.on(view, 'click', '[data-use]', async function (e, t) {
      await sb.from('order_form_templates').update({ is_active: false }).eq('is_active', true);
      if (t.dataset.use !== 'default') await sb.from('order_form_templates').update({ is_active: true }).eq('id', t.dataset.use);
      PO.toast('사용할 양식을 바꿨습니다.');
      location.reload();
    });
    PO.on(view, 'click', '[data-del]', async function (e, t) {
      if (!confirm('양식을 삭제할까요?')) return;
      await sb.storage.from('order-templates').remove([t.dataset.path]);
      await sb.from('order_form_templates').delete().eq('id', t.dataset.del);
      location.reload();
    });
    $('#up').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, name = f.name.value.trim().slice(0, 100), file = f.file.files[0], m = $('#up-msg');
      if (!name) return PO.showMsg(m, 'error', '양식 이름을 입력해 주세요.');
      if (!file) return PO.showMsg(m, 'error', '양식 파일을 선택해 주세요.');
      if (file.size > 2 * 1024 * 1024) return PO.showMsg(m, 'error', '파일은 2MB 이하만 업로드할 수 있습니다.');
      if (!/\.xlsx$/i.test(file.name)) return PO.showMsg(m, 'error', '.xlsx 파일만 업로드할 수 있습니다.');
      PO.busy($('button', f), '업로드 중…', async function () {
        var b = new Uint8Array(await file.slice(0, 4).arrayBuffer());
        if (!(b[0] === 0x50 && b[1] === 0x4b)) return PO.showMsg(m, 'error', '올바른 엑셀(.xlsx) 파일이 아닙니다.');
        var path = crypto.randomUUID() + '.xlsx';   // 저장 파일명은 임의로 생성
        var up = await sb.storage.from('order-templates').upload(path, file, { contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', upsert: false });
        if (up.error) return PO.showMsg(m, 'error', '파일을 저장하지 못했습니다.');
        var r = await sb.from('order_form_templates').insert({ name: name, storage_path: path, uploaded_by: me.id });
        if (r.error) return PO.showMsg(m, 'error', '양식 정보를 저장하지 못했습니다.');
        PO.toast('양식을 업로드했습니다. 사용하려면 "사용"을 눌러 주세요.');
        location.reload();
      });
    });
  }, { auth: true, menu: 'order-form.html' });
})();
