'use strict';
// 아이폰 기능 연결: 진동, 기록 저장. game.js는 웹과 똑같이 두고 여기서만 이어 준다.
{
  const {registerPlugin} = capacitorExports, Haptics = registerPlugin('Haptics'), Prefs = registerPlugin('Preferences');
  window.buzz = style => { Haptics.impact({style}).catch(() => {}); };
  // 웹에서 계정 저장소가 하던 일을 앱에서는 기기의 UserDefaults가 맡는다.
  const doc = key => ({
    get: async () => { const {value} = await Prefs.get({key}); const d = value ? JSON.parse(value) : null; return {exists: !!d, data: () => d, metadata: {fromCache: false}}; },
    set: d => Prefs.set({key, value: JSON.stringify(d)}),
  });
  window.claude = {use: async name => name === 'db' ? {doc} : null};
}
