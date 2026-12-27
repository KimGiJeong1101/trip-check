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
  // 줄 끝 ⋯ 메뉴를 열고 고치기(edit)나 삭제(delete)를 누른다
  const openMenu = (li, action) => { li.querySelector('.more-button').click(); $('#item-' + action).click(); };
  // 물건 추가 창의 카테고리·챙길 때 버튼(라디오)을 고른다
  const pickOption = (group, value) => $(`#${group}-options input[value="${value}"]`).click();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  try {
    if (phase === 'edit') {
      rowOf('휴대폰 충전기').querySelector('input[type=checkbox]').click();
      openMenu(rowOf('휴대폰 충전기'), 'edit');
      let input = $('#checklist .edit-input');
      check('수정 누르면 입력칸', !!input && input.value === '휴대폰 충전기', input && input.value);
      input.value = '  휴대폰 충전기 (C타입) ';
      key(input, 'Enter');
      check('Enter로 저장, 앞뒤 공백 제거', names().includes('휴대폰 충전기 (C타입)'));
      check('수정 후 체크 유지', rowOf('휴대폰 충전기 (C타입)').querySelector('input[type=checkbox]').checked);
      check('수정 후 그 항목 ⋯ 버튼에 포커스', document.activeElement === rowOf('휴대폰 충전기 (C타입)').querySelector('.more-button'));
      openMenu(rowOf('이어폰'), 'edit');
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
      openMenu(first, 'edit');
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
    } else if (phase === 'my-items-none') {
      $('#new-trip').click();
      for (const a of ['국내', '봄', '당일']) { [...$('#choices').children].find((b) => b.textContent === a).click(); $('#next').click(); }
      check('직접 추가한 물건이 없으면 안내에 개수 없음', $('#hint').textContent === '여러 가지를 함께 고를 수 있어요.', $('#hint').textContent);
    } else if (phase === 'my-items') {
      const add = (category, name) => {
        pickOption('category', category);
        $('#name-input').value = name;
        $('#add-form button[type=submit]').click();
      };
      // 기존 체크리스트: 직접 추가 2개(하나는 물놀이 추천과 이름이 같음), 기본 항목 이름 고치기 1개
      add('옷', '여행용 베개');
      add('전자기기', '방수팩');
      openMenu(rowOf('휴대폰 충전기'), 'edit');
      $('#checklist .edit-input').value = '휴대폰 충전기 (C타입)';
      key($('#checklist .edit-input'), 'Enter');
      // 여행 A: 직접 추가 2개(하나는 기존 체크리스트와 이름이 같음)
      makeTrip(['국내', '여름', '1박', ['관광']]);
      add('세면도구', '렌즈 세척액');
      add('옷', '여행용 베개');
      // 여행 B: 마지막 단계에서 안내를 보고 만든다
      $('#new-trip').click();
      for (const a of ['국내', '겨울', '2박']) { [...$('#choices').children].find((b) => b.textContent === a).click(); $('#next').click(); }
      [...$('#choices').children].find((b) => b.textContent === '물놀이').click();
      check('안내에 직접 추가한 물건 개수', $('#hint').textContent === '여러 가지를 함께 고를 수 있어요. 지난 목록에서 직접 추가한 물건 3개도 함께 넣어요.', $('#hint').textContent);
      $('#next').click();
      const trip = trips.find((t) => t.id === $('#trips').value);
      const mine = trip.items.filter((item) => item.reason === '내가 추가');
      check('직접 추가한 물건이 "내가 추가"로 들어감', mine.map((item) => item.name).sort().join() === ['렌즈 세척액', '여행용 베개', '휴대폰 충전기 (C타입)'].sort().join(), mine.map((item) => item.name).join());
      check('카테고리 유지', mine.find((item) => item.name === '렌즈 세척액').category === '세면도구');
      check('추천과 겹치면 추천 이유로 한 번만', trip.items.filter((item) => item.name === '방수팩').map((item) => item.reason).join() === '물놀이');
      check('기본·추천 항목은 "내가 추가"가 아님', mine.every((item) => !DEFAULT_ITEMS.some(([, name]) => name === item.name)));
      check('같은 이름은 한 번만', new Set(trip.items.map((item) => item.name)).size === trip.items.length);
      check('화면에 "내가 추가" 표시', [...document.querySelectorAll('#checklist .reason')].filter((r) => r.textContent === '내가 추가').length === 3);
    } else if (phase === 'my-items2') {
      // 처음 추가한 여행 A를 지워도, A에서 넘겨받은 여행 B를 통해 다음 여행으로 넘어가는지 본다
      $('#trips').selectedIndex = 1;
      $('#trips').dispatchEvent(new Event('change'));
      $('#delete-trip').click();
      $('#small-dialog-ok').click();
      makeTrip(['해외', '봄', '당일', ['관광']]);
      const trip = trips.find((t) => t.id === $('#trips').value);
      check('처음 추가한 여행을 지워도 다음 여행으로 넘어감', trip.items.some((item) => item.name === '렌즈 세척액' && item.reason === '내가 추가'), trip.items.filter((i) => i.reason === '내가 추가').map((i) => i.name).join());
    } else if (phase === 'when') {
      const whenOfRow = (name) => rowOf(name).querySelector('.when').textContent;
      const whenButton = (label) => [...document.querySelectorAll('#when-filter button')].find((b) => b.textContent.startsWith(label));
      const buttonTexts = () => [...document.querySelectorAll('#when-filter button')].map((b) => b.textContent).join(' / ');
      check('기본 물건의 챙길 때 표시', whenOfRow('칫솔·치약') === '당일 아침' && whenOfRow('신분증·여권') === '전날 밤' && whenOfRow('속옷') === '미리');
      check('거르는 버튼과 개수', buttonTexts() === '전체 / 미리 0/6 / 전날 밤 0/4 / 당일 아침 0/6', buttonTexts());
      check('처음엔 전체가 눌림', whenButton('전체').getAttribute('aria-pressed') === 'true');
      whenButton('당일 아침').click();
      const morning = ['휴대폰 충전기', '보조배터리', '칫솔·치약', '세안제', '화장품', '복용 중인 약'];
      check('당일 아침만 보기', names().join() === morning.join(), names().join());
      check('누른 버튼 표시', whenButton('당일 아침').getAttribute('aria-pressed') === 'true' && whenButton('전체').getAttribute('aria-pressed') === 'false');
      check('거르면 추가 칸 챙길 때도 맞춤', $('#add-form').elements.when.value === '당일 아침');
      check('거르는 중엔 줄마다 시점 표시 안 함', !document.querySelector('#checklist .when'));
      const headings = () => [...document.querySelectorAll('#checklist h2')].map((h) => h.childNodes[1].textContent).join();
      check('거르는 중엔 그 시점 물건 없는 카테고리 숨김', headings() === '전자기기,세면도구,약', headings());
      rowOf('칫솔·치약').querySelector('input[type=checkbox]').click();
      check('체크하면 버튼 개수 갱신', whenButton('당일 아침').textContent === '당일 아침 1/6', whenButton('당일 아침').textContent);
      check('전체 진행률은 그대로 전체 기준', $('#progress-text').textContent === '1/16개 완료 (6%)', $('#progress-text').textContent);
      $('#filter-button').click();
      check('남은 것만 보기와 같이 쓰기', names().join() === morning.filter((n) => n !== '칫솔·치약').join(), names().join());
      let copied = null;
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { copied = t; } } });
      $('#copy-button').click();
      await sleep(50);
      check('복사 글에 거른 시점 표시', copied.includes('(당일 아침만)\n(남은 것만)') && copied.includes('[ ] 세안제') && !copied.includes('칫솔') && !copied.includes('신분증'), copied.replace(/\n/g, ' | '));
      $('#filter-button').click();
      pickOption('category', '세면도구');
      $('#name-input').value = '면도기';
      $('#add-form button[type=submit]').click();
      check('거른 채로 추가하면 바로 보임', names().includes('면도기'));
      openMenu(rowOf('화장품'), 'edit');
      check('수정 칸에 챙길 때 선택', $('#checklist .edit-when') && $('#checklist .edit-when').value === '당일 아침');
      $('#checklist .edit-when').value = '미리';
      key($('#checklist .edit-input'), 'Enter');
      check('챙길 때를 바꾸면 그 보기에서 빠짐', !names().includes('화장품'));
      openMenu(rowOf('휴대폰 충전기'), 'edit');
      $('#checklist .edit-input').value = '휴대폰 충전기 (C타입)';
      key($('#checklist .edit-input'), 'Enter');
      check('이름만 바꾸면 챙길 때 유지(당일 아침 보기에 남음)', names().includes('휴대폰 충전기 (C타입)'));
      whenButton('전날 밤').click();
      for (const name of [...names()]) openMenu(rowOf(name), 'delete');
      const notice = $('#checklist > p');
      check('그 시점 물건이 없으면 안내', !!notice && notice.textContent === '전날 밤에 챙길 물건이 없어요.', notice && notice.textContent);
      check('빈 시점 버튼 개수', whenButton('전날 밤').textContent === '전날 밤 0/0');
    } else if (phase === 'when2') {
      const whenOfRow = (name) => rowOf(name).querySelector('.when').textContent;
      check('새로고침하면 전체 보기', names().length === 13 && document.querySelector('#when-filter [aria-pressed="true"]').textContent === '전체', names().length);
      check('새로고침 후 바꾼 챙길 때 유지', whenOfRow('화장품') === '미리' && whenOfRow('면도기') === '당일 아침' && whenOfRow('휴대폰 충전기 (C타입)') === '당일 아침');
      const saved = JSON.parse(localStorage.getItem('trip-check:v1'));
      check('손대지 않은 항목엔 when을 저장하지 않음', !('when' in saved.find((item) => item.name === '세안제')));
    } else if (phase === 'when-trip') {
      pickOption('category', '세면도구');
      pickOption('when', '당일 아침');
      $('#name-input').value = '렌즈 세척액';
      $('#add-form button[type=submit]').click();
      [...document.querySelectorAll('#when-filter button')][3].click();
      makeTrip(['해외', '여름', '1박', ['물놀이']]);
      const whenOfRow = (name) => rowOf(name).querySelector('.when').textContent;
      check('여행을 바꾸면 전체 보기로', document.querySelector('#when-filter [aria-pressed="true"]').textContent === '전체');
      check('새 여행 추천 물건의 챙길 때', whenOfRow('선크림') === '당일 아침' && whenOfRow('여권') === '전날 밤' && whenOfRow('신분증') === '전날 밤' && whenOfRow('수영복') === '미리');
      check('직접 추가한 물건은 고른 챙길 때 유지', whenOfRow('렌즈 세척액') === '당일 아침');
    } else if (phase === 'mobile-ui') {
      // 메뉴(≡)
      $('#menu-button').click();
      check('메뉴 버튼으로 메뉴 창 열림', $('#menu-dialog').open);
      check('기존 체크리스트에선 여행 이름 바꾸기·삭제 숨김', $('#trip-tools').hidden);
      let copied = null;
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { copied = t; } } });
      $('#copy-button').click();
      await sleep(50);
      check('메뉴 항목을 누르면 메뉴가 닫히고 동작', !$('#menu-dialog').open && copied !== null && $('#copy-status').textContent === '복사했어요. 카톡 등에 붙여넣으세요.');
      $('#menu-button').click();
      $('#menu-dialog .sheet-close').click();
      check('닫기로 메뉴 닫힘', !$('#menu-dialog').open);
      $('#menu-button').click();
      const rect = $('#menu-dialog').getBoundingClientRect();
      $('#menu-dialog').dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: rect.left + 5, clientY: rect.top - 20 }));
      check('창 바깥을 누르면 닫힘', !$('#menu-dialog').open);
      $('#menu-button').click();
      $('#menu-dialog').dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: rect.left + 5, clientY: rect.top + 5 }));
      check('창 안쪽 빈 곳을 누르면 안 닫힘', $('#menu-dialog').open);
      $('#menu-dialog .sheet-close').click();
      // 줄 끝 ⋯ 메뉴
      rowOf('세안제').querySelector('.more-button').click();
      check('⋯ 메뉴 창에 물건 이름', $('#item-dialog').open && $('#item-dialog-title').textContent === '세안제');
      $('#item-dialog .sheet-close').click();
      check('⋯ 메뉴 닫기', !$('#item-dialog').open && names().includes('세안제'));
      openMenu(rowOf('세안제'), 'delete');
      check('⋯ 메뉴로 삭제', !names().includes('세안제') && !$('#item-dialog').open);
      check('삭제 뒤 그 자리에 온 줄의 ⋯에 포커스', document.activeElement === rowOf('화장품').querySelector('.more-button'));
      // 물건 추가 창
      $('#add-open').click();
      check('물건 추가 창 열리고 이름 칸에 포커스', $('#add-dialog').open && document.activeElement === $('#name-input'));
      $('#name-input').value = '  ';
      $('#add-form button[type=submit]').click();
      check('빈 이름은 추가 안 됨', $('#add-status').textContent === '' && names().length === 15, names().length);
      pickOption('category', '세면도구');
      pickOption('when', '당일 아침');
      $('#name-input').value = '로션';
      $('#add-form button[type=submit]').click();
      check('추가해도 창은 열린 채 안내와 빈 이름 칸', $('#add-dialog').open && $('#add-status').textContent === '세면도구에 추가했어요: 로션' && $('#name-input').value === '', $('#add-status').textContent);
      check('고른 카테고리·챙길 때로 추가', items.some((item) => item.name === '로션' && item.category === '세면도구' && item.when === '당일 아침'));
      $('#add-dialog .sheet-close').click();
      $('#add-open').click();
      check('다시 열면 지난 안내는 지움', $('#add-status').textContent === '');
      $('#add-dialog .sheet-close').click();
      // 남은 것만 스위치, 카테고리 개수, 진행률 숫자
      check('남은 것만 스위치 처음엔 꺼짐', $('#filter-button').getAttribute('aria-checked') === 'false');
      $('#filter-button').click();
      check('누르면 켜짐', $('#filter-button').getAttribute('aria-checked') === 'true');
      $('#filter-button').click();
      const countOf = (category) => [...document.querySelectorAll('#checklist h2')].find((h) => h.childNodes[1].textContent === category).querySelector('.count').textContent;
      check('카테고리 제목에 개수', countOf('서류') === '0/3', countOf('서류'));
      rowOf('카드·현금').querySelector('input[type=checkbox]').click();
      rowOf('예약 확인서 (교통·숙소)').querySelector('input[type=checkbox]').click();
      check('체크하면 카테고리 개수 갱신', countOf('서류') === '2/3', countOf('서류'));
      check('진행률 숫자는 굵게, 글자는 그대로', $('#progress-text b').textContent === '2/16' && $('#progress-text').textContent === '2/16개 완료 (13%)', $('#progress-text').textContent);
    } else if (phase === 'edit-cover') {
      // 화면 아래 고정된 [물건 추가] 줄이 고치는 줄의 [저장]·[취소]를 가리지 않아야 한다
      const barTop = () => $('.bottom-bar').getBoundingClientRect().top;
      const row = rowOf('이어폰');
      window.scrollBy(0, row.getBoundingClientRect().bottom - innerHeight + 4);
      check('(전제) 고칠 줄이 고정 줄 밑에 있음', row.getBoundingClientRect().bottom > barTop(), Math.round(row.getBoundingClientRect().bottom) + ' > ' + Math.round(barTop()));
      openMenu(row, 'edit');
      const saveBottom = $('#checklist .edit-save').getBoundingClientRect().bottom;
      const cancelBottom = $('#checklist .edit-cancel').getBoundingClientRect().bottom;
      check('고치는 줄의 저장·취소가 고정 줄 위에 보임', Math.max(saveBottom, cancelBottom) <= barTop(), Math.round(Math.max(saveBottom, cancelBottom)) + ' <= ' + Math.round(barTop()));
      key($('#checklist .edit-input'), 'Escape');
      // 위에서 보이게 굴려 둔 그 줄을 다시 고칠 때는 화면이 움직이지 않는다
      const before = scrollY;
      openMenu(rowOf('이어폰'), 'edit');
      check('이미 보이는 줄을 고칠 때는 화면이 그대로', scrollY === before, before + ' → ' + scrollY);
    } else if (phase === 'remaining-focus') {
      // 남은 것만 보기에서 체크하면 그 줄이 사라진다. 키보드 위치가 맨 처음으로 튀지 않아야 한다
      const boxes = () => [...document.querySelectorAll('#checklist li input[type=checkbox]')];
      const boxOf = (name) => rowOf(name).querySelector('input[type=checkbox]');
      const checkFocused = (box) => { box.focus(); box.click(); };
      // 실패할 때 지금 포커스가 어디인지 한 줄로 보여준다
      const focusedName = () => { const el = document.activeElement; const li = el.closest('li'); return el.tagName + (el.id ? '#' + el.id : '') + (li ? ' ' + li.querySelector('span').textContent : ''); };
      $('#filter-button').click();
      checkFocused(boxOf('신분증·여권'));
      check('중간 줄을 체크하면 아랫줄 체크 칸으로', document.activeElement === boxOf('예약 확인서 (교통·숙소)'), focusedName());
      const lastName = names()[names().length - 1];
      const beforeLast = names()[names().length - 2];
      checkFocused(boxOf(lastName));
      check('마지막 줄을 체크하면 윗줄 체크 칸으로', document.activeElement === boxOf(beforeLast), focusedName());
      while (boxes().length > 1) boxes()[0].click();
      checkFocused(boxes()[0]);
      check('모두 챙기면 남은 것만 스위치로', $('#checklist').textContent.includes('모두 챙겼어요') && document.activeElement === $('#filter-button'), focusedName());
    } else if (phase === 'wizard') {
      // 새 여행 만들기 창: 막힘, 취소·이전, 4박 이상 숙박 일수 칸
      const choiceOf = (text) => [...$('#choices').children].find((b) => b.textContent === text);
      const choose = (text) => choiceOf(text).click();
      const pressed = (text) => choiceOf(text).getAttribute('aria-pressed') === 'true';
      const setDuration = (value) => { $('#duration').value = value; $('#duration').dispatchEvent(new Event('input')); };
      const tripCount = () => $('#trips').options.length;
      $('#new-trip').click();
      check('처음엔 고르기 전이라 다음으로 막힘', $('#next').disabled);
      check('첫 단계 왼쪽 버튼은 취소', $('#back').textContent === '취소', $('#back').textContent);
      $('#back').click();
      check('취소하면 창 닫히고 여행 안 생김', !$('#wizard-dialog').open && tripCount() === 1, tripCount());
      $('#new-trip').click();
      choose('국내');
      $('#next').click();
      check('2단계로 가면 왼쪽 버튼은 이전', $('#step').textContent.includes('2 / 4') && $('#back').textContent === '이전', $('#step').textContent);
      $('#back').click();
      check('이전으로 돌아와도 고른 값 유지', $('#step').textContent.includes('1 / 4') && pressed('국내') && !$('#next').disabled);
      $('#next').click();
      choose('봄');
      $('#next').click();
      choose('4박 이상');
      check('4박 이상이면 숙박 일수 칸이 보이고 비어 있으면 막힘', !$('#duration').hidden && $('#next').disabled);
      setDuration('3');
      check('4보다 작으면 막힘', $('#next').disabled);
      setDuration('4.5');
      check('소수면 막힘', $('#next').disabled);
      setDuration('5');
      check('5박은 다음으로 갈 수 있음', !$('#next').disabled);
      choose('3박');
      check('다른 기간을 고르면 칸이 숨고 다음으로 갈 수 있음', $('#duration').hidden && !$('#next').disabled);
      choose('4박 이상');
      $('#next').click();
      $('#back').click();
      check('이전으로 돌아와도 숙박 일수 유지', pressed('4박 이상') && !$('#duration').hidden && $('#duration').value === '5', $('#duration').value);
      $('#next').click();
      choose('관광');
      $('#next').click();
      const title = $('#trips').selectedOptions[0].textContent;
      check('제목에 5박 6일', !$('#wizard-dialog').open && title.includes('5박 6일'), title);
      check('숙박 일수만큼 속옷·양말', names().includes('속옷 6벌') && names().includes('양말 6켤레'), names().filter((n) => /속옷|양말/.test(n)).join(', '));
    } else if (phase === 'undo-uncheck') {
      // 체크 모두 해제 뒤 되돌리기. 목록이 다시 바뀌거나 여행을 바꾸면 되돌리기는 사라진다
      const boxOf = (name) => rowOf(name).querySelector('input[type=checkbox]');
      const checkedNames = () => names().filter((name) => boxOf(name).checked).sort().join(',');
      const storedChecked = () => JSON.parse(localStorage.getItem('trip-check:v1')).filter((item) => item.checked).map((item) => item.name).sort().join(',');
      const undoVisible = () => !!$('#undo-uncheck') && !$('#undo-uncheck').hidden;
      const uncheckAll = () => { $('#menu-button').click(); $('#uncheck-all-button').click(); };
      uncheckAll();
      check('체크가 없으면 안내만', $('#copy-status').textContent === '풀 체크가 없어요' && !undoVisible(), $('#copy-status').textContent);
      const picked = ['신분증·여권', '칫솔·치약', '휴대폰 충전기'];
      for (const name of picked) boxOf(name).click();
      uncheckAll();
      check('모두 풀고 안내와 되돌리기 표시', checkedNames() === '' && $('#copy-status').textContent === '체크 3개를 풀었어요' && undoVisible(), $('#copy-status').textContent);
      await sleep(4000);
      check('되돌리기 안내는 시간이 지나도 남음', $('#copy-status').textContent === '체크 3개를 풀었어요' && undoVisible(), $('#copy-status').textContent);
      $('#undo-uncheck').click();
      check('되돌리면 풀었던 것만 다시 체크', checkedNames() === [...picked].sort().join(','), checkedNames());
      check('되돌린 상태도 저장', storedChecked() === [...picked].sort().join(','), storedChecked());
      check('되돌린 뒤 버튼은 숨고 물건 추가로 포커스', !undoVisible() && $('#copy-status').textContent === '되돌렸어요' && document.activeElement === $('#add-open'));
      uncheckAll();
      boxOf('이어폰').click();
      check('다른 걸 체크하면 되돌리기 사라짐', !undoVisible());
      uncheckAll();
      check('(전제) 다시 풀면 되돌리기 표시', undoVisible());
      makeTrip(['국내', '봄', '당일', ['관광']]);
      check('여행을 바꾸면 되돌리기 사라짐', !undoVisible());
    } else if (phase === 'look') {
      // 맨 위 여행 그림(hero)과 카테고리 색
      const hero = $('.hero');
      check('맨 위 여행 그림 안에 그림과 제목', !!hero && !!hero.querySelector('svg.scene') && !!hero.querySelector('h1') && hero.querySelector('h1').textContent === '여행 체크리스트');
      check('새 여행 창 그림은 그대로', !!$('#wizard-dialog .scene'));
      $('#menu-button').click();
      check('메뉴 버튼 동작', $('#menu-dialog').open);
      $('#menu-dialog .sheet-close').click();
      const cards = () => [...document.querySelectorAll('#checklist section.category')];
      const tagged = () => cards().length > 0 && cards().every((s) => s.dataset.category === s.querySelector('h2').childNodes[1].textContent);
      check('카드마다 카테고리 표시', cards().length === 5 && tagged(), cards().map((s) => s.dataset.category).join(','));
      for (const card of cards()) card.querySelector('input[type=checkbox]').click();
      const colors = new Set(cards().map((s) => getComputedStyle(s.querySelector('input[type=checkbox]')).backgroundColor));
      check('카테고리마다 체크 색이 다름', colors.size === 5, [...colors].join(' / '));
      $('#filter-button').click();
      check('남은 것만에서도 카테고리 표시', tagged());
      $('#filter-button').click();
      makeTrip(['해외', '여름', '3박', ['물놀이']]);
      check('여행을 바꿔도 카테고리 표시', tagged());
    } else if (phase === 'two-tabs') {
      // 빈 iframe은 이 페이지와 저장 공간을 같이 쓰므로, 거기서 저장하면 다른 탭이 저장한 것과 똑같이 storage 이벤트가 온다
      const frame = document.createElement('iframe');
      document.body.append(frame);
      const other = frame.contentWindow.localStorage;
      const V1 = 'trip-check:v1', V2 = 'trip-check:v2', LEAVE = 'trip-check:leave:v1';
      const read = (k) => JSON.parse(localStorage.getItem(k));
      const otherTab = (k, change) => new Promise((resolve, reject) => {
        const value = read(k);
        const timer = setTimeout(() => reject(new Error('storage 이벤트가 오지 않음')), 1000);
        window.addEventListener('storage', () => { clearTimeout(timer); resolve(); }, { once: true });
        other.setItem(k, JSON.stringify(change(value) || value));
      });
      const box = (name) => rowOf(name).querySelector('input[type=checkbox]');
      const v1Names = () => read(V1).map((i) => i.name);

      box('속옷').click();
      box('이어폰').focus();
      await otherTab(V1, (list) => { list.push({ id: 'x1', category: '약', name: '다른 탭 물건', checked: false }); });
      check('다른 탭이 추가한 물건이 보임', names().includes('다른 탭 물건'));
      check('다시 그려도 키보드 위치 유지', !!rowOf('이어폰') && document.activeElement === box('이어폰'));
      box('양말').click();
      check('체크해도 다른 탭 물건이 남음', v1Names().includes('다른 탭 물건') && read(V1).find((i) => i.name === '양말').checked);

      openMenu(rowOf('잠옷'), 'edit');
      $('#checklist .edit-input').value = '긴 잠옷';
      await otherTab(V1, (list) => { list.push({ id: 'x2', category: '약', name: '둘째 물건', checked: false }); });
      check('고치던 글이 남음', !!$('#checklist .edit-input') && $('#checklist .edit-input').value === '긴 잠옷');
      key($('#checklist .edit-input'), 'Enter');
      check('이어서 저장하면 둘 다 남음', v1Names().includes('긴 잠옷') && v1Names().includes('둘째 물건'), v1Names().slice(-3).join(','));

      openMenu(rowOf('긴 잠옷'), 'edit');
      await otherTab(V1, (list) => list.filter((i) => i.name !== '긴 잠옷'));
      check('고치던 물건이 지워지면 안내', !$('#checklist .edit-input') && $('#message').textContent.includes('고치던 물건이 다른 탭에서'));

      rowOf('이어폰').querySelector('.more-button').click();
      await otherTab(V1, (list) => list.filter((i) => i.name !== '이어폰'));
      check('지워진 물건의 메뉴는 닫힘', !$('#item-dialog').open && !rowOf('이어폰'));

      makeTrip(['해외', '여름', '3박', ['물놀이']]);
      const mine = $('#trips').value;
      await otherTab(V2, (v) => { v.trips.push({ id: 't2', title: '받은 여행', items: [{ id: 'y1', category: '약', name: '밴드', checked: false }] }); v.active = 't2'; });
      check('다른 탭의 여행이 선택 상자에 보임', optionTexts().includes('2. 받은 여행'), optionTexts().join(' / '));
      check('보던 여행은 그대로', $('#trips').value === mine);
      box('여권').click();
      check('체크해도 다른 탭 여행이 남음', read(V2).trips.length === 2);

      $('#rename-trip').click();
      $('#small-dialog-input').value = '새 이름';
      await otherTab(V2, (v) => { v.trips[1].title = '받은 여행 2'; });
      $('#small-dialog-ok').click();
      check('이름 바꾸는 중에 바뀌어도 둘 다 저장', read(V2).trips.map((t) => t.title).join() === '새 이름,받은 여행 2', read(V2).trips.map((t) => t.title).join());

      openMenu(rowOf('여권'), 'edit');
      const sameInput = $('#checklist .edit-input');
      await otherTab(V2, (v) => { v.active = ''; });
      check('다른 탭에서 고르기만 하면 다시 그리지 않음', $('#checklist .edit-input') === sameInput);
      key(sameInput, 'Escape');
      await otherTab(V2, (v) => { v.active = 't2'; });
      box('신분증').click();
      check('다른 탭에서 고르기만 한 뒤 체크해도 저장됨', read(V2).trips[0].items.find((i) => i.name === '신분증').checked);

      await otherTab(V2, (v) => { v.trips = v.trips.filter((t) => t.id !== mine); });
      check('보던 여행이 지워지면 기존 체크리스트와 안내', $('#trips').value === '' && names().includes('다른 탭 물건') && $('#message').textContent.includes('보던 여행이 다른 탭에서'));

      $('#leave-checks details').open = true;
      $('#leave-checks input').click();
      await otherTab(LEAVE, (v) => { v.stay = ['객실 금고']; });
      check('점검도 다시 읽고 펼친 상태 유지', $('#leave-checks details').open && $('#leave-checks').textContent.includes('숙소 나서기 전 점검 (1/7)'));
      document.querySelectorAll('#leave-checks input')[1].click();
      check('점검을 체크해도 다른 탭 체크가 남음', read(LEAVE).stay.join() === '객실 금고' && read(LEAVE).home.length === 2);

      // 멈춰 있던 탭은 이벤트를 놓칠 수 있다. 같은 창에서 저장하면 이벤트가 오지 않는 것으로 흉내 낸다
      const missed = read(V1);
      missed.push({ id: 'x3', category: '약', name: '놓친 물건', checked: false });
      localStorage.setItem(V1, JSON.stringify(missed));
      check('(전제) 이벤트가 없으면 아직 안 보임', !names().includes('놓친 물건'));
      document.dispatchEvent(new Event('visibilitychange'));
      check('탭으로 돌아오면 다시 읽음', names().includes('놓친 물건'));
    } else if (phase === 'shot-undo') {
      // 화면 캡처용(실행기는 돌리지 않음)
      for (const name of ['신분증·여권', '칫솔·치약']) rowOf(name).querySelector('input[type=checkbox]').click();
      $('#uncheck-all-button').click();
    } else if (phase === 'shot-when') {
      // 화면 캡처용(실행기는 돌리지 않음)
      [...document.querySelectorAll('#when-filter button')][3].click();
      rowOf('칫솔·치약').querySelector('input[type=checkbox]').click();
    } else if (phase === 'shot-menu') {
      makeTrip(['해외', '여름', '3박', ['물놀이']]);
      $('#menu-button').click();
    } else if (phase === 'shot-item') {
      rowOf('휴대폰 충전기').querySelector('.more-button').click();
    } else if (phase === 'shot-add') {
      $('#add-open').click();
      pickOption('category', '세면도구');
      pickOption('when', '당일 아침');
      $('#name-input').value = '면도기';
      $('#add-form button[type=submit]').click();
      $('#name-input').value = '로션';
    } else if (phase === 'shot-when-trip') {
      makeTrip(['해외', '여름', '3박', ['물놀이', '관광']]);
    } else if (phase === 'shot-when-edit') {
      openMenu(rowOf('보조배터리'), 'edit');
    } else if (phase === 'shot-my-items' || phase === 'shot-my-items-list') {
      // 화면 캡처용(실행기는 돌리지 않음): 직접 추가한 물건 2개를 만든 뒤 새 여행의 마지막 단계 또는 결과 목록을 띄운다
      for (const [category, name] of [['옷', '여행용 베개'], ['세면도구', '렌즈 세척액']]) {
        pickOption('category', category);
        $('#name-input').value = name;
        $('#add-form button[type=submit]').click();
      }
      $('#new-trip').click();
      for (const a of ['국내', '겨울', '2박']) { [...$('#choices').children].find((b) => b.textContent === a).click(); $('#next').click(); }
      [...$('#choices').children].find((b) => b.textContent === '스키').click();
      if (phase === 'shot-my-items-list') {
        $('#next').click();
        document.querySelectorAll('#checklist .category').forEach((c, i) => { if (i < 2) c.remove(); });
      }
    } else if (phase === 'shot-edit') {
      openMenu(rowOf('보조배터리'), 'edit');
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
