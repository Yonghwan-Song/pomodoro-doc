---
sidebar_position: 1
sidebar_label: Overview
slug: /
---

import DiagramPopout from "../src/components/DiagramPopout";
import Collapse from "../src/components/Collapse";
import Link from "@docusaurus/Link";

# Pomodoro — 실시간 WebRTC 스터디룸 & 주간 AI 리포트 풀스택 웹 앱

기획·설계부터 프론트엔드(React/TS), 백엔드(NestJS/PostgreSQL), 실시간 미디어(mediasoup SFU), 배포(Vercel/Render/GCP)까지 **단독으로 구현·운영한 풀스택 웹 앱**입니다.

- **실시간 WebRTC 영상 공유 (mediasoup SFU)**: NestJS + Socket.IO 시그널링 세션 승계, TCP/UDP 독립 단절 복구(ICE Restart) 및 로컬 패킷 차단 테스트
- **수치 환각 방지·장애 대응 주간 AI 리포트**: 정량 계산은 백엔드 순수 통계 엔진으로 분리하고 LLM은 비정형 사유 분류·코칭만 담당 + 불완전 결과 캐싱 차단 & Graceful Degradation
- **오프라인 대응 & 세션 데이터 모델링**: IndexedDB 오프라인 요청 큐잉·배치 병합, 세션 구간(집중·일시정지) 타임라인 모델링 및 기존 데이터 백필, PostgreSQL(Drizzle ORM) 스키마 설계

<div className="hero-cta">
  <a className="hero-cta__btn hero-cta__btn--primary" href="https://pomodoro-yhs.vercel.app" target="_blank" rel="noopener noreferrer">라이브 웹 앱 열기 ↗</a>
  <a className="hero-cta__btn hero-cta__btn--secondary" href="https://github.com/Yonghwan-Song/pomodoro" target="_blank" rel="noopener noreferrer">GitHub 소스 코드 ↗</a>
  <a className="hero-cta__btn hero-cta__btn--secondary pdf-download" href="/pdfs/pomodoro-portfolio.pdf" target="_blank" rel="noopener noreferrer">포트폴리오 PDF 열기 / 인쇄</a>
</div>

<p className="hero-note">
  기본 타이머는 비로그인으로 체험 가능하며(Render 상시 운영), 통계·AI 리포트는 Google 로그인 및 누적 데이터가 필요합니다. <strong>WebRTC 스터디룸</strong>은 GCP 배포·검증 후 SFU VM·Egress 비용 관리와 다자간 시연 효율을 위해 인스턴스를 중지하고 <Link to="/features#group-study">시연 영상</Link>으로 제공합니다.
</p>

※ PDF에서는 다이어그램이 페이지 폭에 맞춰 작게 보일 수 있습니다. 원본 크기로 보거나 개별 인쇄하려면, 온라인 문서에서 다이어그램을 클릭해 주세요.

---

## 핵심 화면 미리보기

<div className="visual-hook-grid">
  <div className="visual-hook-card">

![WebRTC 스터디룸 다중 영상 공유](./img/group-study-tile.png)

<p className="visual-hook-card__title">WebRTC 영상 공유 스터디룸</p>
<p className="visual-hook-card__desc">mediasoup SFU + VP8 Simulcast 기반 다중 참가자 실시간 카메라 영상 공유</p>

  </div>
  <div className="visual-hook-card">

![주간 AI 리포트 개요 및 KPI](./img/ai_report/01-overview-and-kpis.png)

<p className="visual-hook-card__title">주간 AI 리포트 개요 & KPI</p>
<p className="visual-hook-card__desc">백엔드 순수 통계 엔진이 산출한 주간 정량 지표와 LLM 코칭 요약</p>

  </div>
  <div className="visual-hook-card">

![집중 구간 분포 SVG 차트](./img/ai_report/04-focus-run-svg-chart.png)

<p className="visual-hook-card__title">집중 구간 분포 SVG 차트</p>
<p className="visual-hook-card__desc">밀리초 타임라인 기반 연속 집중 구간 정량 시각화 (LLM 장애 시에도 정상 표시)</p>

  </div>
</div>

각 이미지를 클릭하면 원본 크기로 확대됩니다. 타이머, 일간·주간 통계, 목표 달성률, Todoist 연동 등 전체 기능과 시연 영상은 [Features](/features)에서 확인할 수 있습니다.

---

## 핵심 문제 해결 요약 (Top 3)

<div className="card margin-bottom--md">
  <div className="card__header">
    <h3>1. Socket.IO 기반 mediasoup(SFU) 시그널링 채널 및 세션 승계</h3>
  </div>
  <div className="card__body">
    <ul>
      <li><strong>문제</strong>: SFU 협상 이벤트를 <code>emit</code>/<code>once</code> 쌍으로 처리할 때 방 재입장 시 리스너 중복 등록이 발생했습니다. 또한 소켓 재연결마다 <code>socket.id</code>가 바뀌어 잠깐 끊겼다 돌아온 사용자가 스터디룸 참여 상태(영상 공유 연결)를 잃거나, 새 소켓으로 복구한 뒤 옛 소켓의 <code>ping timeout</code> <code>disconnect</code>가 뒤늦게 감지되어 방금 복구한 상태를 덮어쓰는 충돌이 발생했습니다.</li>
      <li><strong>해결 방식</strong>: 시그널링 이벤트를 요청–응답(공통 <code>AckResponse</code> + <code>ack</code> 콜백 직렬화)과 브로드캐스트로 분리했습니다. 신원은 handshake에서 검증한 Firebase UID로 분리해 재연결 시 기존 Peer를 승계하고, <code>currentSocketId</code>와 다른 구 소켓의 <code>disconnect</code>는 무시하며 <code>disconnect reason</code>에 따라 즉시 정리와 유예 타이머를 분기했습니다.</li>
      <li><strong>결과</strong>: 재연결 시 구 소켓이 새 스터디룸 상태를 덮어쓰는 충돌을 제거하고, 의도적 로그아웃과 일시적 네트워크 단절을 구분해 처리하는 SFU 시그널링 계층을 구축했습니다.</li>
    </ul>
  </div>
  <div className="card__footer">
    <Link to="/problem-solving#시그널링-채널-설계-socketio를-요청-응답-채널로-쓰기">
      자세히 보기 →
    </Link>
  </div>
</div>

<div className="card margin-bottom--md">
  <div className="card__header">
    <h3>2. WebRTC TCP·UDP 단절 복구 구현 및 로컬 패킷 차단 테스트</h3>
  </div>
  <div className="card__body">
    <ul>
      <li><strong>문제</strong>: 실시간 영상 공유는 시그널링(TCP)과 미디어 전송(UDP)이 분리되어 있어, 한쪽만 끊기거나 양쪽이 동시에 끊긴 뒤 서로 다른 순서로 복구되는 비대칭 장애가 발생했습니다.</li>
      <li><strong>해결 방식</strong>: UDP만 <code>failed</code> 상태가 되면 <code>ICE Restart</code>로 Transport를 재협상했습니다. TCP까지 함께 끊긴 경우에는 소켓 재연결 시 서버에 방 잔류 여부를 먼저 확인해, 유예 시간 내 복귀면 <code>send</code>/<code>recv</code> Transport에 <code>ICE Restart</code>를 수행하고 이미 퇴장 처리됐으면 클라이언트도 방에서 정리했습니다. 또한 재단절로 <code>RESTART_ICE</code> ACK가 중복 도착해도 <code>connectionState</code> 가드로 중복 재협상을 막았습니다.</li>
      <li><strong>결과</strong>: 실기기(모바일)와 로컬 서버 사이에 <code>adb reverse</code>·<code>tcpkill</code>(TCP 차단)과 USB 테더링(AP Isolation 우회)·<code>iptables</code>(UDP 차단) 스크립트를 구성해, TCP/UDP 개별 및 동시 단절의 4가지 복구 순서에서 자동 복구가 동작하는지 직접 테스트했습니다.</li>
    </ul>
  </div>
  <div className="card__footer">
    <Link to="/problem-solving#webrtc-disconnection-handling">
      자세히 보기 →
    </Link>
  </div>
</div>

<div className="card margin-bottom--md">
  <div className="card__header">
    <h3>3. 수치 환각 방지와 LLM 장애 대응을 갖춘 주간 AI 리포트 파이프라인</h3>
  </div>
  <div className="card__body">
    <ul>
      <li><strong>문제</strong>: 밀리초 단위 학습 로그를 LLM에 통째로 넘기면 수치 환각이 발생하고, LLM 일시 과부하 시 리포트 전체가 실패하거나 불완전한 결과가 영구 캐싱되는 위험이 있었습니다.</li>
      <li><strong>해결 방식</strong>: 집중 구간 분포·완료율·효율 지표는 백엔드 순수 통계 엔진으로 결정론적 계산을 분리하고, LLM은 비정형 중단 사유 분류와 코칭 서술만 담당하도록 제한했습니다. 또한 캐시 저장 가드(<code>isWeeklyReportCacheable</code>)로 불완전 결과의 영구 저장을 차단했습니다.</li>
      <li><strong>결과</strong>: 동일한 주간 데이터에 대해 항상 일관된 정량 수치를 보장하고, LLM 장애 시에도 정량 지표와 SVG 차트가 정상 노출되는 Graceful Degradation을 구현했습니다.</li>
    </ul>
  </div>
  <div className="card__footer">
    <Link to="/ai-report">
      아키텍처 보기 →
    </Link>
    <br />
    <Link to="/ai-report/engineering-decisions">
      설계 의사결정 및 장애 대응 →
    </Link>
  </div>
</div>

### 그 외 해결한 문제

- **AI 리포트용 레거시 세션 데이터 정규화·백필**: 과거 JSONB 일시정지·분 단위 요약 기록을 `session_pauses`·`session_segments` 타임라인으로 이관·백필해 과거 주차까지 분석 가능하게 정비 ([일시정지 분리](/database/session-pause-backfill) · [세션 구간 백필](/database/session-segments-backfill))
- **오프라인 요청 큐잉 및 배치 병합**: 네트워크 단절 중 발생한 요청을 보관(탭 종료·로그아웃 시 IndexedDB 영속화)하고, 동일 리소스 수정(PATCH)을 하나로 병합해 복구 시 재전송 ([자세히 보기](/problem-solving#인터넷-연결이-끊길-때에도-핵심-기능-사용할-수-있게-하기))
- **세션 진행 중 페이지 이동 시 상태 동기화**: Service Worker 수명 제약 확인 후 카운트다운을 메인 스레드 + Pub/Sub + IndexedDB 복원 구조로 전환 ([자세히 보기](/problem-solving#한-세션이-진행-중일-때pomo-or-break-관계없이-다른-페이지들을-자유롭게-방문할-수-있도록-하는-것))
- **Category·Task 변경 이력 기반 Session Segmentation**: Category·Task 변경과 일시정지 이력을 결합해 밀리초 단위 집중 타임라인으로 분할 ([자세히 보기](/problem-solving#session-segmentation))
- **반응형 Horizontal Timeline 직접 구현**: 인라인 스타일(`ref.style` 드래그·휠 제어)을 유지하면서 `window.matchMedia()` 기반 픽셀 재계산으로 반응형 구현 ([자세히 보기](/problem-solving#horizontal-timeline-만들기))

---

## 시스템 아키텍처 (Architecture)

핵심 시스템 구조인 <strong>Container Diagram (C2)</strong>과 **SFU 미디어 전송 구조**를 먼저 배치했습니다. 상위 문맥(C1)과 백엔드 내부 컴포넌트(C3)는 아래 접기 영역에서 확인할 수 있습니다.

### Container Diagram (C2)

'뽀모도로 앱'이 어떤 기술적인 컨테이너들(웹 애플리케이션, API·시그널링·SFU 서버, 데이터베이스)과 외부 서비스로 구성되어 있는지 보여줍니다.

<DiagramPopout>

```mermaid
flowchart TD
    User("fa:fa-user 사용자")

    subgraph "외부 시스템"
        Google("<b>Google</b><br>[Identity Provider]")
        Firebase("<b>Firebase Admin</b><br>[Token Verification]")
        Todoist("<b>Todoist API</b><br>[Task Management]")
        Gemini("<b>Gemini API</b><br>[Reason Categorization & Coaching]")
    end

    subgraph "뽀모도로 관리 시스템"
        direction LR
        Frontend("<b>프론트엔드</b><br>[React SPA + mediasoup-client(full-ICE)]")
        Backend("<b>백엔드 API</b><br>[NestJS: REST + Signaling(Socket.IO) + Mediasoup SFU(ICE-lite)]")
        Database("<b>데이터베이스</b><br>[PostgreSQL + Drizzle ORM]")
    end

    User -- "사용" --> Frontend
    Frontend -- "API 요청<br>[HTTPS/REST]" --> Backend
    Frontend -- "시그널링<br>[Socket.IO]" --> Backend
    Frontend -- "미디어 업스트림 (내 영상)<br>[WebRTC/RTP]" --> Backend
    Backend -- "미디어 다운스트림 (다른 참가자 영상)<br>[WebRTC/RTP]" --> Frontend
    Frontend -- "OAuth 2.0 인증" --> Google
    Frontend -- "OAuth 동의 화면으로 리다이렉트" --> Todoist
    Backend -- "ID 토큰 검증" --> Firebase
    Backend -- "데이터 Read/Write" --> Database
    Backend -- "할 일 목록 동기화<br>[REST API]" --> Todoist
    Backend -- "사유 분류 · 주간 코칭<br>[HTTPS]" --> Gemini

    style User fill:#2a9d8f,stroke:#264653,color:#fff
    style Frontend fill:#264653,stroke:#2a9d8f,color:#fff
    style Backend fill:#264653,stroke:#2a9d8f,color:#fff
    style Database fill:#264653,stroke:#2a9d8f,color:#fff
    style Google fill:#e76f51,stroke:#f4a261,color:#fff
    style Firebase fill:#e76f51,stroke:#f4a261,color:#fff
    style Todoist fill:#e76f51,stroke:#f4a261,color:#fff
    style Gemini fill:#e76f51,stroke:#f4a261,color:#fff
```

</DiagramPopout>

### 미디어 전송 구조 (SFU)

런타임에 **미디어가 실제로 흐르는 모양**을 참가자 3명인 방 기준으로 표현했습니다.

<DiagramPopout>

```mermaid
flowchart LR
    subgraph Up["참가자 3명 · 송신 관점"]
        direction TB
        A1["Peer A<br/>sendTransport 1"]
        B1["Peer B<br/>sendTransport 1"]
        C1["Peer C<br/>sendTransport 1"]
    end

    subgraph SFU["mediasoup SFU (worker 1 / router 1 - 모든 방이 공유)"]
        direction TB
        P["Producer 3개<br/>참가자당 1개"]
        F["선택적 포워딩<br/>재인코딩 없음<br/>수신자 대역폭에 맞춰 레이어만 선택"]
        K["Consumer 6개<br/>3 x (3 - 1)"]
        P --> F --> K
    end

    subgraph Down["같은 참가자 3명 · 수신 관점"]
        direction TB
        A2["Peer A<br/>recvTransport 1<br/>B, C를 소비"]
        B2["Peer B<br/>recvTransport 1<br/>A, C를 소비"]
        C2["Peer C<br/>recvTransport 1<br/>A, B를 소비"]
    end

    A1 -- "업스트림 1개<br/>VP8 simulcast L0(1/4) · L1(1/2) · L2(원본)" --> P
    B1 -- "업스트림 1개" --> P
    C1 -- "업스트림 1개" --> P

    K -- "다운스트림 2개" --> A2
    K -- "다운스트림 2개" --> B2
    K -- "다운스트림 2개" --> C2

    style A1 fill:#264653,stroke:#2a9d8f,color:#fff
    style B1 fill:#264653,stroke:#2a9d8f,color:#fff
    style C1 fill:#264653,stroke:#2a9d8f,color:#fff
    style A2 fill:#264653,stroke:#2a9d8f,color:#fff
    style B2 fill:#264653,stroke:#2a9d8f,color:#fff
    style C2 fill:#264653,stroke:#2a9d8f,color:#fff
    style P fill:#2a9d8f,stroke:#264653,color:#fff
    style F fill:#e76f51,stroke:#264653,color:#fff
    style K fill:#e9c46a,stroke:#264653,color:#000
```

</DiagramPopout>

왼쪽과 오른쪽은 **같은 참가자 3명**이며, 한 사람이 동시에 송신자이자 수신자라는 점을 화살표가 겹치지 않게 나눠 그린 것입니다.

- **업스트림 3개, 다운스트림 6개**라는 비대칭이 SFU의 핵심입니다. P2P라면 각 참가자가 나머지 모두에게 직접 보내야 해서 1인당 N-1개를 업로드해야 하지만, SFU에서는 **한 번만 올리고 복제는 서버가** 합니다. 업로드 대역폭이 참가자 수에 비례해 늘어나지 않습니다.
- 대신 서버는 **재인코딩을 하지 않습니다.** 그래서 수신자별 화질 조절은 서버가 새로 만들어내는 것이 아니라, 송신자가 미리 올려둔 simulcast 레이어 중 하나를 고르는 방식으로 이뤄집니다. 요청한 화질과 실제 전달되는 화질이 어긋날 수 있는 이유이기도 합니다([관련 문제 해결](/problem-solving#webrtc-수신-화질-요청과-실제의-괴리-다루기)).
- 미디어는 UDP로, 시그널링(Socket.IO)은 TCP로 흐르며 서로 독립적으로 끊길 수 있습니다. 이 점을 다룬 내용은 [WebRTC Disconnection Handling](/problem-solving#webrtc-disconnection-handling)에 있습니다.
- 현재 카메라 영상 공유는 비디오만 전송합니다(`getUserMedia({ video: true, audio: false })`). 또한 mediasoup worker와 router를 각각 하나만 두고 모든 방이 공유하므로, 방이 늘어나면 방별 router 분리가 필요합니다.

<Collapse title="System Context Diagram (C1) 펼치기">

외부 세계(사용자, Google, Firebase, Todoist, Gemini API)와의 최상위 상호작용 지도입니다.

<DiagramPopout>

```mermaid
flowchart TD
    %% --- 노드 정의 ---
    User("fa:fa-user 사용자")

    subgraph " "
        App("<b>뽀모도로 생산성 앱</b><br>(Our System)")
    end

    subgraph "외부 시스템"
        direction LR
        Google("fa:fa-brands-google Google<br>(인증)")
        Firebase("fa:fa-brands-google Firebase<br>(토큰 검증)")
        Todoist("fa:fa-check-square Todoist<br>(업무 관리)")
        Gemini("<b>Gemini API</b><br>(주간 AI 리포트)")
    end

    %% --- 관계 정의 ---
    User -- "액션 수행 (클릭, 입력 등)" --> App
    App -- "UI 업데이트 및 피드백" --> User
    User -- "영상 스트림 (WebRTC/ICE via SFU)" --> App
    App -- "미디어 라우팅" --> User

    App -- "사용자 인증" --> Google
    App -- "토큰 검증" --> Firebase
    App -- "Task 데이터 동기화" --> Todoist
    App -- "사유 분류 · 주간 코칭" --> Gemini

    %% --- 스타일 꾸미기 ---
    style User fill:#2a9d8f,stroke:#264653,color:#fff
    style App fill:#264653,stroke:#2a9d8f,color:#fff
    style Google fill:#e76f51,stroke:#f4a261,color:#fff
    style Firebase fill:#e76f51,stroke:#f4a261,color:#fff
    style Todoist fill:#e76f51,stroke:#f4a261,color:#fff
    style Gemini fill:#e76f51,stroke:#f4a261,color:#fff
```

</DiagramPopout>

</Collapse>

<Collapse title="Component Diagram (C3) — 실시간 그룹 스터디 백엔드 펼치기">

NestJS 백엔드 내부의 시그널링 게이트웨이, 그룹 스터디 관리 서비스, mediasoup SFU, 인메모리 Room/Peer 상태의 협력 구조입니다.

<DiagramPopout>

```mermaid
    flowchart TD
        %% 외부 서비스 및 클라이언트 정의
        Frontend["Frontend (React / mediasoup-client / socket.io-client)"]
        FirebaseAuth["Firebase Auth (External Auth Service)"]
        Postgres[("PostgreSQL (Drizzle ORM)")]

        %% 백엔드 API (서브그래프 중첩 제거)
        subgraph Backend ["Backend API (NestJS Container) - 그룹 스터디(실시간) 부분"]
            Gateway["SignalingGateway (signaling module)"]
            GroupService["GroupStudyManagementService (group-study-management module)"]
            MediasoupSvc["MediasoupService (mediasoup module)<br/>worker / router 소유"]
        end

        %% 같은 컨테이너 안의 REST 부분 (이 다이어그램의 상세 대상은 아님)
        Rest["REST API 모듈<br/>users · categories · cycle-setting<br/>pomodoros · today-records · todoist · ai-report"]

        %% 인메모리 상태 세션 (별도 서브그래프로 분리)
        subgraph Memory ["In-Memory Session States"]
            RoomEntity["Room Entity (In-Memory Room State)"]
            PeerEntity["Peer Entity (In-Memory Peer State)"]
        end

        %% 연결선 정의 (가장 표준적인 -->|라벨| 문법 사용)
        %% [A] 클라이언트 요청 처리 흐름
        Frontend -->|1. 소켓 연결 요청 및 시그널링| Gateway
        Gateway -.->|2. handshake 단계에서 ID 토큰 검증| FirebaseAuth

        Gateway -->|3. Delegate Logic| GroupService
        Gateway -->|Query RTP Capabilities| MediasoupSvc

        GroupService -->|4. Delegate Transport Creation| MediasoupSvc

        %% [B] 서버 시작 시 한 번 일어나는 흐름 (위 번호와 별개)
        GroupService -->|"서버 시작 시 - DB에서 방 메타데이터 조회"| Postgres
        GroupService -->|"서버 시작 시 - 조회한 데이터로 Room 객체 생성"| RoomEntity

        GroupService -->|Manage State| RoomEntity
        GroupService -->|Manage State| PeerEntity
        RoomEntity -->|Map Active Peers| PeerEntity

        MediasoupSvc -->|"RTP 미디어 중계 - mediasoup worker와 브라우저 사이"| Frontend

        %% [C] REST 부분 (같은 컨테이너, 상세는 생략)
        Frontend -->|"REST 요청 (HTTPS)"| Rest
        Rest -->|"Drizzle ORM"| Postgres

        %% 스타일 정의 (가장 호환성 높은 속성만 사용)
        style Frontend fill:#264653,stroke:#2a9d8f,color:#fff
        style FirebaseAuth fill:#4c566a,stroke:#d08770,color:#fff
        style Gateway fill:#2a9d8f,stroke:#264653,color:#fff
        style GroupService fill:#2a9d8f,stroke:#264653,color:#fff
        style MediasoupSvc fill:#e76f51,stroke:#264653,color:#fff
        style RoomEntity fill:#e9c46a,stroke:#264653,color:#000
        style PeerEntity fill:#e9c46a,stroke:#264653,color:#000
        style Postgres fill:#4f772d,stroke:#31572c,color:#fff
        style Rest fill:#6c757d,stroke:#343a40,color:#fff
```

</DiagramPopout>

</Collapse>

---

## 기술 스택

| 영역 | 핵심 기술 |
| :--- | :--- |
| **Frontend** | TypeScript, React, React Router, Zustand, Axios (Interceptors), Styled Components, Recharts, IndexedDB (`idb`) |
| **Backend & DB** | TypeScript, NestJS, PostgreSQL, Drizzle ORM |
| **Real-time & Media** | WebRTC, `mediasoup` / `mediasoup-client` (SFU · VP8 Simulcast), Socket.IO |
| **AI & Pipeline** | Vercel AI SDK (`ai`, `@ai-sdk/google`), Gemini API, Zod (Structured Output), 모델 Fallback & 불완전 결과 캐싱 차단 |
| **Auth & Integration** | Firebase Authentication / Admin SDK, Google OAuth 2.0, Todoist REST API |
| **Infra & Ops** | Vercel (Frontend), Render (Core API 상시 운영), Neon (PostgreSQL), GCP Compute Engine · Nginx · PM2 (WebRTC SFU 배포·검증) |

---

## 주요 기능 요약

- **실시간 영상 공유 스터디룸**: `mediasoup` SFU 기반 다중 참가자 카메라 영상 공유, VP8 Simulcast 화질 레이어 선택 및 실제 전송 레이어 동기화, 단절 자동 복구 ([Features](/features#group-study))
- **주간 AI 리포트 & 정량 시각화**: 백엔드 통계 엔진 + LLM 코칭 파이프라인, SVG 집중 구간 차트 및 방해 요인 분류 ([AI Report](/ai-report))
- **타이머 & 타임라인**: 일시정지 구간 측정, 세션 중 카테고리 전환, 사이클 이행률 피드백, 오프라인 요청 복구 ([Features](/features#timeline))
- **통계·목표 & 외부 연동**: 일간·주간 비교 통계, 목표 달성률 추적, Todoist 태스크 연동 ([Features](/features#statistics))
