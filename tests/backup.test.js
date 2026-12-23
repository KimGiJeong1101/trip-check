// 백업 시험: ?phase= 값에 따라 동작을 흉내 내고 결과를 #test-result에 쓴다
(async function () {
  const params = new URLSearchParams(location.search);
  const phase = params.get('phase');
  const results = [];
  const check = (name, ok, detail) => results.push((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined ? ' (' + detail + ')' : ''));
  const $ = (selector) => document.querySelector(selector);
  const names = () => [...document.querySelectorAll('#checklist li span')].map((s) => s.textContent);
  const optionTexts = () => [...$('#trips').options].map((o) => o.textContent);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const KEYS = ['trip-check:v1', 'trip-check:v2', 'trip-check:leave:v1'];
  const add = (category, name) => {
    $(`#category-options input[value="${category}"]`).click();
    $('#name-input').value = name;
    $('#add-form button[type=submit]').click();
  };
  const makeTrip = (answers) => {
    $('#new-trip').click();
    for (const answer of answers) {
      for (const a of [].concat(answer)) [...$('#choices').children].find((b) => b.textContent === a).click();
      $('#next').click();
    }
  };
  // 파일 선택 창 대신 파일을 직접 넣는다. 시험용 Chrome은 시간을 빨리 감아서 파일 읽기보다 타이머가 먼저 끝날 수 있으므로,
  // 시간을 재지 않고 안내 문구가 바뀌거나 확인 창이 열릴 때까지 기다린다
  const chooseFile = async (text) => {
    const changed = new Promise((resolve) => {
      const observer = new MutationObserver(() => { observer.disconnect(); resolve(); });
      observer.observe($('#backup-status'), { childList: true, characterData: true, subtree: true });
      observer.observe($('#small-dialog'), { attributes: true, attributeFilter: ['open'] });
    });
    const transfer = new DataTransfer();
    transfer.items.add(new File([text], 'backup.json', { type: 'application/json' }));
    $('#import-input').files = transfer.files;
    $('#import-input').dispatchEvent(new Event('change'));
    await changed;
  };
  // 내려받기 대신 만들어진 파일 내용과 이름을 가로챈다
  const captureExport = async () => {
    let blob = null;
    let fileName = null;
    URL.createObjectURL = (b) => { blob = b; return 'blob:test'; };
    URL.revokeObjectURL = () => {};
    HTMLAnchorElement.prototype.click = function () { fileName = this.download; };
    $('#export-button').click();
    return { text: blob ? await blob.text() : null, fileName };
  };
  const sampleBackup = JSON.stringify({
    app: 'trip-check',
    version: 1,
    savedAt: '2026-01-02',
    data: {
      'trip-check:v1': JSON.stringify([{ id: 'a1', category: '서류', name: '백업 항목', checked: true }]),
      'trip-check:v2': JSON.stringify({ trips: [{ id: 't1', title: '백업 여행', items: [{ id: 'b1', category: '옷', name: '백업 여행 옷', checked: false }] }], active: '' }),
      'trip-check:leave:v1': JSON.stringify({ home: ['창문 닫기'], stay: [] }),
    },
  });
  const homeSummary = () => document.querySelector('#leave-checks summary').textContent;

  try {
    if (phase === 'export') {
      add('서류', '렌즈 세척액');
      makeTrip(['국내', '봄', '1박', ['관광']]);
      document.querySelector('#leave-checks input[type=checkbox]').click();
      const { text, fileName } = await captureExport();
      const backup = JSON.parse(text);
      check('앱 표시와 형식 버전', backup.app === 'trip-check' && backup.version === 1);
      check('저장 날짜 형식', /^\d{4}-\d{2}-\d{2}$/.test(backup.savedAt), backup.savedAt);
      check('파일 이름', fileName === `trip-check-backup-${backup.savedAt}.json`, fileName);
      check('세 저장값이 그대로 담김', KEYS.every((key) => backup.data[key] === localStorage.getItem(key) && backup.data[key] !== null));
      check('저장 안내', $('#backup-status').textContent === '백업 파일을 내려받았어요. 다운로드 폴더를 확인해 주세요.');
    } else if (phase === 'export-corrupt') {
      const { text } = await captureExport();
      const backup = JSON.parse(text);
      check('깨진 저장값도 그대로 담김', backup.data['trip-check:v1'] === '{broken', backup.data['trip-check:v1']);
      check('없는 저장값은 null', backup.data['trip-check:v2'] === null && backup.data['trip-check:leave:v1'] === null);
    } else if (phase === 'import') {
      if (!sessionStorage.getItem('imported')) {
        // 첫 실행: 파일을 골라 바꾸기를 누른다. 정상이면 페이지가 새로 불려 아래 결과는 화면에 남지 않는다
        sessionStorage.setItem('imported', '1');
        await chooseFile(sampleBackup);
        const text = $('#small-dialog-text').textContent;
        if (!$('#small-dialog').open || !text.includes('(2026-01-02 저장, 여행 1개)')) {
          results.push('FAIL 확인 창 문구 (' + text + ')');
        } else {
          $('#small-dialog-ok').click();
          await sleep(1000);
          results.push('FAIL 바꾸기 후 페이지가 새로 불리지 않음');
        }
      } else {
        check('기존 체크리스트가 백업 내용', names().join() === '백업 항목' && document.querySelector('#checklist input[type=checkbox]').checked, names().join());
        check('여행이 백업 내용', optionTexts().join(' / ') === '기존 체크리스트 / 1. 백업 여행', optionTexts().join(' / '));
        check('점검 목록이 백업 내용', homeSummary() === '집 나서기 전 점검 (1/7)', homeSummary());
      }
    } else if (phase === 'import2') {
      check('새로고침 후에도 백업 내용 유지', names().join() === '백업 항목' && optionTexts().length === 2);
    } else if (phase === 'import-cancel') {
      await chooseFile(sampleBackup);
      check('확인 창이 뜸', $('#small-dialog').open);
      $('#small-dialog-cancel').click();
      check('취소하면 그대로', names().length === 16 && optionTexts().length === 1 && KEYS.every((key) => localStorage.getItem(key) === null));
    } else if (phase === 'import-bad') {
      await chooseFile('{"hello":1}');
      check('다른 JSON 파일이면 안내', $('#backup-status').textContent === '백업 파일을 읽지 못했어요. 여행 체크리스트에서 저장한 파일인지 확인해 주세요.' && !$('#small-dialog').open);
      $('#backup-status').textContent = '';
      await chooseFile('이건 JSON이 아님');
      check('JSON이 아닌 파일이면 안내', $('#backup-status').textContent.startsWith('백업 파일을 읽지 못했어요') && !$('#small-dialog').open,
        '안내: ' + $('#backup-status').textContent + ' / 창 열림: ' + $('#small-dialog').open);
      check('잘못된 파일이면 저장값 그대로', KEYS.every((key) => localStorage.getItem(key) === null) && names().length === 16);
    } else if (phase === 'import-fail') {
      add('서류', '원래 항목');
      const before = KEYS.map((key) => localStorage.getItem(key));
      // 두 번째 저장값을 쓸 때 저장 공간이 부족한 것처럼 만든다
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'trip-check:v2') throw new DOMException('가득 참', 'QuotaExceededError');
        return originalSetItem.call(this, key, value);
      };
      await chooseFile(sampleBackup);
      $('#small-dialog-ok').click();
      await sleep(100);
      Storage.prototype.setItem = originalSetItem;
      check('저장 실패하면 안내', $('#backup-status').textContent === '백업을 불러오지 못했어요(저장 공간 부족 등). 지금 목록은 그대로예요.', $('#backup-status').textContent);
      check('저장 실패하면 원래 값으로 되돌림', KEYS.every((key, i) => localStorage.getItem(key) === before[i]));
    } else if (phase === 'shot-backup') {
      // 화면 캡처용(실행기는 돌리지 않음): 위쪽 목록을 치워 백업 칸이 보이게 한다
      document.querySelectorAll('#checklist .category').forEach((c) => c.remove());
      await captureExport();
    } else if (phase === 'shot-import') {
      await chooseFile(sampleBackup);
    }
  } catch (error) {
    results.push('FAIL 시험 중 오류: ' + error.message);
  }

  const pre = document.createElement('pre');
  pre.id = 'test-result';
  pre.textContent = results.join('\n');
  if (params.has('shot')) pre.hidden = true;
  document.body.append(pre);
})();
