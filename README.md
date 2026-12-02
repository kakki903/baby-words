# 아기 단어 놀이

그림을 보고 아이가 단어를 말하면 Safari 음성 인식으로 듣고, 맞으면 한글과 영어 단어를 보여주며 읽어주는 iPad용 웹앱(PWA)입니다.

- 실행: https://kakki903.github.io/baby-words/
- 카테고리: 동물, 과일, 탈것 (각 10개, 한 판에 3개 랜덤, 바로 전 판 단어는 빼고)
- 그림을 보여줄 때 글자 수만큼 동그라미 힌트 (사과 → ○○), 틀리면 첫 글자부터 채워 줌
- 3번 틀리면 정답을 읽어주고 넘어감, 인식이 안 될 때 부모용 "맞았어요" 버튼
- 부모 설정: 카테고리 자물쇠를 3초 길게 누르기
- 설정과 진행 기록은 이 기기의 브라우저에만 저장 (서버, 로그인 없음). 목소리는 녹음하거나 저장하지 않음

## 파일
- `index.html`, `style.css`, `app.js`: 앱
- `words.json`: 단어 데이터 (`aliases`는 너그러운 인식용 다른 말)
- `images/`: 768×768 WebP 그림
- `manifest.webmanifest`, `icons/`, `sw.js`: 홈 화면 설치와 오프라인 캐시

빌드 과정 없음. GitHub Pages는 `gh-pages` 브랜치에서 배포돼요. `main`을 고친 뒤 `git push origin main main:gh-pages`로 두 브랜치를 같이 올리면 반영됩니다. 앱 코드를 바꾸면 `sw.js`의 `VERSION`도 올려 주세요.

## 그림
2026-12-02에 Figma AI로 이 앱을 위해 만든 그림입니다. 디자인: https://www.figma.com/design/rV2eqoCmKef6JQKKPyZaI6
