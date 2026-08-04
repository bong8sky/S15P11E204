# DB 마이그레이션 기록

`schema.sql`은 **DB를 처음 만들 때만** 실행됩니다. 이미 만들어진 DB(운영 서버, 팀원 로컬)에는
컬럼 추가 같은 변경이 자동으로 반영되지 않습니다.

그래서 **스키마를 바꿀 때마다 여기에 같은 내용의 ALTER 문을 남깁니다.**
누가 무엇을 실행해야 하는지 기록으로 남아, "나만 500 에러 나요" 상황을 예방합니다.

## 규칙

1. `schema.sql`을 수정하면 **반드시** 여기에 같은 변경의 ALTER 문을 추가한다.
2. 파일명은 `번호_설명.sql` (예: `002_add_posts_deleted_at.sql`). 번호는 순서대로.
3. 파일 상단에 **배경**과 **적용 상태 체크박스**를 적는다.
4. MR 설명에 "이 마이그레이션 실행 필요"를 명시한다.

## 적용 방법

**운영 서버** (SSH 접속 후)
```bash
docker exec -it helloworld-mysql mysql -uroot -p helloworld
# 그 다음 해당 .sql 내용 붙여넣기
```

**로컬**
- 인텔리제이 Database 창에서 `helloworld` 연결 후 실행
- 또는 도커 볼륨을 지우고 다시 만들면 `schema.sql`이 처음부터 실행되므로 불필요
  (기존 로컬 데이터는 사라짐)

## 목록

| 번호 | 내용 | 운영 적용 |
|---|---|---|
| 001 | `users.introduce` 컬럼 추가 | ✅ 2026-07-29 |
| 002 | `tags` 마스터 시드 12건 (초안 — 팀 조정 예정) | ✅ 2026-07-31 |
| 003 | `users.exp_point` / `level` 컬럼 제거 (미사용) | ✅ 2026-07-31 |
| 004 | `dm_messages.client_message_id` 추가 + UNIQUE (중복 전송 방지) | ✅ 2026-08-03 |
| 005 | `dm_messages (room_id, message_id, sender_id)` 인덱스 추가 (대화 목록 성능) | ✅ 2026-08-04 |
| 005 | `post_likes` 커서 인덱스 2개 추가 + 중복된 `idx_post_likes_user` 제거 | ⬜ 미적용 |

> ⚠️ **번호 005가 두 개입니다** (`005_add_dm_messages_room_msg_index.sql`,
> `005_add_post_likes_cursor_indexes.sql`). 두 브랜치에서 같은 번호를 동시에 쓴 결과입니다.
> "005 적용했어?"라는 말이 두 가지를 뜻하게 되므로 **`post_likes` 쪽을 `006`으로 바꾸는 것을 권합니다**
> (아직 어디에도 적용되지 않았고, `dm_messages` 005는 이미 운영에 적용돼 번호를 못 바꿉니다).
> **다음 번호를 쓸 때는 `git fetch` 후 `develop`의 migration 디렉터리를 먼저 확인하세요.**

> **시드 데이터 수정 규칙**: 이미 실행된 파일을 고치면 환경마다 상태가 어긋납니다.
> 태그를 바꿀 때는 `002`를 수정하지 말고 `003_*.sql`을 새로 만들어 INSERT/UPDATE/DELETE 하세요.
