/* =====================================================================
   이메일 발송 로그 (FN-44, FN-46)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);
  var MAIL_STATUS = { sent: ['성공', 'ok-text'], failed: ['실패', 'danger-text'], skipped: ['미발송', 'sub'] };
  var MAIL_KEYS = { order_received: '발주 접수', partner_approved: '가입 승인', partner_rejected: '가입 반려' };

  PO.page(async function (me, view) {
    var page = PO.pageFrom(query.get('page')), size = 50, status = MAIL_STATUS[query.get('status')] ? query.get('status') : '';
    var qy = sb.from('email_logs').select('*, orders(order_no)', { count: 'exact' }).order('created_at', { ascending: false }).range((page - 1) * size, page * size - 1);
    if (status) qy = qy.eq('status', status);
    var r = await qy, rows = r.data || [];
    setHtml(view, html`
      ${head('이메일 발송 로그', fmt.num(r.count) + '건')}
      <form class="row-end" id="f" role="search"><div><label class="label" for="status">결과</label>
        <select class="input" id="status" name="status">${opt('', '전체', status)}${Object.keys(MAIL_STATUS).map(function (k) { return opt(k, MAIL_STATUS[k][0], status); })}</select></div>
        <button class="btn btn-secondary">조회</button></form>
      <div class="panel table-wrap mt"><table class="table"><thead><tr><th>일시</th><th>종류</th><th>발주번호</th><th>수신자</th><th>제목</th><th>결과</th></tr></thead>
        <tbody>${rows.length ? rows.map(function (l) {
          var s = MAIL_STATUS[l.status] || ['-', ''];
          return html`<tr><td class="num nowrap">${fmt.dateTime(l.created_at)}</td><td>${MAIL_KEYS[l.template_key] || l.template_key}</td>
            <td>${l.order_id ? html`<a class="num link" href="order.html?id=${l.order_id}">${l.orders ? l.orders.order_no : '보기'}</a>` : '-'}</td>
            <td class="xs">${(l.recipients || []).join(', ') || '-'}</td><td class="truncate">${l.subject}</td>
            <td class="${raw(s[1])}">${s[0]}${l.error ? html`<div class="xs sub">${l.error}</div>` : ''}</td></tr>`;
        }) : html`<tr><td colspan="6" class="empty">기록이 없습니다.</td></tr>`}</tbody></table></div>
      <div>${PO.pager(r.count || 0, page, size)}</div>`);
  }, { auth: true, menu: 'mail-logs.html' });
})();
