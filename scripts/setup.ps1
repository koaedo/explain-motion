# ExplainMotion Windows Setup Script
# PowerShell 5.1 / 7+ compatible

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host " ExplainMotion V1 환경 구축 스크립트" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# 1. Node.js 확인
try {
    $nodeVer = node -v
    Write-Host "[✓] Node.js 감지됨: $nodeVer" -ForegroundColor Green
} catch {
    Write-Host "[✗] Node.js가 설치되어 있지 않습니다. Node.js v18 이상을 설치하십시오." -ForegroundColor Red
    exit 1
}

# 2. Python 확인
try {
    $pyVer = python --version
    Write-Host "[✓] Python 감지됨: $pyVer" -ForegroundColor Green
} catch {
    Write-Host "[✗] Python 3가 설치되어 있지 않습니다." -ForegroundColor Red
    exit 1
}

# 3. FFmpeg 확인
try {
    $ffmpegVer = ffmpeg -version
    Write-Host "[✓] FFmpeg 감지됨" -ForegroundColor Green
} catch {
    Write-Host "[✗] FFmpeg가 PATH에 등록되어 있지 않습니다. FFmpeg를 설치하고 PATH에 추가하십시오." -ForegroundColor Red
    exit 1
}

# 4. Node.js 패키지 설치
Write-Host "`n[1/3] Node.js 의존성 패키지 설치 중 (npm install)..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "[✗] npm install 실패" -ForegroundColor Red
    exit 1
}

# 5. Python Edge-TTS 설치
Write-Host "`n[2/3] Python TTS 라이브러리 설치 중 (edge-tts)..." -ForegroundColor Yellow
python -m pip install edge-tts
if ($LASTEXITCODE -ne 0) {
    Write-Host "[✗] pip install edge-tts 실패" -ForegroundColor Red
    exit 1
}

# 6. TypeScript 빌드
Write-Host "`n[3/3] TypeScript 프로젝트 컴파일 중 (npm run build)..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "[✗] npm run build 실패" -ForegroundColor Red
    exit 1
}

# 7. 패키지 전역 링크 (선택 사항)
Write-Host "`n[✓] 로컬 CLI 링크 등록 중 (npm link)..." -ForegroundColor Yellow
npm link

Write-Host "`n=========================================" -ForegroundColor Green
Write-Host " ExplainMotion V1 설치 완료!" -ForegroundColor Green
Write-Host " 사용 예시:" -ForegroundColor White
Write-Host "   npx explain-motion create `"RAG가 무엇인가?`"" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Green
