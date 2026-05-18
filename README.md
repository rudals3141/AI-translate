# AI 실시간 번역 서비스

실시간 음성 인식 + Claude AI 번역 + LangGraph 파이프라인으로 구성된 웹 번역 서비스

## 아키텍처

```
브라우저 (Web Speech API)
    ↓ 실시간 음성 → 텍스트 (STT, 클라이언트 사이드)
WebSocket
    ↓ 텍스트 전송
백엔드 (FastAPI + LangGraph)
    ↓ Claude API 스트리밍 번역
WebSocket
    ↓ 번역 청크 스트리밍
프론트엔드 (React)
    → 실시간 자막 표시

세션 종료 시:
LangGraph → Claude API 요약 생성 → DB 저장
```

## 기술 스택

| 영역 | 기술 |
|------|------|
| 프론트엔드 | React 18 + TypeScript + Vite + TailwindCSS |
| 상태 관리 | Zustand |
| 백엔드 | FastAPI + Python |
| AI 파이프라인 | LangGraph |
| AI 모델 | Claude (Anthropic) |
| STT | Web Speech API (브라우저 내장) |
| 녹음 | MediaRecorder API |
| DB | SQLite + SQLAlchemy (async) |
| 실시간 통신 | WebSocket |

## 프로젝트 구조

```
AI_Dev_translate/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI 진입점
│   │   ├── config.py            # 환경 설정
│   │   ├── database.py          # DB 연결
│   │   ├── models/              # SQLAlchemy 모델
│   │   ├── graph/               # LangGraph 파이프라인
│   │   │   └── translation_graph.py  # 번역 + 요약 그래프
│   │   ├── routers/
│   │   │   ├── sessions.py      # REST API (세션 조회/삭제)
│   │   │   └── ws.py            # WebSocket 핸들러
│   │   └── services/
│   │       └── storage_service.py   # 오디오 파일 저장
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    └── src/
        ├── pages/
        │   ├── Home.tsx         # 메인 녹음/번역 페이지
        │   ├── History.tsx      # 번역 기록 목록
        │   └── SessionDetailPage.tsx  # 세션 상세 (AI 요약, 오디오, 전체 기록)
        ├── components/
        ├── hooks/
        │   ├── useWebSocket.ts       # WS 연결 관리
        │   ├── useSpeechRecognition.ts  # 브라우저 STT
        │   └── useAudioRecorder.ts   # 오디오 녹음
        ├── store/useStore.ts    # Zustand 전역 상태
        └── services/api.ts     # REST API 클라이언트
```

## 주요 기능

- **실시간 번역**: 말하는 즉시 Claude API 스트리밍으로 번역 텍스트 실시간 출력
- **다국어 지원**: 한국어, 영어, 일본어, 중국어, 스페인어, 프랑스어, 독일어
- **녹음 저장**: MediaRecorder로 세션 오디오 저장 및 재생
- **번역 기록**: 세션별 전체 대화 기록 조회
- **AI 요약**: 세션 종료 시 LangGraph + Claude로 자동 요약 생성

## 설치 및 실행

### 1. 백엔드

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# .env 파일 생성
cp .env.example .env
# ANTHROPIC_API_KEY 입력

uvicorn app.main:app --reload --port 8000
```

### 2. 프론트엔드

```bash
cd frontend
npm install
npm run dev
```

브라우저에서 http://localhost:5173 접속

## 환경 변수

### backend/.env

```
ANTHROPIC_API_KEY=sk-ant-...
DATABASE_URL=sqlite+aiosqlite:///./translate.db
UPLOAD_DIR=./uploads
FRONTEND_URL=http://localhost:5173
CLAUDE_MODEL=claude-3-5-sonnet-20241022
```

### frontend/.env (선택사항)

```
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000/ws
```

## WebSocket 메시지 프로토콜

### 클라이언트 → 서버

| 타입 | 설명 |
|------|------|
| `start_session` | 세션 시작 (언어, 제목 포함) |
| `transcript` | STT 결과 텍스트 전송 |
| `end_session` | 세션 종료 + AI 요약 요청 |

### 서버 → 클라이언트

| 타입 | 설명 |
|------|------|
| `session_started` | 세션 ID 반환 |
| `translation_start` | 번역 시작 (원문 포함) |
| `translation_chunk` | 번역 스트리밍 청크 |
| `translation_complete` | 번역 완료 + DB 저장 완료 |
| `summary_generating` | 요약 생성 중 |
| `summary` | AI 요약 완료 |
| `error` | 에러 메시지 |

## 브라우저 호환성

- **Chrome / Edge**: 완전 지원 (Web Speech API)
- **Firefox**: 음성 인식 미지원 (번역 기능은 수동 입력으로 사용 가능)
- **Safari**: 제한적 지원
