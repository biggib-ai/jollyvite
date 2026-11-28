# Jollyvite — Post-Launch Optional Backlog & Portfolio Roadmap

> **자동 리마인드 규칙 (`GEMINI.md` 연동):** 이 파일은 당장 출시를 막지 않는 **Optional(선택) 보안·운영·수익화 항목**을 잊지 않기 위해 보관하는 체크리스트입니다. 런칭 직후, 호스팅 전환 시, 또는 실제 트래픽 마일스톤 도달 시 에이전트가 이 목록을 확인해 필요한 항목만 딱 짚어 리마인드합니다.

---

## Trigger A. 호스팅을 Vercel 대신 Netlify / Cloudflare로 올릴 때 (즉시 확인)
- [ ] **외부 무료 일일 Cron 연결 (`cron-job.org` 또는 GitHub Actions `schedule`):**
  - `vercel.json`의 Cron은 Vercel 전용이므로, 다른 호스팅 사용 시 매일 03:00 UTC에 `GET https://<도메인>/api/cron/cleanup-expired` (`Authorization: Bearer <CRON_SECRET>`)를 호출하도록 등록.
  - **일석이조 효과:** 30일 지난 파티·고아 이미지 자동 삭제 + **Supabase 무료 플랜 7일 무트래픽 자동 일시정지(Auto-pause) 방지**.
- [ ] **플랫폼 무관 쿠키리스 웹 애널리틱스 연결:**
  - `@vercel/analytics` 대신 무료 쿠키리스 **Cloudflare Web Analytics** 스크립트 1줄 연동(쿠키 배너 불필요 유지).

---

## Trigger B. 실사용자 파티 20개 돌파 또는 스팸 징후 발생 시
- [ ] **Cloudflare Turnstile 환경변수 활성화 (코드 구현 완료 — 키만 입력):**
  - Cloudflare 대시보드에서 무료 Turnstile 위젯 생성 후 `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` 환경변수만 등록하면 `/create`와 `/p/[slug]` RSVP에서 자동 작동.
- [ ] **무료 에러/다운타임 자동 알림 (패시브 무인 운영 안전망):**
  - **Sentry Free Tier** (서버 `500` 에러 발생 시 이메일 알림) + **BetterStack Uptime Free** (사이트 다운 시 이메일 알림) 연동.

---

## Trigger C. 실사용자 파티 50개 돌파 시 (보안·UX 고도화)
- [ ] **`admin_token` DB 단방향 해시(`SHA-256`) 저장:**
  - `parties` 테이블에 평문 UUID 대신 `SHA-256(adminToken)` 해시를 저장해 DB 읽기 스냅샷이 유출되더라도 호스트 관리 링크 역산 원천 차단.
- [ ] **게스트 본인 RSVP 수정·철회 토큰 (`localStorage` 연동):**
  - 참석자가 제출 직후 같은 휴대폰에서 다시 열었을 때 중복 제출 없이 본인 참석 여부/알레르기를 바로 수정하거나 취소하는 기능.
- [ ] **GitHub Actions CI 자동 검증 (`.github/workflows/ci.yml`):**
  - `git push` 시마다 `npm run typecheck`, `npm run lint`, `npm run build`, `npm audit` 자동 실행.

---

## Trigger D. 실사용자 파티 100개 돌파 & 멀티 앱 포트폴리오 확장 시
- [ ] **오가닉 검색(SEO) 테마별 랜딩 페이지 확장:**
  - `/dino-party-invite`, `/football-party-invite` 등 영국 부모 검색 키워드용 정적 랜딩 페이지 추가 (광고비 £0 유입 채널).
- [ ] **초경량 단건 업셀 실험 (£2.99–£4.99 One-Off "Party Plus", 핵심 초대장·RSVP·알레르기는 영구 무료 유지):**
  - 애니메이션 봉투 오픈 효과, 프리미엄 테마팩 + 하단 *"Made with Jollyvite"* 워터마크 제거, 파티 종료 후 원클릭 **Digital Thank-You Card** 생성. (영국/글로벌 VAT 자동 처리를 위해 Stripe 직접 연동 대신 **Paddle** 또는 **Lemon Squeezy** Merchant of Record 사용; Google AdSense 배너 광고는 저단가 + 브랜드 훼손 + PECR 쿠키 배너 유발로 채택하지 않음.)
- [ ] **영국 파티 네이티브 파트너/스폰서 (쿠키 배너 불필요):**
  - 호스트 대시보드 하단에 파티백·케이크 토퍼·지역 키즈카페/엔터테이너 제휴(Awin UK / Etsy Affiliate) 또는 월정액 스폰서 슬롯 검토.
- [ ] **선택형 학부모 가족 계정 (Optional Family Login — Phase 3):**
  - 비로그인 10초 RSVP는 기본으로 유지하되, 다자녀(첫째·둘째·셋째) 이름·생일·알레르기 정보를 한 번 저장해 두고 초대받은 파티에서 아이만 선택해 1초 만에 RSVP 하거나 내 파티 목록을 모아보는 선택형 로그인(Google/Apple/Magic Link) 지원 (UK GDPR 명시적 동의 + 원클릭 계정/자녀 프로필 삭제 포함).
- [ ] **포트폴리오 전략 원칙 유지:**
  - Jollyvite 하나에 복잡한 로그인·결제·채팅을 덕지덕지 붙여 유지보수 늪에 빠지지 말고, **월 관리 시간 1시간 미만의 패시브 상태**로 고정한 뒤 동일한 무서버·저비용 아키텍처로 2호·3호 마이크로 서비스를 병렬 운영하는 전략 유지.
