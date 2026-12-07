/* =====================================================================
   사용자 접속 로그 (FN-45)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);
  var EVENTS = { login: '로그인', logout: '로그아웃', login_failed: '로그인 실패', login_blocked: '로그인 차단', password_reset_request: '비밀번호 재설정 요청', password_changed: '비밀번호 변경', find_id: 'ID 찾기', signup: '가입 신청' };
  var FAIL_DETAIL = { pending: '승인 대기', rejected: '반려', inactive: '비활성', no_partner: '거래처 없음', withdraw: '회원 탈퇴' };

  PO.page(async function (me, view) {
    var page = PO.pageFrom(query.get('page')), size = 50, email = A.qget(query, 'email', 254).toLowerCase();
    var event = EVENTS[query.get('event')] ? query.get('event') : '';
    var from = fmt.isYmd(query.get('from')) ? query.get('from') : '', to = fmt.isYmd(query.get('to')) ? query.get('to') : '';
    var qy = sb.from('access_logs').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range((page - 1) * size, page * size - 1);
    if (email) qy = qy.eq('email', email);
    if (event) qy = qy.eq('event', event);
    if (from) qy = qy.gte('created_at', from + 'T00:00:00+09:00');
    if (to) qy = qy.lte('created_at', to + 'T23:59:59+09:00');
    var r = await qy, rows = r.data || [];
    setHtml(view, html`
      ${head('사용자 접속 로그', fmt.num(r.count) + '건 · 1년 보관')}
      <form class="panel filters" id="f" role="search">
        <div><label class="label" for="email">이메일</label><input class="input" id="email" name="email" value="${email}"></div>
        <div><label class="label" for="event">구분</label><select class="input" id="event" name="event">${opt('', '전체', event)}${Object.keys(EVENTS).map(function (k) { return opt(k, EVENTS[k], event); })}</select></div>
        <div><label class="label" for="from">시작일</label><input class="input" id="from" name="from" type="date" value="${from}"></div>
        <div><label class="label" for="to">종료일</label><input class="input" id="to" name="to" type="date" value="${to}"></div>
        <button class="btn btn-primary">검색</button>
      </form>
      <div class="panel table-wrap mt"><table class="table"><thead><tr><th>일시</th><th>구분</th><th>이메일</th><th>IP</th><th>브라우저</th><th>비고</th></tr></thead>
        <tbody>${rows.length ? rows.map(function (l) {
          return html`<tr><td class="num nowrap">${fmt.dateTime(l.created_at)}</td>
            <td class="${raw(/fail|block/.test(l.event) ? 'danger-text' : '')}">${EVENTS[l.event] || l.event}</td><td>${l.email || '-'}</td>
            <td class="num">${l.ip}</td><td class="xs sub truncate ua">${l.user_agent}</td><td class="xs sub">${FAIL_DETAIL[l.detail] || l.detail || ''}</td></tr>`;
        }) : html`<tr><td colspan="6" class="empty">기록이 없습니다.</td></tr>`}</tbody></table></div>
      <div>${PO.pager(r.count || 0, page, size)}</div>`);
  }, { auth: true, menu: 'access-logs.html' });
})();
