# ExplainMotion V3

**English** | [한국어](./README.ko.md)

> **An AI-driven vector whiteboard explainer engine that breaks down complex technical concepts into step-by-step mental models, renders true hand-drawn animations, and enforces an independent video QA gate.**

[![License: MIT](https://img.shields.io/badge/License-MIT-0f3d3e.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-22+-15803d.svg)](https://nodejs.org/)

---

## Real V3.0 Rendered Output

ExplainMotion replaces generic text-card slides with progressive **Explanation Acts** — sketching vector diagrams stroke-by-stroke in sync with narration audio and verifying every second of output through deterministic + multimodal QA gates.

![ExplainMotion V3.0 Full Architecture Whiteboard Frame](./docs/assets/explain-motion-v3-overview.jpg)

![ExplainMotion V3.0 Live Stroke Drawing Frame](./docs/assets/explain-motion-v3-drawing.jpg)

---

## Why ExplainMotion?

Most AI video generators rely on glossy templates or unfocused motion clips that look busy but fail to teach. ExplainMotion is built around **10 Explanation Principles** so a beginner can re-explain the core mental model after watching:

1. **Zero information overload** — introduce one atomic concept per beat.
2. **Exact audio-visual sync** — visual objects appear at the exact millisecond they are spoken.
3. **Monotonic mental-model persistence** — build structures incrementally instead of wiping the canvas.
4. **True vector hand-drawn strokes** — powered by Rough.js, Perfect-Freehand, GSAP, and a dynamic-dimension `InkEngine`.
5. **Independent QA gate** — never trust single-shot generation; audit 1-second contact sheets, monotonic reveal progression, clutter/overlap invariants, and media stream health before passing.

---

## Architecture Pipeline

```text
Topic / Spec Input (CLI)
       │
       ▼
[1] ELI5 Explainer Planner (Concept Decomposition · Misconception Check · Analogies)
       │   └─ OpenAI-compatible LLM ready (xAI Grok API / Gemini / Rule-based fallback)
       ▼
[2] Explainer Scene DSL (Strict Zod Runtime Schema Validation)
       │
       ├────────────────────────────────────────┐
       ▼                                        ▼
[3] V3 Vector Renderer                    [4] TTS & Timing Sync
    (Rough.js · Perfect-Freehand · GSAP)      (Edge-TTS · SRT/VTT word cues)
       │                                        │
       └───────────────────┬────────────────────┘
                           ▼
[5] Frame Capture & Video Assembly (HyperFrames / Puppeteer + FFmpeg)
                           │
                           ▼
[6] Independent QA Gate & Regression Suite
    ├─ InkEngine dynamic-resolution stroke extraction tests
    ├─ Monotonic Reveal progression & clutter/overlap checks
    └─ 1-second frame review package & final-review-report.md
```

---

## 8 Core Explainer Primitives

| Primitive | Explanation Act | Visual Behavior |
| :--- | :--- | :--- |
| **`Introduce`** | Bring in a new concept or entity | Sketchy border reveal + real-time pen stroke |
| **`Draw`** | Show how a component is formed | SVG path `stroke-dashoffset` tracing + hand-lettered label |
| **`Connect`** | Show causal or data flow | Hand-drawn curved arrow + step badge |
| **`Build`** | Accumulate structure on prior blocks | Incremental spatial composition without erasing anchors |
| **`Focus`** | Direct viewer attention | Highlighter loop/underline + subtle peripheral dim |
| **`Compare`** | Contrast Before/After or A vs B | Dashed split line + contrasting color coding |
| **`Transform`** | Convert one state into another | Transition arrow + state morph |
| **`Recap`** | Consolidate the full mental model | Sequential highlight walk across the completed diagram |

---

## Quick Start

### Prerequisites
- **Node.js** `v22+`
- **Python** `3.10+` with `edge-tts` *(for narration synthesis)*
- **FFmpeg** on system `PATH` *(for video muxing)*

### Install, Build & Run Regression Tests

```bash
git clone https://github.com/koaedo/explain-motion.git
cd explain-motion
npm install
npm run build
npm run test:ink
```

### CLI Usage

```bash
# 1. Verify local environment & dependencies
npm run verify

# 2. Generate a whiteboard explainer from a topic
npm run create -- "How Retrieval-Augmented Generation (RAG) Works" --duration 60

# 3. Render from an existing Explainer Scene DSL JSON
npm run render -- ./output/samples/rag_explainer/scene_dsl.json

# 4. Run the V3.0 vector whiteboard E2E pipeline
npm run render:v3
```

---

## xAI Grok API & Multi-Model Roadmap

ExplainMotion separates **concept planning & QA judgment** from deterministic **vector rendering**:

- [x] **V3.0 Vector Whiteboard Renderer** (`src/v3/v3-vector-renderer.ts`) with Rough.js + GSAP + Perfect-Freehand
- [x] **InkEngine Multi-Resolution Stroke Regression Suite** (`tests/ink-engine.test.ts`)
- [x] **Monotonic Reveal & Golden Invariant QA Checks** (`src/hybrid/monotonic-reveal-qa.ts`, `tests/regression/golden_invariants.json`)
- [ ] **xAI Grok API Planner & Vision QA Adapter (`https://api.x.ai/v1`)** — structured Scene DSL planning via Grok models + contact-sheet visual QA review
- [ ] **English + Multilingual Narration Presets** — automatic EN/KO script & subtitle generation
- [ ] **Interactive Web Preview Player** — step-through presenter mode alongside MP4 export

See [ARCHITECTURE.md](./ARCHITECTURE.md) and [docs/v2.2-core-architecture.md](./docs/v2.2-core-architecture.md) for deep technical documentation.

---

## License

MIT License — see [LICENSE](./LICENSE) and [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md).

Built by **[Kodofox](https://kodofox.is-a.dev)** · [GitHub](https://github.com/koaedo).
