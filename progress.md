# Progress & Decisions Log

> 세션이 끝날 때마다 최신 기록을 맨 위에 추가한다.

## 2026-11-28 (세션 6 — 배포 전 필수 보안 패치 7종 추가 구현 · UI/CRO 고도화 · 배포 직전 게이트 & 백로그 설치)
- **완료:**
  - **추가 필수 보안 패치 7종 완료:** (1) `next.config.ts` 전역 보안 헤더(`Referrer-Policy: no-referrer`, 클릭재킹 차단 `X-Frame-Options: DENY` & `frame-ancestors 'none'`, `nosniff`, `HSTS`), (2) `invite-card` 임의 `?v=` 캐시 무력화 `307` 정규화 차단 + IP Rate Limit 및 `.ics` CDN 캐싱, (3) 32KB JSON 바디 상한·배열 개수 상한(`interests` 20개, `allergies` 15개)·날짜/시간 정규식 검증, (4) `/api/manage/[adminToken]` UUID 선검증 + `PATCH`/`DELETE` Rate Limit, (5) 일일 Cron에 24시간 경과 미연결 고아 업로드 이미지 자동 청소 추가, (6) `sharp` 연동으로 커스텀 업로드 사진의 EXIF·집 GPS 좌표 메타데이터 100% 제거 및 픽셀 폭탄 방어, (7) 플랫폼 신뢰 IP 헤더 우선 추출 및 원격 Supabase `REVOKE ALL ... FROM anon, authenticated` 마이그레이션 반영.
  - **UI/CRO 점검 및 실전 개선:** `/create` 선택 항목 4종 접기(Progressive Disclosure)로 체감 입력 피로도 축소, `/p/[slug]` 모바일 상단에 `RSVP in 10 Seconds ↓` 원탭 버튼 배치, `/manage/[adminToken]`에 케이터링/파티룸 제출용 **CSV 내보내기(수식 인젝션 방어 포함) · 인쇄 버튼 · 중복/철회 RSVP 개별 삭제 · 관리 링크 원탭 복사** 추가.
  - **배포 직전 게이트 & 선택 백로그 리마인더 구축:** `npm run preflight`(`scripts/preflight-check.mjs`), `POST_LAUNCH_BACKLOG.md`, `LAUNCH_GUIDE.md`, `GEMINI.md` 최종 점검 규칙 연동 완료.
  - `npm run db:push`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run preflight` 모두 정상 통과 확인.
- **결정 사항 (수익화 전략):** Google AdSense는 저단가·브랜드 훼손·UK PECR 쿠키 배너 유발로 배제하고, **무료 핵심 바이럴 + Amazon UK 제휴 → £2.99–£4.99 단건 업셀("Party Plus") → 네이티브 UK 파티 스폰서** 순으로 단계 확장(`POST_LAUNCH_BACKLOG.md` 기록).
- **다음 할 일:** 도메인 및 `privacy@...` 이메일 포워딩 개통 후 `npm run preflight` 최종 확인 및 Netlify(또는 Vercel) 실배포 + `CRON_SECRET` / Upstash Redis 연결.

## 2026-11-28 (세션 5 — 프리런칭 P0 보안 · UK GDPR · 요금폭탄 · 운영 패치 5종 완료)
- **완료:**
  - **패치 1 (SSRF/XSS 차단):** `src/lib/security.ts` 화이트리스트로 로컬 업로드 및 본인 Supabase Storage 공개 버킷 경로만 허용. `invite-card`에서 5초 타임아웃·5MB 상한·매직바이트 재검증 및 `CSP: default-src 'none'`, `X-Content-Type-Options: nosniff` 적용.
  - **패치 2 (데모 보호 & 검색 차단):** 데모 토큰 `PATCH`/`DELETE` `403` 차단 및 `HostDashboardClient.tsx` 읽기 전용 배너 표시, 데모 RSVP는 DB 누적 없이 목업 성공 반환, `/p/[slug]`에 `robots: { index: false, follow: false }` 적용.
  - **패치 3 (요금폭탄 & 봇 방어):** `src/lib/rate-limit.ts`(Upstash Redis REST + 메모리 슬라이딩 윈도우 폴백)로 업로드(10/h), 파티 생성(5/h, 이메일 포함 시 3/d 별도), RSVP(15/10m) 제한 적용 + 숨김 Honeypot 및 선택형 Cloudflare Turnstile(`TurnstileField.tsx`) 연동.
  - **패치 4 (UK GDPR):** `/privacy`, `/terms` 페이지 생성 및 `SiteFooter.tsx` 연결, 알레르기 입력 시 UK GDPR Art.9 명시적 보호자 동의 체크박스 강제, 호스트 2단계 즉시 삭제(`DELETE /api/manage/[adminToken]` — DB cascade + Supabase Storage 파일 동시 삭제), 30일 자동 만료 정리 Cron(`vercel.json`, `GET /api/cron/cleanup-expired` + `CRON_SECRET` 타이밍 안전 검증, `idx_parties_party_date` 원격 DB 반영) 구현.
  - **패치 5 (운영 & UK UX):** `email.ts`에 `onboarding@resend.dev` 샌드박스 발신 경고 로그 및 UI 자가저장 안내 보강, `next/og` `s-maxage=3600` 캐싱 + `?v=updatedAt` 버저닝, `@vercel/analytics` 퍼널 이벤트 4종 연동, 선물 섹션 인접 제휴 고지 및 `/create` 선물 기본 꺼짐 + `"No presents please"` 빠른 토글 추가.
  - `npm run typecheck`, `npm run lint`, `npm run build` 에러·경고 0건 검증 완료.
- **오류 수정 기록 (Self-Annealing):**
  - `TurnstileField.tsx`에서 렌더 본문 중 `callbackRef.current` 대입 시 React 19 `react-hooks/refs` ESLint 에러 발생 → `useEffect` 내부로 이동하여 해결.
- **다음 할 일:** 변경사항 GitHub 푸시 후 Vercel(계정 승인 시) 또는 Netlify 배포 및 환경변수(`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`) 등록.

## 2026-11-27 (세션 4 — Phase 2 코드베이스 구축 완료)
- **완료:**
  - Supabase CLI SQL 마이그레이션(`supabase/migrations/20261127000001_init_jollyvite.sql`: `parties`, `rsvps`, RLS 활성화, `party-invites` 스토리지 버킷, 데모 시드) 및 서버 전용(`server-only`) 하이브리드 스토어(`src/lib/store.ts`, `src/lib/supabase.ts`) 구현 완료.
  - Canva/사진 커스텀 초대장 업로드 API(`src/app/api/upload-invite/route.ts` — JPG/PNG/WebP 매직바이트 보안 검증, 5MB 제한, Supabase Storage + 로컬 자동 폴백) 및 `/create`·`/manage` 업로드 UI·`next/og` 연동 검증 완료.
  - 비밀번호 없는 호스트 관리 링크 이메일 백업(`src/lib/email.ts`, Resend API 연동) 및 실배포 매뉴얼(`LAUNCH_GUIDE.md`) 작성 완료.
- **오류 수정 기록 (Self-Annealing):**
  - `.env.local` Data API 복사 시 URL 끝에 `/rest/v1/`가 포함되는 케이스 발견 → `src/lib/supabase.ts`에서 `/rest/v1/` 접미사 자동 제거 처리.
  - Supabase CLI v3(`3.4.0`)에서 `supabase db push` 기본 타겟이 로컬 스택(`127.0.0.1:54322`)으로 변경됨 → `package.json`의 `db:push`에 `--remote` 플래그 추가 후 원격 London DB 마이그레이션 성공.
  - 신규 Supabase 프로젝트에서 `Grant API access to new tables automatically` 해제 시 `service_role`도 테이블 접근 거부(`42501 permission denied`) 발생 → `20261127000002_grant_service_role.sql`로 `GRANT ALL PRIVILEGES ON TABLE ... TO service_role;` 명시 적용(퍼블릭 `anon`은 여전히 완벽 차단) 후 실DB·Storage 연동 통과.
- **다음 할 일:** Vercel 무료 티어 배포 및 실제 모바일 WhatsApp 공유 검증.

## 2026-11-27 (세션 3 — Phase 1.5 디자인, 모바일 375px 전수 점검 & UX 고도화)
- **완료:**
  - 시스템 이모지 전면 제거 및 커스텀 브랜드/테마/관심사/RSVP 벡터 아이콘 시스템(`BrandIcons.tsx`) 구축.
  - 6종 Papier/Meri-Meri 스타일 수채화 보더 일러스트(`public/themes/*.jpg`) + `@container`(`cqw`) 비례 타이포그래피 카드 완성.
  - 호스트 대시보드 WhatsApp 발송 창을 **상황별 3단계 카드(`1. Send Invite` / `2. Final Numbers` / `3. Party-Eve Postcode`) + 직접 수정 가능한 텍스트 박스**로 직관화, 모바일(`375px`) 전용 참석자 카드 뷰·iOS 자동 줌 방지(`16px` 입력창)·서수 버그(`1st/2nd/3rd`) 수정 완료.
- **오류 수정 기록 (Self-Annealing):**
  - Windows `prefers-reduced-motion` 활성화 시 CSS 컨페티 요소들이 정지된 채 상단 배지 글자 위에 겹쳐 보이는 현상 확인 → 불필요한 컨페티 요소 전면 제거.
  - `375px` 모바일 뷰포트에서 고정 `rem/px` 글자가 카드 일러스트 하단(공룡 모자 등)과 닿고 부모 안내 메모가 잘리던 현상 → 카드 내부를 `@container` `cqw` 비례 단위로 전환하고 부모 메모는 카드 아래 전용 안내 박스로 분리.
- **다음 할 일:** Phase 2 진행 — Supabase 무료 티어(`parties`, `rsvps` 마이그레이션 + Storage 커스텀 이미지 업로드) 연결 및 Vercel 배포.

## 2026-11-25 (세션 2)
- **완료:** Next.js 16 + Tailwind CSS + Lucide React 세팅 및 Phase 1 전체 프로토타입(`/`, `/create`, `/p/[slug]`, `/manage/[adminToken]`, `src/lib/store.ts`, `next/og` PNG 초대장·OG 이미지, `.ics` 캘린더, Amazon UK 선물 검색) 구현 및 `npm run build` 검증 완료.
- **오류 수정 기록 (Self-Annealing):**
  - Windows PowerShell 5.1에서 `&&` 체이닝 문법 에러 발생 → `; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }` 패턴 사용.
  - Next.js 16 `cacheComponents: true` 환경에서 `export const dynamic = "force-dynamic"` 사용 시 빌드 에러 발생 → 제거 후 동적 데이터 컴포넌트를 `<Suspense>`로 감싸 Partial Prerendering(`◐`)으로 해결, `turbopack.root` 명시.
  - React 19 ESLint `react-hooks/set-state-in-effect` 에러 → `useEffect` 내 동기 `setState` 초기화를 제거하고 빈 문자열 초기값 + 미리보기 기본값으로 처리.
- **다음 할 일:** 로컬 개발 서버(`npm run dev`)에서 모바일 UX 확인 후 Phase 2(Supabase 연동 및 커스텀 초대장 이미지 업로드) 진행.

## 2026-11-25 (세션 1)
- **완료:** `jollyvite` 독립 프로젝트 폴더에 `GEMINI.md`, `task_plan.md`, `progress.md` 생성 완료.
- **결정 사항:**
  - 로그인 없는 매직 링크(`/p/[slug]`, `/manage/[adminToken]`) + `wa.me` 무료 딥링크 공유 채택.
  - 선물은 중복 체크 위시리스트 대신 "아이 관심사 태그(아이콘+직접입력) → Amazon UK 검색 제휴 링크(예산 필터 포함)"로 패시브 수익화.
  - 초대장은 고퀄리티 사전 제작 일러스트 테마 + `next/og` 텍스트 합성으로 0원/고품질 구현; 내 이미지 업로드는 Phase 2에 추가, 지역 디렉토리 및 유료 AI 생성은 Phase 2 검증 후 Phase 3로 보류.
- **다음 할 일:** `jollyvite` 폴더를 프로젝트로 열고 Next.js + Tailwind + Lucide React 뼈대 생성 및 Phase 1 핵심 화면(`/`, `/create`, `/p/[slug]`, `/manage/[adminToken]`) 구현 시작.
