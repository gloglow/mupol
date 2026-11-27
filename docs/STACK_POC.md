# MuPol 기술 스택 핵심 PoC 실행서

> 상태: 프로젝트 오너가 직접 실행할 최소 검증 절차  
> 기준일: 2026-11-28  
> 목적: 제품 전체를 미리 구현하지 않고, 기술 스택을 막을 수 있는 핵심 연결만 하루 안팎으로 검증한다.

## 1. 한 줄 목표

다음 단일 vertical slice가 실제로 동작하는지 확인한다.

```mermaid
flowchart TD
    L["로그인"] --> C["PUBLIC Activity 생성"]
    C --> D["Neon 저장"]
    D --> S["/@test SSR"]
    S --> M["R2 공개 파생 이미지"]
    M --> R["Railway 배포 확인"]
```

## 2. 이번 PoC에서 결정할 것

- Next.js App Router가 `/ko`, `/ja`, `/@slug`를 함께 처리할 수 있는가
- `/@slug`가 검색 가능한 서버 HTML과 메타데이터를 제공하는가
- NestJS가 OpenAPI를 만들고 Orval client가 Web에서 동작하는가
- 같은 bearer-token API 경계를 향후 React Native가 재사용할 수 있는가
- 인증 토큰을 NestJS에서 검증하고 소유권 검사를 수행할 수 있는가
- Neon/PostgreSQL과 Prisma migration 흐름이 안정적인가
- R2 private 원본과 public derivative를 분리할 수 있는가
- Railway에서 Web/API가 배포되고 소규모 비용 범위에 들어오는가

## 3. 하지 않을 것

- 실제 제품 전체 UI
- 최종 repository 구조 확정
- React Native 앱 생성·실행
- 인증 후보 여러 개의 완전 비교
- Team 권한 매트릭스 전체 구현
- 이미지 경계값 전체 테스트
- 장기 부하·7일 비용 측정
- 복구 훈련과 실패 migration 전체 자동화

## 4. 시작 전 원칙

- 별도 PoC branch를 사용한다.
- 실제 비밀값은 `.env.local` 또는 배포 환경 변수로만 관리하고 커밋하지 않는다.
- 무료 또는 최소 요금 범위에서 시작하며 유료 플랜 전환은 오너가 직접 결정한다.
- 기존 repository가 있으면 현재 구조를 먼저 검사한다. 아래 `web`, `api` 경로는 예시이며 병렬로 새 구조를 만들지 않는다.
- 사용 중인 패키지의 현재 공식 문서를 확인하고, 이 문서의 오래된 명령을 맹목적으로 실행하지 않는다.
- PoC 코드는 통과 후 폐기 또는 정리할 수 있게 제품 기능과 구분한다.

## 5. 최소 준비물

- Node.js LTS
- pnpm 또는 프로젝트가 채택한 package manager
- Git
- Neon 프로젝트와 PostgreSQL 연결 문자열
- 인증 서비스 테스트 프로젝트
- R2 bucket과 테스트 자격 증명
- Railway 테스트 프로젝트

Windows에서는 Git Bash 또는 WSL을 우선 권장한다. PowerShell에서 curl 검증이 필요하면 `curl.exe`를 명시한다.

## 6. Step 1 — 최소 Web/API 실행

### 작업

- Next.js App Router 앱을 실행한다.
- NestJS 앱을 실행한다.
- API에 `GET /health`를 만든다.
- Web 서버가 환경 변수로 API base URL을 읽어 `/health`를 호출한다.

### 성공 기준

- 로컬 Web과 API가 각각 재현 가능한 명령으로 실행된다.
- Web에서 API health 응답을 확인한다.
- browser bundle에 서버 비밀값이 포함되지 않는다.

### 실패 판단

- CORS, 환경 변수, dev proxy가 불안정해 매번 수동 조정이 필요하다.
- Web이 API 내부 구현에 직접 의존한다.

## 7. Step 2 — Route, SSR, SEO

### 작업

다음 route를 만든다.

- `/ko/poc`
- `/ja/poc`
- `/@test`

`/@test`는 서버에서 Portfolio API를 호출해 Activity 제목을 렌더링하고 title, description, Open Graph, canonical, hreflang 후보를 출력한다.

### 확인 방법

- 브라우저에서 세 route가 충돌 없이 열린다.
- `curl`로 `/@test` HTML을 받아 Activity 제목과 메타 태그를 찾는다.
- JavaScript를 비활성화해도 핵심 제목이 보이는지 확인한다.

### 성공 기준

- `/@test` 응답 HTML에 공개 Activity 내용이 존재한다.
- `/ko`와 `/ja`가 올바른 UI 언어로 렌더링된다.
- `/@test`와 locale route가 rewrite/redirect loop를 만들지 않는다.
- canonical/hreflang 정책을 설명할 수 있다.

### 위험 요소

- `@` route parsing과 middleware matcher
- locale middleware가 `/@slug`, API, 정적 asset까지 가로채는 문제
- 인증 cookie 때문에 공개 SSR이 깨지는 문제
- PRIVATE 응답의 CDN cache 혼입

## 8. Step 3 — NestJS, OpenAPI, Orval

### 최소 endpoint

| Method | Path | 목적 |
| --- | --- | --- |
| GET | `/health` | 상태 확인 |
| GET | `/poc/portfolio/:slug` | 공개 Portfolio 조회 |
| POST | `/poc/activities` | 인증된 Activity 생성 |
| GET | `/openapi.json` | API 계약 출력 |

생성 요청 예시:

```json
{
  "type": "LIVE",
  "title": "PoC Live",
  "visibility": "PUBLIC"
}
```

### 작업

1. NestJS DTO와 OpenAPI schema를 작성한다.
2. `/openapi.json`을 파일 또는 URL로 Orval에 제공한다.
3. TypeScript client를 생성한다.
4. Web에서 생성 client만 사용해 공개 조회와 생성 요청을 호출한다.
5. OpenAPI를 일부 바꾸고 client 재생성 시 타입 오류가 의도대로 드러나는지 확인한다.

### 성공 기준

- OpenAPI 생성이 한 명령으로 재현된다.
- Orval client 생성이 한 명령으로 재현된다.
- Web typecheck가 통과한다.
- 수작업으로 중복 작성한 request/response interface가 없다.
- 생성 client가 browser와 Next.js server 양쪽에서 필요한 호출을 지원한다.

### 위험 요소

- 인증 header 주입 방식이 browser/server마다 다른 문제
- `nullable`과 `optional`, enum, date serialization 불일치
- 생성 코드가 Node 전용 API를 포함해 React Native 재사용을 막는 문제
- API 배포 URL이 generated source에 하드코딩되는 문제

## 9. Step 4 — 인증과 권한 경계

### 작업

- Web에서 테스트 계정으로 로그인한다.
- Web이 받은 토큰을 `Authorization: Bearer ...`로 API에 전달한다.
- NestJS가 issuer, audience, signature, expiry를 검증한다.
- 외부 인증 subject를 내부 Account와 연결한다.
- `POST /poc/activities`는 인증된 사용자만 허용한다.
- 공개 Portfolio endpoint는 인증 없이 PUBLIC 데이터만 반환한다.

### 성공 기준

- 토큰 없음: `401`
- 유효하지 않은 토큰: `401`
- 유효한 토큰과 정상 body: `201`
- visibility 누락 또는 `null`: `400`
- 공개 조회: 비로그인 `200`, PRIVATE 데이터 미포함
- 권한 검사는 Next.js가 아니라 NestJS에서 최종 수행

### React Native 재사용 판정

실제 앱은 만들지 않는다. 생성 client가 다음 조건을 만족하는지만 확인한다.

- DOM, Next cookie, Next server action에 종속되지 않음
- base URL과 bearer token 공급 방식을 외부에서 주입 가능
- 표준 fetch 호환 adapter 사용 가능

### 위험 요소

- 인증 서비스 user와 내부 Account의 생명주기 불일치
- Web cookie를 신뢰하고 API 토큰 검증을 생략하는 구조
- vendor SDK 타입이 domain layer 전체로 퍼지는 문제
- 계정 삭제 webhook 재시도와 중복 처리

## 10. Step 5 — Neon, Prisma, migration

### 최소 schema

PoC에는 `Account`와 `Activity` 중심의 최소 테이블만 사용한다. 이는 최종 ERD가 아니다.

### 작업

1. 개발 DB 연결을 구성한다.
2. 초기 migration을 생성·적용한다.
3. Activity를 API로 생성하고 DB에서 확인한다.
4. 안전한 nullable 컬럼 하나를 추가하는 두 번째 migration을 적용한다.
5. 빈 DB에 migration 전체를 처음부터 적용한다.
6. pooled/direct URL 요구가 다르면 각각 어디에 쓰는지 기록한다.

### 성공 기준

- 로컬에서 migration 생성·적용이 재현된다.
- 배포 환경에서도 migration이 non-interactive하게 실행된다.
- 빈 DB 재구성이 가능하다.
- Prisma Client 연결이 serverless/long-running 환경 특성과 맞는다.
- 운영 migration과 개발 schema push를 구분한다.

### 위험 요소

- pooled URL로 migration을 실행해 발생하는 문제
- migration과 앱 배포 순서
- Railway replica 수에 따른 연결 수 증가
- destructive migration을 자동 승인하는 설정

## 11. Step 6 — R2 이미지 경계

### 작업

1. 원본 전용 private key에 테스트 이미지를 signed upload한다.
2. 권한 검사 뒤 짧은 만료 signed download가 동작하는지 확인한다.
3. sharp로 방향을 정규화하고 메타데이터를 제거한 파생 이미지를 생성한다.
4. 공개 key에 파생 이미지를 저장한다.
5. `/@test`가 공개 파생 이미지만 사용하게 한다.
6. 원본 key에 공개 URL로 접근했을 때 실패하는지 확인한다.

### 성공 기준

- 원본은 공개 접근 불가
- 유효한 signed URL만 원본 접근 가능
- 만료 후 signed URL 접근 실패
- 공개 파생 이미지는 Portfolio에서 표시
- 파생 이미지에 민감한 EXIF가 남지 않음
- DB에 object key와 처리 상태를 저장하며 클라이언트 URL을 진실 원천으로 삼지 않음

### 위험 요소

- bucket 전체를 public으로 열어 원본까지 노출
- signed URL을 로그·DB에 장기 보관
- 대형·악성 이미지로 인한 메모리 고갈
- 업로드 성공과 DB 기록 실패로 orphan object 발생

## 12. Step 7 — Railway 배포와 비용

### 작업

- Web과 API를 별도 서비스 또는 검증 가능한 후보 구성으로 배포한다.
- health check, 환경 변수, build/start command를 기록한다.
- DB migration 적용 시점을 기록한다.
- 배포된 `/@test`를 비로그인 상태에서 확인한다.
- 배포 후 최소 24시간 동안 오류, cold start, 메모리, 네트워크, 예상 월 비용을 확인한다.

### 성공 기준

- 새 checkout에서도 문서만 보고 배포 가능
- 배포 URL에서 Web → API → DB 전체 흐름 동작
- 공개 Portfolio SSR HTML 확인
- API health check 안정
- 비밀값이 build log나 client bundle에 노출되지 않음
- 현재 사용량 기준 예상 월 비용이 목표 범위를 설명 가능

### 위험 요소

- 서비스 sleep/cold start가 공개 페이지 체감 성능에 미치는 영향
- Web/API 간 내부·외부 network 비용
- preview 환경이 DB migration을 잘못 실행하는 문제
- 무료 크레딧을 정상 월 비용으로 오해하는 문제

## 13. 전체 판정표

| 항목 | Pass | Fail/재검토 |
| --- | --- | --- |
| SSR/SEO | `/@test` HTML에 콘텐츠·메타 존재 | client render에만 콘텐츠 존재 |
| i18n routing | `/ko`, `/ja`, `/@slug` 충돌 없음 | loop, 잘못된 locale 강제 |
| API 계약 | OpenAPI→Orval→Web typecheck 재현 | 수작업 타입·생성 실패 |
| RN 재사용성 | fetch/token/base URL 주입 가능 | Next 전용 종속성 필수 |
| 인증 | Nest가 토큰·권한 최종 검증 | Web만 검사 |
| DB | migration·빈 DB 재구성 성공 | 수동 수정 의존 |
| R2 | 원본 private, 파생본 public | 원본 공개 또는 권한 우회 |
| 배포 | 전체 slice 동작, 비용 추정 가능 | 수동 patch 반복, 비용 불명 |

## 14. 오너가 남길 증거

- 사용한 commit hash와 branch
- 로컬 실행 명령
- `/@test` HTML에서 콘텐츠·메타가 보이는 결과
- OpenAPI 생성 및 Orval typecheck 결과
- 인증 401/201 및 visibility 400 결과
- migration 목록과 빈 DB 적용 결과
- private 원본 접근 실패와 public derivative 성공 결과
- Railway 서비스 구성, 24시간 사용량, 예상 월 비용
- 각 항목 `PASS / CONDITIONAL PASS / FAIL`과 짧은 이유

비밀값, 전체 토큰, signed URL은 증거에 포함하지 않는다.

## 15. PoC 후 결정 방식

- 모든 핵심 항목 PASS: 후보 스택을 기술 스택 결정 태스크에 채택 권고
- 일부 CONDITIONAL PASS: 제약과 우회 비용을 명시하고 조건부 권고
- 핵심 항목 FAIL: 실패 지점을 격리해 해당 계층의 대안만 비교
- PoC 편의를 위해 만든 물리 schema와 폴더 구조는 자동으로 제품 표준이 되지 않는다.

## 16. 원본 문서

- [기술 스택 핵심 PoC 검증 v0.2](https://app.notion.com/p/41351af2cc6a8150b934de5a388c6137)
- [기술 스택 v0.2](https://app.notion.com/p/3da51af2cc6a817eb4c7dabe2f6bbf08)
- [개념 ERD v0.1](https://app.notion.com/p/41251af2cc6a8186a249edb80de60a8c)
