# Progress & Decisions Log

> 날짜별로 하루에 한 개 섹션(`## YYYY-MM-DD`)만 유지한다. 같은 날 여러 번 작업하면 기존 날짜 섹션에 병합하며, 각 날짜 맨 위에 비기술자용 쉬운 요약을 먼저 적는다.

## 2026-11-28
**쉬운 요약:** 서비스 출시 전에 꼭 필요한 보안, 영국 개인정보 보호(GDPR), 요금 폭탄 방지 기능을 모두 적용하고 모바일 화면과 호스트 관리 화면(CSV 내보내기, 인쇄 등)을 다듬었습니다. 이제 도메인과 개인정보 문의용 이메일만 연결하면 바로 실제 배포할 수 있는 상태입니다.

- **완료:**
  - **보안·봇 방어·요금폭탄 방지 (패치 1~3 & 추가 7종):** `src/lib/security.ts`로 SSRF/XSS 차단(로컬/Supabase Storage 화이트리스트, `invite-card` 5초 타임아웃·5MB 상한·매직바이트 재검증·`CSP: default-src 'none'`), `next.config.ts` 전역 보안 헤더(`no-referrer`, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, `HSTS`), 32KB JSON 바디·배열(`interests` 20, `allergies` 15)·날짜/시간 정규식 검증, `sharp`로 업로드 사진 EXIF/GPS 100% 제거 및 픽셀 폭탄 방어, `src/lib/rate-limit.ts`(Upstash Redis + 메모리 폴백)로 업로드·생성·RSVP·관리 API 제한, 숨김 Honeypot & Cloudflare Turnstile(`TurnstileField.tsx`), 플랫폼 신뢰 IP 우선 추출 및 원격 Supabase `REVOKE ALL ... FROM anon, authenticated` 적용.
  - **데모 보호·검색 차단·UK GDPR:** 데모 토큰 `PATCH`/`DELETE` `403` 차단 및 읽기 전용 배너, `/p/[slug]` `robots: noindex/nofollow`, `/privacy`·`/terms` 페이지 및 `SiteFooter.tsx` 연결, 알레르기 입력 시 UK GDPR Art.9 보호자 동의 체크박스 강제, 호스트 2단계 즉시 삭제(`DELETE /api/manage/[adminToken]` — DB cascade + Storage 삭제), 30일 만료 및 24시간 미연결 고아 이미지 정리 Cron(`GET /api/cron/cleanup-expired` + `CRON_SECRET` 검증, `idx_parties_party_date` 반영).
  - **UI/CRO·운영·배포 게이트:** `/create` 선택 항목 4종 접기(Progressive Disclosure) 및 선물 기본 꺼짐 + `"No presents please"` 토글, `/p/[slug]` 상단 `RSVP in 10 Seconds ↓` 원탭 버튼, `/manage/[adminToken]` CSV 내보내기(수식 인젝션 방어)·인쇄·개별 RSVP 삭제·관리 링크 원탭 복사 추가, `next/og` `s-maxage=3600` 캐싱 + `?v=` 정규화 `307` 차단, `.ics` CDN 캐싱, `@vercel/analytics` 4종 연동, `npm run preflight`(`scripts/preflight-check.mjs`)·`POST_LAUNCH_BACKLOG.md`·`LAUNCH_GUIDE.md`·`GEMINI.md` 최종 점검 규칙 연동.
  - `npm run db:push`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run preflight` 모두 에러·경고 0건 통과.
- **결정 사항 (수익화 전략):** Google AdSense는 저단가·브랜드 훼손·UK PECR 쿠키 배너 유발로 배제하고, **무료 핵심 바이럴 + Amazon UK 제휴 → £2.99–£4.99 단건 업셀("Party Plus") → 네이티브 UK 파티 스폰서** 순으로 단계 확장(`POST_LAUNCH_BACKLOG.md` 기록).
- **오류 수정 기록 (Self-Annealing):**
  - `TurnstileField.tsx`에서 렌더 본문 중 `callbackRef.current` 대입 시 React 19 `react-hooks/refs` ESLint 에러 발생 → `useEffect` 내부로 이동하여 해결.
  - 모바일 기기에서 내부망 IP(`http://192.168.1.86:3000`)로 접속 시 Next.js 16의 Cross-Origin Dev 보호(`allowedDevOrigins` 미등록 + `Referrer-Policy: no-referrer`로 인한 동일 출처 `Referer` 헤더 제거 + 로컬 HTTP에 `HSTS` 전송) 때문에 `/_next` 자바스크립트가 차단되어 버튼·템플릿·이미지 업로드 프리뷰가 작동하지 않던 현상 확인 → `next.config.ts`에 로컬 IPv4 자동 등록 `allowedDevOrigins` 추가, `Referrer-Policy: same-origin` 적용(외부 도메인 토큰 유출은 동일하게 100% 차단), `HSTS` 프로덕션 전용 분기로 해결.
  - 모바일 점검 피드백 반영: 데이터 자동 삭제 기간 30일 → **7일** 단축(`DATA_RETENTION_DAYS = 7`), 대시보드 `4. Thank You` 감사 인사 템플릿 추가, `/create` 선물 섹션 직관화(라디오 카드 제거) 및 `Optional extras` 접힘 박스 제거·주소(`Street / Town`) 및 선택 입력 용도 안내 명확화, 업로드 문구에서 `"Canva"` 제거 및 4MB 초과 스마트폰 사진 기기 내 자동 리사이즈 적용, 초대장 카드 하단 `"Hosted by ..."` 문구 제거(호스트 이름은 WhatsApp 메시지용으로 유지), `POST_LAUNCH_BACKLOG.md`에 다자녀 가족용 선택형 로그인 아이디어 추가.
- **다음 할 일:** 도메인 및 `privacy@...` 이메일 포워딩 개통 후 `npm run preflight` 최종 확인 및 Netlify(또는 Vercel) 실배포 + `CRON_SECRET` / Upstash Redis 연결.

## 2026-11-27
**쉬운 요약:** 초대장 디자인을 수채화 일러스트 카드와 전용 아이콘으로 프로페셔널하게 업그레이드하고, 스마트폰(375px)에서도 글자가 겹치지 않게 다듬었습니다. 또한 실제 데이터베이스(Supabase)와 이미지 업로드를 연결해 내가 만든 초대장 이미지도 올리고 데이터를 안전하게 저장할 수 있게 했습니다.

- **완료:**
  - **디자인 & 모바일(375px) UX 고도화:** 시스템 이모지 전면 제거 및 커스텀 벡터 아이콘(`BrandIcons.tsx`) 구축, 6종 Papier/Meri-Meri 스타일 수채화 보더 일러스트(`public/themes/*.jpg`) + `@container`(`cqw`) 비례 타이포그래피 카드 완성, 호스트 대시보드 WhatsApp 발송 창 3단계 카드(`1. Send Invite` / `2. Final Numbers` / `3. Party-Eve Postcode`) 직관화, 모바일 전용 참석자 카드 뷰·iOS 자동 줌 방지(`16px` 입력창)·서수 버그(`1st/2nd/3rd`) 수정.
  - **Phase 2 코드베이스 & 실DB 연동:** Supabase CLI 마이그레이션(`20261127000001_init_jollyvite.sql`: `parties`, `rsvps`, RLS, `party-invites` 버킷, 데모 시드) 및 서버 전용(`server-only`) 하이브리드 스토어(`src/lib/store.ts`, `src/lib/supabase.ts`) 구현, 커스텀 초대장 업로드 API(`src/app/api/upload-invite/route.ts` — JPG/PNG/WebP 매직바이트 검증, 5MB 제한, Supabase Storage + 로컬 폴백) 및 `/create`·`/manage`·`next/og` 연동, 호스트 관리 링크 이메일 백업(`src/lib/email.ts`, Resend API) 및 `LAUNCH_GUIDE.md` 작성.
- **오류 수정 기록 (Self-Annealing):**
  - Windows `prefers-reduced-motion` 활성화 시 CSS 컨페티 정지 겹침 현상 → 불필요한 컨페티 요소 전면 제거.
  - `375px` 뷰포트에서 고정 `rem/px` 글자가 일러스트와 닿고 부모 메모가 잘리던 현상 → `@container` `cqw` 비례 단위 전환 및 부모 메모 전용 박스 분리.
  - `.env.local` Data API URL 끝 `/rest/v1/` 포함 케이스 → `src/lib/supabase.ts`에서 접미사 자동 제거 처리.
  - Supabase CLI v3(`3.4.0`) `db push` 기본 타겟 변경 → `package.json` `db:push`에 `--remote` 플래그 추가 후 원격 London DB 마이그레이션 성공.
  - 신규 프로젝트 `service_role` 테이블 접근 거부(`42501`) → `20261127000002_grant_service_role.sql`로 `GRANT ALL PRIVILEGES` 명시 적용(`anon`은 차단 유지) 후 실DB·Storage 연동 통과.
- **다음 할 일:** Vercel 무료 티어 배포 및 실제 모바일 WhatsApp 공유 검증.

## 2026-11-25
**쉬운 요약:** Jollyvite 프로젝트의 기획서와 규칙을 정리하고, 로그인 없이 1분 만에 파티 초대장을 만들고 WhatsApp으로 공유해 참석 여부·알레르기·선물 아이디어를 모을 수 있는 첫 번째 작동 프로토타입을 완성했습니다.

- **완료:**
  - `jollyvite` 독립 프로젝트 폴더에 `GEMINI.md`, `task_plan.md`, `progress.md` 생성 완료.
  - Next.js 16 + Tailwind CSS + Lucide React 세팅 및 Phase 1 전체 프로토타입(`/`, `/create`, `/p/[slug]`, `/manage/[adminToken]`, `src/lib/store.ts`, `next/og` PNG 초대장·OG 이미지, `.ics` 캘린더, Amazon UK 선물 검색) 구현 및 `npm run build` 검증 완료.
- **결정 사항:**
  - 로그인 없는 매직 링크(`/p/[slug]`, `/manage/[adminToken]`) + `wa.me` 무료 딥링크 공유 채택.
  - 선물은 중복 체크 위시리스트 대신 "아이 관심사 태그(아이콘+직접입력) → Amazon UK 검색 제휴 링크(예산 필터 포함)"로 패시브 수익화.
  - 초대장은 고퀄리티 사전 제작 일러스트 테마 + `next/og` 텍스트 합성으로 0원/고품질 구현; 내 이미지 업로드는 Phase 2에 추가, 지역 디렉토리 및 유료 AI 생성은 Phase 2 검증 후 Phase 3로 보류.
- **오류 수정 기록 (Self-Annealing):**
  - Windows PowerShell 5.1 `&&` 체이닝 에러 → `; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }` 패턴 사용.
  - Next.js 16 `cacheComponents: true` 환경에서 `force-dynamic` 빌드 에러 → 제거 후 `<Suspense>` Partial Prerendering(`◐`) 및 `turbopack.root` 명시로 해결.
  - React 19 ESLint `react-hooks/set-state-in-effect` 에러 → `useEffect` 내 동기 `setState` 초기화 제거, 빈 문자열 초기값 + 미리보기 기본값으로 처리.
- **다음 할 일:** 로컬 개발 서버(`npm run dev`)에서 모바일 UX 확인 후 Phase 2(Supabase 연동 및 커스텀 초대장 이미지 업로드) 진행.
