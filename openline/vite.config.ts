import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// 결과물은 dist/index.html 한 파일이라 서버 없이 바로 열 수 있습니다.
export default defineConfig({ plugins: [react(), viteSingleFile()] });
