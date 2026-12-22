# trip_check

여행 갈 때 챙길 물건을 체크하는 개인용 웹페이지. `index.html`을 브라우저로 열면 바로 쓴다.
Claude와 Codex가 번갈아 작업한다. 규칙은 이 파일에만 쓰고, `CLAUDE.md`는 이 파일을 불러오기만 한다.

## 구조
- `index.html`: 앱 전체(HTML·CSS·JS 한 파일). 설치·빌드 없이 더블클릭으로 실행되게 하려고 한 파일로 둔다.
- `PROGRESS.md`: 진행 기록. 작업을 시작할 때 읽고, 끝낼 때 갱신한다. 다음 작업자(다른 AI일 수 있음)가 이 파일만 보고 이어받을 수 있게 쓴다.

## 데이터
브라우저 localStorage에 JSON으로 저장한다. 키 세 개는 서로 독립이다.
- `trip-check:v1`: "기존 체크리스트"(처음부터 있던 목록)의 항목 배열.
- `trip-check:v2`: "새 여행 만들기"로 만든 여행들. `{ trips: [{ id, title, items }], active }`. `active`는 지금 고른 여행의 `id`이고, 빈 문자열이면 기존 체크리스트다.
- `trip-check:leave:v1`: 집·숙소 나서기 전 점검의 체크 상태. `{ home: string[], stay: string[] }` (체크한 항목 이름 목록). 여행마다 따로 두지 않고 하나만 둔다.
- 항목 형식: `{ id: string, category: string, name: string, checked: boolean, reason?: string }`. `reason`은 새 여행의 추천 항목에만 붙는다(추천 이유).
- `category`는 `index.html`의 `CATEGORIES` 값 중 하나다.
- 저장 형식을 바꾸면 키의 버전을 올리고, 예전 데이터를 어떻게 옮길지 `PROGRESS.md`에 적는다. 이미 쓰던 체크리스트가 사라지지 않게 하기 위함이다.

## 공유 링크
- 모양: `<주소>#share=<데이터>`. 데이터는 `{ v: 1, t: 제목, i: [[category, name, reason?], ...] }`를 JSON → UTF-8 → base64url로 바꾼 것이다. 체크 상태는 넣지 않는다.
- `#` 뒤에 담는 이유: 서버로 전송되지 않아 목록 내용이 서버 기록에 남지 않는다.
- PC 파일(`file:`)로 열었을 때는 `SHARE_BASE_URL`(GitHub Pages 주소 `https://kimgijeong1101.github.io/trip-check/`)로 링크를 만든다. 이 주소는 저장소를 공개하고 Pages를 켜야 열린다.
- 형식을 바꾸면 `v`를 올리고, 받는 쪽이 예전 `v`도 읽을지 정한다. 이미 보낸 링크가 깨지지 않게 하기 위함이다.

## git
- GitHub 저장소(`KimGiJeong1101/trip-check`, 브랜치 `main`)로 관리한다.
- 커밋·push는 사용자가 요청할 때만 한다. 커밋은 기능 하나당 하나로 나눈다.

## 실행·확인
- 실행: `index.html`을 브라우저로 연다. 빌드·테스트 도구는 없다.
- 고친 뒤에는 브라우저로 직접 열어 확인한다. 저장과 관련된 수정은 새로고침한 뒤에도 유지되는지 본다.

## 하지 말 것
- 외부 라이브러리·CDN·빌드 도구를 묻지 않고 추가하지 않는다. 설치 없이 파일 하나로 실행되는 것이 이 프로젝트의 전제다.
- 사용자가 입력한 항목 이름을 `innerHTML`로 넣지 않는다. `textContent`를 쓴다.
- 파일을 여러 개로 나누지 않는다. 나눠야 할 만큼 커지면 먼저 묻는다.
