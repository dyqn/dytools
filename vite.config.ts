import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { compression } from 'vite-plugin-compression2';

export default defineConfig(({ mode }) => {
    return {
      base: mode === 'production' ? '/FreeTool/' : '/',
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [
        react(),
        // Gzip + Brotli 压缩（仅压缩大于 10KB 的文件）
        compression({
          algorithms: ['gzip', 'brotliCompress'],
          threshold: 10240,
          deleteOriginalAssets: false,
        }),
      ],
      resolve: {
        alias: {
          '@': path.resolve(import.meta.dirname, '.'),
        }
      },
      build: {
        // 代码分割优化（Vite 8 / Rolldown：manualChunks 需为函数）
        rollupOptions: {
          output: {
            manualChunks(id) {
              const normalized = id.replace(/\\/g, '/');
              if (normalized.includes('/node_modules/react/') || normalized.includes('/node_modules/react-dom/')) {
                return 'react-vendor';
              }
              if (normalized.includes('/node_modules/pdfjs-dist/') || normalized.includes('/node_modules/pptxgenjs/')) {
                return 'pdf-vendor';
              }
            },
          },
        },
        // 启用 CSS 代码分割
        cssCodeSplit: true,
        // 生成 sourcemap 仅在开发环境
        sourcemap: mode !== 'production',
        // 优化分块大小警告阈值
        chunkSizeWarningLimit: 1000,
      },
    };
});
