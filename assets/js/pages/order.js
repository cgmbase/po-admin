/* =====================================================================
   발주 상세·수정·취소·EXCEL (FN-24 ~ FN-27)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);

  PO.page(async function (me, view) {
    var id = query.get('id');
    if (!valid.uuid(id)) return setHtml(view, html`<p class="loading">대상을 찾을 수 없습니다.</p>`);
    var res = await Promise.all([
      sb.from('orders').select('*, order_items(*), order_histories(*)').eq('id', id).maybeSingle(),
      sb.rpc('get_order_options'),
      sb.from('products').select('id, model_name').eq('is_active', true).order('model_name').limit(2000),
      sb.from('email_logs').select('status, created_at').eq('order_id', id).eq('template_key', 'order_received').order('created_at', { ascending: false }).limit(1),
    ]);
    var o = res[0].data, opts = res[1].data || {}, products = res[2].data || [], lastMail = (res[3].data || [])[0];
    if (!o) return setHtml(view, html`<p class="loading">발주를 찾을 수 없습니다.</p>`);
    var items = (o.order_items || []).sort(function (a, b) { return a.line_no - b.line_no; });
    var hs = (o.order_histories || []).sort(function (a, b) { return b.created_at.localeCompare(a.created_at); });
    var mailText = !lastMail ? '알림 메일 기록 없음' : lastMail.status === 'sent' ? '알림 메일 발송됨 ' + fmt.dateTime(lastMail.created_at) : '알림 메일 ' + (lastMail.status === 'failed' ? '실패' : '미발송') + ' (발송 로그 확인)';

    function withCurrent(list, cur) { var a = (list || []).slice(); if (cur && a.indexOf(cur) < 0) a.unshift(cur); return a; }
    var selects = [['country', '납품 국가', 'countries'], ['brand', '브랜드', 'brands'], ['shipping_method', '출고 방법', 'shipping_methods'], ['warehouse', '출하창고', 'warehouses']];

    setHtml(view, html`
      <div class="page-head"><div><p class="crumb"><a href="orders.html">발주내역 관리</a></p>
        <h1 class="num">${o.order_no} ${o.status === 'cancelled' ? html`<span class="badge badge-red">취소</span>` : ''}</h1>
        <p class="xs">${mailText}</p></div>
        <div class="row"><button type="button" class="btn btn-secondary" id="resend">알림 메일 재발송</button>
          <button type="button" class="btn btn-secondary" id="excel">발주서 EXCEL 다운로드</button></div></div>
      ${PO.orderSummary(o, true)}
      ${o.status !== 'cancelled' ? html`
      <div class="grid split mt-lg">
        <form class="panel pad stack" id="edit" novalidate>
          <div><h2>발주 수정</h2><p class="small sub mt-sm">저장하면 변경 전·후 내용이 이력에 남고 거래처 발주 상세에도 표시됩니다.</p></div>
          <div class="grid cols-4">${selects.map(function (s) {
            return html`<div><label class="label" for="e_${s[0]}">${s[1]}</label><select class="input" id="e_${s[0]}" name="${s[0]}">
              ${withCurrent(opts[s[2]], o[s[0]]).map(function (v) { return opt(v, v, o[s[0]]); })}</select></div>`;
          })}</div>
          <div class="grid cols-2">
            <div><label class="label" for="e_r">받는 사람</label><input class="input" id="e_r" name="recipient" value="${o.recipient}" maxlength="50"></div>
            <div><label class="label" for="e_p">연락처</label><input class="input" id="e_p" name="recipient_phone" value="${o.recipient_phone}" maxlength="15"></div>
          </div>
          <div><span class="label">배송지</span><div id="e_addr"></div></div>
          <datalist id="pnames">${products.map(function (p) { return html`<option value="${p.model_name}"></option>`; })}</datalist>
          <div class="table-wrap"><table class="table"><thead><tr><th>품목</th><th class="center">샘플</th><th class="right">수량</th><th></th></tr></thead>
            <tbody id="e_items"></tbody></table>
            <button type="button" class="btn btn-secondary btn-sm mt-sm" id="add-item">품목 추가</button></div>
          <div class="grid cols-2">
            <div><label class="label" for="e_dr">배송 요청사항</label><textarea class="input" id="e_dr" name="delivery_request" maxlength="1000">${o.delivery_request}</textarea></div>
            <div><label class="label" for="e_cr">주문자 요구사항</label><textarea class="input" id="e_cr" name="customer_request" maxlength="1000">${o.customer_request}</textarea></div>
          </div>
          <div><label class="label" for="e_reason">수정 사유</label><input class="input" id="e_reason" name="reason" maxlength="500" placeholder="거래처에도 표시됩니다"></div>
          <p class="msg" id="edit-msg" hidden></p>
          <div><button type="submit" class="btn btn-primary">수정 내용 저장</button></div>
        </form>
        <form class="panel pad stack-sm danger-zone" id="cancel" novalidate>
          <h2>발주 취소</h2>
          <p class="small sub">취소한 발주는 되돌릴 수 없으며, 취소 사유가 거래처 화면에 표시됩니다.</p>
          <textarea class="input" name="reason" maxlength="500" placeholder="취소 사유 (필수)" aria-label="취소 사유"></textarea>
          <p class="msg" id="cancel-msg" hidden></p>
          <div><button type="submit" class="btn btn-danger">발주 취소</button></div>
        </form>
      </div>` : ''}
      <section class="mt-lg"><h2>변경 이력</h2>
        ${hs.length ? html`<div class="panel table-wrap mt"><table class="table"><thead><tr><th>일시</th><th>구분</th><th>처리자</th><th>변경 내용</th><th>사유</th></tr></thead>
          <tbody>${hs.map(function (h) {
            return html`<tr><td class="num nowrap">${fmt.dateTime(h.created_at)}</td><td class="${raw(h.action === 'cancel' ? 'danger-text' : '')}">${h.action === 'cancel' ? '취소' : '수정'}</td>
              <td>${h.actor_name || '-'}</td><td>${PO.describeChanges(h.before, h.after).map(function (c) { return html`<div>${c}</div>`; })}</td><td class="sub">${h.reason || '-'}</td></tr>`;
          })}</tbody></table></div>` : html`<p class="small sub mt-sm">이력이 없습니다.</p>`}
      </section>`);

    $('#excel').addEventListener('click', function (e) {
      PO.busy(e.target, '만드는 중…', function () { return PO.apiDownload('order_excel', { order_id: o.id }, 'order.xlsx').catch(function (err) { PO.toast(err.message); }); });
    });
    $('#resend').addEventListener('click', function (e) {
      if (!confirm('내부 담당자와 공통 수신자에게 알림 메일을 다시 보낼까요?')) return;
      PO.busy(e.target, '보내는 중…', async function () {
        try { var r = await PO.api('order_mail', { order_id: o.id, resend: true }); PO.toast(r.skipped ? '수신자가 없어 보내지 않았습니다. 발송 로그를 확인해 주세요.' : '알림 메일을 보냈습니다.'); location.reload(); }
        catch (err) { PO.toast(err.message); }
      });
    });
    if (o.status === 'cancelled') return;

    // FN-25 수정
    var lines = items.map(function (i) { return { item_name: i.item_name, qty: String(i.qty), is_sample: i.is_sample }; });
    var byName = {}; products.forEach(function (p) { byName[p.model_name] = p.id; });
    PO.addressFields($('#e_addr'), { prefix: 'e_', defaults: o });
    function renderItems() {
      setHtml($('#e_items'), lines.map(function (l, idx) {
        return html`<tr data-i="${idx}"><td><input class="input" list="pnames" data-k="item_name" value="${l.item_name}" maxlength="100" aria-label="품목명"></td>
          <td class="center"><input type="checkbox" data-k="is_sample" ${raw(l.is_sample ? 'checked' : '')} aria-label="샘플"></td>
          <td><input class="input num right" data-k="qty" value="${l.qty}" maxlength="7" inputmode="numeric" aria-label="수량"></td>
          <td><button type="button" class="text-btn" data-del>삭제</button></td></tr>`;
      }));
    }
    var tb = $('#e_items');
    tb.addEventListener('input', function (e) {
      var l = lines[+e.target.closest('tr').dataset.i], k = e.target.dataset.k;
      if (k === 'qty') { e.target.value = e.target.value.replace(/\D/g, ''); l.qty = e.target.value; }
      if (k === 'item_name') l.item_name = e.target.value;
    });
    tb.addEventListener('change', function (e) { if (e.target.dataset.k === 'is_sample') lines[+e.target.closest('tr').dataset.i].is_sample = e.target.checked; });
    PO.on(tb, 'click', '[data-del]', function (e, t) { lines.splice(+t.closest('tr').dataset.i, 1); renderItems(); });
    $('#add-item').addEventListener('click', function () { lines.push({ item_name: '', qty: '1', is_sample: false }); renderItems(); });
    renderItems();

    $('#edit').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = PO.formValues(e.target), msg = $('#edit-msg');
      if (!v.recipient || !valid.phone(v.recipient_phone) || !valid.zip(v.e_zipcode) || !v.e_address) return PO.showMsg(msg, 'error', '받는 사람, 연락처, 주소를 확인해 주세요.');
      if (!lines.length) return PO.showMsg(msg, 'error', '품목이 1개 이상 필요합니다.');
      if (lines.some(function (l) { return !l.item_name.trim() || !(+l.qty >= 1); })) return PO.showMsg(msg, 'error', '품목명과 수량(1 이상)을 확인해 주세요.');
      PO.busy($('button[type=submit]', e.target), '저장 중…', async function () {
        var r = await sb.rpc('admin_update_order', {
          p_order_id: o.id, p_reason: v.reason || '',
          p: {
            country: v.country, brand: v.brand, shipping_method: v.shipping_method, warehouse: v.warehouse,
            recipient: v.recipient, recipient_phone: v.recipient_phone, zipcode: v.e_zipcode, address: v.e_address, address_detail: v.e_address_detail || '',
            delivery_request: v.delivery_request || '', customer_request: v.customer_request || '',
            items: lines.map(function (l) { return { product_id: byName[l.item_name.trim()] || null, item_name: l.item_name.trim(), qty: +l.qty, is_sample: l.is_sample }; }),
          },
        });
        if (r.error) return PO.showMsg(msg, 'error', PO.errMsg(r.error));
        PO.toast('수정 내용을 저장하고 이력에 남겼습니다.');
        location.reload();
      });
    });

    // FN-26 취소
    $('#cancel').addEventListener('submit', function (e) {
      e.preventDefault();
      var reason = PO.formValues(e.target).reason, msg = $('#cancel-msg');
      if (!reason) return PO.showMsg(msg, 'error', '취소 사유를 입력해 주세요.');
      if (!confirm('이 발주를 취소할까요?')) return;
      PO.busy($('button', e.target), '처리 중…', async function () {
        var r = await sb.rpc('admin_cancel_order', { p_order_id: o.id, p_reason: reason });
        if (r.error) return PO.showMsg(msg, 'error', PO.errMsg(r.error));
        PO.toast('발주를 취소했습니다.');
        location.reload();
      });
    });
  }, { auth: true, menu: 'orders.html' });
})();
