# 꿀꺽 시티 아이폰 앱

`../index.html`, `../maps.js`, `../game.js`, `../cities/`를 그대로 담는 Capacitor 앱입니다. 인터넷 없이 실행됩니다.
푸시할 때마다 GitHub의 Mac이 빌드되는지 확인합니다. TestFlight 업로드는 아래 준비를 마친 뒤 직접 눌러야 시작됩니다.

## TestFlight에 올리기 (Mac 없이)
1. [Apple Developer Program](https://developer.apple.com/programs/)에 가입합니다 (연 99달러).
2. [Identifiers](https://developer.apple.com/account/resources/identifiers/list)에서 App ID를 등록합니다. Bundle ID는 `io.github.gulpcity.app`입니다.
   이미 쓰이고 있다고 나오면 다른 값을 정하고 `capacitor.config.json`과 `ios/App/App.xcodeproj/project.pbxproj`의 값을 함께 바꿉니다.
3. [App Store Connect](https://appstoreconnect.apple.com/apps)에서 같은 Bundle ID로 새 앱을 만듭니다.
4. App Store Connect의 사용자 및 액세스 → 통합에서 API 키를 Admin 권한으로 만들고 `.p8` 파일을 받습니다. 한 번만 받을 수 있습니다.
5. GitHub 저장소의 Settings → Secrets and variables → Actions에 네 값을 넣습니다. **채팅이나 코드에는 절대 넣지 마세요.**
   - `ASC_KEY_ID`: 키 ID
   - `ASC_ISSUER_ID`: Issuer ID
   - `ASC_KEY_P8`: `.p8` 파일 내용 전체
   - `APPLE_TEAM_ID`: 개발자 계정의 팀 ID (10자리)
6. 이 코드를 `main`에 합친 뒤 Actions → iPhone app → Run workflow를 누릅니다.
7. 처리가 끝나면 App Store Connect의 TestFlight에서 내부 테스터로 나를 추가하고, 아이폰의 TestFlight 앱에서 설치합니다.

## Mac에서 직접 열기
```sh
npm ci && npm run sync && open ios/App/App.xcodeproj
```
