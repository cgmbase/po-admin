/* =====================================================================
   제품 목록·추가·엑셀 다운로드 (FN-35 ~ FN-39)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);

  PO.page(async function (me, view) {
    var page = PO.pageFrom(query.get('page')), size = 50, qv = A.qget(query, 'q', 50), brand = A.qget(query, 'brand', 50);
    var orderable = ['y', 'n'].indexOf(query.get('orderable')) >= 0 ? query.get('orderable') : '';
    var qy = sb.from('products').select('*', { count: 'exact' }).eq('is_active', true).order('brand').order('model_name').range((page - 1) * size, page * size - 1);
    if (qv) qy = qy.ilike('model_name', PO.likePattern(qv));
    if (brand) qy = qy.eq('brand', brand);
    if (orderable) qy = qy.eq('is_orderable', orderable === 'y');
    var res = await Promise.all([qy, sb.rpc('get_order_options')]);
    var rows = res[0].data || [], brands = (res[1].data || {}).brands || [];
    setHtml(view, html`
      ${head('제품 관리', fmt.num(res[0].count) + '개', html`<a class="btn btn-secondary" href="products-import.html">엑셀 일괄 등록</a><button type="button" class="btn btn-secondary" id="export">목록 엑셀 다운로드</button>`)}
      <div class="grid split">
        <div>
          <form class="panel filters" id="f" role="search">
            <div><label class="label" for="q">모델명</label><input class="input" id="q" name="q" value="${qv}" maxlength="50"></div>
            <div><label class="label" for="brand">브랜드</label><select class="input" id="brand" name="brand">${opt('', '전체', brand)}${brands.map(function (b) { return opt(b, b, brand); })}</select></div>
            <div><label class="label" for="orderable">발주 가능</label><select class="input" id="orderable" name="orderable">${opt('', '전체', orderable)}${opt('y', '가능', orderable)}${opt('n', '불가', orderable)}</select></div>
            <button class="btn btn-primary">검색</button>
          </form>
          <div class="panel table-wrap mt"><table class="table"><thead><tr><th>브랜드</th><th>모델명</th><th>카테고리</th><th class="right">MOQ</th><th class="right">주문 단위</th><th>샘플</th><th>발주</th></tr></thead>
            <tbody>${rows.length ? rows.map(function (p) {
              return html`<tr><td>${p.brand || '-'}</td><td><a class="strong blue-text" href="product.html?id=${p.id}">${p.model_name}</a></td><td>${p.category}</td>
                <td class="right num">${fmt.num(p.moq)}</td><td class="right num">${fmt.num(p.order_unit)}</td>
                <td>${p.sample_allowed ? '가능' + (p.sample_max_qty ? ' (최대 ' + fmt.num(p.sample_max_qty) + ')' : '') : html`<span class="sub">불가</span>`}</td>
                <td>${p.is_orderable ? '가능' : html`<span class="danger-text">불가</span>`}</td></tr>`;
            }) : html`<tr><td colspan="7" class="empty">등록된 제품이 없습니다. 오른쪽에서 추가하거나 엑셀로 일괄 등록하세요.</td></tr>`}</tbody></table></div>
          <div>${PO.pager(res[0].count || 0, page, size)}</div>
        </div>
        <form class="panel pad stack-sm" id="pf" novalidate><h2>제품 추가</h2>${A.productForm(null)}
          <p class="msg" id="pf-msg" hidden></p><button type="submit" class="btn btn-primary btn-block">제품 추가</button></form>
      </div>`);
    $('#pf').addEventListener('submit', function (e) {
      e.preventDefault();
      var r = A.readProduct(e.target);
      if (r.err) return PO.showMsg($('#pf-msg'), 'error', r.err);
      PO.busy($('button[type=submit]', e.target), '저장 중…', async function () {
        var s = await sb.from('products').insert(r.row);
        if (s.error) return PO.showMsg($('#pf-msg'), 'error', A.productSaveError(s.error));
        PO.toast('제품을 추가했습니다.');
        location.reload();
      });
    });
    $('#export').addEventListener('click', function (e) {
      PO.busy(e.target, '만드는 중…', async function () {
        var all = (await sb.from('products').select('*').eq('is_active', true).order('brand').order('model_name').limit(10000)).data || [];
        await A.writeXlsx('products_' + fmt.today() + '.xlsx', [A.IMPORT_HEADERS].concat(all.map(function (p) {
          return [p.model_name, p.category, p.brand, p.moq, p.order_unit, p.sample_allowed ? 'Y' : 'N', p.sample_max_qty || '', p.sample_note, p.is_orderable ? 'Y' : 'N'];
        })));
      });
    });
  }, { auth: true, menu: 'products.html' });
})();
