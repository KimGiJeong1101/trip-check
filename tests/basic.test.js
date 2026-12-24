// 시험용 스크립트: ?phase= 값에 따라 단계별로 동작을 흉내 내고 결과를 #test-result에 쓴다
(function () {
  const phase = new URLSearchParams(location.search).get('phase');
  const results = [];
  const check = (name, ok, detail) => results.push((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' (' + detail + ')' : ''));
  const boxes = () => [...document.querySelectorAll('#checklist input[type=checkbox]')];
  const names = () => [...document.querySelectorAll('#checklist li span')].map((s) => s.textContent);
  // 카테고리 제목에는 아이콘과 개수(1/3)도 들어 있어 이름 글자만 뽑는다
  const headingText = (h) => [...h.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join('');
  const headings = () => [...document.querySelectorAll('#checklist h2')].map(headingText);
  const categoryItems = (category) => {
    const h = [...document.querySelectorAll('#checklist h2')].find((x) => headingText(x) === category);
    return [...h.nextElementSibling.querySelectorAll('span')].map((s) => s.textContent);
  };
  const add = (category, name) => {
    document.querySelector(`#category-options input[value="${category}"]`).click();
    document.getElementById('name-input').value = name;
    document.querySelector('#add-form button[type=submit]').click();
  };
  // 줄 끝 ⋯ 메뉴를 열고 고치기(edit)나 삭제(delete)를 누른다
  const openMenu = (li, action) => {
    li.querySelector('.more-button').click();
    document.getElementById('item-' + action).click();
  };

  if (phase === '1') {
    check('카테고리 5개', headings().join(',') === '서류,전자기기,옷,세면도구,약', headings().join(','));
    check('기본 항목 16개', boxes().length === 16, boxes().length);
    boxes()[0].click();
    boxes()[1].click();
    add('전자기기', '카메라');
    check('카메라가 전자기기 맨 아래', categoryItems('전자기기').at(-1) === '카메라', categoryItems('전자기기').join(','));
    const before = boxes().length;
    add('옷', '   ');
    check('빈 이름은 추가 안 됨', boxes().length === before, boxes().length);
    const target = [...document.querySelectorAll('#checklist li')].find((li) => li.querySelector('span').textContent === '이어폰');
    openMenu(target, 'delete');
    check('이어폰 삭제됨', !names().includes('이어폰'));
    add('약', '<b>태그</b>');
    check('입력한 HTML이 글자 그대로 보임', names().includes('<b>태그</b>') && !document.querySelector('#checklist b'));
  } else if (phase === '2') {
    check('새로고침 후 체크 2개 유지', boxes().filter((b) => b.checked).length === 2, boxes().filter((b) => b.checked).length);
    check('새로고침 후 카메라 유지', categoryItems('전자기기').at(-1) === '카메라');
    check('새로고침 후 이어폰 없음', !names().includes('이어폰'));
    document.getElementById('uncheck-all-button').click();
    check('체크 모두 해제', boxes().every((b) => !b.checked));
  } else if (phase === '3') {
    check('새로고침 후 해제 상태 유지', boxes().length > 0 && boxes().every((b) => !b.checked));
  } else if (phase === 'empty') {
    const emptyText = (category) => {
      const h = [...document.querySelectorAll('#checklist h2')].find((x) => headingText(x) === category);
      const p = h.parentElement.querySelector('.empty');
      return p ? p.textContent : null;
    };
    check('항목 있는 카테고리엔 안내 없음', emptyText('약') === null);
    for (const li of [...document.querySelectorAll('#checklist li')]) {
      if (['상비약 (소화제·진통제)', '밴드', '복용 중인 약'].includes(li.querySelector('span').textContent)) openMenu(li, 'delete');
    }
    check('약을 다 지우면 안내 표시', emptyText('약') === '아직 항목이 없어요', emptyText('약'));
    check('다른 카테고리엔 안내 없음', emptyText('서류') === null);
    boxes()[0].click();
    boxes()[4].click();
  } else if (phase === 'focus') {
    boxes()[1].focus();
  } else if (phase === 'corrupt') {
    const message = document.getElementById('message');
    check('깨진 저장값이면 안내 표시', !message.hidden, message.textContent);
    check('깨진 저장값이면 기본 목록 표시', boxes().length === 16, boxes().length);
  } else if (phase === 'corrupt-v2') {
    // 여행 항목에 물건이 아닌 값(null)이 섞여 있을 때
    const message = document.getElementById('message');
    check('여행 항목이 깨지면 안내 표시', !message.hidden && message.textContent.includes('저장된 여행을 읽지 못했습니다'), message.textContent);
    check('깨진 여행은 덮어쓰지 않게 새 여행 만들기를 막음', document.getElementById('new-trip').disabled);
    check('기존 체크리스트는 그대로 보임', document.getElementById('trips').options.length === 1 && boxes().length === 16, boxes().length);
  }

  const pre = document.createElement('pre');
  pre.id = 'test-result';
  pre.textContent = results.join('\n');
  // 캡처용 실행에서는 결과 글자가 화면에 찍히지 않게 숨긴다
  if (new URLSearchParams(location.search).has('shot')) pre.hidden = true;
  document.body.append(pre);
})();
