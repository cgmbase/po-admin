/* =====================================================================
   제품 수정·삭제 (FN-35 ~ FN-38)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);

  PO.page(async function (me, view) {
    var id = query.get('id');
    if (!valid.uuid(id)) return setHtml(view, html`<p class="loading">대상을 찾을 수 없습니다.</p>`);
    var p = (await sb.from('products').select('*').eq('id', id).eq('is_active', true).maybeSingle()).data;
    if (!p) return setHtml(view, html`<p class="loading">제품을 찾을 수 없습니다.</p>`);
    setHtml(view, html`
      ${head(p.model_name, (p.brand || '-') + ' · ' + p.category, html`<a class="btn btn-secondary" href="products.html">목록</a>`)}
      <div class="grid split">
        <form class="panel pad stack-sm" id="pf" novalidate>${A.productForm(p)}<p class="msg" id="pf-msg" hidden></p>
          <div><button type="submit" class="btn btn-primary">변경 내용 저장</button></div></form>
        <section class="panel pad stack-sm danger-zone"><h2>제품 삭제</h2><p class="small sub">지난 발주 이력을 보존하기 위해 목록에서만 숨깁니다.</p>
          <div><button type="button" class="btn btn-danger" id="del">삭제</button></div></section>
      </div>`);
    $('#pf').addEventListener('submit', function (e) {
      e.preventDefault();
      var r = A.readProduct(e.target);
      if (r.err) return PO.showMsg($('#pf-msg'), 'error', r.err);
      PO.busy($('button[type=submit]', e.target), '저장 중…', async function () {
        var s = await sb.from('products').update(r.row).eq('id', p.id);
        PO.showMsg($('#pf-msg'), s.error ? 'error' : 'ok', s.error ? A.productSaveError(s.error) : '제품을 저장했습니다.');
      });
    });
    $('#del').addEventListener('click', function (e) {
      if (!confirm('이 제품을 삭제할까요?')) return;
      PO.busy(e.target, '삭제 중…', async function () {
        await sb.from('products').update({ is_active: false, is_orderable: false }).eq('id', p.id);
        PO.toast('제품을 삭제했습니다.');
        location.href = 'products.html';
      });
    });
  }, { auth: true, menu: 'products.html' });
})();
