# Progress & Decisions Log

> 세션이 끝날 때마다 최신 기록을 맨 위에 추가한다.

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
