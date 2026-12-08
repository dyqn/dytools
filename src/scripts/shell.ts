import { CATEGORY_MAP, TOOL_MAP, toolHref, type ToolMeta } from '../data/tools';
import { t, type Lang } from '../i18n/ui';

const lang: Lang = document.documentElement.lang.toLowerCase().startsWith('en') ? 'en' : 'zh';

const PINNED_KEY = 'freetool-pinned-tools';
const FAVORITE_KEY = 'freetool-favorite-tools';
const RECENT_KEY = 'freetool-recent-tools';
const MAX_RECENT = 8;

const activeTool = document.getElementById('app-shell')?.dataset.activeTool ?? '';

let pinned = loadIds(PINNED_KEY);
let favorites = loadIds(FAVORITE_KEY);
let recent = loadIds(RECENT_KEY);

function loadIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && TOOL_MAP.has(id));
  } catch {
    return [];
  }
}

function saveIds(key: string, ids: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    /* localStorage 不可用时静默降级 */
  }
}

function create<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function icon(iconName: string, className = 'material-symbols-outlined text-xl'): HTMLSpanElement {
  const element = create('span', className, iconName);
  element.setAttribute('aria-hidden', 'true');
  return element;
}

function starSvg(): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'h-[18px] w-[18px]');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute(
    'd',
    'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
  );
  path.setAttribute('fill', 'currentColor');
  svg.appendChild(path);
  return svg;
}

/* ---------- 置顶工具 ---------- */

const pinnedSection = document.getElementById('pinned-section');
const pinnedTools = document.getElementById('pinned-tools');
const pinnedCount = document.getElementById('pinned-count');
const pinnedContent = document.querySelector<HTMLElement>('[data-pinned-content]');
const pinnedIcon = document.querySelector<HTMLElement>('[data-pinned-icon]');

function createPinnedItem(id: string): HTMLElement {
  const tool = TOOL_MAP.get(id) as ToolMeta;
  const wrapper = create(
    'div',
    `flex items-center gap-3 rounded-lg px-3 py-2 text-left transition-all duration-200 cursor-grab active:cursor-grabbing select-none ${
      activeTool === id
        ? 'bg-gray-200/50 text-gray-900 dark:bg-gray-700/50 dark:text-gray-100 shadow-sm'
        : 'text-gray-500 dark:text-gray-400 hover:bg-gray-200/50 hover:text-gray-900 dark:hover:bg-gray-700/50 dark:hover:text-gray-100'
    }`,
  );
  wrapper.draggable = true;
  wrapper.dataset.dragId = id;
  wrapper.dataset.toolId = id;
  wrapper.dataset.toolContext = '';

  const dragIcon = icon('drag_indicator', 'material-symbols-outlined text-xs text-gray-400 dark:text-gray-500 cursor-grab');
  const toolIcon = icon(tool.icon);
  if (activeTool === id) {
    toolIcon.style.fontVariationSettings = "'FILL' 1";
  }
  const link = create('a', 'flex-1 text-sm font-medium leading-normal', tool.name[lang]);
  link.href = toolHref(id, lang);

  wrapper.append(dragIcon, toolIcon, link);
  return wrapper;
}

function renderPinned() {
  if (!pinnedTools || !pinnedSection) return;
  pinnedSection.hidden = pinned.length === 0;
  if (pinnedCount) pinnedCount.textContent = pinned.length > 0 ? `(${pinned.length})` : '';
  pinnedTools.replaceChildren(...pinned.map((id) => createPinnedItem(id)));
}

/* ---------- 收藏夹 ---------- */

const favoriteGrid = document.getElementById('favorite-grid');
const favoriteEmpty = document.getElementById('favorite-empty');
const favoriteCount = document.getElementById('favorite-count');

function createFavoriteCard(id: string): HTMLElement {
  const tool = TOOL_MAP.get(id) as ToolMeta;
  const card = create(
    'div',
    'group flex h-full flex-col rounded-xl border border-border-light bg-surface-light p-4 text-left transition-shadow duration-200 hover:shadow-md dark:border-border-dark dark:bg-surface-dark',
  );

  const top = create('div', 'flex items-start justify-between');
  const iconBox = create(
    'span',
    'flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 text-black dark:bg-gray-700 dark:text-white',
  );
  iconBox.appendChild(icon(tool.icon, 'material-symbols-outlined text-base'));

  const remove = create(
    'button',
    'flex h-8 w-8 items-center justify-center rounded-full text-amber-500 transition-colors hover:bg-amber-500/10',
  );
  remove.type = 'button';
  remove.dataset.removeFavorite = id;
  remove.title = t(lang, 'removeFavorite');
  remove.setAttribute('aria-label', `${t(lang, 'removeFavorite')} ${tool.name[lang]}`);
  remove.appendChild(starSvg());
  top.append(iconBox, remove);

  const title = create('a', 'mt-3 text-sm font-semibold text-gray-900 dark:text-gray-100', tool.name[lang]);
  title.href = toolHref(id, lang);

  const category = create(
    'p',
    'mt-1 text-xs text-gray-500 dark:text-gray-400',
    CATEGORY_MAP.get(tool.category)?.name[lang] ?? '',
  );

  const bottom = create('div', 'mt-auto flex items-center justify-end pt-3 text-xs');
  const open = create(
    'a',
    'flex items-center gap-1 font-medium text-gray-400 transition-colors group-hover:text-primary dark:text-gray-500',
    t(lang, 'openTool'),
  );
  open.href = toolHref(id, lang);
  open.appendChild(
    icon('arrow_outward', 'material-symbols-outlined text-base transition-transform duration-300 ease-out group-hover:rotate-45'),
  );
  bottom.appendChild(open);

  card.append(top, title, category, bottom);
  return card;
}

function renderFavorites() {
  if (!favoriteGrid || !favoriteEmpty) return;
  favoriteGrid.replaceChildren(...favorites.map((id) => createFavoriteCard(id)));
  const hasFavorites = favorites.length > 0;
  favoriteGrid.hidden = !hasFavorites;
  favoriteEmpty.hidden = hasFavorites;
  if (favoriteCount) favoriteCount.textContent = hasFavorites ? t(lang, 'totalCount', { n: favorites.length }) : '';
}

favoriteGrid?.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLElement>('[data-remove-favorite]');
  if (!button) return;
  const id = button.dataset.removeFavorite;
  if (!id) return;
  favorites = favorites.filter((item) => item !== id);
  saveIds(FAVORITE_KEY, favorites);
  renderFavorites();
  syncFavoriteButton();
});

/* ---------- 最近使用 ---------- */

const recentContainer = document.getElementById('recent-tools');
const recentEmpty = document.getElementById('recent-empty');
const clearRecent = document.getElementById('clear-recent') as HTMLElement | null;

function renderRecent() {
  if (!recentContainer || !recentEmpty) return;
  recentContainer.replaceChildren(
    ...recent.map((id) => {
      const tool = TOOL_MAP.get(id) as ToolMeta;
      const link = create(
        'a',
        'flex items-center gap-1.5 rounded-lg border border-border-light bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-primary/40 hover:text-primary dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:text-primary',
      );
      link.href = toolHref(id, lang);
      link.appendChild(icon(tool.icon, 'material-symbols-outlined text-base'));
      link.appendChild(document.createTextNode(tool.name[lang]));
      return link;
    }),
  );
  const hasRecent = recent.length > 0;
  recentContainer.hidden = !hasRecent;
  recentEmpty.hidden = hasRecent;
  if (clearRecent) clearRecent.hidden = !hasRecent;
}

clearRecent?.addEventListener('click', () => {
  recent = [];
  saveIds(RECENT_KEY, recent);
  renderRecent();
});

/* ---------- 工具页收藏按钮 ---------- */

const favoriteToggle = document.getElementById('favorite-toggle') as HTMLButtonElement | null;

function syncFavoriteButton() {
  if (!favoriteToggle) return;
  const id = favoriteToggle.dataset.toolId ?? '';
  const isFavorite = favorites.includes(id);
  favoriteToggle.classList.toggle('is-favorite', isFavorite);
  favoriteToggle.setAttribute('aria-pressed', String(isFavorite));
  const label = favoriteToggle.querySelector<HTMLElement>('[data-favorite-label]');
  if (label) label.textContent = t(lang, isFavorite ? 'favorited' : 'favorite');
  favoriteToggle.title = isFavorite ? t(lang, 'removeFavorite') : t(lang, 'favorite');
}

favoriteToggle?.addEventListener('click', () => {
  const id = favoriteToggle.dataset.toolId;
  if (!id) return;
  favorites = favorites.includes(id)
    ? favorites.filter((item) => item !== id)
    : [id, ...favorites];
  saveIds(FAVORITE_KEY, favorites);
  syncFavoriteButton();
  renderFavorites();
});

/* ---------- 记录最近使用 ---------- */

if (activeTool && TOOL_MAP.has(activeTool)) {
  recent = [activeTool, ...recent.filter((id) => id !== activeTool)].slice(0, MAX_RECENT);
  saveIds(RECENT_KEY, recent);
}

/* ---------- 分类折叠 ---------- */

function wireCollapse(
  toggle: HTMLElement,
  content: HTMLElement | null,
  iconElement: HTMLElement | null,
  collapsedClass: string,
) {
  toggle.addEventListener('click', () => {
    if (!content) return;
    const collapsed = !content.classList.contains(collapsedClass);
    content.classList.toggle(collapsedClass, collapsed);
    content.classList.toggle('max-h-[60rem]', !collapsed);
    content.classList.toggle('opacity-0', collapsed);
    content.classList.toggle('opacity-100', !collapsed);
    iconElement?.classList.toggle('rotate-180', !collapsed);
  });
}

type CategoryEntry = {
  toggle: HTMLElement;
  content: HTMLElement | null;
  icon: HTMLElement | null;
};

const categoryEntries: CategoryEntry[] = [];

document.querySelectorAll<HTMLElement>('[data-category-toggle]').forEach((toggle) => {
  const id = toggle.dataset.categoryToggle;
  if (!id) return;
  categoryEntries.push({
    toggle,
    content: document.querySelector<HTMLElement>(`[data-category-content="${id}"]`),
    icon: document.querySelector<HTMLElement>(`[data-category-icon="${id}"]`),
  });
});

function setCategoryCollapsed(entry: CategoryEntry, collapsed: boolean) {
  entry.content?.classList.toggle('max-h-0', collapsed);
  entry.content?.classList.toggle('max-h-[60rem]', !collapsed);
  entry.content?.classList.toggle('opacity-0', collapsed);
  entry.content?.classList.toggle('opacity-100', !collapsed);
  entry.icon?.classList.toggle('rotate-180', !collapsed);
}

categoryEntries.forEach((entry) => {
  entry.toggle.addEventListener('click', () => {
    if (!entry.content) return;
    const willOpen = entry.content.classList.contains('max-h-0');
    categoryEntries.forEach((other) => {
      setCategoryCollapsed(other, other === entry ? !willOpen : true);
    });
  });
});

const pinnedToggle = document.querySelector<HTMLElement>('[data-pinned-toggle]');
if (pinnedToggle) {
  wireCollapse(pinnedToggle, pinnedContent, pinnedIcon, 'max-h-0');
}

/* ---------- 置顶拖拽排序 ---------- */

let dragId: string | null = null;

pinnedTools?.addEventListener('dragstart', (event) => {
  const item = (event.target as HTMLElement).closest<HTMLElement>('[data-drag-id]');
  if (!item) return;
  dragId = item.dataset.dragId ?? null;
  item.classList.add('opacity-50');
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', dragId ?? '');
  }
});

pinnedTools?.addEventListener('dragover', (event) => {
  if (!dragId) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
});

pinnedTools?.addEventListener('drop', (event) => {
  event.preventDefault();
  const target = (event.target as HTMLElement).closest<HTMLElement>('[data-drag-id]');
  const targetId = target?.dataset.dragId;
  if (!dragId || !targetId || targetId === dragId) return;
  const from = pinned.indexOf(dragId);
  const to = pinned.indexOf(targetId);
  if (from < 0 || to < 0) return;
  pinned.splice(from, 1);
  pinned.splice(to, 0, dragId);
  saveIds(PINNED_KEY, pinned);
  dragId = null;
  renderPinned();
});

pinnedTools?.addEventListener('dragend', () => {
  dragId = null;
  renderPinned();
});

/* ---------- 右键菜单 ---------- */

const contextMenu = document.getElementById('context-menu');
const pinAction = contextMenu?.querySelector<HTMLElement>('[data-context-action="pin"]');
const unpinAction = contextMenu?.querySelector<HTMLElement>('[data-context-action="unpin"]');
let contextToolId = '';

function hideContextMenu() {
  if (contextMenu) contextMenu.hidden = true;
  contextToolId = '';
}

document.addEventListener('contextmenu', (event) => {
  const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-tool-context]');
  if (!target) return;
  const id = target.dataset.toolId;
  if (!id || !TOOL_MAP.has(id)) return;
  event.preventDefault();
  contextToolId = id;
  if (pinAction) pinAction.hidden = pinned.includes(id);
  if (unpinAction) unpinAction.hidden = !pinned.includes(id);
  if (!contextMenu) return;
  contextMenu.hidden = false;
  contextMenu.style.left = '0px';
  contextMenu.style.top = '0px';
  const rect = contextMenu.getBoundingClientRect();
  contextMenu.style.left = `${Math.max(8, Math.min(event.clientX, window.innerWidth - rect.width - 8))}px`;
  contextMenu.style.top = `${Math.max(8, Math.min(event.clientY, window.innerHeight - rect.height - 8))}px`;
});

document.addEventListener('click', (event) => {
  if (!contextMenu || contextMenu.hidden) return;
  if (contextMenu.contains(event.target as Node)) return;
  hideContextMenu();
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  hideContextMenu();
  const dialog = document.getElementById('about-dialog');
  if (dialog) dialog.hidden = true;
});

contextMenu?.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLElement>('[data-context-action]');
  if (!button || !contextToolId) return;
  const action = button.dataset.contextAction;
  if (action === 'pin' && !pinned.includes(contextToolId)) {
    pinned = [...pinned, contextToolId];
  } else if (action === 'unpin') {
    pinned = pinned.filter((id) => id !== contextToolId);
  }
  saveIds(PINNED_KEY, pinned);
  renderPinned();
  hideContextMenu();
});

/* ---------- 主题切换 ---------- */

const themeButtons = document.querySelectorAll<HTMLElement>('[data-theme-toggle]');

function syncThemeLabels() {
  const dark = document.documentElement.classList.contains('dark');
  const label = dark ? t(lang, 'themeToLight') : t(lang, 'themeToDark');
  themeButtons.forEach((button) => {
    button.title = label;
    button.setAttribute('aria-label', label);
  });
}

themeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const dark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('theme', dark ? 'dark' : 'light');
    } catch {
      /* 忽略存储失败 */
    }
    syncThemeLabels();
  });
});

/* ---------- 关于弹窗 ---------- */

const aboutDialog = document.getElementById('about-dialog');

document.querySelectorAll('[data-about-open]').forEach((button) => {
  button.addEventListener('click', () => {
    if (aboutDialog) aboutDialog.hidden = false;
  });
});

document.querySelectorAll('[data-about-close]').forEach((button) => {
  button.addEventListener('click', () => {
    if (aboutDialog) aboutDialog.hidden = true;
  });
});

/* ---------- 工具页预取 ---------- */

const prefetchedPages = new Set<string>();

function prefetchToolPage(anchor: HTMLAnchorElement) {
  const href = anchor.getAttribute('href');
  if (!href || !/^\/(en\/)?tools\/[a-z0-9-]+\/?$/.test(href)) return;
  if (prefetchedPages.has(href)) return;
  prefetchedPages.add(href);
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.as = 'document';
  link.href = href;
  document.head.appendChild(link);
}

function handlePrefetch(event: Event) {
  const target = event.target as HTMLElement | null;
  const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (anchor) prefetchToolPage(anchor);
}

document.addEventListener('mouseover', handlePrefetch, { passive: true });
document.addEventListener('focusin', handlePrefetch, { passive: true });
document.addEventListener('touchstart', handlePrefetch, { passive: true });

/* ---------- 返回顶部 ---------- */

const backToTopButton = document.getElementById('back-to-top');

if (backToTopButton) {
  const updateBackToTop = () => {
    const visible = window.scrollY > 400;
    backToTopButton.classList.toggle('opacity-0', !visible);
    backToTopButton.classList.toggle('pointer-events-none', !visible);
    backToTopButton.classList.toggle('translate-y-2', !visible);
    backToTopButton.tabIndex = visible ? 0 : -1;
    backToTopButton.setAttribute('aria-hidden', String(!visible));
  };

  backToTopButton.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  window.addEventListener('scroll', updateBackToTop, { passive: true });
  updateBackToTop();
}

/* ---------- 初始化 ---------- */

renderPinned();
renderFavorites();
renderRecent();
syncFavoriteButton();
syncThemeLabels();
