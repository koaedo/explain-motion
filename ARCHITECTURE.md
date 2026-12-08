# ExplainMotion V1 Architecture

## 1. 계층 분리 원칙 (Separation of Concerns)

ExplainMotion은 특정 렌더러(HyperFrames, Remotion 등)나 UI 프레임워크에 종속되지 않도록 다음과 같이 명확히 레이어를 분리합니다.

```
┌────────────────────────────────────────────────────────┐
│                        CLI / API                       │
│    (Topic, Audience, Target Duration, Style Options)   │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│               Knowledge / ELI5 Planner                 │
│   (주제 이해, 오개념 식별, 비유 선정, 10대 원칙 계획) │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│              Explainer Scene DSL / JSON                │
│    (렌더러 독립적 설명 단위, 스크립트, 액션 시퀀스)   │
└─────────────┬────────────────────────────┬─────────────┘
              │                            │
              ▼                            ▼
┌───────────────────────────┐┌───────────────────────────┐
│      Design Resolver      ││    Audio & Timing Sync    │
│ (OpenDesign / Whiteboard) ││ (Edge-TTS / SRT / Word)   │
└─────────────┬─────────────┘└─────────────┬─────────────┘
              │                            │
              ▼                            ▼
┌────────────────────────────────────────────────────────┐
│                   Primitive Resolver                   │
│ (Introduce, Draw, Connect, Build, Focus, Compare, ...) │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│                Renderer Layer (Adapter)                │
│     ├─ HyperFrames Renderer (HTML5/CSS3/GSAP)          │
│     ├─ Puppeteer & Headless Frame Compositor           │
│     └─ (Future: Remotion / Web Slides Adapter)         │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│              FFmpeg Video & Audio Muxer                │
│        (1080p MP4, Crisp Whiteboard Drawing, BGM)      │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│          🛡️ Final Video QA Gate (Gemini 3.1 Pro)       │
│ ├─ Review Package (1초 프레임, 전환 프레임, Contact Sheet)│
│ ├─ 10대 타임라인 기준 심사 & Critical/High 차단       │
│ ├─ 최대 2회 Auto-Fix / Re-render / Re-verify 루프     │
│ └─ 사람 검토용 final-review-report.md 생성             │
└────────────────────────────────────────────────────────┘
```

## 2. 주요 모듈 및 인터페이스

### 2.1 ELI5 Planner (`src/planner/`)
- 입력된 주제(`topic`)와 대상(`audience`), 목표 시간(`duration`)을 분석합니다.
- 초보자가 가진 직관적 질문/오개념(Misconception)을 출발점으로 삼습니다.
- 일상적 비유(Analogy)를 선정하고 점진적 설명 구조(3~6개 씬)를 생성합니다.

### 2.2 Scene Schema (`src/types/schema.ts`)
- 순수 JSON 스키마 및 Zod 검증기로 정의됩니다.
- 각 Scene은 `sceneId`, `title`, `narration`, `duration`, `actions[]`, `layout`, `visualElements[]`를 포함합니다.
- 액션은 8대 Explainer Primitive 중 하나를 가리킵니다.

### 2.3 OpenDesign & Design Resolver (`src/design/`)
- OpenDesign의 디자인 토큰 시스템 및 레이아웃 그리드를 어댑터 패턴으로 지원합니다.
- Whiteboard 테마: 페이퍼 텍스처 배경(`#FDFBF7`), 잉크/스케치 컬러(`#1E293B`), 마커 액센트(`#2563EB`, `#EA580C`, `#10B981`), 손글씨 폰트 토큰.

### 2.4 Explainer Primitive Resolver (`src/primitives/`)
- 8대 프리미티브(`Introduce`, `Draw`, `Connect`, `Build`, `Focus`, `Compare`, `Transform`, `Recap`)를 Rough.js 및 SVG 패스, GSAP 타임라인 코드로 변환합니다.
- 카드 UI를 지양하고 Visual Object(`PersonObject`, `BrainObject`, `DatabaseObject`, `DocumentObject`)의 실시간 `stroke-dashoffset` 드로잉을 지원합니다.

### 2.5 TTS & 타이밍 엔진 (`src/audio/`)
- Microsoft Edge TTS (`edge-tts`) 및 로컬 음성 합성을 지원합니다.
- 내레이션 텍스트를 음성 오디오(`.mp3`/`.wav`)로 변환하고, 단어/문장별 정확한 시작/종료 시점(밀리초) 및 자막 파일(`.vtt`/`.srt`)을 생성합니다.
- 음성 길이에 맞춰 각 씬 및 액션의 애니메이션 시작 타이밍을 동적으로 자동 보정합니다.

### 2.6 렌더러 엔진 (`src/renderer/`)
- HyperFrames 표준 규격의 `index.html`과 GSAP 스크립트를 생성합니다.
- 고속 MJPEG 파이프 스트리밍 및 FFmpeg 인코딩 파이프라인을 내장하여 언제 어디서든 무결점 1080p MP4를 출력합니다.

### 2.7 🛡️ Final Video QA Gate (`src/reviews/qa-gate.ts`, `src/reviews/package-generator.ts`)
- 단순 대표 스냅샷 검토를 넘어 비디오 전체 구간을 포괄하는 **Review Package**를 자동 생성합니다:
  - 1초 간격 전구간 프레임 (`all_frames/`)
  - 씬 전환 경계 프레임 (`transition_frames/`)
  - 전체 비디오 Contact Sheet 타일 (`contact_sheet.png`)
  - 전체 내레이션 및 동기화 자막(`subtitles.srt`)
  - 비디오 재생 시간 및 씬별 타이밍 리포트
- **Gemini 3.1 Pro High** 독립 수석 검증관을 통해 10대 실제 시간대 기준을 심사합니다.
- `Critical` 또는 `High` 이슈가 단 하나라도 발견되면 PASS를 금지하고, `FIX_REQUIRED` 판정 후 최대 2회 자동 수정/재렌더링/재검증 루프를 실행합니다.
- 최종 PASS 후 사람이 결과 영상을 검토할 수 있도록 `final-review-report.md`를 영구 보존합니다.
