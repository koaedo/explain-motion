# ExplainMotion Windows Verification Script
# PowerShell 5.1 / 7+ compatible

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host " ExplainMotion V1 무결성 및 시스템 검증" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# 1. CLI Verify 실행
node dist/cli/index.js verify
if ($LASTEXITCODE -ne 0) {
    Write-Host "[✗] Verify 검사 실패" -ForegroundColor Red
    exit 1
}

# 2. Schema Validation Unit Test
Write-Host "`n[Unit Test] Explainer Scene DSL 스키마 및 Zod 검증 테스트..." -ForegroundColor Yellow
npx tsx test/test_schema.ts
if ($LASTEXITCODE -ne 0) {
    Write-Host "[✗] 스키마 검증 테스트 실패" -ForegroundColor Red
    exit 1
}

Write-Host "`n=========================================" -ForegroundColor Green
Write-Host " 모든 검증 테스트가 성공적으로 통과되었습니다." -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green
