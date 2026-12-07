/* =====================================================================
   관리자 로그인 (FN-02) + 비밀번호 재설정 메일 요청 (FN-03)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, $ = PO.$, valid = PO.valid, q = PO.q;
  var SITE = (PO.config.SITE_URL || location.origin).replace(/\/$/, '');
  var NOTICE = {
    forbidden: '관리자 권한이 없는 계정입니다. 거래처는 거래처 발주 사이트를 이용해 주세요.',
    inactive: '사용이 중지된 계정입니다. 최고 관리자에게 문의해 주세요.',
    idle: '30분 동안 사용하지 않아 자동으로 로그아웃되었습니다.',
    link: '링크가 만료되었거나 올바르지 않습니다. 다시 요청해 주세요.',
  };

  PO.page(async function () {
    if (PO.forwardTokenLink()) return;   // 메일 링크가 이 화면으로 온 경우
    var form = $('#login-form'), msg = $('#login-msg'), notice = $('#notice');
    var n = q('error') && NOTICE[q('error')];
    if (q('reset')) n = '비밀번호를 변경했습니다. 새 비밀번호로 로그인해 주세요.';
    if (n) PO.showMsg(notice, 'info', n);

    async function afterLogin(silent) {
      var r = await sb.rpc('after_login');
      var d = r.data || {};
      if (r.error || !d.ok || (d.role !== 'admin' && d.role !== 'super_admin')) {
        await sb.auth.signOut();
        var text = d.ok ? NOTICE.forbidden : NOTICE.inactive;
        return PO.showMsg(silent ? notice : msg, silent ? 'info' : 'error', text);
      }
      PO.markActive();
      var me;
      try { me = await PO.getProfile(); }
      catch (e) { return PO.showMsg(silent ? notice : msg, 'error', e.message + ' Supabase 권한 설정(03_권한보완.sql)을 확인해 주세요.'); }
      location.replace(PO.safeNext(q('next'), PO.firstPage(me)));
    }

    // 이미 로그인한 상태면 확인 후 이동
    var s = await sb.auth.getSession();
    if (s.data.session) await afterLogin(true);

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var v = PO.formValues(form), email = (v.email || '').toLowerCase();
      if (!valid.email(email) || !v.password) return PO.showMsg(msg, 'error', '이메일과 비밀번호를 입력해 주세요.');
      await PO.busy($('button[type=submit]', form), '로그인 중…', async function () {
        PO.showMsg(msg);
        var locked = await sb.rpc('login_precheck', { p_email: email });
        if (locked.data === true) {
          await sb.rpc('log_public_event', { p_event: 'login_blocked', p_email: email });
          return PO.showMsg(msg, 'error', '로그인 실패가 반복되어 15분 동안 로그인이 제한됩니다.');
        }
        var r = await sb.auth.signInWithPassword({ email: email, password: v.password.slice(0, 72) });
        if (r.error) {
          await sb.rpc('log_public_event', { p_event: 'login_failed', p_email: email });
          return PO.showMsg(msg, 'error', '이메일 또는 비밀번호가 올바르지 않습니다.');
        }
        await afterLogin(false);
      });
    });

    // 비밀번호 재설정 메일 (가입 여부가 드러나지 않도록 항상 같은 안내)
    var rf = $('#reset-req'), rm = $('#reset-req-msg');
    $('#show-reset').addEventListener('click', function () { rf.hidden = !rf.hidden; });
    rf.addEventListener('submit', async function (e) {
      e.preventDefault();
      var email = (PO.formValues(rf).email || '').toLowerCase();
      if (!valid.email(email)) return PO.showMsg(rm, 'error', '이메일 형식이 올바르지 않습니다.');
      await PO.busy($('button', rf), '보내는 중…', async function () {
        await sb.rpc('log_public_event', { p_event: 'password_reset_request', p_email: email });
        await sb.auth.resetPasswordForEmail(email, { redirectTo: SITE + '/reset-password.html' });
        PO.showMsg(rm, 'ok', '등록된 이메일이라면 비밀번호 재설정 링크를 보냈습니다.');
      });
    });
  });
})();
