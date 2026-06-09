# 테트리스 품질 평가 패키지

**대상:** `tetris-cursor` (Vanilla HTML/CSS/JS)  
**최종 갱신:** 2026-06-09

---

## 1. 수동 QA 체크리스트

### 기능
- [ ] 페이지 로드 시 보드·첫 블록·next·점수(0)·레벨(1)·라인(0) 표시
- [ ] ←/→ 이동, ↑ 회전, ↓ 소프트 드롭, Space 하드 드롭
- [ ] 7종 블록(I,O,T,S,Z,J,L) 모두 등장
- [ ] 바닥·블록 충돌 시 고정, 다음 블록 스폰
- [ ] 1/2/3/4줄 클리어 시 100/300/500/800점
- [ ] 600점마다 레벨 상승, 낙하 속도 증가
- [ ] 게임 오버 → Enter/R 재시작

### UX
- [ ] 키 입력 즉각 반응
- [ ] 소프트 드롭 후 자동 낙하 간격이 리셋됨 (겹침 없음)
- [ ] 조작 안내 문구 표시
- [ ] 게임 오버 시 겹친 스폰 블록이 보이지 않음

### 반응형
- [ ] 640px 이하: 보드 상단, 패널 하단 그리드
- [ ] 캔버스 비율(1:2) 유지

### 접근성
- [ ] `aria-label` (보드, next)
- [ ] 점수·레벨·라인 `aria-live="polite"`
- [ ] 키보드만으로 전 플레이 가능

---

## 2. 100점 루브릭

| 카테고리 | 가중치 | 평가 포인트 |
|----------|--------|-------------|
| A. 핵심 게임 로직 | 25 | 충돌, 이동, 회전, 라인 클리어 |
| B. 점수·레벨·흐름 | 15 | 점수, 타이머, 게임 오버·재시작 |
| C. 렌더링·UI | 15 | 캔버스, next, 오버레이 |
| D. UX·조작감 | 15 | 반응성, 안내, 피드백 |
| E. 반응형 | 10 | 모바일 레이아웃 |
| F. 접근성 | 10 | ARIA, 키보드 |
| G. 코드·유지보수 | 10 | 구조, 테스트, 주석 |

| 총점 | 등급 |
|------|------|
| 90–100 | S |
| 80–89 | A |
| 70–79 | B |
| 60–69 | C |
| 60 미만 | D |

---

## 3. 자동화 테스트

### 실행

```bash
npm test
# Vitest 사용 시 (npm install 후)
npm run test:vitest
```

### 커버 대상 (`gameLogic.js`)

- `rotateClockwise`, `getShape`, `getPieceCells`
- `collidesWithBounds`, `collidesWithBoard`, `isValidPosition`
- `clearLines`, `calculateLineScore`, `applyLineScore`
- `getLevelFromScore`, `getDropInterval`, `getSpawnX`

### 로컬 플레이

ES module 사용으로 `file://` 직접 열기 대신 로컬 서버 권장:

```bash
npm start
# http://localhost:3000
```

---

## 4. 고위험 영역 Top 5

1. **타이머·입력 동기화** — `setInterval` vs 소프트/하드 드롭 → `startDropTimer()` 리셋으로 완화
2. **회전·벽 근처** — 벽 차기 미구현, 의도적 제한
3. **라인 클리어** — `clearLines()` 다중 줄 처리
4. **스폰·게임 오버** — 스폰 실패 시 `currentPiece` 비우기
5. **백그라운드 탭** — `visibilitychange`로 타이머 일시 정지

---

## 5. 코드 리뷰 반영 내역 (2026-06-09)

| ID | 내용 | 조치 |
|----|------|------|
| H-1 | 소프트 드롭 후 타이머 겹침 | `startDropTimer()` 리셋 |
| H-2 | 게임 오버 직전 타이머 재시작 | 스폰 성공 후에만 타이머 시작 |
| M-1 | 게임 오버 시 겹친 블록 표시 | `currentPiece.type = ''`, draw 스킵 |
| M-3 | 백그라운드 탭 스로틀링 | `visibilitychange` 처리 |
| M-4 | 재시작 시 스폰 실패 미처리 | `handleSpawnFailure()` 통합 |
| L-3 | 재시작 키 반복 | `e.repeat` 무시 |

---

## 6. 보안 검토 요약

- XSS·eval·innerHTML·외부 스크립트 없음
- `textContent`·Canvas API만 사용
- 배포 시 CSP·HTTPS 권장

---

## 7. 빠른 QA 순서 (약 30분)

1. **Smoke (5분):** 로드 → 이동·회전·드롭 → 1줄 클리어 → 게임 오버 → 재시작
2. **기능 (15분):** 7종 회전, 4줄 클리어(800점), 레벨 2+ 속도
3. **반응형 (5분):** 375px / 1024px DevTools
4. **회귀 (5분):** `npm test`
