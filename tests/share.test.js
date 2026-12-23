// 공유 링크 시험: ?phase= 값에 따라 동작을 흉내 내고 결과를 #test-result에 쓴다
(async function () {
  const params = new URLSearchParams(location.search);
  const phase = params.get('phase');
  const results = [];
  const check = (name, ok, detail) => results.push((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined ? ' (' + detail + ')' : ''));
  const $ = (selector) => document.querySelector(selector);
  const names = () => [...document.querySelectorAll('#checklist li span')].map((s) => s.textContent);
  const optionTexts = () => [...$('#trips').options].map((o) => o.textContent);
  const pickTrip = (index) => { $('#trips').selectedIndex = index; $('#trips').dispatchEvent(new Event('change')); };
  const makeTrip = (answers) => {
    $('#new-trip').click();
    for (const answer of answers) {
      for (const a of [].concat(answer)) [...$('#choices').children].find((b) => b.textContent === a).click();
      $('#next').click();
    }
  };
  const add = (category, name) => {
    $(`#category-options input[value="${category}"]`).click();
    $('#name-input').value = name;
    $('#add-form button[type=submit]').click();
  };
  // 줄 끝 ⋯ 메뉴를 열고 고치기(edit)나 삭제(delete)를 누른다
  const openMenu = (li, action) => {
    li.querySelector('.more-button').click();
    $('#item-' + action).click();
  };
  const dialogOpen = () => $('#small-dialog').open;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const expectedNames = ['여권', '선크림', '<b>태그</b> 이모지😀'];

  try {
    if (phase === 'share') {
      let copied = null;
      let copyCount = 0;
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { copied = t; copyCount++; } } });
      makeTrip(['해외', '여름', '3박', ['물놀이']]);
      add('약', '<b>태그</b> 이모지😀');
      document.querySelector('#checklist input[type=checkbox]').click();
      $('#filter-button').click();
      $('#share-button').click();
      await sleep(50);
      check('PC 파일에서는 Pages 주소로 링크', copied.startsWith('https://kimgijeong1101.github.io/trip-check/#share='), copied.slice(0, 60));
      check('복사 안내', $('#copy-status').textContent === '링크를 복사했어요. 카톡에 붙여넣으세요.');
      const shared = parseSharedList(copied.split('#share=')[1]);
      const trip = trips.find((t) => t.id === $('#trips').value);
      check('제목 그대로', shared.title === trip.title, shared.title);
      check('남은 것만 보기여도 전체 항목', shared.items.length === trip.items.length, shared.items.length + '/' + trip.items.length);
      check('카테고리·이름·이유 그대로', shared.items.every((e, i) => e[0] === trip.items[i].category && e[1] === trip.items[i].name && e[2] === trip.items[i].reason));
      check('체크 상태는 안 담김', shared.items.every((e) => e.length <= 3) && !copied.includes('checked'));
      check('한글·이모지·태그 글자 유지', shared.items.some((e) => e[1] === '<b>태그</b> 이모지😀'));
      check('링크 길이', copied.length < 3000, copied.length + '자');
      pickTrip(0);
      for (const li of [...document.querySelectorAll('#checklist li')]) openMenu(li, 'delete');
      const before = copyCount;
      $('#share-button').click();
      await sleep(50);
      check('항목이 없으면 공유 안 함', copyCount === before && $('#copy-status').textContent === '공유할 항목이 없어요.');
    } else if (phase === 'receive') {
      check('주소에서 공유 부분 지움', location.hash === '', location.href.slice(-30));
      check('받기 창이 뜸', dialogOpen() && $('#small-dialog-text').textContent === "'친구 여행' (3개)을 내 여행에 추가할까요?", $('#small-dialog-text').textContent);
      check('받기 창 버튼', $('#small-dialog-ok').textContent === '추가' && $('#small-dialog-cancel').textContent === '안 함');
      $('#small-dialog-ok').click();
      check('새 여행으로 추가되고 선택됨', optionTexts().length === 2 && optionTexts()[1] === '1. 친구 여행' && $('#trips').selectedIndex === 1, optionTexts().join(' / '));
      check('항목 그대로', names().length === 3 && expectedNames.every((n) => names().includes(n)), names().join(','));
      check('태그는 글자로만 보임', !document.querySelector('#checklist b'));
      check('체크는 모두 비어 있음', [...document.querySelectorAll('#checklist input[type=checkbox]')].every((b) => !b.checked));
      check('추천 이유 유지', [...document.querySelectorAll('#checklist .reason')].map((r) => r.textContent).join() === '해외,여름');
      // 링크에는 챙길 때가 없어서 이름으로 정한 기본값이 붙는다
      check('챙길 때는 기본값', [...document.querySelectorAll('#checklist .when')].map((w) => w.textContent).join() === '전날 밤,당일 아침,미리', [...document.querySelectorAll('#checklist .when')].map((w) => w.textContent).join());
      check('기존 체크리스트는 그대로', (() => { pickTrip(0); return names().length === 16; })());
    } else if (phase === 'receive2') {
      check('새로고침하면 다시 안 물음', !dialogOpen());
      check('새로고침 후 받은 여행 유지', optionTexts()[1] === '1. 친구 여행');
    } else if (phase === 'receive-cancel') {
      check('받기 창이 뜸', dialogOpen());
      $('#small-dialog-cancel').click();
      check('안 함이면 아무것도 안 바뀜', optionTexts().length === 1 && !dialogOpen() && location.hash === '');
    } else if (phase === 'receive-bad') {
      check('잘못된 링크면 안내', !$('#message').hidden && $('#message').textContent.includes('공유 링크를 읽지 못했어요. 링크 전체가 복사됐는지 확인해 주세요.'), $('#message').textContent);
      check('잘못된 링크면 창 없음, 목록 그대로', !dialogOpen() && optionTexts().length === 1 && names().length === 16);
    } else if (phase === 'receive-v2corrupt') {
      check('여행 저장값이 깨졌으면 추가 안 함', !dialogOpen() && $('#message').textContent.includes('저장된 여행을 읽지 못하는 상태라 공유받은 목록을 추가하지 않았어요.'), $('#message').textContent);
    } else if (phase === 'hashchange') {
      check('처음엔 창 없음', !dialogOpen());
      location.hash = '#share=' + params.get('payload');
      await sleep(100);
      check('열린 창에 링크를 붙여넣어도 받기 창', dialogOpen());
    } else if (phase === 'shot-buttons') {
      document.querySelectorAll('#checklist .category').forEach((c) => c.remove());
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
