# 데이터베이스

## IndexedDB

`brain-mate` 데이터베이스에 프로필, 세션, XP, 개인 메모를 저장합니다. Repository는 프로필, 세션, 개인 메모를 생성할 때 `crypto.randomUUID()`로 식별자를 발급합니다. XP는 사용자, 지급 유형, 출처 조합을 키로 씁니다. 개인 메모는 로컬 내보내기와 삭제에 포함됩니다.

## Supabase

`supabase/migrations/20261210000000_initial_schema.sql`은 Phase 1 초안입니다. 사용자 테이블의 조회는 현재 사용자로 제한합니다. 유료 본문과 유료 음원은 구독 권한을 확인합니다. XP, 결제, 세션 완료에 대한 클라이언트 직접 쓰기는 차단합니다.

원본 명세의 테이블 목록과 대조하고 Phase 5에서 `complete_activity_session` RPC, 인증, 병합을 연결합니다. 개인 메모용 서버 저장소는 만들지 않습니다.

`node scripts/generate-seed.mjs`로 Supabase 시드를 생성합니다. 무료 콘텐츠와 루틴은 TypeScript 소스를, 유료 이야기 본문은 `supabase/premium-stories.sql`을 사용합니다.
