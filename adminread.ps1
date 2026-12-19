$ErrorActionPreference = "Stop"
Set-Location "C:\dev\secret_santa"
$r = "$PWD\app\api\route.js"
$p = "$PWD\app\page.js"
$route = [IO.File]::ReadAllText($r)
$page = [IO.File]::ReadAllText($p)

$a1 = '  const letters = unlocked ? ok(await d.from("letters")'
$a2 = 'return json({ role: "admin", unlocked, letters,'
$b1 = '{data.unlocked && <Letters letters={data.letters} t={t} />}'
$b2 = 'function Letters({ letters, t }) {'
$b3 = '{t("opened")}'
foreach ($s in $a1, $a2) { if (-not $route.Contains($s)) { Write-Host "route.js does not match. Nothing changed. Send me this message." -ForegroundColor Red; exit } }
foreach ($s in $b1, $b2, $b3) { if (-not $page.Contains($s)) { Write-Host "page.js does not match. Nothing changed. Send me this message." -ForegroundColor Red; exit } }

# Only the admin login can read, and only until 5:30 AM IST on 20 Dec 2026 (00:00 UTC)
$route = $route.Replace($a1, '  const preview = me === "admin" && Date.now() < Date.parse("2026-12-20T00:00:00Z");' + "`n" + '  const letters = unlocked || preview ? ok(await d.from("letters")')
$route = $route.Replace($a2, 'return json({ role: "admin", unlocked, preview: preview && !unlocked, letters,')
$page = $page.Replace($b1, '{(data.unlocked || data.preview) && <Letters letters={data.letters} t={t} preview={data.preview} />}')
$page = $page.Replace($b2, 'function Letters({ letters, t, preview }) {')
$page = $page.Replace($b3, '{preview ? "Letters (only you can see this)" : t("opened")}')
$page = $page -replace '(?m)^  sealed: .*$', '  sealed: ["Published. Waiting for the big unlock.", "प्रकाशित। अनलॉक का इंतज़ार है।", "प्रकाशित केलं. अनलॉकची वाट पाहत आहे.", "પ્રકાશિત. અનલોકની રાહ જોવાઈ રહી છે."],'
[IO.File]::WriteAllText($r, $route)
[IO.File]::WriteAllText($p, $page)
Write-Host "Done. The admin can now read published letters until 5:30 AM IST on 20 Dec 2026." -ForegroundColor Green
