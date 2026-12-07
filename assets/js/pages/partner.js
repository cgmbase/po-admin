/* =====================================================================
   거래처 상세: 승인·반려·수정·내부 담당자·삭제 (FN-30 ~ FN-34)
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
      sb.from('partners').select('*').eq('id', id).is('withdrawn_at', null).maybeSingle(),
      sb.from('profiles').select('id, name, email, is_active, created_at').eq('partner_id', id),
      sb.from('orders').select('id', { count: 'exact', head: true }).eq('partner_id', id),
    ]);
    var p = res[0].data;
    if (!p) return setHtml(view, html`<p class="loading">거래처를 찾을 수 없습니다.</p>`);
    setHtml(view, html`
      ${head(p.company_name, (p.partner_code || '코드 미부여') + ' · ' + fmt.bizNo(p.biz_no) + ' · 신청 ' + fmt.dateTime(p.created_at),
        html`<a class="btn btn-secondary" href="orders.html?partner=${p.id}">발주 ${res[2].count || 0}건 보기</a><a class="btn btn-secondary" href="partners.html">목록</a>`)}
      ${p.status === 'pending' ? html`<section class="panel pad stack-sm"><h2>가입 신청 검토</h2>
          <p class="small sub">승인하면 거래처코드가 부여되고 담당자(${p.contact_email})에게 결과 메일이 발송됩니다.</p>
          <textarea class="input" id="reject-reason" maxlength="500" placeholder="반려 사유 (반려 시 필수, 거래처 메일에 포함)" aria-label="반려 사유"></textarea>
          <p class="msg" id="dec-msg" hidden></p>
          <div class="row"><button type="button" class="btn btn-primary" data-decide="approved">승인</button><button type="button" class="btn btn-danger" data-decide="rejected">반려</button></div></section><div class="mt"></div>` : ''}
      ${p.status === 'rejected' ? html`<p class="msg msg-error">반려된 신청입니다. 사유: ${p.reject_reason}</p><div class="mt"></div>` : ''}
      <div class="grid split">
        <form class="panel pad-lg stack" id="pf" novalidate>${A.partnerFormFields(p, false)}
          <label class="check"><input type="checkbox" name="is_active" ${raw(p.is_active ? 'checked' : '')}><span>활성 (해제하면 로그인과 발주를 할 수 없습니다)</span></label>
          <p class="msg" id="pf-msg" hidden></p><div><button type="submit" class="btn btn-primary">거래처 정보 저장</button></div></form>
        <div class="stack">
          <section class="panel pad"><h2>사용자 계정</h2>
            <ul class="list">${(res[1].data || []).map(function (u) {
              return html`<li><div><p class="strong">${u.name || '-'} <span class="sub">${u.email}</span></p><p class="xs sub">생성 ${fmt.dateTime(u.created_at)} · ${u.is_active ? '사용 중' : '중지'}</p></div>
                <button type="button" class="btn btn-secondary btn-sm" data-reset="${u.email}">비밀번호 재설정 메일</button></li>`;
            })}</ul></section>
          <form class="panel pad stack-sm danger-zone" id="del" novalidate><h2>거래처 삭제</h2>
            <p class="small sub">발주 이력이 있으면 정보를 5년간 보관한 뒤 삭제합니다. 일시 중지는 왼쪽에서 활성을 해제하세요.</p>
            <input class="input" name="confirm" placeholder="확인: ${p.company_name}" aria-label="기업명 확인">
            <p class="msg" id="del-msg" hidden></p><div><button type="submit" class="btn btn-danger">거래처 삭제</button></div></form>
        </div>
      </div>`);
    PO.addressFields($('#p_addr'), { defaults: p });

    PO.on(view, 'click', '[data-decide]', function (e, t) {
      var status = t.dataset.decide, reason = ($('#reject-reason').value || '').trim().slice(0, 500), msg = $('#dec-msg');
      if (status === 'rejected' && !reason) return PO.showMsg(msg, 'error', '반려 사유를 입력해 주세요.');
      if (!confirm(status === 'approved' ? '가입을 승인할까요?' : '가입을 반려할까요?')) return;
      PO.busy(t, '처리 중…', async function () {
        var r = await sb.from('partners').update(status === 'approved' ? { status: status } : { status: status, reject_reason: reason })
          .eq('id', p.id).eq('status', 'pending').select('id');
        if (r.error || !(r.data || []).length) return PO.showMsg(msg, 'error', '이미 처리되었거나 처리할 수 없는 신청입니다.');
        try { await PO.api('partner_decision', { partner_id: p.id }); PO.toast((status === 'approved' ? '승인' : '반려') + '하고 안내 메일을 보냈습니다.'); }
        catch (err) { PO.toast((status === 'approved' ? '승인' : '반려') + '했지만 메일을 보내지 못했습니다: ' + err.message); }
        location.reload();
      });
    });
    $('#pf').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = PO.formValues(e.target), bad = A.checkPartnerForm(v, false);
      if (bad) return PO.showMsg($('#pf-msg'), 'error', bad);
      PO.busy($('button[type=submit]', e.target), '저장 중…', async function () {
        var r = await sb.from('partners').update({
          company_name: v.company_name.slice(0, 100), biz_no: v.biz_no.replace(/\D/g, ''), zipcode: v.zipcode, address: v.address,
          address_detail: (v.address_detail || '').slice(0, 200), contact_dept: v.contact_dept.slice(0, 50), contact_name: v.contact_name.slice(0, 50),
          contact_phone: v.contact_phone, manager_name: v.manager_name || null, manager_email: v.manager_email ? v.manager_email.toLowerCase() : null,
          is_active: e.target.is_active.checked,
        }).eq('id', p.id);
        PO.showMsg($('#pf-msg'), r.error ? 'error' : 'ok', r.error ? (r.error.code === '23505' ? '이미 등록된 사업자등록번호입니다.' : '저장하지 못했습니다. 입력값을 확인해 주세요.') : '거래처 정보를 저장했습니다.');
      });
    });
    PO.on(view, 'click', '[data-reset]', function (e, t) {
      PO.busy(t, '보내는 중…', async function () {
        await sb.auth.resetPasswordForEmail(t.dataset.reset, { redirectTo: (PO.config.PARTNER_SITE_URL || '').replace(/\/$/, '') + '/reset-password.html' });
        PO.toast('비밀번호 재설정 메일을 보냈습니다.');
      });
    });
    $('#del').addEventListener('submit', function (e) {
      e.preventDefault();
      var c = PO.formValues(e.target).confirm, msg = $('#del-msg');
      if (c !== p.company_name) return PO.showMsg(msg, 'error', '확인을 위해 기업명을 정확히 입력해 주세요.');
      if (!confirm('거래처를 삭제할까요? 계정이 삭제되어 로그인할 수 없습니다.')) return;
      PO.busy($('button', e.target), '삭제 중…', async function () {
        try { await PO.api('delete_partner', { partner_id: p.id, confirm: c }); PO.toast('거래처를 삭제했습니다.'); location.href = 'partners.html'; }
        catch (err) { PO.showMsg(msg, 'error', err.message); }
      });
    });
  }, { auth: true, menu: 'partners.html' });
})();
