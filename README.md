# canwemeet.io

약속별 초대 링크를 만들고, 참여자들이 불가능한 날짜와 시간대를 공유하는 일정 조율 앱입니다.

## 주요 기능

- 관리자용 약속 캘린더 생성 및 전용 초대 링크
- 참여 전 이름/닉네임과 중복 불가 고유 색상 선택
- 환영 화면 이후 캘린더 진입
- 연속 날짜와 특정 불가 시간대 등록
- 참여자 이름과 불가 시간을 달력에 직접 표시
- 약속별 공유 메모
- 최대 20명, 약속별 데이터 분리

## 로컬 실행

Node.js 22.13 이상이 필요합니다.

```bash
npm ci
npm run build
npm run dev
```

데이터베이스 마이그레이션과 배포는 `.openai/hosting.json`, `drizzle/`, `scripts/` 설정을 사용합니다.

## 배포 주소

- GitHub Pages: https://ttzero25.github.io/canwemeet.io/
- 애플리케이션 서버: https://meet-calendar-20261202.a01041250670.chatgpt.site

GitHub Pages 주소는 공유 데이터베이스가 연결된 애플리케이션 서버로 안전하게 이동합니다.
