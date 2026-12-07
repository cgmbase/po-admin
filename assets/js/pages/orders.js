/* =====================================================================
   발주내역 관리: 목록·검색·CSV (FN-22, FN-23, FN-28)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);

  PO.page(async function (me, view) {
    var f = A.orderFilters(query), page = PO.pageFrom(query.get('page')), size = 30;
    var res = await Promise.all([
      A.ordersQuery(f, 'id, order_no, order_date, partner_name, recipient, address, status').range((page - 1) * size, page * size - 1),
      A.partnerOptions(),
    ]);
    var rows = res[0].data || [];
    setHtml(view, html`
      ${head('발주내역 관리', '검색 결과 ' + fmt.num(res[0].count) + '건', html`<button type="button" class="btn btn-secondary" id="csv">CSV 다운로드</button>`)}
      <form class="panel filters" id="f" role="search">
        <div><label class="label" for="from">시작일</label><input class="input" id="from" name="from" type="date" value="${f.from}"></div>
        <div><label class="label" for="to">종료일</label><input class="input" id="to" name="to" type="date" value="${f.to}"></div>
        <div><label class="label" for="partner">거래처</label><select class="input" id="partner" name="partner">${opt('', '전체', f.partner)}
          ${res[1].map(function (p) { return opt(p.id, p.company_name, f.partner); })}</select></div>
        <div><label class="label" for="item">품목</label><input class="input" id="item" name="item" value="${f.item}" maxlength="50"></div>
        <div><label class="label" for="status">상태</label><select class="input" id="status" name="status">${opt('', '전체', f.status)}${opt('received', '접수', f.status)}${opt('cancelled', '취소', f.status)}</select></div>
        <button class="btn btn-primary">검색</button><a class="btn btn-secondary" href="orders.html">초기화</a>
      </form>
      <div class="panel table-wrap mt">
        <table class="table"><thead><tr><th>일자</th><th>발주번호</th><th>거래처</th><th>품목</th><th class="right">총 수량</th><th>납품처</th><th>상태</th></tr></thead>
        <tbody>${rows.length ? rows.map(function (o) {
          var it = o.order_items || [];
          return html`<tr><td class="num nowrap">${o.order_date}</td>
            <td class="nowrap"><a class="num strong blue-text" href="order.html?id=${o.id}">${o.order_no}</a></td>
            <td>${o.partner_name}</td>
            <td>${it[0] ? it[0].item_name : ''}${it.length > 1 ? html`<span class="sub"> 외 ${it.length - 1}건</span>` : ''}</td>
            <td class="right num">${fmt.num(it.reduce(function (s, i) { return s + i.qty; }, 0))}</td>
            <td class="sub truncate">${o.recipient} · ${o.address}</td>
            <td>${o.status === 'cancelled' ? html`<span class="danger-text">취소</span>` : '접수'}</td></tr>`;
        }) : html`<tr><td colspan="7" class="empty">조건에 맞는 발주가 없습니다.</td></tr>`}</tbody></table>
      </div>
      <div>${PO.pager(res[0].count || 0, page, size)}</div>`);

    // FN-28 CSV (품목 단위 행, 최대 5,000건)
    $('#csv').addEventListener('click', function (e) {
      PO.busy(e.target, '만드는 중…', async function () {
        var r = await A.ordersQuery(f, 'order_no, order_date, partner_code, partner_name, contact_name, country, brand, shipping_method, warehouse, recipient, recipient_phone, zipcode, address, address_detail, status').range(0, 4999);
        if (r.error) return PO.toast(PO.errMsg(r.error));
        var lines = [['발주일자', '발주번호', '거래처코드', '거래처명', '담당자', '납품국가', '브랜드', '출고방법', '출하창고', '품목', '수량', '샘플', '받는사람', '연락처', '우편번호', '주소', '상태']];
        (r.data || []).forEach(function (o) {
          (o.order_items || []).forEach(function (i) {
            lines.push([o.order_date, o.order_no, o.partner_code || '', o.partner_name, o.contact_name, o.country, o.brand, o.shipping_method, o.warehouse,
              i.item_name, i.qty, i.is_sample ? 'Y' : '', o.recipient, o.recipient_phone, o.zipcode, (o.address + ' ' + o.address_detail).trim(), o.status === 'cancelled' ? '취소' : '접수']);
          });
        });
        PO.downloadCsv(lines, 'orders_' + fmt.today() + '.csv');
      });
    });
  }, { auth: true, menu: 'orders.html' });
})();
