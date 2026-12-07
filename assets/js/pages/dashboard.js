/* =====================================================================
   대시보드 (FN-19 ~ FN-21)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);

  PO.page(async function (me, view) {
    var today = fmt.today();
    var from = fmt.isYmd(query.get('from')) ? query.get('from') : fmt.addDays(today, -29);
    var to = fmt.isYmd(query.get('to')) ? query.get('to') : today;
    var partner = valid.uuid(query.get('partner')) ? query.get('partner') : null;
    var item = A.qget(query, 'item', 50);
    var res = await Promise.all([
      sb.rpc('admin_order_stats', { p_from: from, p_to: to, p_partner: partner, p_item: item || null }),
      A.partnerOptions(),
      sb.from('partners').select('id, company_name, contact_name, created_at', { count: 'exact' }).eq('status', 'pending').is('withdrawn_at', null).order('created_at').limit(5),
      sb.from('orders').select('id, order_no, partner_name, status, order_items(qty)').order('created_at', { ascending: false }).limit(8),
    ]);
    var st = res[0].data || {}, pend = res[2];
    function bars(rows, unit) {
      if (!rows || !rows.length) return html`<p class="small sub mt-sm">해당 기간 데이터가 없습니다.</p>`;
      var max = Math.max.apply(null, rows.map(function (r) { return r.v; }).concat(1));
      return html`<ul class="bars">${rows.map(function (r) {
        return html`<li><span class="truncate">${r.label}</span><span class="track"><span class="fill" data-w="${Math.round(r.v / max * 100)}"></span></span><span class="num sub">${fmt.num(r.v)}${unit}</span></li>`;
      })}</ul>`;
    }
    setHtml(view, html`
      ${head('대시보드')}
      ${res[0].error ? html`<p class="msg msg-error">${PO.errMsg(res[0].error)}</p>` : ''}
      <section class="grid cols-3">
        ${[['오늘 발주', st.today], ['이번 달 발주', st.month], ['승인 대기 거래처', pend.count]].map(function (s) {
          return html`<div class="panel stat"><p class="small sub">${s[0]}</p><p class="value num">${fmt.num(s[1])}<small>건</small></p></div>`;
        })}
      </section>
      <section class="panel mt">
        <form class="filters" id="f" role="search">
          <div><label class="label" for="from">시작일</label><input class="input" type="date" id="from" name="from" value="${from}"></div>
          <div><label class="label" for="to">종료일</label><input class="input" type="date" id="to" name="to" value="${to}"></div>
          <div><label class="label" for="partner">거래처</label><select class="input" id="partner" name="partner">${opt('', '전체', partner || '')}
            ${res[1].map(function (p) { return opt(p.id, p.company_name, partner); })}</select></div>
          <div><label class="label" for="item">품목</label><input class="input" id="item" name="item" value="${item}" maxlength="50" placeholder="모델명"></div>
          <button class="btn btn-secondary">적용</button>
        </form>
        <div class="pad">
          <p class="small"><span class="num">${from} ~ ${to}</span> 발주 <strong class="num blue-text">${fmt.num(st.range)}</strong>건 (취소 제외)</p>
          <div class="grid cols-2 mt">
            <div><h3 class="sub">거래처별 상위 5</h3>${bars((st.by_partner || []).map(function (r) { return { label: r.name, v: r.count }; }), '건')}</div>
            <div><h3 class="sub">품목별 수량 상위 5</h3>${bars((st.by_item || []).map(function (r) { return { label: r.name, v: r.qty }; }), '개')}</div>
          </div>
        </div>
      </section>
      <div class="grid cols-2 mt">
        <section class="panel pad"><div class="between"><h2>승인 대기 거래처</h2><a class="link small" href="partners.html?status=pending">전체 보기</a></div>
          <ul class="list">${(pend.data || []).length ? pend.data.map(function (p) {
            return html`<li><a href="partner.html?id=${p.id}" class="strong">${p.company_name} <span class="sub">· ${p.contact_name}</span></a><span class="num xs sub">${fmt.dateTime(p.created_at)}</span></li>`;
          }) : html`<li class="sub">대기 중인 신청이 없습니다.</li>`}</ul></section>
        <section class="panel pad"><div class="between"><h2>최근 발주</h2><a class="link small" href="orders.html">전체 보기</a></div>
          <ul class="list">${(res[3].data || []).length ? res[3].data.map(function (o) {
            var qty = (o.order_items || []).reduce(function (s, i) { return s + i.qty; }, 0);
            return html`<li><a href="order.html?id=${o.id}" class="truncate"><span class="num strong">${o.order_no}</span> <span class="sub">· ${o.partner_name}</span>
              ${o.status === 'cancelled' ? html` <span class="xs danger-text">취소</span>` : ''}</a><span class="num sub nowrap">${fmt.num(qty)}개</span></li>`;
          }) : html`<li class="sub">발주가 없습니다.</li>`}</ul></section>
      </div>`);
    $$('[data-w]', view).forEach(function (el) { el.style.width = el.dataset.w + '%'; });
  }, { auth: true, menu: 'dashboard.html' });
})();
