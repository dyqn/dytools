export type Lang = 'zh' | 'en';

export const LANGS: Lang[] = ['zh', 'en'];
export const DEFAULT_LANG: Lang = 'zh';
export const LANG_LABELS: Record<Lang, string> = {
  zh: '中文',
  en: 'English',
};

const dict = {
  zh: {
    brand: '多元工具箱',
    allTools: '全部工具',
    allToolsTitle: '全部工具',
    pinned: '置顶工具',
    myFavorites: '我的收藏夹',
    recent: '最近使用',
    clear: '清空记录',
    openTool: '打开工具',
    removeFavorite: '取消收藏',
    favorite: '收藏',
    favorited: '已收藏',
    backToAll: '全部工具',
    about: '关于',
    close: '关闭',
    pin: '置顶',
    unpin: '取消置顶',
    themeToDark: '切换到黑暗模式',
    themeToLight: '切换到明亮模式',
    switchLanguage: '切换语言',
    backToTop: '返回顶部',
    homeSubtitle: '共 {n} 个在线工具，全部在浏览器本地运行',
    emptyFavorites: '还没有收藏的工具，在工具页点击「收藏」即可添加到收藏夹。',
    emptyRecent: '暂无最近使用记录，打开任意工具后会显示在这里。',
    totalCount: '共 {n} 个',
    categoryCount: '{n} 个',
    toolsCount: '共 {n} 个在线工具',
    aboutTitle: '关于 多元工具箱',
    wechat: '微信公众号',
    privacyTitle: '隐私政策',
    privacyIntro: '多元工具箱 尊重并保护您的隐私：',
    privacy1: '所有工具均在浏览器本地运行，您的数据不会上传到任何服务器',
    privacy2: '图片、文档等文件仅在您的设备上处理，处理完成后即被释放',
    privacy3: '我们不收集、存储或分享您的任何个人数据或文件内容',
    privacy4: 'AI 模型文件会缓存到浏览器本地，以加快后续使用速度',
    copyright: '© {year} 多元工具箱. All rights reserved.',
    openSource: '本项目开源于',
    usageSteps: '使用步骤',
    faq: '常见问题',
    related: '相关工具',
    home: '首页',
    breadcrumb: '面包屑',
    loading: '加载中...',
    toolMigrating: '该工具正在迁移中。',
    homeSeoTitle: '多元工具箱 - 在线小工具',
    homeSeoDescription:
      '多元工具箱 - 免费在线工具集合，包含图片OCR识别、翻译、代码高亮、图片处理、PDF转PPT、提示词生成器等实用工具，纯前端实现，数据安全，无需注册。',
    notFoundTitle: '页面未找到 - 多元工具箱',
    notFoundDescription: '你访问的页面不存在。',
    notFoundText: '页面不存在或已被移除。',
    backHome: '返回首页',
  },
  en: {
    brand: 'Multi-Tools',
    allTools: 'All Tools',
    allToolsTitle: 'All Tools',
    pinned: 'Pinned',
    myFavorites: 'My Favorites',
    recent: 'Recently Used',
    clear: 'Clear',
    openTool: 'Open tool',
    removeFavorite: 'Remove from favorites',
    favorite: 'Favorite',
    favorited: 'Favorited',
    backToAll: 'All tools',
    about: 'About',
    close: 'Close',
    pin: 'Pin',
    unpin: 'Unpin',
    themeToDark: 'Switch to dark mode',
    themeToLight: 'Switch to light mode',
    switchLanguage: 'Switch language',
    backToTop: 'Back to top',
    homeSubtitle: '{n} online tools, all running locally in your browser',
    emptyFavorites: 'No favorite tools yet. Click "Favorite" on any tool page to add it here.',
    emptyRecent: 'No recent tools yet. Open any tool and it will appear here.',
    totalCount: '{n} total',
    categoryCount: '{n} tools',
    toolsCount: '{n} online tools',
    aboutTitle: 'About Multi-Tools',
    wechat: 'WeChat Official Account',
    privacyTitle: 'Privacy Policy',
    privacyIntro: 'Multi-Tools respects and protects your privacy:',
    privacy1: 'All tools run locally in your browser; your data is never uploaded to any server.',
    privacy2: 'Images and documents are processed only on your device and released after processing.',
    privacy3: 'We do not collect, store, or share your personal data or file contents.',
    privacy4: 'AI model files are cached locally in your browser to speed up future use.',
    copyright: '© {year} Multi-Tools. All rights reserved.',
    openSource: 'Open source on',
    usageSteps: 'How to use',
    faq: 'FAQ',
    related: 'Related tools',
    home: 'Home',
    breadcrumb: 'Breadcrumb',
    loading: 'Loading...',
    toolMigrating: 'This tool is being migrated.',
    homeSeoTitle: 'Multi-Tools - Free Online Utilities',
    homeSeoDescription:
      'A collection of free online tools including image OCR, translation, code highlighting, image editing, PDF to PPT, prompt generators, and more. Everything runs locally in your browser.',
    notFoundTitle: 'Page Not Found - Multi-Tools',
    notFoundDescription: 'The page you requested does not exist.',
    notFoundText: 'The page does not exist or has been removed.',
    backHome: 'Back to home',
  },
} as const;

export type UIKey = keyof (typeof dict)['zh'];

export function t(lang: Lang, key: UIKey, vars?: Record<string, string | number>): string {
  let text: string = dict[lang]?.[key] ?? dict.zh[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

/** 给路径加语言前缀：中文保持根路径，英文加 /en */
export function localizePath(path: string, lang: Lang): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (lang === 'zh') return normalized;
  if (normalized === '/') return '/en/';
  return `/en${normalized}`;
}

/** 在当前页面路径和另一语言路径之间切换 */
export function switchLangPath(pathname: string, target: Lang): string {
  let base = pathname.replace(/^\/en(?=\/|$)/, '') || '/';
  if (!base.startsWith('/')) base = `/${base}`;
  return localizePath(base, target);
}
