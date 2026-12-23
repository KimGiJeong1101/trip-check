// 새 기능 시험: ?phase= 값에 따라 동작을 흉내 내고 결과를 #test-result에 쓴다
(async function () {
  const params = new URLSearchParams(location.search);
  const phase = params.get('phase');
  const results = [];
  const check = (name, ok, detail) => results.push((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined ? ' (' + detail + ')' : ''));
  const $ = (selector) => document.querySelector(selector);
  const rowOf = (name) => [...document.querySelectorAll('#checklist li')].find((li) => li.querySelector('span') && li.querySelector('span').textContent === name);
  const names = () => [...document.querySelectorAll('#checklist li span')].map((s) => s.textContent);
  const key = (element, k) => element.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  const optionTexts = () => [...$('#trips').options].map((o) => o.textContent);
  const pickTrip = (index) => { $('#trips').selectedIndex = index; $('#trips').dispatchEvent(new Event('change')); };
  const makeTrip = (answers) => {
    $('#new-trip').click();
    for (const answer of answers) {
      for (const a of [].concat(answer)) [...$('#choices').children].find((b) => b.textContent === a).click();
      $('#next').click();
    }
  };
  const dialogOpen = () => $('#small-dialog').open;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  try {
    if (phase === 'edit') {
      rowOf('휴대폰 충전기').querySelector('input[type=checkbox]').click();
      rowOf('휴대폰 충전기').querySelector('.edit-button').click();
      let input = $('#checklist .edit-input');
      check('수정 누르면 입력칸', !!input && input.value === '휴대폰 충전기', input && input.value);
      input.value = '  휴대폰 충전기 (C타입) ';
      key(input, 'Enter');
      check('Enter로 저장, 앞뒤 공백 제거', names().includes('휴대폰 충전기 (C타입)'));
      check('수정 후 체크 유지', rowOf('휴대폰 충전기 (C타입)').querySelector('input[type=checkbox]').checked);
      check('수정 후 그 항목 수정 버튼에 포커스', document.activeElement === rowOf('휴대폰 충전기 (C타입)').querySelector('.edit-button'));
      rowOf('이어폰').querySelector('.edit-button').click();
      input = $('#checklist .edit-input');
      input.value = '   ';
      key(input, 'Enter');
      check('빈 이름은 저장 안 되고 입력칸 유지', !!$('#checklist .edit-input') && !names().includes('   '));
      key($('#checklist .edit-input'), 'Escape');
      check('Esc로 취소하면 원래 이름', names().includes('이어폰') && !$('#checklist .edit-input'));
    } else if (phase === 'edit2') {
      check('새로고침 후 고친 이름 유지', names().includes('휴대폰 충전기 (C타입)'));
      check('새로고침 후 체크 유지', rowOf('휴대폰 충전기 (C타입)').querySelector('input[type=checkbox]').checked);
    } else if (phase === 'trip') {
      check('기존 체크리스트에선 여행 도구 숨김', $('#trip-tools').hidden);
      makeTrip(['해외', '여름', '3박', ['물놀이']]);
      makeTrip(['국내', '봄', '당일', ['관광']]);
      makeTrip(['국내', '겨울', '2박', ['스키']]);
      check('여행 3개 생성', optionTexts().length === 4, optionTexts().join(' / '));
      check('만든 여행에선 여행 도구 보임', !$('#trip-tools').hidden);
      pickTrip(2);
      $('#rename-trip').click();
      check('이름 바꾸기 창에 지금 이름', dialogOpen() && $('#small-dialog-input').value === '국내 · 봄 · 당일 · 관광', $('#small-dialog-input').value);
      $('#small-dialog-input').value = '  ';
      $('#small-dialog-ok').click();
      check('빈 이름이면 창 유지와 안내', dialogOpen() && $('#small-dialog-hint').textContent === '이름을 입력해 주세요.');
      $('#small-dialog-input').value = '제주 여행';
      key($('#small-dialog-input'), 'Enter');
      check('Enter로 저장되고 창 닫힘', !dialogOpen());
      check('선택 상자에 새 이름', optionTexts()[2] === '2. 제주 여행', optionTexts()[2]);
      check('요약에 새 이름', $('#summary').textContent === '제주 여행');
      $('#delete-trip').click();
      check('삭제 창 문구', $('#small-dialog-text').textContent.includes("'제주 여행' 여행을 지울까요?"));
      check('삭제 창은 취소 버튼에 포커스', document.activeElement === $('#small-dialog-cancel'));
      $('#small-dialog-cancel').click();
      check('취소하면 그대로', optionTexts().length === 4 && !dialogOpen());
      $('#delete-trip').click();
      $('#small-dialog-ok').click();
      check('삭제하면 목록에서 빠짐', optionTexts().length === 3 && !optionTexts().some((t) => t.includes('제주')), optionTexts().join(' / '));
      check('번호 다시 매김', optionTexts()[1].startsWith('1. ') && optionTexts()[2].startsWith('2. '), optionTexts().join(' / '));
      check('삭제 후 기존 체크리스트로', $('#trips').value === '' && $('#trip-tools').hidden);
      pickTrip(1);
      const first = document.querySelector('#checklist li');
      const oldName = first.querySelector('span').textContent;
      first.querySelector('.edit-button').click();
      $('#checklist .edit-input').value = oldName + ' 수정됨';
      key($('#checklist .edit-input'), 'Enter');
      check('여행 목록에서도 항목 수정', names().includes(oldName + ' 수정됨'), oldName);
      check('수정 후 추천 이유 유지', !!rowOf(oldName + ' 수정됨').querySelector('.reason'));
    } else if (phase === 'trip2') {
      check('새로고침 후 여행 2개', optionTexts().length === 3, optionTexts().join(' / '));
      check('새로고침 후 지운 여행 없음', !optionTexts().some((t) => t.includes('제주')));
      pickTrip(1);
      check('새로고침 후 여행 항목 수정 유지', names().some((n) => n.endsWith(' 수정됨')));
    } else if (phase === 'copy') {
      let copied = null;
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { copied = t; } } });
      $('#copy-button').click();
      await sleep(50);
      const lines = (copied || '').split('\n');
      check('첫 줄 제목', lines[0] === '[여행 체크리스트] 기존 체크리스트', lines[0]);
      check('둘째 줄 진행률', lines[1] === '0/16개 완료 (0%)', lines[1]);
      check('카테고리와 체크 표시', copied.includes('\n\n서류\n[ ] 신분증·여권\n'));
      check('성공 안내', $('#copy-status').textContent === '복사했어요. 카톡 등에 붙여넣으세요.');
      rowOf('신분증·여권').querySelector('input[type=checkbox]').click();
      $('#copy-button').click();
      await sleep(50);
      check('체크한 항목은 [v]', copied.includes('[v] 신분증·여권'));
      $('#filter-button').click();
      $('#copy-button').click();
      await sleep(50);
      check('남은 것만 보기면 남은 것만', copied.includes('(남은 것만)') && !copied.includes('신분증·여권') && copied.includes('[ ] 카드·현금'));
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('denied'); } } });
      $('#copy-button').click();
      await sleep(50);
      check('복사 실패하면 직접 복사 창', dialogOpen() && $('#small-dialog-textarea').value === copied && !$('#small-dialog-textarea').hidden && $('#small-dialog-input').hidden);
      check('직접 복사 창은 닫기 버튼만', $('#small-dialog-cancel').hidden && $('#small-dialog-ok').textContent === '닫기');
      $('#small-dialog-ok').click();
      await sleep(3100);
      check('성공 안내는 잠시 뒤 사라짐', $('#copy-status').textContent === '');
    } else if (phase === 'leave') {
      const sections = [...document.querySelectorAll('#leave-checks details')];
      const summaryText = (i) => sections[i].querySelector('summary').textContent;
      const boxes = (i) => [...sections[i].querySelectorAll('input[type=checkbox]')];
      check('점검 목록 2개, 처음엔 접힘', sections.length === 2 && sections.every((s) => !s.open));
      check('개수 표시', summaryText(0) === '집 나서기 전 점검 (0/7)' && summaryText(1) === '숙소 나서기 전 점검 (0/7)', summaryText(0) + ' / ' + summaryText(1));
      const progressBefore = $('#progress-text').textContent;
      boxes(0)[0].click();
      boxes(0)[3].click();
      boxes(1)[6].click();
      check('체크하면 개수 갱신', summaryText(0) === '집 나서기 전 점검 (2/7)' && summaryText(1) === '숙소 나서기 전 점검 (1/7)');
      check('짐 진행률은 그대로', $('#progress-text').textContent === progressBefore, progressBefore);
      sections[0].querySelector('.uncheck-all-button').click();
      check('모두 해제는 그 목록만', summaryText(0) === '집 나서기 전 점검 (0/7)' && summaryText(1) === '숙소 나서기 전 점검 (1/7)');
      boxes(0)[1].click();
      $('#uncheck-all-button').click();
      check('짐 체크 모두 해제는 점검 목록에 영향 없음', summaryText(0) === '집 나서기 전 점검 (1/7)');
      sections[1].open = true;
    } else if (phase === 'leave2') {
      const sections = [...document.querySelectorAll('#leave-checks details')];
      const checked = (i) => [...sections[i].querySelectorAll('input[type=checkbox]')].map((b) => b.checked);
      check('새로고침 후 점검 체크 유지', checked(0).join() === 'false,true,false,false,false,false,false' && checked(1)[6] === true, checked(0).join() + ' | ' + checked(1).join());
    } else if (phase === 'corrupt-both') {
      const message = $('#message');
      check('두 저장값이 깨지면 안내 둘 다 보임', !message.hidden && message.textContent.includes('저장된 목록을 읽지 못해') && message.textContent.includes('점검 목록의 체크 상태를 읽지 못해'), message.textContent);
      check('깨진 점검 목록은 모두 해제 상태', [...document.querySelectorAll('#leave-checks input')].every((b) => !b.checked));
    } else if (phase === 'shot-edit') {
      rowOf('보조배터리').querySelector('.edit-button').click();
    } else if (phase === 'shot-rename') {
      makeTrip(['해외', '여름', '3박', ['물놀이', '관광']]);
      $('#rename-trip').click();
    } else if (phase === 'shot-delete') {
      makeTrip(['해외', '여름', '3박', ['물놀이', '관광']]);
      $('#delete-trip').click();
    } else if (phase === 'shot-bottom') {
      makeTrip(['해외', '여름', '3박', ['물놀이', '관광']]);
      document.querySelectorAll('#leave-checks details').forEach((d) => { d.open = true; });
      document.querySelectorAll('#leave-checks input')[0].click();
      window.scrollTo(0, document.body.scrollHeight);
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
