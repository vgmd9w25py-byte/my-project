import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  // 콘솔에 등록한 앱 이름(영문)과 글자까지 똑같아야 합니다
  appName: 'gate-squad',
  permissions: [],
  navigationBar: { withBackButton: true, withTitle: true, transparentBackground: true },
  // 좌우로 끌어서 조작하므로 화면이 튕기거나 뒤로 넘어가지 않게 막습니다
  webView: {
    allowsInlineMediaPlayback: true,
    mediaPlaybackRequiresUserAction: false,
    bounces: false,
    pullToRefreshEnabled: false,
    overScrollMode: 'never',
    allowsBackForwardNavigationGestures: false,
  },
  webBundleDir: 'dist',
});
