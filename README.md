# 단어링크

비밀번호 없이 링크로 공유하는 단어시험 웹앱입니다.

## 사용

1. `index.html`을 브라우저에서 엽니다.
2. 시험 이름과 올린 사람을 입력합니다.
3. 단어/뜻 두 열을 붙여넣거나 CSV, TSV, TXT 파일을 올립니다.
4. 링크를 만들고 공유합니다.
5. 응시자는 이름을 입력하고 바로 시험을 풉니다.

## 배포

정적 파일만 사용하는 앱이라 Vercel, Netlify, GitHub Pages 같은 정적 호스팅에 그대로 배포할 수 있습니다.

### Vercel

1. 이 폴더를 GitHub 저장소에 올립니다.
2. Vercel에서 `Add New Project`를 누릅니다.
3. 저장소를 선택합니다.
4. Framework Preset은 `Other` 또는 자동 감지를 사용합니다.
5. Build Command와 Output Directory는 비워둡니다.
6. Deploy를 누릅니다.

### GitHub Pages

1. 이 폴더를 GitHub 저장소에 올립니다.
2. 저장소 Settings의 Pages 메뉴로 갑니다.
3. Source를 `Deploy from a branch`로 선택합니다.
4. Branch는 `main`, folder는 `/root`를 선택합니다.

## 현재 방식

시험 데이터는 공유 링크의 `#q=` 뒤에 들어갑니다. 별도 서버 저장이 없기 때문에 응시 결과는 결과 화면에서 복사해 전달하는 방식입니다.
