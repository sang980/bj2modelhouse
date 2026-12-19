# 단지 걷기 - 주민 만남·채팅 서버

Cloudflare Workers 무료 요금제에서 동작합니다. 이 폴더가 서버이고, 화면 쪽은 `meet.js`와 `meet-config.js`입니다.

## 설치

1. Cloudflare에 가입하고 **Workers & Pages → Create application → GitHub**에서 이 저장소를 고릅니다.
2. 이름은 `bj2-meet`, **Root directory**는 `server`로 정하고 **Save and Deploy**를 누릅니다. 배포 명령은 기본값(`npx wrangler deploy`) 그대로 둡니다.
3. 만든 Worker의 **Settings → Variables and Secrets → Add**에서 종류를 **Secret**으로 고르고, 이름 `ADMIN_KEY`, 값은 관리자 비밀번호(4자 이상)를 넣은 뒤 **Deploy**를 누릅니다.
4. **Settings → Build → Build watch paths**의 포함 경로를 `server/*`로 바꿉니다. 단지 화면만 고쳤을 때 서버가 다시 켜지지 않습니다.
5. 나온 주소(`https://bj2-meet.○○○.workers.dev`)를 `meet-config.js`의 `SERVER`에 넣으면 화면에 만남 단추가 나옵니다.

## 운영

- `/admin`: 관리자 비밀번호를 넣어야 열림(한 곳에서 5번 틀리면 1시간 잠김). 신고 확인, 내보내기, 정지 풀기, 입장 코드 정하기, 최근 채팅
- 채팅은 하루, 신고는 30일이 지나면 한 시간 안에 지웁니다.
- 서로 다른 세 곳에서 신고하면 하루 동안 채팅이 멈춥니다.
- 동시에 60명까지 들어옵니다(`room.js`의 `MAX`).

## 로그인(구글·카카오·네이버·페이스북) 켜기

서버 코드는 이미 들어 있고, 회사별 키를 넣으면 그 회사 단추가 켜집니다(키가 없으면 '준비 중'). 회원 정보는 같은 Worker의 무료 SQLite Durable Object(`Users`)에 저장되어 따로 만들 데이터베이스가 없습니다.

각 회사 개발자 사이트에서 앱을 만들 때 넣는 값은 모두 같습니다.

- 사이트 주소: `https://sang980.github.io`
- 개인정보 처리방침 주소: `https://sang980.github.io/bj2modelhouse/privacy.html`
- 로그인 후 돌아오는 주소(Redirect URI)는 회사마다 하나씩:
  - 구글 `https://bj2-meet.sang980.workers.dev/auth/google/cb`
  - 카카오 `https://bj2-meet.sang980.workers.dev/auth/kakao/cb`
  - 네이버 `https://bj2-meet.sang980.workers.dev/auth/naver/cb`
  - 페이스북 `https://bj2-meet.sang980.workers.dev/auth/facebook/cb`

받은 값은 Cloudflare의 Worker(`bj2-meet`) → **Settings → Variables and Secrets → Add → Secret**으로 넣고 **Deploy**합니다.

| 회사 | 만드는 곳 | 넣을 비밀값 이름 |
|---|---|---|
| 구글 | Google Cloud Console → API 및 서비스 → OAuth 동의 화면(외부, 범위는 기본 `openid`만) → 사용자 인증 정보 → OAuth 클라이언트 ID(웹 애플리케이션) | `GOOGLE_ID`, `GOOGLE_SECRET` |
| 카카오 | Kakao Developers → 내 애플리케이션 → 앱 키의 **REST API 키**, 카카오 로그인 활성화 + Redirect URI 등록, (선택) 보안 → Client Secret | `KAKAO_ID`(REST API 키), `KAKAO_SECRET`(켰을 때만) |
| 네이버 | NAVER Developers → 애플리케이션 등록 → 네이버 로그인(제공 정보는 필수 항목 없이 최소로) → 서비스 URL·Callback URL | `NAVER_ID`, `NAVER_SECRET` |
| 페이스북 | Meta for Developers → 앱 만들기(소비자) → Facebook 로그인 → 유효한 OAuth 리디렉션 URI, 데이터 삭제 안내 URL에 개인정보 처리방침 주소 | `FB_ID`(앱 ID), `FB_SECRET`(앱 시크릿 코드) |

- 선택: `PK_SALT`에 아무 긴 글자를 넣으면 회원 번호를 섞을 때 함께 씁니다(**처음 회원이 생기기 전에만** 정하세요. 나중에 바꾸면 기존 회원이 새 회원으로 보입니다).
- 구글은 '테스트' 상태에선 등록한 테스트 사용자만 로그인됩니다. 모두 쓰게 하려면 OAuth 동의 화면에서 **앱 게시**를 누르세요(`openid`만 쓰므로 심사 없이 됩니다).
- 페이스북은 앱을 **라이브 모드**로 바꿔야 다른 사람도 로그인됩니다(비즈니스 인증을 요구할 수 있음).
- 저장하는 것은 별명·캐릭터 번호뿐이고, 자동 로그인 열쇠는 마지막 접속 후 400일까지 유지됩니다.
