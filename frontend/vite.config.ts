import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default {
  plugins: [react()],
  base: '/', // Flaskの静的ファイルURLパスに合わせる
  build: {
    target: 'es2022', // Top-level awaitをサポートするためにターゲットを更新
    outDir: 'dist', // Cloudflare Pages用に 'dist' に変更
    emptyOutDir: true, // ビルド前にoutDirをクリア
    assetsDir: 'assets', // assetsディレクトリを明示的に指定
  },
  server: {
    allowedHosts: ['.trycloudflare.com'],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000', // Flaskのデフォルトポート
        changeOrigin: true
      },
      '/static': { // /staticパスもFlaskにプロキシ
        target: 'http://127.0.0.1:5000',
        changeOrigin: true
      }
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
    environmentOptions: {
      jsdom: {
        url: 'http://localhost',
      },
    },
    env: {
      VITE_API_BASE_URL: 'http://localhost:5000/api',
    },
  },
}
