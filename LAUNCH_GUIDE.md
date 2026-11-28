# Jollyvite UK — Live Launch & Pre-Deploy Checklist

이 프로젝트는 환경변수가 비어 있을 때는 로컬 `.data/` 스토어로 즉시 작동하고, 프로덕션 환경변수를 채우는 순간 코드 수정 없이 **Supabase Postgres + Supabase Storage + Upstash 분산 Rate Limit + Resend 백업 이메일 + Amazon UK 제휴 태그**로 자동 전환됩니다.

> **배포 직전 필수 명령어:** 최종 배포 전에 터미널에서 반드시 `npm run preflight`를 실행해 도메인·이메일·보안 키 누락 여부를 자동 점검하세요!

---

## 1. 최종 공개 배포 직전 필수 체크리스트 (Domain · Email · Legal)

1. **커스텀 도메인 연결 (`NEXT_PUBLIC_SITE_URL`):**
   - 예: `https://jollyvite.co.uk` (WhatsApp 초대장 미리보기 이미지와 백업 링크에 사용됨).
2. **개인정보·삭제 요청 이메일 실제 수신 개통 (`NEXT_PUBLIC_PRIVACY_EMAIL`):**
   - 기본값 `privacy@jollyvite.co.uk`로 오는 메일이 반송(Bounce)되지 않도록 **Cloudflare Email Routing(무료)** 등으로 본인 메일함에 포워딩 설정 후 테스트 메일 수신 확인 필수!
   - `NEXT_PUBLIC_CONTROLLER_NAME`(운영자 실명/상호) 및 `NEXT_PUBLIC_CONTROLLER_ADDRESS`(영국 연락처/가상오피스 주소) 설정 확인.
3. **Resend 발신 도메인 인증 (선택 — 이메일 백업 기능 사용 시):**
   - 도메인 DNS에 Resend `SPF`, `DKIM`, `DMARC` 레코드 추가 후 `RESEND_FROM_EMAIL="Jollyvite <hello@jollyvite.co.uk>"` 설정. (도메인 인증 전에는 프로덕션에서 `RESEND_API_KEY`를 비워두세요.)
4. **제휴 수익화 시 호스팅 약관 & UK ICO 수수료 확인:**
   - `NEXT_PUBLIC_AMAZON_UK_TAG`를 넣어 수익화할 경우 **Vercel Hobby(비상업 전용)** 대신 상업적 이용을 허용하는 **Netlify Free / Cloudflare** 또는 **Vercel Pro**를 사용하세요.
   - 영국 학부모·아동 알레르기 데이터를 상업적(제휴) 사이트에서 전자 처리하므로 공개 수익화 전 [ico.org.uk](https://ico.org.uk/for-organisations/data-protection-fee/self-assessment/)에서 **Tier 1(연 £52 / 자동이체 £47)** 등록을 완료하세요.

---

## 2. 프로덕션 환경변수 전체 목록

호스팅 대시보드(Netlify / Vercel)의 **Environment Variables**에 아래 값을 등록합니다:

```env
# 1) 도메인 & UK GDPR 운영자 표기 (필수)
NEXT_PUBLIC_SITE_URL=https://jollyvite.co.uk
NEXT_PUBLIC_PRIVACY_EMAIL=privacy@jollyvite.co.uk
NEXT_PUBLIC_CONTROLLER_NAME=Jollyvite UK
NEXT_PUBLIC_CONTROLLER_ADDRESS="Your UK Virtual Office / Business Address"

# 2) Supabase London DB & Storage (필수)
NEXT_PUBLIC_SUPABASE_URL=https://wieqyxmcwgaeuqkvkuxu.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-secret-key>

# 3) 30일 만료 파티 & 24시간 고아 이미지 자동 삭제 Cron 인증키 (필수 — 32자 이상 랜덤 문자열)
CRON_SECRET=<random-64-char-hex>

# 4) 서버리스 분산 Rate Limiting — Upstash Redis 무료 티어 (권장)
UPSTASH_REDIS_REST_URL=https://<your-db>.upstash.io
UPSTASH_REDIS_REST_TOKEN=<your-upstash-token>

# 5) 호스트 링크 이메일 자동 백업 — 도메인 DNS 인증 완료 후 입력 (선택)
RESEND_API_KEY=
RESEND_FROM_EMAIL="Jollyvite <hello@jollyvite.co.uk>"

# 6) Amazon UK Associates 태그 (선택 — 가입 후 입력)
NEXT_PUBLIC_AMAZON_UK_TAG=
```

> **참고:** Netlify 무료 티어로 배포할 경우 `POST_LAUNCH_BACKLOG.md`의 **Trigger A** 안내에 따라 `cron-job.org`(무료)에서 매일 `GET /api/cron/cleanup-expired` (`Authorization: Bearer <CRON_SECRET>`)를 호출하게 걸어두면 자동 삭제와 Supabase 무료 플랜 휴면 방지가 동시에 해결됩니다.
