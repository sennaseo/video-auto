# 식비핏 배포 및 운영 가이드

## 배포 전 체크리스트

- `npm run check` 통과
- `index.html`의 canonical URL이 실제 도메인과 일치하는지 확인
- Open Graph URL이 실제 도메인과 일치하는지 확인
- `robots.txt`와 `sitemap.xml`의 도메인을 실제 배포 URL로 변경
- `/goal` 경로가 배포 환경에서 `index.html`로 rewrite 되는지 확인
- `https://배포도메인/ads.txt`에서 게시자 ID가 노출되는지 확인
- 개인정보 처리방침 페이지가 푸터에서 열리는지 확인
- `README.md`의 배포 URL 문구 교체
- 문의 이메일 `hello@example.com`을 실제 이메일로 변경

## Vercel 배포

정적 파일을 그대로 배포한다.

- Framework Preset: Other
- Build Command: 비워두기 또는 `npm run check`
- Output Directory: `.`
- Install Command: 비워두기

## Netlify 배포

- Build command: 비워두기 또는 `npm run check`
- Publish directory: `.`
- Functions: 사용하지 않음

## 초기 홍보 채널

- 네이버 블로그: "1인 가구 월 식비 얼마가 적당할까?"
- 브런치/티스토리: "월급별 식비 예산 잡는 법"
- 커뮤니티: 자취, 절약, 가계부 관련 게시판
- SNS: 결과 공유 스크린샷과 함께 배포

## 운영 지표

- 계산 버튼 클릭 수
- 공유 버튼 클릭 수
- 광고 영역 노출 위치별 클릭률
- 제휴/문의 CTA 클릭 수
- FAQ 체류 시간

## 수익화 실험

1. Google AdSense 반응형 광고를 결과 아래 슬롯에 삽입한다.
2. 하단 CTA를 장보기 앱, 밀키트, 가계부 템플릿 제휴 링크로 바꿔 A/B 테스트한다.
3. 홍보 문구는 "1분 식비 계산"과 "장보기 체크리스트" 두 버전으로 비교한다.

## 실제 광고 교체 위치

- `src/main.js`의 `renderMonetization()` 안 `ad-slot`
- `src/main.js`의 `mailto:hello@example.com` 제휴 문의 링크
- `README.md`, `robots.txt`, `sitemap.xml`, `index.html`의 배포 도메인

광고 코드는 초기 빈 상태가 아니라 계산 결과가 생성된 뒤의 `data-ad-placeholder="adsense-result"` 영역에만 붙입니다.
