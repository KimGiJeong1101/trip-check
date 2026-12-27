# trip_check 시험 실행기. 화면 없는 Chrome(없으면 Edge)으로 tests 폴더의 시험을 모두 돌린다.
#
# 사용법 (프로젝트 폴더에서):
#   powershell -ExecutionPolicy Bypass -File tests\run-tests.ps1
#   powershell -ExecutionPolicy Bypass -File tests\run-tests.ps1 -Target <html 경로>
#     -Target: 다른 버전의 index.html을 시험할 때. 생략하면 프로젝트의 index.html을 시험한다.
#
# 결과: 단계별 통과 개수와 실패 항목을 보여준다. 모두 통과하면 종료 코드 0, 하나라도 실패하면 1,
#       브라우저나 시험할 파일을 못 찾으면 2.
#
# 주의: 시험은 항목을 지우고 저장값을 일부러 깨뜨린다. 그래서 단계마다 새 임시 브라우저 프로필에서만 돌리고,
#       끝나면 임시 폴더를 지운다. 평소 쓰는 브라우저로 시험 페이지를 열면 실제 체크리스트가 지워질 수 있다.
# 이 파일은 한글이 들어 있어 UTF-8 BOM으로 저장한다. BOM이 없으면 Windows PowerShell 5.1에서 한글이 깨진다.

param(
    [string]$Target = (Join-Path $PSScriptRoot "..\index.html")
)

$ErrorActionPreference = "Stop"

$browser = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $browser) {
    Write-Host "Chrome이나 Edge를 찾지 못했습니다. 둘 중 하나를 설치한 뒤 다시 실행해 주세요."
    exit 2
}
if (-not (Test-Path $Target)) {
    Write-Host "시험할 파일이 없습니다: $Target"
    exit 2
}

$utf8 = New-Object System.Text.UTF8Encoding $false
$targetHtml = [IO.File]::ReadAllText((Resolve-Path $Target), [Text.Encoding]::UTF8)

# 시험 전에 일부러 깨뜨려 둘 저장값. 페이지 코드보다 먼저 실행되도록 <head> 맨 앞에 넣는다
$preScripts = @{
    'none'      = ''
    'v1'        = "localStorage.setItem('trip-check:v1', '{broken');"
    'v2'        = "localStorage.setItem('trip-check:v2', '{broken');"
    'v1-leave'  = "localStorage.setItem('trip-check:v1', '{broken'); localStorage.setItem('trip-check:leave:v1', '{broken');"
    # JSON으로는 읽히지만 목록 모양이 아닌 값. 예전에는 열자마자 앱이 멈췄다
    'v1-object'   = "localStorage.setItem('trip-check:v1', '{}');"
    'v1-null'     = "localStorage.setItem('trip-check:v1', 'null');"
    'v1-nullitem' = "localStorage.setItem('trip-check:v1', '[null]');"
    'v2-nullitem' = "localStorage.setItem('trip-check:v2', JSON.stringify({ trips: [{ id: 't1', title: '깨진 여행', items: [null] }], active: 't1' }));"
}

# 받는 쪽 시험용 공유 링크 데이터. 페이지 코드와 따로 여기서 만들어서 보내는 쪽과 형식이 같은지 교차 확인한다
function ConvertTo-Base64Url([string]$text) {
    [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($text)).Replace('+', '-').Replace('/', '_').TrimEnd('=')
}
$emoji = [char]::ConvertFromUtf32(0x1F600)
$validShare = ConvertTo-Base64Url ('{"v":1,"t":"친구 여행","i":[["서류","여권","해외"],["약","<b>태그</b> 이모지' + $emoji + '"],["세면도구","선크림","여름"]]}')
$badCategoryShare = ConvertTo-Base64Url '{"v":1,"t":"이상한 목록","i":[["음식","김밥"]]}'
$truncatedShare = $validShare.Substring(0, $validShare.Length - 12)

# 시험 단계. 같은 Profile을 쓰는 단계는 앞 단계가 저장한 값을 이어받는다(새로고침 뒤 유지 확인용)
$steps = @(
    @{ Test = 'basic.test.js';    Query = 'phase=1';               Profile = 'basic' }
    @{ Test = 'basic.test.js';    Query = 'phase=2';               Profile = 'basic' }
    @{ Test = 'basic.test.js';    Query = 'phase=3';               Profile = 'basic' }
    @{ Test = 'basic.test.js';    Query = 'phase=corrupt';         Profile = 'basic-corrupt';  Pre = 'v1' }
    @{ Test = 'basic.test.js';    Query = 'phase=corrupt';         Profile = 'corrupt-object';   Pre = 'v1-object' }
    @{ Test = 'basic.test.js';    Query = 'phase=corrupt';         Profile = 'corrupt-null';     Pre = 'v1-null' }
    @{ Test = 'basic.test.js';    Query = 'phase=corrupt';         Profile = 'corrupt-nullitem'; Pre = 'v1-nullitem' }
    @{ Test = 'basic.test.js';    Query = 'phase=corrupt-v2';      Profile = 'corrupt-v2';       Pre = 'v2-nullitem' }
    @{ Test = 'basic.test.js';    Query = 'phase=empty';           Profile = 'basic-empty' }
    @{ Test = 'features.test.js'; Query = 'phase=edit';            Profile = 'edit' }
    @{ Test = 'features.test.js'; Query = 'phase=edit2';           Profile = 'edit' }
    @{ Test = 'features.test.js'; Query = 'phase=trip';            Profile = 'trip' }
    @{ Test = 'features.test.js'; Query = 'phase=trip2';           Profile = 'trip' }
    @{ Test = 'features.test.js'; Query = 'phase=copy';            Profile = 'copy' }
    @{ Test = 'features.test.js'; Query = 'phase=leave';           Profile = 'leave' }
    @{ Test = 'features.test.js'; Query = 'phase=leave2';          Profile = 'leave' }
    @{ Test = 'features.test.js'; Query = 'phase=corrupt-both';    Profile = 'corrupt-both';   Pre = 'v1-leave' }
    @{ Test = 'features.test.js'; Query = 'phase=my-items-none';   Profile = 'my-items-none' }
    @{ Test = 'features.test.js'; Query = 'phase=my-items';        Profile = 'my-items' }
    @{ Test = 'features.test.js'; Query = 'phase=my-items2';       Profile = 'my-items' }
    @{ Test = 'features.test.js'; Query = 'phase=when';            Profile = 'when' }
    @{ Test = 'features.test.js'; Query = 'phase=when2';           Profile = 'when' }
    @{ Test = 'features.test.js'; Query = 'phase=when-trip';       Profile = 'when-trip' }
    @{ Test = 'features.test.js'; Query = 'phase=mobile-ui';       Profile = 'mobile-ui' }
    @{ Test = 'features.test.js'; Query = 'phase=edit-cover';      Profile = 'edit-cover' }
    @{ Test = 'features.test.js'; Query = 'phase=remaining-focus'; Profile = 'remaining-focus' }
    @{ Test = 'features.test.js'; Query = 'phase=wizard';          Profile = 'wizard' }
    @{ Test = 'features.test.js'; Query = 'phase=undo-uncheck';    Profile = 'undo-uncheck' }
    @{ Test = 'features.test.js'; Query = 'phase=look';            Profile = 'look' }
    @{ Test = 'features.test.js'; Query = 'phase=two-tabs';        Profile = 'two-tabs' }
    @{ Test = 'share.test.js';    Query = 'phase=share';           Profile = 'share' }
    @{ Test = 'share.test.js';    Query = 'phase=receive';         Profile = 'receive';        Hash = "share=$validShare" }
    @{ Test = 'share.test.js';    Query = 'phase=receive2';        Profile = 'receive' }
    @{ Test = 'share.test.js';    Query = 'phase=receive-cancel';  Profile = 'receive-cancel'; Hash = "share=$validShare" }
    @{ Test = 'share.test.js';    Query = 'phase=receive-bad';     Profile = 'bad-truncated';  Hash = "share=$truncatedShare" }
    @{ Test = 'share.test.js';    Query = 'phase=receive-bad';     Profile = 'bad-category';   Hash = "share=$badCategoryShare" }
    @{ Test = 'share.test.js';    Query = 'phase=receive-bad';     Profile = 'bad-garbage';    Hash = 'share=%%%' }
    @{ Test = 'share.test.js';    Query = 'phase=receive-v2corrupt'; Profile = 'v2-corrupt';   Pre = 'v2'; Hash = "share=$validShare" }
    @{ Test = 'share.test.js';    Query = "phase=hashchange&payload=$validShare"; Profile = 'hashchange' }
    @{ Test = 'backup.test.js';   Query = 'phase=export';          Profile = 'export' }
    @{ Test = 'backup.test.js';   Query = 'phase=export-corrupt';  Profile = 'export-corrupt'; Pre = 'v1' }
    @{ Test = 'backup.test.js';   Query = 'phase=import';          Profile = 'import' }
    @{ Test = 'backup.test.js';   Query = 'phase=import2';         Profile = 'import' }
    @{ Test = 'backup.test.js';   Query = 'phase=import-cancel';   Profile = 'import-cancel' }
    @{ Test = 'backup.test.js';   Query = 'phase=import-bad';      Profile = 'import-bad' }
    @{ Test = 'backup.test.js';   Query = 'phase=import-fail';     Profile = 'import-fail' }
)

$work = Join-Path $env:TEMP ("trip-check-tests-" + [guid]::NewGuid().ToString('N').Substring(0, 8))
New-Item -ItemType Directory -Path $work | Out-Null
$passTotal = 0
$failTotal = 0

try {
    Copy-Item (Join-Path $PSScriptRoot "*.test.js") $work

    foreach ($step in $steps) {
        $pre = if ($step.Pre) { $step.Pre } else { 'none' }
        # 시험 대상 html에 사전 스크립트와 시험 스크립트를 끼워 넣은 사본을 만든다
        $harness = Join-Path $work ("{0}-{1}.html" -f [IO.Path]::GetFileNameWithoutExtension($step.Test), $pre)
        if (-not (Test-Path $harness)) {
            $html = $targetHtml
            if ($preScripts[$pre]) { $html = $html.Replace('<head>', "<head><script>$($preScripts[$pre])</script>") }
            $html = $html.Replace('</body>', "<script src=`"$($step.Test)`"></script></body>")
            [IO.File]::WriteAllText($harness, $html, $utf8)
        }

        $url = ([Uri]$harness).AbsoluteUri + '?' + $step.Query
        if ($step.Hash) { $url += '#' + $step.Hash }
        $profileDir = Join-Path $work ("profile-" + $step.Profile)
        $outFile = Join-Path $work "out.txt"
        # 복사 안내가 3초 뒤 사라지는 것까지 보려고 가상 시간을 6초 준다
        $arguments = @('--headless=new', '--disable-gpu', '--no-first-run', '--virtual-time-budget=6000',
            "--user-data-dir=`"$profileDir`"", '--dump-dom', "`"$url`"")
        Start-Process -FilePath $browser -ArgumentList $arguments -RedirectStandardOutput $outFile `
            -RedirectStandardError (Join-Path $work "err.txt") -Wait -NoNewWindow

        $dom = [IO.File]::ReadAllText($outFile, [Text.Encoding]::UTF8)
        $match = [regex]::Match($dom, '(?s)<pre id="test-result"[^>]*>(.*?)</pre>')
        $lines = @()
        if ($match.Success) {
            $lines = @([Net.WebUtility]::HtmlDecode($match.Groups[1].Value) -split "`n" | Where-Object { $_ })
        }
        # 결과 줄이 하나도 없으면 시험이 중간에 멈춘 것이므로 실패로 센다
        if ($lines.Count -eq 0) { $lines = @('FAIL 결과를 찾지 못함 (시험 스크립트가 중간에 멈췄을 수 있음)') }
        $fails = @($lines | Where-Object { $_ -notlike 'PASS*' })
        $passTotal += $lines.Count - $fails.Count
        $failTotal += $fails.Count

        $label = "{0} {1}" -f $step.Test, ($step.Query -split '&')[0]
        Write-Host ("{0} : {1}/{2} 통과" -f $label, ($lines.Count - $fails.Count), $lines.Count)
        $fails | ForEach-Object { Write-Host "    $_" }
    }
} finally {
    try {
        Remove-Item -Recurse -Force $work
    } catch {
        Write-Host "임시 폴더를 지우지 못했습니다. 직접 지워 주세요: $work ($($_.Exception.Message))"
    }
}

Write-Host ""
Write-Host ("시험 대상: {0}" -f (Resolve-Path $Target))
if ($failTotal -eq 0) {
    Write-Host ("결과: 전체 {0}개 모두 통과" -f $passTotal)
    exit 0
}
Write-Host ("결과: 전체 {0}개 중 {1}개 실패" -f ($passTotal + $failTotal), $failTotal)
exit 1
