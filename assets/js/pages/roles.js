/* =====================================================================
   권한 설정 (FN-34, FN-48)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);

  PO.page(async function (me, view) {
    var rows = (await sb.from('profiles').select('id, name, email, role, permissions, is_active').in('role', ['admin', 'super_admin']).order('created_at')).data || [];
    var isSuper = me.role === 'super_admin', perms = Object.keys(PO.PERM_LABELS);
    function permBoxes(a, disabled) {
      return perms.map(function (p) {
        return html`<label class="check"><input type="checkbox" name="permissions" value="${p}" ${raw(a && (a.role === 'super_admin' || (a.permissions || []).indexOf(p) >= 0) ? 'checked' : '')} ${raw(disabled ? 'disabled' : '')}><span>${PO.PERM_LABELS[p]}</span></label>`;
      });
    }
    setHtml(view, html`
      ${head('권한 설정', isSuper ? '관리자별로 접근할 수 있는 메뉴를 지정합니다.' : '권한 변경은 최고 관리자만 할 수 있습니다.')}
      <div class="grid split">
        <div class="stack-sm">${rows.map(function (a) {
          var self = a.id === me.id;
          if (!isSuper) return html`<div class="panel pad small"><p class="strong">${a.name || '-'} <span class="sub">${a.email}</span></p>
            <p class="sub mt-sm">${a.role === 'super_admin' ? '최고 관리자 (전체 메뉴)' : (a.permissions || []).map(function (p) { return PO.PERM_LABELS[p]; }).join(', ') || '권한 없음'}</p></div>`;
          return html`<form class="panel pad stack-sm" data-admin="${a.id}" novalidate>
            <div class="row"><input class="input input-sm" name="name" value="${a.name}" maxlength="50" aria-label="이름" ${raw(self ? 'disabled' : '')}>
              <span class="small sub">${a.email}</span>
              <select class="input input-sm" name="role" aria-label="역할" ${raw(self ? 'disabled' : '')}>${opt('admin', '관리자', a.role)}${opt('super_admin', '최고 관리자', a.role)}${opt('partner', '권한 회수', a.role)}</select>
              <label class="check"><input type="checkbox" name="is_active" ${raw(a.is_active ? 'checked' : '')} ${raw(self ? 'disabled' : '')}><span>사용</span></label></div>
            <div class="row">${permBoxes(a, self)}</div>
            ${self ? html`<p class="xs sub">본인 계정은 다른 최고 관리자가 변경할 수 있습니다.</p>` : html`<div class="row"><button type="submit" class="btn btn-secondary btn-sm">저장</button><p class="msg" hidden></p></div>`}
          </form>`;
        })}</div>
        ${isSuper ? html`<form class="panel pad stack-sm" id="inv" novalidate><h2>관리자 초대</h2>
          <input class="input" name="name" placeholder="이름" maxlength="50" aria-label="이름">
          <input class="input" name="email" type="email" placeholder="이메일" maxlength="254" aria-label="이메일">
          <fieldset class="grid cols-2"><legend class="label">메뉴 권한</legend>${permBoxes(null, false)}</fieldset>
          <p class="msg" id="inv-msg" hidden></p><div><button type="submit" class="btn btn-primary">초대 메일 보내기</button></div></form>` : ''}
      </div>`);
    if (!isSuper) return;
    $$('form[data-admin]', view).forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = PO.formValues(f), m = $('.msg', f);
        var chosen = [].concat(v.permissions || []).filter(function (p) { return perms.indexOf(p) >= 0; });
        PO.busy($('button', f), '저장 중…', async function () {
          var r = await sb.from('profiles').update({ role: v.role, permissions: v.role === 'admin' ? chosen : [], is_active: f.is_active.checked, name: (v.name || '').slice(0, 50) }).eq('id', f.dataset.admin);
          PO.showMsg(m, r.error ? 'error' : 'ok', r.error ? PO.errMsg(r.error, '저장하지 못했습니다.') : '저장했습니다.');
        });
      });
    });
    $('#inv').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = PO.formValues(e.target), m = $('#inv-msg');
      var chosen = [].concat(v.permissions || []);
      if (!v.name || !valid.email((v.email || '').toLowerCase())) return PO.showMsg(m, 'error', '이름과 이메일을 확인해 주세요.');
      if (!chosen.length) return PO.showMsg(m, 'error', '메뉴 권한을 1개 이상 선택해 주세요.');
      PO.busy($('button', e.target), '보내는 중…', async function () {
        try { await PO.api('invite_admin', { name: v.name, email: v.email.toLowerCase(), permissions: chosen }); PO.toast('초대 메일을 보냈습니다.'); location.reload(); }
        catch (err) { PO.showMsg(m, 'error', err.message); }
      });
    });
  }, { auth: true, menu: 'roles.html' });
})();
