# Jollyvite UK — Phase 2 Live Launch Guide

이 프로젝트는 환경변수가 비어 있을 때는 로컬 `.data/` 스토어로 즉시 작동하고, 환경변수를 채우는 순간 코드 수정 없이 **Supabase Postgres + Supabase Storage + Resend 백업 이메일 + Amazon UK 제휴 태그**로 자동 전환되도록 구성되어 있습니다.

---

## 1. Supabase 무료 프로젝트 연결 (약 3분)

1. [supabase.com](https://supabase.com)에서 무료 프로젝트 생성 (Region: **London `eu-west-2`** 추천 — 영국 학부모 속도 최적화).
2. `Project Settings -> API`에서 아래 두 값을 복사해 `.env.local` 생성:
   ```env
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=<your-service-role-secret-key>
   ```
   > **보안 포인트:** `SUPABASE_SERVICE_ROLE_KEY`는 `server-only`가 걸린 서버 코드(`src/lib/supabase.ts`)에서만 읽히며 브라우저로 절대 내려가지 않습니다. 테이블 RLS가 켜져 있어 외부에서는 `admin_token`이나 아이 알레르기 정보를 조회할 수 없습니다.
3. 터미널에서 CLI 마이그레이션 실행 (`parties`, `rsvps`, `party-invites` 스토리지 버킷, 데모 파티까지 한 번에 생성):
   ```powershell
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npm run db:push
   ```
   *(Supabase CLI v3 기준 `npm run db:push`는 내부적으로 `npx supabase db push --remote`를 실행합니다.)*

---

## 2. Vercel 무료 티어 배포 (약 2분)

1. GitHub 프라이빗 저장소에 코드 푸시 (`.env*`와 `.data/`는 `.gitignore`로 이미 제외됨).
2. [vercel.com](https://vercel.com)에서 저장소 Import 후 **Environment Variables**에 등록:
   - `NEXT_PUBLIC_SITE_URL` = `https://<your-domain-or-project.vercel.app>`
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://<your-project-ref>.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` = `<your-service-role-secret-key>`
   - *(선택)* `RESEND_API_KEY` = `re_...` ([resend.com](https://resend.com) 무료 티어 월 3,000통 — 호스트 관리 링크 이메일 자동 백업)
   - *(선택)* `RESEND_FROM_EMAIL` = `Jollyvite <hello@yourdomain.co.uk>`
   - *(선택)* `NEXT_PUBLIC_AMAZON_UK_TAG` = `yourtag-21` (트래픽 발생 후 Amazon UK Associates 가입 시 입력)
3. **Deploy** 클릭 후 실제 스마트폰 WhatsApp에서 `/p/leo-turns-6-demo` 링크를 전송해 OG 카드 미리보기와 10초 RSVP 동작을 확인하면 런칭 완료!
