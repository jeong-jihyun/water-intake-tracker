# PRJ-0483 물한잔(SIP LOG)

사용자가 마신 음료량을 기록하고 날짜별 내역을 관리하는 모바일 우선 개인용 기록 앱의 디자인·프로토타입 저장소입니다.

## 최신 산출물
- [제품·디자인 기준서 v1.2](docs/design.md)
- [주요 모바일 화면·인터랙션 명세 v1.2](docs/mobile-screens.md)
- [모바일 인터랙티브 HTML 프로토타입](docs/PRJ-0483_모바일-인터랙티브-프로토타입-디자인-시안.html)

## 프로토타입 실행
HTML 파일을 내려받아 브라우저에서 열거나 GitHub Pages에 배포해 확인할 수 있습니다. 모바일 폭에서 앱 형태로 표시되고, 데스크톱에서는 기기 프리뷰와 설명이 함께 표시됩니다.

### 동작하는 기능
- 빠른 기록 및 직접 기록
- 날짜별 기록 조회·수정·삭제
- 최근 7일 기록 통계
- 목표 설정 및 목표 미사용
- 컵 프리셋 추가·삭제
- localStorage 저장
- JSON 백업 내보내기·가져오기
- 데이터 초기화

## 구현 범위 안내
현재 HTML은 브라우저에서 동작하는 프론트엔드 프로토타입입니다. 기록·설정은 해당 브라우저의 localStorage에 저장됩니다. 서버 계정·기기간 동기화는 포함하지 않습니다. 알림 설정 화면은 시연용이며 실제 OS/브라우저 푸시 알림을 발송하지 않습니다. 브라우저 데이터 삭제에 대비해 JSON 백업을 권장합니다.

## 디자인 방향
Clear Rhythm: 딥 블루·아쿠아·화이트 기반의 차분한 생활 기록 경험. 목표·음료 종류·알림은 선택 사항이며, 의료적 권장량이나 건강 상태 판정을 제공하지 않습니다.

## Figma 참고
- https://www.figma.com/templates/mobile-ui-kit/
- https://www.figma.com/resource-library/mobile-first-design/
- https://www.figma.com/resource-library/responsive-website-design/
