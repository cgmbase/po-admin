/* =====================================================================
   거래처 목록·검색 (FN-29)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);

  PO.page(async function (me, view) {
    var page = PO.pageFrom(query.get('page')), size = 30, qv = A.qget(query, 'q', 50);
    var status = A.P_STATUS[query.get('status')] ? query.get('status') : '';
    var active = ['y', 'n'].indexOf(query.get('active')) >= 0 ? query.get('active') : '';
    var qy = sb.from('partners').select('id, partner_code, company_name, biz_no, contact_name, status, is_active, manager_name, created_at', { count: 'exact' })
      .is('withdrawn_at', null).order('created_at', { ascending: false }).range((page - 1) * size, page * size - 1);
    if (qv) {
      var digits = qv.replace(/\D/g, '');
      qy = digits.length >= 3 && digits.length === qv.replace(/-/g, '').length ? qy.ilike('biz_no', '%' + digits + '%') : qy.ilike('company_name', PO.likePattern(qv));
    }
    if (status) qy = qy.eq('status', status);
    if (active) qy = qy.eq('is_active', active === 'y');
    var r = await qy, rows = r.data || [];
    setHtml(view, html`
      ${head('거래처 관리', fmt.num(r.count) + '곳', html`<a class="btn btn-primary" href="partner-new.html">거래처 직접 등록</a>`)}
      <form class="panel filters" id="f" role="search">
        <div><label class="label" for="q">기업명·사업자번호</label><input class="input" id="q" name="q" value="${qv}" maxlength="50"></div>
        <div><label class="label" for="status">승인 상태</label><select class="input" id="status" name="status">${opt('', '전체', status)}${opt('pending', '승인 대기', status)}${opt('approved', '승인', status)}${opt('rejected', '반려', status)}</select></div>
        <div><label class="label" for="active">활성 여부</label><select class="input" id="active" name="active">${opt('', '전체', active)}${opt('y', '활성', active)}${opt('n', '비활성', active)}</select></div>
        <button class="btn btn-primary">검색</button>
      </form>
      <div class="panel table-wrap mt"><table class="table"><thead><tr><th>코드</th><th>기업명</th><th>사업자등록번호</th><th>담당자</th><th>내부 담당자</th><th>상태</th><th>활성</th><th>신청일</th></tr></thead>
        <tbody>${rows.length ? rows.map(function (p) {
          return html`<tr><td class="num">${p.partner_code || '-'}</td><td><a class="strong blue-text" href="partner.html?id=${p.id}">${p.company_name}</a></td>
            <td class="num">${fmt.bizNo(p.biz_no)}</td><td>${p.contact_name}</td><td>${p.manager_name || html`<span class="sub">미지정</span>`}</td>
            <td><span class="badge ${raw(A.P_STATUS[p.status][1])}">${A.P_STATUS[p.status][0]}</span></td>
            <td>${p.is_active ? '활성' : html`<span class="sub">비활성</span>`}</td><td class="num">${fmt.date(p.created_at)}</td></tr>`;
        }) : html`<tr><td colspan="8" class="empty">조건에 맞는 거래처가 없습니다.</td></tr>`}</tbody></table></div>
      <div>${PO.pager(r.count || 0, page, size)}</div>`);
  }, { auth: true, menu: 'partners.html' });
})();
