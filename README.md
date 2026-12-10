# 🎙️ LiveInterview: Interview Platform with Mini RAG

LiveInterview connects **HR**, **candidates** and **students** in one platform: live human interviews with video and a collaborative code editor, an AI voice mock interviewer, DSA practice, and a **Mini RAG module** where users upload notes, ask questions with cited answers, and take auto-generated quizzes.

| | |
|---|---|
| **Live app** | https://live-interview-ten.vercel.app (RAG demo: `<https://.../kb>`) |
| **API docs** | `<https://<rag-service-url>/docs>` |
| **Repos** | [LiveInterview](https://github.com/TechTAnish-07/LiveInterview) (React + Spring Boot) · [InterviewAgent](https://github.com/TechTAnish-07/InterviewAgent) (FastAPI + voice agent + RAG) |
| **Resume** | `<resume link>` |
| **Demo login** | `<email / password>` |

> Replace every `<...>`. Delete any line that is not true of your final build.

---

## 1. Feature overview

### 🧠 Mini RAG (assessment module) 
- **Ingest** pasted text or uploaded PDF/TXT → chunk → embed → hosted vector DB
- **Ask** a question → retrieve (MMR) → rerank → LLM answer with inline `[1] [2]` citations and source snippets
- **Quiz from your notes**: MCQ and short-answer questions generated from the uploaded material, graded against source chunks
- **Mock interview from your notes**: the AI voice interviewer uses the same retriever to ask questions bounded to the uploaded material (see section 3.7)
- **Graceful no-answer** handling, plus per-request timing and token/cost estimates
- `<optional: retrieval debug panel, streaming answers, document management, eval page>`

### 🤝 Live human interviews (HR ↔ candidate)
- **HR scheduling**: create an interview, get a shareable meeting link, email invites (Brevo), end the interview
- **Join by link** with a pre-join screen; candidates see their upcoming and past interviews
- **Real-time video call**: WebRTC with STOMP/WebSocket signaling and TURN relay support for restrictive networks
- **Presence tracking** so HR can see who has joined
- **Auto-expiry**: a scheduler marks stale interviews as expired every minute

### 💻 Collaborative coding round
- **Monaco editor** with live code sync between HR and candidate over WebSocket
- **HR pushes questions** to the candidate's screen in real time
- **Run code** via Judge0 (Java, C++, Python); output is synced to both sides
- **Interview state recovery** (current question and code) if someone reconnects

### 🛡️ Proctoring signals
- Detects **tab switches**, **window focus loss** and **fullscreen exit** during the interview
- Events are streamed to the HR view as security flags, and can be fetched later

### 🤖 AI voice mock interviewer
- **Full-duplex voice interview** on LiveKit: Silero VAD, Groq Whisper STT, Gemini LLM, Fish Audio TTS
- **Resume-aware**: PDF resume upload (PDFBox), text normalization, and a **pre-flight relevance check** against the target job title
- **RAG-grounded questions (bounded interview)**: the interviewer is fed a knowledge base (for example a software-dev question PDF) through retrieval, and asks and grades questions **only from that material**, with source citations in the feedback report `<mark as done only when wired and tested>`
- **In-interview coding panel**: the AI shows a coding question, reads the candidate's code and run results, and discusses them
- **Bounded working memory** (sliding window + rolling summary) to keep long interviews within context limits
- **Moderation**: off-topic or inappropriate answers get warnings, then a policy-based end
- **Time limits** with a wrap-up warning, and a turn cap
- **Auto-generated feedback report** and saved transcript, with an interview history and detail view
- Per-user LLM key support `<verify before claiming>`

### 📚 Practice and DSA tracker
- **Practice questions** with code submission and progress tracking
- **DSA tracker** with a curated question bank (128 questions across topics and difficulty), notes per question, progress overview, filters and a **revision list**
- **Admin question management** (add, edit, delete)

### 🔐 Auth, roles and admin
- Registration with **email verification**, login, **JWT + refresh tokens**, logout
- **Role-based access** (Admin, HR, Candidate) with separate dashboards and protected routes
- **Admin dashboard**: create users and view platform stats
- **Service-to-service security**: internal API key between Spring Boot and the Python services, and authenticated WebSocket channels

### ✅ Engineering
- Spring Boot integration tests (`DsaTrackerTests`) and a pytest suite for the agent (memory, moderation, interruption, time limits, coding tools)
- Dockerfiles for both services, deployed on free tiers (Vercel, Render)

---

## 2. Architecture

```mermaid
flowchart LR
    U[React Frontend] -->|JWT / REST| S[Spring Boot API]
    U <-->|STOMP WebSocket| S
    U <-->|WebRTC| U2[Other participant]
    U <-->|WebRTC voice| LK[LiveKit]

    S --> DB[(PostgreSQL)]
    S -->|code run| J[Judge0]
    S -->|email| B[Brevo]
    S -->|internal API key| P[FastAPI service]

    P -->|resume normalize + relevance| LLM[Gemini via LiteLLM]
    P -->|dispatch agent| LK
    AG[Voice agent worker] <--> LK
    AG -->|context, feedback| S
    AG -->|retrieve chunks| P

    subgraph RAG [Mini RAG module]
      P --> CH[Loader + Chunker]
      CH --> EM[Embedding model]
      EM --> VDB[(Hosted vector DB)]
      VDB --> RR[Reranker]
      RR --> LLM
    end
```

The browser only talks to Spring Boot. Spring authenticates, owns the data and forwards AI work to the Python service. **All API keys stay server-side.**

---

## 3. Mini RAG details

### 3.1 Providers

| Concern | Provider / model | Why |
|---|---|---|
| Vector DB | `<Supabase pgvector / Qdrant Cloud>` | `<reason>` |
| Embeddings | `<model>`, dimension `<N>` | `<reason>` |
| Reranker | `<Cohere / Jina>` | `<reason>` |
| LLM | `<Gemini via LiteLLM>` | `<reason>` |

### 3.2 Vector DB schema and index config

| Setting | Value |
|---|---|
| Collection / table | `<kb_chunks>` |
| Dimension | `<N>` (must match the embedding model) |
| Metric / index | cosine, `<HNSW>` `<params>` |
| Point ID | `sha1(doc_id + ":" + chunk_index)` |
| **Upsert strategy** | Same ID overwrites, so re-uploads never duplicate; deleting a doc removes all its chunk IDs |
| Metadata per chunk | `doc_id, source, title, section, page, position, text, owner_id` |

### 3.3 Chunking

| Parameter | Value |
|---|---|
| Size | `<1000>` tokens (800–1,200) |
| Overlap | `<12%>` |
| Split order | headings → paragraphs → sentences |
| Config | `CHUNK_SIZE`, `CHUNK_OVERLAP` |

### 3.4 Retrieval and reranking

| Stage | Setting |
|---|---|
| Vector search | top-k = `<20>` |
| MMR | lambda = `<0.5>` |
| Reranker | `<model>`, keep top-n = `<5>` |
| No-answer threshold | rerank score < `<0.x>` → "not found in your material" |

### 3.5 Answers, citations and quiz
The LLM answers **only** from the numbered chunks and cites them as `[n]`; chunk text is treated as untrusted data. For quizzes, chunks are sampled across the document, questions come back as strict JSON with a source `chunk_id` and page, and unsupported questions are rejected. Correct answers are not sent to the browser before submission.

### 3.6 RAG API (via Spring Boot)

| Endpoint | Purpose |
|---|---|
| `POST /api/kb/ingest` | Upload or paste text |
| `POST /api/kb/query` | Ask → answer, citations, timings |
| `GET /api/kb/docs`, `DELETE /api/kb/docs/{id}` | Manage documents |
| `POST /api/kb/quiz/generate`, `POST /api/kb/quiz/{id}/submit` | Quiz |

### 3.7 RAG in the AI mock interview (bounded questions)

The voice interviewer reuses the same RAG pipeline, so it asks questions from the uploaded material instead of from the model's general knowledge. `<status: planned / in progress / done>`

```mermaid
flowchart LR
    PDF[Question PDF or notes] --> ING[Ingest: chunk + embed]
    ING --> VDB[(Vector DB)]
    C[Candidate answer, spoken] --> AG[Voice agent]
    AG -->|"retrieve_topic_chunks(topic)"| RET[Retriever + reranker]
    RET --> VDB
    RET -->|top chunks + page refs| AG
    AG -->|question or grading, grounded in chunks| C
    AG --> FB[Feedback report with source citations]
```

**How it works**
1. Before the interview, the user picks a knowledge base (for example a software-dev interview question PDF). Its `kb_id` is stored on the interview session and returned with the interview context.
2. The agent calls a `retrieve_topic_chunks(topic)` function tool, which hits the same retriever and reranker as Ask mode.
3. **Question generation:** the interviewer builds each question from the retrieved chunks. In **strict mode** it asks only from the material. When the material is exhausted, it says so and wraps up instead of inventing questions.
4. **Answer evaluation:** after the candidate answers, the agent compares the answer with the source chunk, so grading is based on the reference material and not on model guesswork.
5. **Feedback:** the final report lists, per question, the source chunk and page the expectation came from.

**Why RAG here:** it keeps questions on-topic and consistent with the user's chosen syllabus, makes grading verifiable, and lets anyone create a custom interview by uploading a different document.

---

## 4. Quick start

**Prerequisites:** Node 18+, Java 21, Python 3.10+, PostgreSQL, LiveKit (cloud or local), provider keys from section 3.

```bash
# RAG + agent service (port 8000)
cd InterviewAgent
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
python voice-agent/agent.py dev          # voice agent worker (separate terminal)

# Spring Boot backend (port 8080)
cd LiveInterview/backend && ./mvnw spring-boot:run

# Frontend (port 5173)
cd LiveInterview/frontend && npm install && npm run dev
```

**Environment (placeholders only; see `.env.example`):**

```env
# Python service
GEMINI_API_KEY=
GROQ_API_KEY=
FISH_API_KEY=
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
EMBEDDING_MODEL=
VECTOR_DB_URL=
VECTOR_DB_API_KEY=
RERANK_API_KEY=
CHUNK_SIZE=1000
CHUNK_OVERLAP=120
SPRING_BASE_URL=http://localhost:8080
INTERNAL_API_KEY=change-me

# Spring Boot
DB_URL=
DB_USERNAME=
DB_PASSWORD=
JWT_SECRET=
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
RESUME_NORMALIZATION_SERVICE_URL=http://localhost:8000
INTERNAL_SERVICE_API_KEY=change-me
ADMIN_EMAIL=
ADMIN_PASSWORD=
```

---

## 5. Evaluation (RAG)

Gold set: `eval/gold.json` · Run: `python eval/run_eval.py`

| # | Question | Expected source | In top-k? | Cited correctly? |
|---|---|---|---|---|
| 1 | `<...>` | `<page/section>` | `<y/n>` | `<y/n>` |
| 2 | `<...>` | `<...>` | `<y/n>` | `<y/n>` |
| 3 | `<...>` | `<...>` | `<y/n>` | `<y/n>` |
| 4 | `<...>` | `<...>` | `<y/n>` | `<y/n>` |
| 5 | `<...>` | `<...>` | `<y/n>` | `<y/n>` |

**Result:** hit@`<k>` = `<x/5>`, success rate = `<x/5>`. `<2–3 honest sentences.>`

---

## 6. Production notes
- Input validation, file-size limits, clear error responses, structured logs with request IDs
- Rate limiting on the public demo route
- Keys only in server env vars; `.env.example` contains placeholders only

## 7. Remarks
- **Limits hit:** `<embedding/rerank quotas, free-host cold starts, LiveKit minutes>`
- **Trade-offs:** `<chunk size vs. precision, rerank latency vs. quality, ...>`
- **Known issues:** `<be honest>`
- **Next steps:** `<hybrid BM25 + vector search, streaming, per-user quotas, bigger eval set>`

## 8. Credits and templates
- UI screens prototyped with `<Stitch>` and adapted by hand
- `<libraries, boilerplates, tutorials used>`

## 9. Author
**Tanish**, [@TechTAnish-07](https://github.com/TechTAnish-07), resume: `https://drive.google.com/file/d/1Ev2IhFrwoESqauLnOGNuCJA0XyZBmfb9/view?usp=drive_link`

## License
MIT
