# trip_check

여행 갈 때 챙길 물건을 체크하는 개인용 웹페이지. `index.html`을 브라우저로 열면 바로 쓴다.
Claude와 Codex가 번갈아 작업한다. 규칙은 이 파일에만 쓰고, `CLAUDE.md`는 이 파일을 불러오기만 한다.

## 구조
- `index.html`: 앱 전체(HTML·CSS·JS 한 파일). 설치·빌드 없이 더블클릭으로 실행되게 하려고 한 파일로 둔다.
- `PROGRESS.md`: 진행 기록. 작업을 시작할 때 읽고, 끝낼 때 갱신한다. 다음 작업자(다른 AI일 수 있음)가 이 파일만 보고 이어받을 수 있게 쓴다.
- `README.md`, `docs/`: 처음 보는 사람용 소개와 화면 캡처. 화면이나 기능이 크게 바뀌면 캡처(`docs/screenshot-*.png`, 360px 기본 목록)와 기능 목록도 같이 고친다.
- `tests/`: 동작 시험. 앱 실행에는 필요 없다. `run-tests.ps1`이 화면 없는 Chrome(없으면 Edge)으로 `*.test.js`를 돌린다. 시험 단계 목록은 `run-tests.ps1`의 `$steps`에 있다.

## 용어표
새 이름을 지을 때 같은 개념은 아래 이름을 쓴다.

| 한글 | 코드에서 쓰는 이름 | 메모 |
|---|---|---|
| 기존 체크리스트 | originalItems, STORAGE_KEY | |
| 여행(새 여행 만들기로 만든 목록) | trip, trips, TRIPS_KEY | |
| 새 여행 만들기 창 | wizard-dialog, questions, step | |
| 항목·물건 | item, items | |
| 카테고리 | category, CATEGORIES | |
| 추천 이유 | reason | |
| 챙길 때 | when, WHENS, whenOf() | |
| 직접 추가한 물건 | findMyItems(), MY_ITEM_REASON | |
| 남은 것만 보기 | showRemainingOnly, filter-button | "filter"가 챙길 때 거르기와 섞여 있음. 시험이 `#filter-button`을 써서 이름은 그대로 둔다 |
| 챙길 때 거르기 | whenFilter, when-filter | |
| 나서기 전 점검 | leave, LEAVE_CHECKS | |
| 아래에서 올라오는 창 | sheet | |
| 맨 위 여행 그림 | hero | 그림은 새 여행 창(`#wizard-dialog .scene`)의 것을 시작할 때 복사 |
| 공유 링크 / 백업 | share / backup | |

## 데이터
브라우저 localStorage에 JSON으로 저장한다. 키 세 개는 서로 독립이다.
- `trip-check:v1`: "기존 체크리스트"(처음부터 있던 목록)의 항목 배열.
- `trip-check:v2`: "새 여행 만들기"로 만든 여행들. `{ trips: [{ id, title, items }], active }`. `active`는 지금 고른 여행의 `id`이고, 빈 문자열이면 기존 체크리스트다.
- `trip-check:leave:v1`: 집·숙소 나서기 전 점검의 체크 상태. `{ home: string[], stay: string[] }` (체크한 항목 이름 목록). 여행마다 따로 두지 않고 하나만 둔다.
- 항목 형식: `{ id: string, category: string, name: string, checked: boolean, reason?: string, when?: string }`. `reason`은 새 여행의 추천 항목에만 붙는다(추천 이유).
- `when`은 챙길 때(`'미리' | '전날 밤' | '당일 아침'`, `index.html`의 `WHENS`). 직접 추가하거나 수정할 때 저장한다. 값이 없으면 이름으로 정하고(`DEFAULT_WHEN`), 거기에 없으면 `'미리'`로 본다(`whenOf()`). 빠져도 되는 칸을 더한 것이라 예전 데이터를 그대로 읽을 수 있어서 키 버전은 올리지 않았다(2026-12-23, `reason`을 더할 때와 같은 판단).
- "직접 추가한 물건"을 따로 표시하는 값은 없다. `reason`이 없거나 `'내가 추가'`이고 기본 목록 이름이 아닌 항목을 직접 추가한 것으로 본다(`findMyItems()`). 새 여행을 만들 때 이 항목들을 `reason: '내가 추가'`로 넣는다.
- `category`는 `index.html`의 `CATEGORIES` 값 중 하나다.
- 읽을 때 항목 배열이 아니거나(`{}`, `null` 등) 이름(`name`)이 글자가 아닌 항목이 섞여 있으면 깨진 값으로 보고 안내를 띄운다(`isItemList()`). 백업 불러오기는 깨진 값도 그대로 넣으므로 여기서 걸러야 앱이 멈추지 않는다.
- 탭마다 목록을 따로 들고 있다가 통째로 저장한다. 다른 탭이 저장한 것은 `syncFromStorage()`가 다시 읽는다(`storage` 이벤트, 탭으로 돌아왔을 때). 저장하거나 읽는 곳을 새로 만들면 `lastStored`도 같이 갱신하고, 새 저장 키는 `syncFromStorage()`에도 넣는다. 빠뜨리면 다른 탭의 내용을 덮어쓴다.
- 창이나 고치는 칸을 열어 둔 사이에도 목록이 바뀔 수 있다. 열 때 잡아 둔 항목·여행을 그대로 고치지 말고 `id`로 다시 찾는다.
- 저장 형식을 바꾸면 키의 버전을 올리고, 예전 데이터를 어떻게 옮길지 `PROGRESS.md`에 적는다. 이미 쓰던 체크리스트가 사라지지 않게 하기 위함이다.

## 공유 링크
- 모양: `<주소>#share=<데이터>`. 데이터는 `{ v: 1, t: 제목, i: [[category, name, reason?], ...] }`를 JSON → UTF-8 → base64url로 바꾼 것이다. 체크 상태와 챙길 때(`when`)는 넣지 않는다. 받는 쪽은 이름으로 정한 기본 챙길 때를 쓴다.
- `#` 뒤에 담는 이유: 서버로 전송되지 않아 목록 내용이 서버 기록에 남지 않는다.
- PC 파일(`file:`)로 열었을 때는 `SHARE_BASE_URL`(GitHub Pages 주소 `https://the-factman.github.io/trip-check/`)로 링크를 만든다. 저장소는 공개이고 Pages는 `main` 브랜치 루트에서 배포한다(2026-12-27부터).
- 형식을 바꾸면 `v`를 올리고, 받는 쪽이 예전 `v`도 읽을지 정한다. 이미 보낸 링크가 깨지지 않게 하기 위함이다.

## 백업 파일
- 모양: `{ app: 'trip-check', version: 1, savedAt: 'YYYY-MM-DD', data: { 'trip-check:v1': 문자열|null, 'trip-check:v2': 문자열|null, 'trip-check:leave:v1': 문자열|null } }`. `data`에는 localStorage 값을 손대지 않고 문자열 그대로 담는다(깨진 값도 그대로 담아 복구할 여지를 남긴다).
- 불러오기는 지금 저장값을 통째로 백업으로 바꾸고 페이지를 새로 불러온다. 도중에 저장이 실패하면 원래 값으로 되돌린다.
- 저장 키를 새로 만들면 `index.html`의 `BACKUP_KEYS`에도 넣는다. 빠뜨리면 그 데이터는 백업되지 않는다. 형식을 바꾸면 `version`을 올리고 예전 파일을 읽을지 정한다.

## git
- GitHub 저장소(`The-FactMan/trip-check`, 브랜치 `main`)로 관리한다.
- 커밋·push는 사용자가 요청할 때만 한다. 커밋은 기능 하나당 하나로 나눈다.
- `main`에 push하면 1~2분 뒤 GitHub Pages(`https://the-factman.github.io/trip-check/`)에 그대로 배포된다. push 전에 시험을 모두 통과시킨다. 저장소가 공개라 커밋 내용과 기록을 누구나 볼 수 있으니 개인 정보를 넣지 않는다.

## 실행·확인
- 실행: `index.html`을 브라우저로 연다. 빌드 도구는 없다.
- 시험: 프로젝트 폴더에서 `powershell -ExecutionPolicy Bypass -File tests\run-tests.ps1`. 모두 통과하면 종료 코드 0, 실패가 있으면 1. Windows 전용이다.
- 고친 뒤에는 시험을 돌리고, 화면을 바꿨으면 브라우저로 직접 열어서도 확인한다.
- 기능을 추가하거나 동작을 바꾸면 시험도 추가·수정한다. 새 시험 단계는 `$steps`에 한 줄 추가한다.
- 시험 페이지를 평소 쓰는 브라우저로 직접 열지 않는다. 시험이 항목을 지우고 저장값을 깨뜨려서 실제 체크리스트가 지워질 수 있다. 반드시 `run-tests.ps1`로 돌린다(단계마다 임시 프로필을 쓰고 끝나면 지움).
- `run-tests.ps1`은 UTF-8 BOM으로 저장한다. BOM이 없으면 Windows PowerShell 5.1에서 한글이 깨진다.

## 하지 말 것
- 외부 라이브러리·CDN·빌드 도구를 묻지 않고 추가하지 않는다. 설치 없이 파일 하나로 실행되는 것이 이 프로젝트의 전제다.
- 사용자가 입력한 항목 이름을 `innerHTML`로 넣지 않는다. `textContent`를 쓴다.
- 앱(`index.html`)을 여러 파일로 나누지 않는다. 나눠야 할 만큼 커지면 먼저 묻는다. `tests/`는 앱 실행에 필요 없는 확인용이라 이 규칙과 상관없다.
