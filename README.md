# MuPol

## Prisma 모델 추가·수정

1. `api/prisma/models/`에서 기능별 `.prisma` 파일을 만들거나 수정합니다.
2. `api/`에서 `pnpm migrate`를 실행합니다. 이름을 묻는 메시지가 나오면 `add_activity`처럼 DB 변경 내용을 나타내는 이름을 입력하세요. 이 명령은 마이그레이션 파일을 만들고 개발 DB에 적용합니다.
3. 코드에서 새 모델이나 필드를 쓰려면 `pnpm prisma:generate`로 Prisma Client를 갱신합니다. API 빌드에서도 자동으로 갱신됩니다.

Prisma는 `api/prisma/` 아래의 스키마 파일을 함께 읽습니다. 모델 정의는 각 기능 파일에 두고, `schema.prisma`에는 generator와 datasource 설정을 둡니다.

## API 엔드포인트 추가·수정

1. NestJS 엔드포인트와 OpenAPI 요청·응답 스키마를 작성합니다. 새 모듈이나 컨트롤러는 명세를 내보낼 때 `RootModule`을 통해 로드되어야 합니다.
2. `api/`에서 `pnpm generate`를 실행해 `api/openapi.json`을 갱신합니다.
3. `web/`에서 `pnpm orval`을 실행해 프론트엔드용 API 클라이언트와 타입을 갱신합니다. 생성 파일은 `web/src/lib/api/generated/client.ts`에 있습니다.
