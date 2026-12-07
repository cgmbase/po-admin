/* =====================================================================
   거래처 직접 등록 (FN-30)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);

  PO.page(async function (me, view) {
    setHtml(view, html`
      ${head('거래처 직접 등록', '등록하면 승인 상태로 만들어지고, 담당자 이메일로 비밀번호 설정 링크가 발송됩니다.', html`<a class="btn btn-secondary" href="partners.html">목록</a>`)}
      <form class="panel pad-lg stack" id="pf" novalidate>${A.partnerFormFields(null, true)}
        <p class="msg" id="pf-msg" hidden></p><div><button type="submit" class="btn btn-primary">등록하고 초대 메일 보내기</button></div></form>`);
    PO.addressFields($('#p_addr'));
    $('#pf').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = PO.formValues(e.target), bad = A.checkPartnerForm(v, true);
      if (bad) return PO.showMsg($('#pf-msg'), 'error', bad);
      PO.busy($('button[type=submit]', e.target), '등록 중…', async function () {
        try { var r = await PO.api('invite_partner', v); PO.toast('거래처를 등록하고 초대 메일을 보냈습니다.'); location.href = 'partner.html?id=' + r.partner_id; }
        catch (err) { PO.showMsg($('#pf-msg'), 'error', err.message); }
      });
    });
  }, { auth: true, menu: 'partners.html' });
})();
