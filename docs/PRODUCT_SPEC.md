# MuPol 제품 명세 요약

> 상태: MVP v1.0 구현 기준 요약  
> 기준일: 2026-11-28  
> 원본 기준: Notion의 승인된 제품 문서가 최종 원천이다. 이 문서와 충돌하면 임의로 구현하지 말고 차이를 보고한다.

## 1. 제품 정의

MuPol은 개인 뮤지션이 여러 프로젝트와 팀을 오가며 만든 활동 이력을 한곳에 기록하고, 같은 데이터를 필요할 때 공개 Portfolio로 보여주는 서비스다.

- 1차 사용자: 현재 활동 중이며 자신의 이력을 정리하고 보여줄 필요가 있는 개인 뮤지션
- 2차 사용자: 당장 공개 목적은 약하지만 활동을 꾸준히 축적하려는 뮤지션
- 핵심 가치: 한 번 기록한 Activity를 개인 기록과 공개 Portfolio에 중복 없이 활용
- 초기 제품 중심: 개인 뮤지션의 cross-project 활동 이력
- Team/Group: Activity의 중요한 관계 데이터이지만 공개 Team Hub와 공동 관리는 MVP 제외

## 2. 핵심 사용 흐름

1. 사용자가 로그인한다.
2. `+ 기록 추가`에서 Live 또는 Work를 선택한다.
3. 최소 정보로 Activity를 빠르게 작성한다.
4. 저장 전에 `PUBLIC` 또는 `PRIVATE`를 반드시 선택한다.
5. 저장 성공 후 Activity가 이력에 반영된다.
6. `PUBLIC`이면 공개 Portfolio에도 즉시 반영된다.
7. 사용자는 나중에 상세 정보, 참여자, 사진, 영상·음원·외부 링크를 보강한다.
8. 저장 후 공개 범위를 변경할 수 있다.

## 3. MVP 범위

| 영역 | 포함 | 비고 |
| --- | --- | --- |
| 계정 | 가입, 로그인, 로그아웃, 탈퇴, 기본 설정 | Account와 공개 프로필은 개념적으로 구분 |
| 공개 프로필 | slug, 표시 이름, 소개, 프로필 이미지 | 공개 URL은 `/@slug` |
| Activity | Live/Work 생성·조회·수정·삭제 | 빠른 입력 후 상세 보강 가능 |
| 공개 범위 | `PUBLIC`/`PRIVATE` 필수 선택, 저장 후 변경 | 미선택 상태로 Activity 저장 불가 |
| Team 관계 | Activity에 Team/Group 관계 표시 | 공개 Team Hub, 초대, 공동 관리는 제외 |
| 미디어 | 사진 업로드, 영상·음원·외부 링크 연결 | 원본 영상·음원 호스팅은 제외 |
| Draft | 계정당 활성 Draft 0..1개 | 마지막 작성 1건만 복구 |
| Portfolio | 공개 Activity 목록, 공유 가능한 공개 페이지 | 검색 가능한 서버 HTML 필요 |
| 다국어 UI | 한국어·일본어 | 사용자 작성 콘텐츠는 번역하지 않고 원문 보존 |
| Web | 모바일 우선 반응형 Web | React Native 앱은 MVP 이후 후보 |

## 4. Quick Add와 저장 규칙

### 4.1 Activity 저장에 반드시 필요한 값

- `type`: `LIVE` 또는 `WORK`
- `title`: 사용자가 알아볼 수 있는 활동명
- `visibility`: `PUBLIC` 또는 `PRIVATE`

`visibility`에는 기본값을 두지 않는다. UI와 API 모두 미선택 저장을 거부해야 한다.

날짜·시간, Team, 역할을 저장 필수값으로 강제할지는 아직 최종 물리 제약이 확정되지 않았다. 승인 전에는 DB `NOT NULL`이나 API 필수 필드로 임의 확정하지 않는다.

### 4.2 저장 후 보강 가능한 정보

- 날짜·시간·장소
- 설명과 메모
- Team/Group 관계와 역할
- 다른 개인·Team의 Participation
- 사진
- 영상·음원·외부 링크
- 유형별 상세 정보

### 4.3 공개 범위 동작

- `PUBLIC`: 저장 성공 직후 공개 Portfolio 조회에 포함
- `PRIVATE`: 계정 소유자의 개인 기록에서만 조회
- 공개 범위 변경: 저장 후 양방향 변경 가능
- Portfolio 반영은 동일 트랜잭션 데이터에 대한 동기 조회를 우선하며, MVP에서 별도 비동기 복제본을 필수로 두지 않는다.

## 5. Draft UX 규칙

- Draft는 등록된 Activity가 아니며 Portfolio에 절대 노출되지 않는다.
- 계정당 활성 Draft는 최대 1개다.
- 의미 있는 사용자 입력이 1개 이상 생긴 뒤 작성 흐름을 벗어나면 보존한다.
- Live/Work 선택과 자동 기본값만 존재하면 빈 Draft로 취급한다.
- Team Picker, Profile Gate 등 작성 화면의 하위 흐름 이동은 작성 중단으로 보지 않는다.
- 다음 `+ 기록 추가`에서 기존 Draft가 있으면 `이어서 작성 / 새 기록 작성 / 닫기`를 제공한다.
- 새 기록 작성은 기존 Draft 폐기 확인 후 진행한다.
- P05 취소 시 기존 입력을 유지하고 visibility만 미선택으로 돌아간다.
- Activity 저장 성공 시 해당 Draft는 종료된다.

## 6. Portfolio와 URL 정책

- 공개 Portfolio 경로: `/@slug`
- 한국어 UI 경로: `/ko/...`
- 일본어 UI 경로: `/ja/...`
- 공개 페이지는 JavaScript 실행 전에도 핵심 콘텐츠를 읽을 수 있는 서버 렌더링 HTML을 제공한다.
- canonical, hreflang, Open Graph 등 SEO 메타데이터는 공개 페이지 정책과 함께 검증한다.
- `/@slug`와 언어별 경로의 canonical 관계는 PoC 결과 전까지 임의 확정하지 않는다.

## 7. MVP에서 하지 않는 것

- 공개 Team Hub
- Team claim, 멤버 초대, 공동 관리·공동 편집의 완성형 UX
- 소셜 피드, 팔로우, 댓글, 마켓플레이스
- 네이티브 앱 동시 출시
- 원본 영상·음원 업로드와 스트리밍
- 복수 Draft 목록, 선택, 동시 관리
- 실시간 공동 편집
- 마이크로서비스, 이벤트 소싱, 별도 검색 클러스터

## 8. 구현 전 확인이 필요한 제품 결정

- 날짜·시간, Team, 역할 중 실제 Activity 저장 필수값
- Live/Work별 상세 필드의 정확한 목록과 검증 규칙
- Activity 삭제 시 공개 Portfolio와 미디어의 사용자-visible 동작
- slug 변경·예약·중복·금칙어 정책
- 공개 Participation을 여러 주체가 가질 때 공개 범위 수정 권한

이 항목은 합리적으로 추정해 고정하지 말고, 구현을 막는 시점에 PM을 통해 확인한다.

## 9. 원본 문서

- [프로젝트 목표 v1.0](https://app.notion.com/p/3f751af2cc6a817e8342f3de4005cbf7)
- [MVP 기능 정의 v1.0](https://app.notion.com/p/41351af2cc6a811e872bd5d1b3d2c782)
- [비기능 요구사항 v0.4](https://app.notion.com/p/3da51af2cc6a81e3ab14d40f424e1658)

