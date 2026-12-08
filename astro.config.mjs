import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// OCR 运行时已改为从 CDN 加载 wasm，移除打包产物中超过部署平台 25MiB 限制的 ONNX wasm
function stripLargeOrtWasm() {
  return {
    name: 'strip-large-ort-wasm',
    generateBundle(_options, bundle) {
      for (const fileName of Object.keys(bundle)) {
        if (/ort-wasm.*\.wasm$/i.test(fileName)) {
          delete bundle[fileName];
        }
      }
    },
  };
}

// 站点部署在根路径：https://tools.dyqn.com/
export default defineConfig({
  site: 'https://tools.dyqn.com',
  base: '/',
  trailingSlash: 'always',
  output: 'static',
  i18n: {
    defaultLocale: 'zh',
    locales: ['zh', 'en'],
    routing: {
      // 中文保持根路径，英文使用 /en 前缀
      prefixDefaultLocale: false,
    },
  },
  server: {
    port: 3000,
    host: true,
  },
  integrations: [
    react(),
    sitemap({
      i18n: {
        defaultLocale: 'zh',
        locales: {
          zh: 'zh-CN',
          en: 'en',
        },
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss(), stripLargeOrtWasm()],
  },
});
