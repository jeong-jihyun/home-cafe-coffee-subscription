# PRJ-0063 규칙
- 결제나 택배 연동을 넣지 않는다. 추천 이유와 제외 이유를 항상 함께 보여 준다.
- 스택: Next.js(App Router) + Vercel + Neon Postgres. 추천 엔진은 `src/lib/engine.ts`(기존 Python 이식).
- 시험: `npm test` (vitest). DB 시험은 `TEST_DATABASE_URL`(로컬 Postgres) 있을 때만. 확인 못 한 것은 README에 정직하게 적는다.
- 진행 상황은 `docs/인수인계.md`에 단계마다 갱신한다. 사용량 한도가 3% 남기 직전에는 이 문서를 정리하고 마무리한다.
- 단계를 마치면 관련 페이지 테스트 요청(주소+확인 항목)을 보내고 결과를 받은 뒤 다음 단계로 간다.
