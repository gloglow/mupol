# MuPol 도메인 모델

> 상태: 승인된 개념 모델. 물리 테이블 구조는 일부 미확정  
> 기준일: 2026-11-28  
> 원칙: 아래 불변 규칙은 지키되, 미확정된 다형 관계 구현을 임의로 고정하지 않는다.

## 1. 핵심 원칙

1. MVP에서 한 사람은 하나의 `Account`와 하나의 `PersonalProfile`을 가진다.
2. `Team`은 Account와 별도인 활동 주체다.
3. `TeamMembership`은 소속 이력이고, `TeamPermission`은 관리 권한이다. 둘을 합치지 않는다.
4. `Activity`는 사건·작업 자체이며 한 번만 저장한다.
5. `ActivityParticipation`은 어떤 개인 또는 Team이 그 Activity에 어떤 관계로 참여했는지를 나타낸다.
6. 편집 권한은 Participation에서 추론하지 않고 `ActivityContributor` 등 별도 권한 관계로 관리한다.
7. Portfolio 공개 여부는 Activity 전체가 아니라 Participation 단위의 `visibility`로 관리한다.
8. Draft는 Activity의 상태가 아니라 별도 `ActivityDraft`다.

## 2. 개념 ERD

```mermaid
erDiagram
    ACCOUNT ||--|| PERSONAL_PROFILE : owns
    ACCOUNT ||--o| ACTIVITY_DRAFT : resumes
    ACCOUNT ||--o{ TEAM_MEMBERSHIP : joins
    TEAM ||--o{ TEAM_MEMBERSHIP : has
    ACCOUNT ||--o{ TEAM_PERMISSION : receives
    TEAM ||--o{ TEAM_PERMISSION : grants
    ACTIVITY ||--o{ ACTIVITY_PARTICIPATION : credits
    PERSONAL_PROFILE ||--o{ ACTIVITY_PARTICIPATION : appears_in
    TEAM ||--o{ ACTIVITY_PARTICIPATION : appears_in
    ACTIVITY ||--o{ ACTIVITY_CONTRIBUTOR : editable_by
    ACCOUNT ||--o{ ACTIVITY_CONTRIBUTOR : edits
    ACTIVITY ||--o{ ACTIVITY_MEDIA : contains
    MEDIA_ASSET ||--o{ ACTIVITY_MEDIA : attached_as
```

`ActivityParticipation`이 `PersonalProfile` 또는 `Team` 중 정확히 하나를 참조하는 개념을 나타낸다. 이를 하나의 공통 Subject 테이블로 구현할지, 개인/Team 연결 테이블로 분리할지는 미확정이다.

## 3. 엔티티 책임

| 엔티티 | 책임 | 핵심 제약 |
| --- | --- | --- |
| `Account` | 인증 주체와 계정 상태 | 개인의 로그인 계정 |
| `PersonalProfile` | 공개 정체성, slug, 표시 정보 | MVP에서 Account와 1:1 |
| `Team` | Group Artist의 정체성 | 생성자 Account 기록, 향후 claim/invite 확장 |
| `TeamMembership` | 소속과 활동 기간 | 권한을 의미하지 않음 |
| `TeamPermission` | Team 관리 능력 | 향후 역할·초대·회수 가능 구조 |
| `Activity` | Live/Work라는 단일 사실 | 참여자별 복제 금지 |
| `ActivityParticipation` | Activity와 개인/Team의 크레딧·이력 관계 | 주체별 role과 visibility 보유 |
| `ActivityContributor` | Activity 편집 권한 | Participation과 별도 |
| `ActivityDraft` | 작성 중 최신 스냅샷 | Account당 0..1 |
| `MediaAsset` | 업로드된 파일과 처리 상태 | 객체 키, MIME, 크기, 처리 상태 |
| `ActivityMedia` | Activity에서 미디어의 배치·용도 | 순서, 캡션, 공개 파생본 관계 |

## 4. Activity와 Participation의 차이

- `Activity`: “2026년 11월 A 공연” 또는 “B 앨범 녹음” 같은 사건 자체
- `ActivityParticipation`: “개인 C가 기타리스트로 참여”, “Team D의 공연 이력으로 표시” 같은 관계

같은 Activity에 여러 Participation을 연결하면 데이터 복제 없이 여러 개인·Team 이력에 표시할 수 있다.

예시:

| 데이터 | 값 |
| --- | --- |
| Activity | `LIVE: Autumn Session` |
| Participation 1 | 개인 Mina / Guitar / PUBLIC |
| Participation 2 | Team Blue / Performing Team / PUBLIC |
| Participation 3 | 개인 Jun / Guest / PRIVATE |

## 5. 공개 범위 모델

### 5.1 API 요청

Activity 최초 생성 요청은 최소한 다음 값을 받는다.

```json
{
  "type": "LIVE",
  "title": "Autumn Session",
  "visibility": "PUBLIC"
}
```

`visibility`는 생성자의 `ActivityParticipation.visibility`에 저장한다.

### 5.2 제약

- 실제 Participation의 visibility는 `PUBLIC | PRIVATE`만 허용한다.
- Activity 생성 시 visibility 누락 또는 `null`은 검증 오류다.
- Draft payload 안의 visibility는 `null`일 수 있다.
- 공개 Portfolio는 `PUBLIC` Participation만 반환한다.
- `PRIVATE` Activity/Participation은 직접 URL이나 ID 추측으로 조회할 수 없어야 한다.

## 6. Activity 생성 트랜잭션

정상 생성은 하나의 DB 트랜잭션에서 다음을 처리한다.

1. 요청과 인증 주체를 검증한다.
2. `Activity`를 생성한다.
3. 생성자의 `ActivityParticipation`을 요청 visibility로 생성한다.
4. 생성자의 `ActivityContributor`를 소유자 또는 편집자로 생성한다.
5. Draft로부터 제출했다면 기대 버전을 검증하고 해당 Draft를 삭제한다.
6. 모두 성공했을 때만 커밋한다.

중간 실패로 Activity만 남거나 Draft만 먼저 사라지면 안 된다.

## 7. Team 확장 경로

MVP의 Team 관계가 향후 기능을 막지 않도록 다음을 분리한다.

- `createdByAccountId`: 최초 생성자 추적
- `TeamMembership`: 실제 소속과 기간
- `TeamPermission`: 관리 권한
- `ActivityParticipation`: Team의 활동 이력
- `ActivityContributor`: 특정 Activity 편집 권한

향후 Team claim/invite/공동 편집을 추가하더라도 Membership 보유만으로 관리 권한을 자동 부여하지 않는다.

## 8. Draft 모델

권장 논리 필드:

| 필드 | 용도 |
| --- | --- |
| `accountId` | Draft 소유자, 유일 키 |
| `payload` | 작성 화면의 직렬화 가능한 JSON 스냅샷 |
| `schemaVersion` | payload 마이그레이션 기준 |
| `version` | 낙관적 동시성 제어 |
| `createdAt` | 생성 시각 |
| `updatedAt` | 마지막 서버 저장 시각 |
| `expiresAt` | 자동 폐기 시각 |

- 서버 PostgreSQL에 계정당 최대 1행을 둔다.
- 자동 저장은 의미 있는 변경 후 약 3초 debounce를 기본 후보로 한다.
- 저장 요청은 `expectedVersion`을 보내고 충돌 시 `409 Conflict`를 반환한다.
- TTL 기본안은 마지막 수정 후 30일이다.
- 파일 바이너리나 임시 업로드 키는 payload에 저장하지 않는다.
- Team quick-create는 Draft 작성 중 실제 Team을 만들지 않고 pending 값으로 보관한다.

## 9. 미디어 모델

- 원본 객체와 공개 파생 이미지를 구분한다.
- 원본은 private이며 권한 검사 뒤 signed URL로 접근한다.
- 공개 Portfolio는 메타데이터를 제거하고 방향·크기를 정규화한 공개 파생 이미지만 사용한다.
- 처리 상태는 `PENDING`, `PROCESSING`, `READY`, `FAILED`처럼 Activity와 별도로 관리한다.
- Activity 삭제나 공개 해제 시 공개 접근을 즉시 차단하고, 실제 객체 삭제는 운영 정책에 따라 지연할 수 있다.

## 10. 물리 설계 전 미결정 사항

- 개인/Team 주체를 공통 `ProfileSubject`로 묶을지 연결 테이블을 분리할지
- Live/Work 상세를 단일 테이블, 서브타입 테이블, JSON 중 무엇으로 저장할지
- 부분 날짜와 미정 날짜를 어떤 컬럼 조합으로 표현할지
- 하나의 Participation에 여러 역할을 허용할지
- 향후 다른 참여자가 자신의 Participation 공개 범위를 직접 관리할 때의 승인 규칙

이 항목은 PoC나 별도 설계 승인 전 Prisma schema로 확정하지 않는다.

## 11. 원본 문서

- [개념 ERD v0.1](https://app.notion.com/p/41251af2cc6a8186a249edb80de60a8c)
- [사용자 조사 반영 아키텍처 영향 검토 v0.1](https://app.notion.com/p/41251af2cc6a81b59430cd1a2191e44f)
- [Activity Draft 영속성·복구 아키텍처 검토 v0.1](https://app.notion.com/p/41251af2cc6a817eb397d1de003dedab)

