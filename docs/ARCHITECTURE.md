# MuPol 아키텍처 기준

> 상태: MVP 아키텍처 권고안. 기술 스택은 핵심 PoC 통과 전까지 후보  
> 기준일: 2026-11-28  
> 목적: 구현자가 서비스 경계와 불변 규칙을 지키되, 후보 도구를 성급히 확정하지 않도록 한다.

## 1. 아키텍처 목표

- 모바일 우선 Web MVP를 작고 단순하게 출시한다.
- 공개 Portfolio의 SSR/SEO를 보장한다.
- Web과 향후 React Native가 같은 HTTP API 계약을 재사용할 수 있게 한다.
- 인증과 권한 검사를 서버 경계에 둔다.
- Activity를 한 번만 저장하고 Participation 관계로 여러 이력에 표시한다.
- private 원본 미디어와 public 파생 이미지를 분리한다.
- 초기 운영비와 운영 복잡도를 낮춘다.

## 2. 후보 시스템 구성

```mermaid
flowchart TD
    U["사용자·검색엔진"] --> W["Next.js Web"]
    W --> A["NestJS REST API"]
    A --> P["PostgreSQL"]
    A --> O["R2 Object Storage"]
    W --> I["인증 서비스"]
    A --> I
```

이 구성은 PoC 대상이며 아직 최종 채택이 아니다.

## 3. 기술 후보

| 영역 | 현재 후보 | 상태·검증 포인트 |
| --- | --- | --- |
| Web | Next.js App Router, React | `/@slug` SSR HTML, `/ko`·`/ja`, canonical/hreflang |
| API | NestJS REST | 인증·권한·트랜잭션 경계, RN 독립 호출 |
| 계약 | OpenAPI + Orval | 생성 클라이언트의 타입·런타임 동작 |
| 폼 | React Hook Form + Zod | Quick Add와 서버 DTO 규칙 중복 관리 주의 |
| 서버 상태 | TanStack Query | 캐시 무효화와 공개 전환 즉시 반영 |
| DB | Neon PostgreSQL + Prisma | 연결 방식, migration, rollback, 비용 |
| 인증 | Clerk 우선 PoC 후보 | NestJS에서 토큰 검증, user mapping, 비용·종속성 |
| 저장소 | Cloudflare R2 + sharp | private 원본, signed URL, public derivative |
| 배포 | Railway | Next/Nest 배포, cold start, egress, 월 비용 |
| 관측 | Sentry 후보 | 오류·성능 추적, 개인정보 마스킹 |
| CI | GitHub Actions 후보 | 타입 검사, 테스트, migration 검증 |

PoC 실패나 비용 조건 불충족 시 대안을 비교한다. 후보 도구를 코드 구조에 과도하게 결합하지 않는다.

## 4. 컴포넌트 책임

### 4.1 Next.js Web

- 페이지 렌더링, 입력 UX, 로컬 form state
- 공개 Portfolio 서버 렌더링
- 한국어·일본어 라우팅과 메타데이터
- OpenAPI로 생성된 클라이언트를 통한 API 호출
- 인증 UI 통합
- 권한의 사용자 안내는 제공하되 최종 권한 판정은 하지 않음

### 4.2 NestJS API

- 요청 DTO 검증과 인증 주체 해석
- 모든 소유권·권한 검사
- Activity/Participation/Draft/Media의 도메인 규칙
- DB 트랜잭션과 idempotency
- OpenAPI 문서의 원천
- signed upload/download 발급과 미디어 상태 관리

### 4.3 PostgreSQL

- 계정, 프로필, Team, Activity, Participation, 권한, Draft의 진실 원천
- 관계 무결성과 유일성 제약
- Activity 생성과 Draft 종료의 원자성

### 4.4 Object Storage

- private 원본과 public derivative를 다른 key prefix 또는 명확한 정책으로 분리
- DB가 객체 메타데이터와 처리 상태를 추적
- 객체 키를 사용자 입력에서 직접 신뢰하지 않음

## 5. API 설계 원칙

- REST + JSON을 기본으로 한다.
- OpenAPI 문서는 NestJS DTO/컨트롤러와 함께 갱신한다.
- Web이 수작업 타입이나 임의 fetch wrapper를 별도로 만들지 않도록 한다.
- React Native가 cookie 전제 없이 사용할 수 있는 bearer token 경계를 검증한다.
- 모든 쓰기 작업은 인증과 리소스 권한을 서버에서 다시 검사한다.
- 생성 요청은 `Idempotency-Key`를 지원하는 방향을 권장한다.
- 낙관적 동시성 충돌은 조용히 덮어쓰지 않고 `409`로 표현한다.
- 오류 응답은 안정적인 code와 사용자 메시지 분리를 고려한다.

초기 후보 endpoint:

| 목적 | 후보 endpoint |
| --- | --- |
| Activity 생성 | `POST /activities` |
| Activity 수정 | `PATCH /activities/{id}` |
| Participation 공개 범위 수정 | `PATCH /activity-participations/{id}` |
| Participation 추가·수정 | `/activities/{id}/participations` |
| 현재 Draft 조회 | `GET /me/activity-draft` |
| 현재 Draft 저장 | `PUT /me/activity-draft` |
| 현재 Draft 폐기 | `DELETE /me/activity-draft` |
| 업로드 준비 | media upload-intent endpoint |

endpoint 이름은 OpenAPI 초안과 함께 확정한다.

## 6. 공개 Portfolio 조회

- `/@slug` 서버 렌더링 시 공개 조회 API 또는 서버 전용 service를 호출한다.
- 해당 profile subject의 `PUBLIC` Participation과 연결된 Activity만 조회한다.
- Activity 또는 Participation 공개 범위를 변경한 요청이 성공하면 관련 Portfolio 캐시를 무효화한다.
- MVP에서 별도 materialized projection이나 비동기 이벤트 파이프라인은 필수가 아니다.
- PRIVATE 데이터가 HTML, 메타 태그, 로그, CDN 캐시에 섞이지 않도록 테스트한다.

## 7. Draft 경계

- 서버 Draft는 브라우저 종료·재접속·재로그인 복구의 기준이다.
- 클라이언트 form state는 즉시 입력 UX를 담당하고, 서버는 약 3초 debounce 스냅샷을 보존한다.
- 같은 페이지/탭의 입력은 form state로, 새로고침 이후는 서버 Draft로 복구한다.
- 네트워크 실패 시 마지막 성공 시각과 실패 상태를 구분해 표시한다.
- 다른 기기는 실시간 동기화하지 않고 마지막 서버 스냅샷만 복구한다.
- Activity 저장과 Draft 삭제는 같은 서버 트랜잭션에서 처리한다.

## 8. 미디어 경계

권장 흐름:

1. API가 업로드 의도와 권한을 검증한다.
2. 클라이언트가 signed upload로 private 원본을 전송한다.
3. API/worker가 업로드 완료와 파일 메타데이터를 검증한다.
4. 이미지 방향 정규화, EXIF 제거, 최대 2560px master와 2~3개 파생 크기를 생성한다.
5. 공개 Portfolio는 public derivative만 참조한다.

초기 정책:

- 파일당 최대 20MB
- Activity당 최대 10개 이미지
- 최대 60MP, 한 변 최대 12,000px
- JPEG/PNG/WebP 우선
- HEIC는 PoC 결과에 따라 포함 여부 결정
- 원본 다운로드는 권한 검사 후 짧은 만료 signed URL

## 9. 국제화와 SEO

- UI 언어는 한국어와 일본어를 지원한다.
- 사용자 콘텐츠는 한 언어의 원문으로 저장하며 자동 번역을 MVP에 넣지 않는다.
- `/ko/...`, `/ja/...`, `/@slug` 라우팅 충돌을 PoC에서 검증한다.
- 공개 페이지의 title, description, Open Graph, canonical, hreflang를 서버 HTML에서 확인한다.
- locale은 display text의 관심사이며 도메인 enum이나 사용자 데이터 번역과 섞지 않는다.

## 10. 보안·개인정보

- HTTPS 외 통신을 허용하지 않는다.
- 클라이언트가 보낸 accountId, role, object key를 권한 근거로 신뢰하지 않는다.
- PRIVATE 리소스는 목록과 단건 조회 모두 동일한 서버 권한 검사를 거친다.
- 업로드 MIME, 확장자, 실제 파일 시그니처, 크기·해상도를 검증한다.
- signed URL 만료를 짧게 두고 로그에 URL·토큰·개인정보를 남기지 않는다.
- 계정 탈퇴 시 공개 접근을 즉시 차단하고 Draft는 즉시 삭제한다.
- rate limit과 abuse 방어는 인증, 공개 조회, 업로드 endpoint 성격에 맞게 적용한다.

## 11. 운영·비용 기준

- 개발·운영 환경과 자격 증명을 분리한다.
- migration 적용과 rollback 절차를 문서화한다.
- 일일 백업을 기본 후보로 하며 MVP 목표 RPO/RTO는 best-effort 24시간이다.
- 복구 가능한지 주기적으로 확인한다.
- 정상 월 운영비 목표는 약 3,000엔 이내다.
- 월 1,500/2,400/3,000엔 구간에서 비용 알림을 둔다.
- 초기 계획 규모: 계정 100, MAU 30, 공개 조회 월 10,000, 최적화 이미지 10GB.

## 12. 의도적으로 피할 구조

- 기능별 마이크로서비스
- 이벤트 소싱과 CQRS 전면 도입
- 공개 Portfolio를 위한 별도 중복 데이터 저장
- Draft 실시간 동기화와 오프라인 변경 병합
- 자체 영상·음원 트랜스코딩 파이프라인
- Team 공동 관리가 생기기 전의 복잡한 ACL 편집기

## 13. PoC 후 확정할 결정

- Next.js route와 canonical 정책
- 인증 제공자와 토큰 검증 방식
- Neon 연결 방식과 Prisma migration 운영법
- R2 파생 이미지 처리 위치와 공개 방식
- Railway 서비스 구성과 월 비용
- 최종 monorepo 구조

## 14. 원본 문서

- [기술 스택 v0.2](https://app.notion.com/p/3da51af2cc6a817eb4c7dabe2f6bbf08)
- [비기능 요구사항 v0.4](https://app.notion.com/p/3da51af2cc6a81e3ab14d40f424e1658)
- [기술 스택 핵심 PoC 검증 v0.2](https://app.notion.com/p/41351af2cc6a8150b934de5a388c6137)

