import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { compression } from 'vite-plugin-compression2';

export default defineConfig(({ mode }) => {
    return {
      // 默认部署在根路径；如部署到子路径（如 GitHub Pages 项目页），可用 VITE_BASE 覆盖
      base: process.env.VITE_BASE ?? '/',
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
        // 删除 onnxruntime 重复产出的 wasm：运行时使用 public/ort 下的副本，
        // 且该产物约 28MiB，超过 EdgeOne Pages 单文件 25MiB 限制
        {
          name: 'drop-duplicate-ort-wasm',
          apply: 'build',
          generateBundle(_options, bundle) {
            for (const fileName of Object.keys(bundle)) {
              if (fileName.includes('ort-wasm-simd-threaded.jsep')) {
                delete bundle[fileName];
              }
            }
          },
        },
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
