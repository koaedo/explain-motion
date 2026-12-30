# ExplainMotion V3

[English](./README.md) | **한국어**

> **복잡한 기술 개념을 초보자도 이해하기 쉬운 순서로 쪼개, 실제 손그림 벡터 화이트보드 애니메이션으로 렌더링하고 독립 영상 QA 게이트까지 검증하는 AI 설명 영상 엔진입니다.**

[![License: MIT](https://img.shields.io/badge/License-MIT-0f3d3e.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-22+-15803d.svg)](https://nodejs.org/)

---

## 실제 V3.0 렌더링 결과물

ExplainMotion은 밋밋한 텍스트 카드 슬라이드 대신, 내레이션 음성에 맞춰 벡터 다이어그램을 한 획씩 그려 나가는 **단계별 설명 연출(Explanation Acts)**로 영상을 생성합니다. 생성된 영상은 결정적 규칙 검사 + 멀티모달 QA 게이트를 통해 1초 단위로 검증됩니다.

![ExplainMotion V3.0 전체 아키텍처 화이트보드 프레임](./docs/assets/explain-motion-v3-overview.jpg)

![ExplainMotion V3.0 실시간 손그림 드로잉 프레임](./docs/assets/explain-motion-v3-drawing.jpg)

---

## 왜 ExplainMotion인가?

기존 AI 영상 생성 도구는 화려해 보이지만 학습 흐름이 끊어지거나 텍스트만 띄워 실제 이해에 도움이 되지 않는 경우가 많습니다. ExplainMotion은 시청자가 영상을 본 뒤 **핵심 원리를 자기 말로 다시 설명할 수 있도록** 다음 원칙을 기준으로 설계되었습니다.

1. **정보 과부하 차단** — 한 비트(beat)마다 하나의 핵심 개념만 단계적으로 도입합니다.
2. **음성·시각 정확한 동기화** — 내레이션에서 언급되는 시점에 맞춰 해당 도형과 화살표가 그려집니다.
3. **누적형 멘탈 모델 유지** — 화면을 계속 지우고 새로 띄우지 않고, 앞선 구조 위에 다음 블록을 자연스럽게 쌓아 갑니다.
4. **실제 벡터 손그림 스트로크** — Rough.js, Perfect-Freehand, GSAP, 가변 해상도 `InkEngine`으로 자연스러운 필기감을 구현합니다.
5. **독립 QA 게이트** — 단발성 생성 결과를 그대로 믿지 않고, 1초 단위 프레임 시트, 단조 증가(Monotonic Reveal) 여부, 요소 겹침/혼잡도, 미디어 스트림 정상 여부를 자동 검수합니다.

---

## 아키텍처 파이프라인

```text
주제 / 스펙 입력 (CLI)
       │
       ▼
[1] ELI5 설명 기획기 (개념 분해 · 오개념 점검 · 비유 설계)
       │   └─ OpenAI 호환 LLM 연동 준비 (xAI Grok API / Gemini / 규칙 기반 폴백)
       ▼
[2] Explainer Scene DSL (Zod 런타임 스키마 엄격 검증)
       │
       ├────────────────────────────────────────┐
       ▼                                        ▼
[3] V3 벡터 렌더러                          [4] TTS 및 타이밍 동기화
    (Rough.js · Perfect-Freehand · GSAP)        (Edge-TTS · SRT/VTT 단어 큐)
       │                                        │
       └───────────────────┬────────────────────┘
                           ▼
[5] 프레임 캡처 및 영상 합성 (HyperFrames / Puppeteer + FFmpeg)
                           │
                           ▼
[6] 독립 QA 게이트 & 회귀 테스트
    ├─ InkEngine 가변 해상도 스트로크 추출 테스트
    ├─ 단조 증가(Monotonic Reveal) 및 겹침/혼잡도 불변 조건 검사
    └─ 1초 단위 프레임 검수 패키지 & final-review-report.md 생성
```

---

## 8가지 핵심 설명 프리미티브

| 프리미티브 | 설명 동작 | 시각 연출 |
| :--- | :--- | :--- |
| **`Introduce`** | 새 개념이나 객체 등장 | 손그림 테두리 노출 + 실시간 펜 스트로크 |
| **`Draw`** | 구성 요소 형태 그리기 | SVG `stroke-dashoffset` 드로잉 + 손글씨 라벨 |
| **`Connect`** | 인과 관계·데이터 흐름 연결 | 손그림 곡선 화살표 + 단계 배지 |
| **`Build`** | 기존 블록 위에 구조 확장 | 앞선 앵커를 지우지 않고 공간적으로 누적 구성 |
| **`Focus`** | 시청자 시선 집중 | 형광펜 원/밑줄 강조 + 주변부 미세 디밍 |
| **`Compare`** | Before/After 또는 A vs B 대조 | 점선 분할선 + 대비 컬러 코딩 |
| **`Transform`** | 상태 변화 표현 | 전환 화살표 + 상태 모핑 |
| **`Recap`** | 전체 멘탈 모델 복습 | 완성된 다이어그램 위를 순서대로 하이라이트 순회 |

---

## 빠른 시작 (Quick Start)

### 사전 요구 사항
- **Node.js** `v22+`
- **Python** `3.10+` 및 `edge-tts` *(내레이션 음성 합성용)*
- 시스템 `PATH`에 등록된 **FFmpeg** *(영상 합성용)*

### 설치 · 빌드 · 회귀 테스트 실행

```bash
git clone https://github.com/koaedo/explain-motion.git
cd explain-motion
npm install
npm run build
npm run test:ink
```

### CLI 사용 예시

```bash
# 1. 로컬 환경 및 의존성 점검
npm run verify

# 2. 주제로 화이트보드 설명 영상 생성
npm run create -- "How Retrieval-Augmented Generation (RAG) Works" --duration 60

# 3. 기존 Explainer Scene DSL JSON으로 렌더링
npm run render -- ./output/samples/rag_explainer/scene_dsl.json

# 4. V3.0 벡터 화이트보드 E2E 파이프라인 실행
npm run render:v3
```

---

## xAI Grok API 및 멀티 모델 로드맵

ExplainMotion은 **개념 기획·QA 판단 레이어**와 결정적 **벡터 렌더링 레이어**를 분리해 설계했습니다.

- [x] **V3.0 벡터 화이트보드 렌더러** (`src/v3/v3-vector-renderer.ts` — Rough.js + GSAP + Perfect-Freehand)
- [x] **InkEngine 다중 해상도 스트로크 회귀 테스트** (`tests/ink-engine.test.ts`)
- [x] **단조 증가(Monotonic Reveal) & 불변 조건 QA 체크** (`src/hybrid/monotonic-reveal-qa.ts`, `tests/regression/golden_invariants.json`)
- [ ] **xAI Grok API 기획기 & 비전 QA 어댑터 (`https://api.x.ai/v1`)** — Grok 모델 기반 Scene DSL 구조 기획 및 프레임 시트 시각 QA
- [ ] **한국어·영어 다국어 내레이션 프리셋** — 한/영 스크립트 및 자막 자동 생성
- [ ] **인터랙티브 웹 프리뷰 플레이어** — MP4 출력과 함께 단계별 발표 모드 지원

상세 설계 문서는 [ARCHITECTURE.md](./ARCHITECTURE.md)와 [docs/v2.2-core-architecture.md](./docs/v2.2-core-architecture.md)를 참고해 주십시오.

---

## 라이선스

MIT License — 자세한 내용은 [LICENSE](./LICENSE) 및 [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md)를 참고하십시오.

제작: **[Kodofox (코도폭스)](https://kodofox.is-a.dev)** · [GitHub](https://github.com/koaedo)
