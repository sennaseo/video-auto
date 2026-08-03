# Shorts 파이프라인 — Make.com 스타일 UI + 실제 API 연동 설계

날짜: 2026-08-04 · 승인: senna

## 목표

`shorts-assistant/pipeline_ui.html`(로컬 서버 :8787의 실제 UI)을 Make.com 참고 이미지 스타일(밝은 캔버스·파스텔 노드 카드·좌측 다크 레일·우측 패널)로 전면 재작성하고, `pipeline_server.py`에 GPT 대본·힉스필드 영상 노드를 실연동한다. 루트의 `shorts-pipeline-visualizer.html`(교육용 목업)은 변경하지 않는다.

## UI (pipeline_ui.html 재작성)

- 레이아웃: 좌측 다크 아이콘 레일 / 밝은 도트 그리드 캔버스 / 우측 패널(검색 + 노드 카탈로그 ↔ 선택 노드 INPUT·OUTPUT 상세 전환) / 하단 플로팅 Run 바 + 줌 컨트롤
- 노드: 파스텔 라운드 카드, 서비스별 색 — GPT(그린), Voicebox(블루), Higgsfield(퍼플), 자막/CapCut(옐로), 업로드(핑크)
- 기존 기능 유지: SSE 실시간 상태(running 펄스/success/error/skipped/simulated), 실행 로그 패널, 산출물 다운로드 링크, 팬/줌/드래그
- 힉스필드 노드는 기본 OFF 토글 + "클립 1개 ≈ 9크레딧(약 780원)" 비용 표시

## 백엔드 (pipeline_server.py)

- **GPT 대본**: `modules/gpt_script_generator.py` 신규 — OpenAI Chat API, `OPENAI_API_KEY`(.env에 자리 있음), 모델 `OPENAI_MODEL` env (기본 gpt-4o-mini). 엔진 선택 `options.engine`: `gpt`(기본) | `claude` | `template`, 실패 시 템플릿 폴백
- **Voicebox TTS**: 기존 그대로 (17493, 실패 시 Edge TTS 폴백)
- **힉스필드**: 검증 완료된 `modules/higgsfield_video_generator.generate_higgsfield_video` 를 파이프라인 노드로 추가 (`options.higgsfield`, 기본 false). 이미지→영상이므로 이미지 업로드 엔드포인트 `POST /api/upload-image` 추가, 업로드된 이미지 1장을 통과 아이템에 적용
- `/api/health`에 `gpt_available`, `higgsfield_available` 추가

## 이벤트 프로토콜 (UI ↔ 서버 계약)

- 노드 ID: `trigger, script, quality, tts, subtitle, uptext, higgsfield, render, yt, tiktok, merge, discard, notify`
- 상태: `running | success | error | skipped | simulated`
- `POST /api/run` body: `{products:[...], options:{engine, tts, render, higgsfield, voice, rate, image_id}}`

## 하지 않는 것

- YouTube/TikTok 실제 업로드 API (시뮬레이션 유지)
- shorts-pipeline-visualizer.html 변경
- Streamlit app.py 변경
