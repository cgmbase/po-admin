/* =====================================================================
   제품 엑셀 일괄 등록 (FN-39)
   ===================================================================== */
(function () {
  'use strict';
  var sb = PO.sb, html = PO.html, raw = PO.raw, setHtml = PO.setHtml, $ = PO.$, $$ = PO.$$, fmt = PO.fmt, valid = PO.valid;
  var head = PO.head, opt = PO.opt, A = PO.admin;
  var query = new URLSearchParams(location.search);

  PO.page(async function (me, view) {
    setHtml(view, html`
      ${head('제품 엑셀 일괄 등록', null, html`<a class="btn btn-secondary" href="products.html">목록</a>`)}
      <div class="panel pad-lg stack">
        <ol class="small stack-sm">
          <li><button type="button" class="link" id="tpl">템플릿 파일</button>을 내려받습니다.</li>
          <li>한 행에 제품 하나씩 입력합니다. 브랜드와 모델명이 같은 제품이 있으면 수정, 없으면 새로 등록합니다.</li>
          <li>저장한 파일을 업로드합니다. 오류가 있는 행이 하나라도 있으면 아무것도 반영하지 않고 오류 행을 알려드립니다.</li>
        </ol>
        <form id="imp" class="stack-sm" novalidate>
          <input class="input" type="file" name="file" accept=".xlsx" aria-label="엑셀 파일">
          <p class="msg pre" id="imp-msg" hidden></p>
          <div><button type="submit" class="btn btn-primary">업로드하고 반영</button></div>
        </form>
      </div>`);
    $('#tpl').addEventListener('click', function () {
      A.writeXlsx('product_template.xlsx', [A.IMPORT_HEADERS, ['LUXX-27G-38', '니들', 'LUXX', 100, 100, 'Y', 10, '', 'Y']]);
    });
    $('#imp').addEventListener('submit', function (e) {
      e.preventDefault();
      var file = e.target.file.files[0], msg = $('#imp-msg');
      if (!file) return PO.showMsg(msg, 'error', '엑셀 파일을 선택해 주세요.');
      if (file.size > 2 * 1024 * 1024) return PO.showMsg(msg, 'error', '파일은 2MB 이하만 업로드할 수 있습니다.');
      if (!/\.xlsx$/i.test(file.name)) return PO.showMsg(msg, 'error', '.xlsx 파일만 업로드할 수 있습니다.');
      PO.busy($('button[type=submit]', e.target), '반영 중…', async function () {
        var buf = await file.arrayBuffer(), b = new Uint8Array(buf);
        if (!(b[0] === 0x50 && b[1] === 0x4b)) return PO.showMsg(msg, 'error', '올바른 엑셀(.xlsx) 파일이 아닙니다.');
        var X = await A.loadExcel(), wb = new X.Workbook();
        try { await wb.xlsx.load(buf); } catch (err) { return PO.showMsg(msg, 'error', '엑셀 파일을 읽지 못했습니다.'); }
        var ws = wb.worksheets[0];
        if (!ws) return PO.showMsg(msg, 'error', '시트가 없습니다.');
        if (ws.rowCount - 1 > 2000) return PO.showMsg(msg, 'error', '한 번에 2,000행까지 처리할 수 있습니다.');
        function cell(row, i) {
          var v = row.getCell(i).value;
          if (v && typeof v === 'object') v = 'result' in v ? v.result : 'text' in v ? v.text : '';
          return String(v == null ? '' : v).trim();
        }
        function yn(v, d) { return v === '' ? d : /^(y|yes|o|가능|true|1)$/i.test(v); }
        var good = [], errors = [];
        ws.eachRow(function (row, n) {
          if (n === 1 || (!cell(row, 1) && !cell(row, 2))) return;
          var r = {
            model_name: cell(row, 1).slice(0, 100), category: cell(row, 2).slice(0, 50), brand: cell(row, 3).slice(0, 50),
            moq: parseInt(cell(row, 4) || '1', 10), order_unit: parseInt(cell(row, 5) || '1', 10), sample_allowed: yn(cell(row, 6), true),
            sample_max_qty: cell(row, 7) ? parseInt(cell(row, 7), 10) : null, sample_note: cell(row, 8).slice(0, 200), is_orderable: yn(cell(row, 9), true),
          };
          var err = !r.model_name ? '모델명 없음' : !r.category ? '카테고리 없음' : !(r.moq >= 1) ? 'MOQ 오류' : !(r.order_unit >= 1) ? '주문단위 오류'
            : r.sample_max_qty !== null && !(r.sample_max_qty >= 1) ? '샘플최대수량 오류' : '';
          if (err) errors.push(n + '행: ' + err); else good.push(r);
        });
        if (errors.length) return PO.showMsg(msg, 'error', '오류가 있어 반영하지 않았습니다.\n' + errors.slice(0, 20).join('\n') + (errors.length > 20 ? '\n외 ' + (errors.length - 20) + '건' : ''));
        if (!good.length) return PO.showMsg(msg, 'error', '등록할 행이 없습니다.');
        var ins = 0, upd = 0;
        for (var i = 0; i < good.length; i++) {
          var p = good[i];
          var ex = (await sb.from('products').select('id').eq('brand', p.brand).eq('model_name', p.model_name).eq('is_active', true).maybeSingle()).data;
          var s = ex ? await sb.from('products').update(p).eq('id', ex.id) : await sb.from('products').insert(p);
          if (s.error) return PO.showMsg(msg, 'error', p.model_name + ' 저장 중 오류가 발생했습니다. (' + (ins + upd) + '건 반영됨)');
          if (ex) upd++; else ins++;
        }
        PO.showMsg(msg, 'ok', '신규 ' + ins + '건, 수정 ' + upd + '건을 반영했습니다.');
      });
    });
  }, { auth: true, menu: 'products.html' });
})();
