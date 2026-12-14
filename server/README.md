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
