import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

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
    plugins: [tailwindcss()],
  },
});
