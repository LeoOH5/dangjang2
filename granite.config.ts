import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  appName: 'dangjang',
  web: {
    host: 'localhost',
    port: 3000,
    commands: {
      dev: 'next dev',
      build: 'next build',
    },
  },
  // 앱이 사용하는 기기 권한(카메라/위치 등). 현재는 없음.
  permissions: [],
  // 정적 빌드 산출물 위치 (next 정적 export 기준 'out')
  outdir: 'out',
  brand: {
    displayName: '당장',
    // TODO: 콘솔에 public/store/icon.png(600×600) 업로드 후 받은 공개 URL로 교체.
    //       (로컬 경로 불가 — 자세한 절차는 토스로그인-적용가이드.md 1번 참고)
    icon: 'https://static.toss.im/appsintoss/placeholder/dangjang-icon.png',
    primaryColor: '#FF6B2B',
  },
  webViewProps: {
    type: 'partner',
  },
});
