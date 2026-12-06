import React, { useState, lazy, Suspense, useEffect, useCallback, useRef } from 'react';
import BottomNavBar from './components/BottomNavBar';
import ThemeToggle from './components/ThemeToggle';
import { ToolType } from './types/tools';

// 懒加载组件 - 提升首屏加载速度
const TranslateTool = lazy(() => import('./components/TranslateTool'));
const ImageConverterTool = lazy(() => import('./components/ImageConverterTool'));
const AIImageDetectionTool = lazy(() => import('./components/AIImageDetectionTool'));
const ImageEditorTool = lazy(() => import('./components/ImageEditorTool'));
const ImageComparisonTool = lazy(() => import('./components/ImageComparisonTool'));
const ImageRoundCornerTool = lazy(() => import('./components/ImageRoundCornerTool'));
const PhotoCollageTool = lazy(() => import('./components/PhotoCollageTool'));
const CodeHighlightTool = lazy(() => import('./components/CodeHighlightTool'));
const TextFormatterTool = lazy(() => import('./components/TextFormatterTool'));
const TextEditorTool = lazy(() => import('./components/TextEditorTool'));
const RichTextEditorTool = lazy(() => import('./components/RichTextEditorTool'));
const JsonFormatterTool = lazy(() => import('./components/JsonFormatterTool'));
const XmlFormatterTool = lazy(() => import('./components/XmlFormatterTool'));
const MathFormulaEditor = lazy(() => import('./components/MathFormulaEditor'));
const TableConverter = lazy(() => import('./components/TableConverter'));
const VideoAspectConverter = lazy(() => import('./components/VideoAspectConverter'));
const TextDiffTool = lazy(() => import('./components/TextDiffTool'));
const PdfToPptTool = lazy(() => import('./components/PdfToPptTool'));
const PdfToImageTool = lazy(() => import('./components/PdfToImageTool'));
const ResumeGeneratorTool = lazy(() => import('./components/ResumeGeneratorTool'));
const PromptGeneratorTool = lazy(() => import('./components/PromptGeneratorTool'));
const MBTITestTool = lazy(() => import('./components/MBTITestTool'));
const ImageToPromptTool = lazy(() => import('./components/ImageToPromptTool'));
const ImageWatermarkRemoverTool = lazy(() => import('./components/ImageWatermarkRemoverTool'));
const ImageOcrTool = lazy(() => import('./components/ImageOcrTool'));
const MindMapTool = lazy(() => import('./components/MindMapTool'));
const DrawingTool = lazy(() => import('./components/DrawingTool'));
const VRAMCalculatorTool = lazy(() => import('./components/VRAMCalculatorTool'));
const PcbArtTool = lazy(() => import('./components/PcbArtTool'));

// 获取资源路径的辅助函数
const getAssetUrl = (path: string) => {
    const base = import.meta.env.BASE_URL || '/';
    return `${base}${path}`.replace(/\/+/g, '/');
};

// localStorage key
const PINNED_TOOLS_KEY = 'freetool-pinned-tools';
const FAVORITE_TOOLS_KEY = 'freetool-favorite-tools';
const RECENT_TOOLS_KEY = 'freetool-recent-tools';
const MAX_RECENT_TOOLS = 8;

type CategoryType = 'text' | 'image' | 'data' | 'media' | 'ai';

interface Tool {
    id: ToolType;
    name: string;
    description: string;
    icon: string;
    component: React.FC;
}

interface ToolCategory {
    id: CategoryType;
    name: string;
    icon: string;
    tools: Tool[];
}

interface ContextMenuState {
    visible: boolean;
    x: number;
    y: number;
    toolId: ToolType | null;
    isPinned: boolean;
}

const TOOL_CATEGORIES: ToolCategory[] = [
    {
        id: 'text',
        name: '文本工具',
        icon: 'text_fields',
        tools: [
            { id: 'translate', name: '在线翻译', description: '多语言文本互译，支持自动检测源语言。', icon: 'translate', component: TranslateTool },
            { id: 'code-highlight', name: '代码高亮', description: '粘贴代码，生成带语法高亮的精美 HTML。', icon: 'code', component: CodeHighlightTool },
            { id: 'text-editor', name: '纯文本编辑器', description: '专注纯文本写作，自动保存并实时统计字数。', icon: 'article', component: TextEditorTool },
            { id: 'rich-text-editor', name: '富文本编辑器', description: '所见即所得编辑文字，支持样式、列表、图片与链接。', icon: 'format_color_text', component: RichTextEditorTool },
            { id: 'text-formatter', name: '文本格式化', description: '清理多余空格、空行并统一排版格式。', icon: 'description', component: TextFormatterTool },
            { id: 'json-formatter', name: 'JSON 格式化', description: '格式化、压缩与校验 JSON 数据。', icon: 'data_object', component: JsonFormatterTool },
            { id: 'xml-formatter', name: 'XML 格式化', description: '格式化与压缩 XML 内容，支持折叠查看。', icon: 'code', component: XmlFormatterTool },
            { id: 'text-diff', name: '文本差异对比', description: '逐行对比两段文本，快速定位差异。', icon: 'compare', component: TextDiffTool },
        ],
    },
    {
        id: 'image',
        name: '图片工具',
        icon: 'image',
        tools: [
            { id: 'image-converter', name: '图片格式转换', description: '在 PNG、JPG、WebP 等格式之间转换图片。', icon: 'image', component: ImageConverterTool },
            { id: 'ai-image-detection', name: 'AI图片检测', description: '分析图片特征，检测是否由 AI 生成。', icon: 'policy', component: AIImageDetectionTool },
            { id: 'image-editor', name: '图片快速编辑', description: '裁剪、旋转并调整图片尺寸与色彩。', icon: 'edit', component: ImageEditorTool },
            { id: 'image-comparison', name: '多图自由拼接', description: '将多张图片自由拼接为一张长图。', icon: 'layers', component: ImageComparisonTool },
            { id: 'image-round-corner', name: '图片圆角处理', description: '批量设置图片圆角半径，导出圆角图。', icon: 'rounded_corner', component: ImageRoundCornerTool },
            { id: 'image-ocr', name: '图片OCR识别', description: '识别图片中的文字并复制或导出结果。', icon: 'document_scanner', component: ImageOcrTool },
            { id: 'photo-collage', name: '模板快速拼接', description: '使用内置模板快速拼接多张图片。', icon: 'grid_view', component: PhotoCollageTool },
            { id: 'image-watermark-remover', name: '图片水印去除', description: '涂抹去除图片中的水印与多余杂物。', icon: 'healing', component: ImageWatermarkRemoverTool },
            { id: 'pcb-art', name: 'PCB艺术画', description: '将图片转换为 PCB 风格的艺术画。', icon: 'developer_board', component: PcbArtTool },
        ],
    },
    {
        id: 'data',
        name: '数据工具',
        icon: 'analytics',
        tools: [
            { id: 'table-converter', name: '表格格式转换', description: '在 Excel、CSV、Markdown 等表格格式间转换。', icon: 'table_chart', component: TableConverter },
            { id: 'math-formula', name: '数学公式编辑', description: '可视化编辑数学公式并导出 LaTeX。', icon: 'functions', component: MathFormulaEditor },
            { id: 'mind-map', name: '思维导图', description: '快速创建、编辑与整理思维导图。', icon: 'account_tree', component: MindMapTool },
            { id: 'drawing', name: '绘图画布', description: '在浏览器中自由绘制图形与标注。', icon: 'draw', component: DrawingTool },
        ],
    },
    {
        id: 'media',
        name: '媒体工具',
        icon: 'perm_media',
        tools: [
            { id: 'video-aspect-converter', name: '视频比例转换', description: '裁剪或调整视频画面比例与尺寸。', icon: 'aspect_ratio', component: VideoAspectConverter },
            { id: 'pdf-to-ppt', name: 'PDF转PPT', description: '将 PDF 页面转换为可编辑的 PPT 文件。', icon: 'slideshow', component: PdfToPptTool },
            { id: 'pdf-to-image', name: 'PDF转长图', description: '把 PDF 页面高清导出为长图。', icon: 'photo_library', component: PdfToImageTool },
        ],
    },
    {
        id: 'ai',
        name: '其它工具',
        icon: 'smart_toy',
        tools: [
            { id: 'vram-calculator', name: '显存计算器', description: '估算模型训练与推理所需的显存大小。', icon: 'memory', component: VRAMCalculatorTool },
            { id: 'image-to-prompt', name: '图片转提示词', description: '根据图片生成可用于 AI 绘图的提示词。', icon: 'image_search', component: ImageToPromptTool },
            { id: 'resume-generator', name: '简历生成器', description: '填写信息，快速生成规范排版的简历。', icon: 'description', component: ResumeGeneratorTool },
            { id: 'prompt-generator', name: '提示词生成器', description: '按使用场景生成结构化的 AI 提示词。', icon: 'psychology', component: PromptGeneratorTool },
            { id: 'mbti-test', name: 'MBTI人格测试', description: '通过简短问卷了解你的 MBTI 人格类型。', icon: 'mood', component: MBTITestTool },
        ],
    },
];

// 扁平化工具列表，用于查找组件
const TOOLS: Tool[] = TOOL_CATEGORIES.flatMap(category => category.tools);

// 从 localStorage 读取置顶工具
const loadPinnedTools = (): ToolType[] => {
    try {
        const saved = localStorage.getItem(PINNED_TOOLS_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            // 验证保存的工具ID是否有效
            return parsed.filter((id: string) => TOOLS.some(tool => tool.id === id));
        }
    } catch (e) {
        console.error('Failed to load pinned tools:', e);
    }
    return [];
};

// 保存置顶工具到 localStorage
const savePinnedTools = (pinnedTools: ToolType[]) => {
    try {
        localStorage.setItem(PINNED_TOOLS_KEY, JSON.stringify(pinnedTools));
    } catch (e) {
        console.error('Failed to save pinned tools:', e);
    }
};

// 从 localStorage 读取工具 ID 列表
const loadToolIds = (key: string): ToolType[] => {
    try {
        const saved = localStorage.getItem(key);
        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) {
                return parsed.filter((id: string) => TOOLS.some(tool => tool.id === id));
            }
        }
    } catch (e) {
        console.error(`Failed to load ${key}:`, e);
    }
    return [];
};

// 保存工具 ID 列表到 localStorage
const saveToolIds = (key: string, toolIds: ToolType[]) => {
    try {
        localStorage.setItem(key, JSON.stringify(toolIds));
    } catch (e) {
        console.error(`Failed to save ${key}:`, e);
    }
};

// 从 URL hash 读取活动工具，未指定时停留在首页
const loadActiveTool = (): ToolType | null => {
    const hash = window.location.hash.slice(1);
    if (hash && TOOLS.some(tool => tool.id === hash)) {
        return hash as ToolType;
    }
    return null;
};

// 保存活动工具，null 表示返回首页
const saveActiveTool = (toolId: ToolType | null) => {
    if (toolId) {
        window.history.replaceState(null, '', `#${toolId}`);
    } else {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
};

// 圆角五角星图标，空心与实心共用同一轮廓
const StarIcon: React.FC<{ filled?: boolean; className?: string }> = ({ filled = false, className = '' }) => (
    <svg
        viewBox="0 0 24 24"
        className={className}
        aria-hidden="true"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
    >
        <path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
    </svg>
);

// 收藏卡片
const FavoriteCard: React.FC<{
    tool: Tool;
    categoryName: string;
    onOpen: (toolId: ToolType) => void;
    onRemove: (toolId: ToolType) => void;
}> = ({ tool, categoryName, onOpen, onRemove }) => (
    <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(tool.id)}
        onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpen(tool.id);
            }
        }}
        className="group flex h-full cursor-pointer flex-col rounded-xl border border-border-light bg-surface-light p-4 text-left transition-shadow duration-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 dark:border-border-dark dark:bg-surface-dark"
    >
        <div className="flex items-start justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 text-black dark:bg-gray-700 dark:text-white">
                <span className="material-symbols-outlined text-base">{tool.icon}</span>
            </span>
            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    onRemove(tool.id);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-full text-amber-500 transition-colors hover:bg-amber-500/10"
                title="取消收藏"
                aria-label={`取消收藏 ${tool.name}`}
            >
                <StarIcon filled className="h-[18px] w-[18px]" />
            </button>
        </div>
        <h4 className="mt-3 text-sm font-semibold text-gray-900 dark:text-gray-100">{tool.name}</h4>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{categoryName}</p>
        <div className="mt-auto flex items-center justify-end pt-3 text-xs">
            <span className="flex items-center gap-1 font-medium text-gray-400 transition-colors group-hover:text-primary dark:text-gray-500">
                打开工具
                <span className="material-symbols-outlined text-base transition-transform duration-300 ease-out group-hover:rotate-45">arrow_outward</span>
            </span>
        </div>
    </div>
);

interface ToolHomeProps {
    onSelect: (toolId: ToolType) => void;
    favorites: ToolType[];
    recent: ToolType[];
    onToggleFavorite: (toolId: ToolType) => void;
    onClearRecent: () => void;
}

// 首页：收藏夹、最近使用、按现有分类分组的工具列表
const ToolHome: React.FC<ToolHomeProps> = ({ onSelect, favorites, recent, onToggleFavorite, onClearRecent }) => {
    const favoriteTools = favorites
        .map(id => TOOLS.find(tool => tool.id === id))
        .filter((tool): tool is Tool => tool !== undefined);
    const recentTools = recent
        .map(id => TOOLS.find(tool => tool.id === id))
        .filter((tool): tool is Tool => tool !== undefined);
    const getCategoryName = (toolId: ToolType) =>
        TOOL_CATEGORIES.find(category => category.tools.some(tool => tool.id === toolId))?.name ?? '';

    return (
        <div className="mx-auto w-full max-w-7xl">
            {/* 我的收藏夹 */}
            <section className="mb-10">
                <div className="mb-4 flex items-end justify-between">
                    <div>
                        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">我的收藏夹</h2>
                    </div>
                    {favoriteTools.length > 0 && (
                        <span className="text-sm text-gray-400 dark:text-gray-500">共 {favoriteTools.length} 个</span>
                    )}
                </div>
                {favoriteTools.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {favoriteTools.map(tool => (
                            <FavoriteCard
                                key={tool.id}
                                tool={tool}
                                categoryName={getCategoryName(tool.id)}
                                onOpen={onSelect}
                                onRemove={onToggleFavorite}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="rounded-xl border border-dashed border-border-light bg-surface-light/60 px-4 py-8 text-center text-sm text-gray-500 dark:border-border-dark dark:bg-surface-dark/40 dark:text-gray-400">
                        还没有收藏的工具，在工具页点击「收藏」即可添加到收藏夹。
                    </div>
                )}
            </section>

            {/* 最近使用 */}
            <section className="mb-10">
                <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">最近使用</h3>
                    {recentTools.length > 0 && (
                        <button
                            type="button"
                            onClick={onClearRecent}
                            className="text-sm text-gray-400 transition-colors hover:text-primary dark:text-gray-500 dark:hover:text-primary"
                        >
                            清空记录
                        </button>
                    )}
                </div>
                <div className="rounded-xl border border-border-light bg-surface-light p-3 dark:border-border-dark dark:bg-surface-dark">
                    {recentTools.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                            {recentTools.map(tool => (
                                <button
                                    key={tool.id}
                                    type="button"
                                    onClick={() => onSelect(tool.id)}
                                    className="flex items-center gap-1.5 rounded-lg border border-border-light bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-primary/40 hover:text-primary dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:text-primary"
                                >
                                    <span className="material-symbols-outlined text-base">{tool.icon}</span>
                                    {tool.name}
                                </button>
                            ))}
                        </div>
                    ) : (
                        <p className="px-1 py-2 text-xs text-gray-400 dark:text-gray-500">
                            暂无最近使用记录，打开任意工具后会显示在这里。
                        </p>
                    )}
                </div>
            </section>

            {/* 全部工具 */}
            <div className="mb-8">
                <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">全部工具</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    共 {TOOLS.length} 个在线工具，全部在浏览器本地运行
                </p>
            </div>
            <div className="flex flex-col gap-8">
                {TOOL_CATEGORIES.map(category => (
                    <section key={category.id}>
                        <div className="mb-4 flex items-center gap-2">
                            <span className="material-symbols-outlined text-xl text-gray-500 dark:text-gray-400">
                                {category.icon}
                            </span>
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{category.name}</h3>
                            <span className="rounded-full bg-gray-200/60 px-2 py-0.5 text-xs text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                                {category.tools.length} 个
                            </span>
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
                            {category.tools.map(tool => (
                                <div
                                    key={tool.id}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => onSelect(tool.id)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            onSelect(tool.id);
                                        }
                                    }}
                                    className="group flex h-full cursor-pointer flex-col rounded-xl border border-border-light bg-surface-light p-5 text-left transition-shadow duration-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 dark:border-border-dark dark:bg-surface-dark"
                                >
                                    <div className="flex items-start">
                                        <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-gray-100 text-black dark:bg-gray-700 dark:text-white">
                                            <span className="material-symbols-outlined text-2xl">{tool.icon}</span>
                                        </span>
                                    </div>
                                    <h4 className="mt-4 text-base font-semibold text-gray-900 dark:text-gray-100">{tool.name}</h4>
                                    <p className="mb-5 mt-1.5 line-clamp-2 text-sm leading-6 text-gray-500 dark:text-gray-400">{tool.description}</p>
                                    <div className="mt-auto flex items-center justify-between pt-4">
                                        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                                            {category.name}
                                        </span>
                                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border-light text-gray-400 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 dark:border-gray-600 dark:text-gray-500">
                                            <span className="material-symbols-outlined text-base transition-transform duration-300 ease-out group-hover:rotate-45">arrow_outward</span>
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </div>
    );
};

const App: React.FC = () => {
    const [activeTool, setActiveToolState] = useState<ToolType | null>(loadActiveTool);

    // 包装 setActiveTool 以同步 URL hash，传 null 返回首页
    const setActiveTool = useCallback((toolId: ToolType | null) => {
        setActiveToolState(toolId);
        saveActiveTool(toolId);
    }, []);
    const [showAboutDialog, setShowAboutDialog] = useState(false);
    const [expandedCategories, setExpandedCategories] = useState<CategoryType[]>(['text', 'image', 'data', 'media', 'ai']);
    const [pinnedTools, setPinnedTools] = useState<ToolType[]>(loadPinnedTools);
    const [pinnedExpanded, setPinnedExpanded] = useState(true);
    const [favoriteTools, setFavoriteTools] = useState<ToolType[]>(() => loadToolIds(FAVORITE_TOOLS_KEY));
    const [recentTools, setRecentTools] = useState<ToolType[]>(() => loadToolIds(RECENT_TOOLS_KEY));
    const [contextMenu, setContextMenu] = useState<ContextMenuState>({
        visible: false,
        x: 0,
        y: 0,
        toolId: null,
        isPinned: false,
    });

    // 拖拽状态
    const [draggedTool, setDraggedTool] = useState<ToolType | null>(null);
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
    const dragNodeRef = useRef<HTMLDivElement | null>(null);

    // 保存置顶工具到 localStorage
    useEffect(() => {
        savePinnedTools(pinnedTools);
    }, [pinnedTools]);

    // 保存收藏与最近使用记录
    useEffect(() => {
        saveToolIds(FAVORITE_TOOLS_KEY, favoriteTools);
    }, [favoriteTools]);

    useEffect(() => {
        saveToolIds(RECENT_TOOLS_KEY, recentTools);
    }, [recentTools]);

    // 打开工具时记录最近使用
    useEffect(() => {
        if (!activeTool) return;
        setRecentTools(prev => {
            if (prev[0] === activeTool) return prev;
            return [activeTool, ...prev.filter(id => id !== activeTool)].slice(0, MAX_RECENT_TOOLS);
        });
    }, [activeTool]);

    // 点击其他地方关闭右键菜单
    useEffect(() => {
        const handleClick = () => setContextMenu(prev => ({ ...prev, visible: false }));
        if (contextMenu.visible) {
            document.addEventListener('click', handleClick);
            return () => document.removeEventListener('click', handleClick);
        }
    }, [contextMenu.visible]);

    const toggleCategory = (categoryId: CategoryType) => {
        setExpandedCategories(prev =>
            prev.includes(categoryId)
                ? prev.filter(id => id !== categoryId)
                : [...prev, categoryId]
        );
    };

    // 右键菜单处理
    const handleContextMenu = useCallback((e: React.MouseEvent, toolId: ToolType, isPinned: boolean) => {
        e.preventDefault();
        setContextMenu({
            visible: true,
            x: e.clientX,
            y: e.clientY,
            toolId,
            isPinned,
        });
    }, []);

    // 置顶工具
    const pinTool = useCallback((toolId: ToolType) => {
        setPinnedTools(prev => {
            if (prev.includes(toolId)) return prev;
            return [...prev, toolId];
        });
        setContextMenu(prev => ({ ...prev, visible: false }));
    }, []);

    // 取消置顶
    const unpinTool = useCallback((toolId: ToolType) => {
        setPinnedTools(prev => prev.filter(id => id !== toolId));
        setContextMenu(prev => ({ ...prev, visible: false }));
    }, []);

    // 收藏 / 取消收藏
    const toggleFavorite = useCallback((toolId: ToolType) => {
        setFavoriteTools(prev =>
            prev.includes(toolId)
                ? prev.filter(id => id !== toolId)
                : [toolId, ...prev]
        );
    }, []);

    // 清空最近使用
    const clearRecentTools = useCallback(() => setRecentTools([]), []);

    // 拖拽开始
    const handleDragStart = useCallback((e: React.DragEvent, toolId: ToolType) => {
        setDraggedTool(toolId);
        e.dataTransfer.effectAllowed = 'move';
        // 设置拖拽图像
        if (e.currentTarget instanceof HTMLElement) {
            dragNodeRef.current = e.currentTarget as HTMLDivElement;
        }
    }, []);

    // 拖拽经过
    const handleDragOver = useCallback((e: React.DragEvent, index: number) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        setDragOverIndex(index);
    }, []);

    // 拖拽离开
    const handleDragLeave = useCallback(() => {
        setDragOverIndex(null);
    }, []);

    // 放置
    const handleDrop = useCallback((e: React.DragEvent, dropIndex: number) => {
        e.preventDefault();
        if (draggedTool === null) return;

        setPinnedTools(prev => {
            const dragIndex = prev.indexOf(draggedTool);
            if (dragIndex === -1) return prev;

            const newList = [...prev];
            newList.splice(dragIndex, 1);
            newList.splice(dropIndex, 0, draggedTool);
            return newList;
        });

        setDraggedTool(null);
        setDragOverIndex(null);
    }, [draggedTool]);

    // 拖拽结束
    const handleDragEnd = useCallback(() => {
        setDraggedTool(null);
        setDragOverIndex(null);
    }, []);

    const ActiveComponent = TOOLS.find(tool => tool.id === activeTool)?.component || TranslateTool;
    const isActiveToolFavorite = activeTool !== null && favoriteTools.includes(activeTool);

    // 获取置顶工具的完整信息
    const getPinnedToolsInfo = () => {
        return pinnedTools
            .map(id => TOOLS.find(tool => tool.id === id))
            .filter((tool): tool is Tool => tool !== undefined);
    };

    // 加载中组件
    const LoadingFallback = () => (
        <div className="flex w-full h-96 items-center justify-center">
            <div className="flex flex-col items-center gap-3">
                <div className="spinner" style={{ width: '32px', height: '32px', borderWidth: '3px' }}></div>
                <p className="text-sm text-gray-500 dark:text-gray-400">加载中...</p>
            </div>
        </div>
    );

    return (
        <div className="relative flex min-h-screen w-full bg-gray-50 dark:bg-gray-900">
            <aside className="sticky top-0 h-screen w-64 shrink-0 bg-gray-100 dark:bg-gray-800 border-r border-border-light dark:border-border-dark hidden md:flex flex-col">
                {/* 顶部：Logo 和标题 - 固定 */}
                <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                    <button
                        type="button"
                        onClick={() => setActiveTool(null)}
                        className="shrink-0 cursor-pointer rounded-lg transition-opacity hover:opacity-80"
                        title="返回首页"
                        aria-label="返回首页"
                    >
                        <img
                            src={getAssetUrl('logo.svg')}
                            alt="多元工具箱 Logo"
                            className="w-8 h-8"
                            loading="eager"
                        />
                    </button>
                    <div className="flex flex-col">
                        <button
                            type="button"
                            onClick={() => setActiveTool(null)}
                            className="cursor-pointer text-left transition-opacity hover:opacity-80"
                            title="返回首页"
                            aria-label="返回首页"
                        >
                            <h1 className="text-gray-900 dark:text-gray-100 text-base font-medium leading-normal">多元工具箱</h1>
                        </button>
                    </div>
                </div>

                {/* 中间：工具列表 - 可滚动 */}
                <nav className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4">
                    <div className="flex flex-col gap-1">
                        {/* 置顶工具分类 */}
                        {pinnedTools.length > 0 && (
                            <div className="flex flex-col mb-2">
                                {/* 置顶分类标题 */}
                                <button
                                    onClick={() => setPinnedExpanded(!pinnedExpanded)}
                                    className="flex items-center justify-between px-3 py-2 rounded-lg text-left transition-all duration-200 hover:bg-gray-200/50 dark:hover:bg-gray-700/50"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="material-symbols-outlined text-xl text-amber-500">
                                            push_pin
                                        </span>
                                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                            置顶工具
                                        </span>
                                        <span className="text-xs text-gray-400 dark:text-gray-500">
                                            ({pinnedTools.length})
                                        </span>
                                    </div>
                                    <span
                                        className={`material-symbols-outlined text-lg text-gray-400 dark:text-gray-500 transition-transform duration-200 ${
                                            pinnedExpanded ? 'rotate-180' : ''
                                        }`}
                                    >
                                        expand_more
                                    </span>
                                </button>

                                {/* 置顶工具列表 */}
                                <div
                                    className={`overflow-hidden transition-all duration-200 ${
                                        pinnedExpanded ? 'max-h-[60rem] opacity-100' : 'max-h-0 opacity-0'
                                    }`}
                                >
                                    <div className="flex flex-col gap-1 pl-4 pt-1 pb-2">
                                        {getPinnedToolsInfo().map((tool, index) => (
                                            <div
                                                key={tool.id}
                                                draggable
                                                onDragStart={(e) => handleDragStart(e, tool.id)}
                                                onDragOver={(e) => handleDragOver(e, index)}
                                                onDragLeave={handleDragLeave}
                                                onDrop={(e) => handleDrop(e, index)}
                                                onDragEnd={handleDragEnd}
                                                onContextMenu={(e) => handleContextMenu(e, tool.id, true)}
                                                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-all duration-200 cursor-grab active:cursor-grabbing select-none ${
                                                    dragOverIndex === index ? 'border-t-2 border-primary' : ''
                                                } ${
                                                    draggedTool === tool.id ? 'opacity-50' : ''
                                                } ${
                                                    activeTool === tool.id
                                                        ? 'bg-gray-200/50 text-gray-900 dark:bg-gray-700/50 dark:text-gray-100 shadow-sm'
                                                        : 'text-gray-500 dark:text-gray-400 hover:bg-gray-200/50 hover:text-gray-900 dark:hover:bg-gray-700/50 dark:hover:text-gray-100'
                                                }`}
                                                onClick={() => setActiveTool(tool.id)}
                                            >
                                                <span className="material-symbols-outlined text-xs text-gray-400 dark:text-gray-500 cursor-grab">
                                                    drag_indicator
                                                </span>
                                                <span
                                                    className="material-symbols-outlined text-xl"
                                                    style={activeTool === tool.id ? { fontVariationSettings: "'FILL' 1" } : {}}
                                                >
                                                    {tool.icon}
                                                </span>
                                                <p className="text-sm font-medium leading-normal flex-1">{tool.name}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* 分隔线 */}
                                <div className="mx-3 my-2 border-t border-gray-200 dark:border-gray-700"></div>
                            </div>
                        )}

                        {/* 其他分类 */}
                        {TOOL_CATEGORIES.map(category => {
                            const isExpanded = expandedCategories.includes(category.id);
                            const hasActiveTool = category.tools.some(tool => tool.id === activeTool);

                            return (
                                <div key={category.id} className="flex flex-col">
                                    {/* 分类标题 */}
                                    <button
                                        onClick={() => toggleCategory(category.id)}
                                        className={`flex items-center justify-between px-3 py-2 rounded-lg text-left transition-all duration-200 ${
                                            hasActiveTool && !isExpanded
                                                ? 'bg-gray-200/30 dark:bg-gray-700/30'
                                                : 'hover:bg-gray-200/50 dark:hover:bg-gray-700/50'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="material-symbols-outlined text-xl text-gray-500 dark:text-gray-400">
                                                {category.icon}
                                            </span>
                                            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                                {category.name}
                                            </span>
                                        </div>
                                        <span
                                            className={`material-symbols-outlined text-lg text-gray-400 dark:text-gray-500 transition-transform duration-200 ${
                                                isExpanded ? 'rotate-180' : ''
                                            }`}
                                        >
                                            expand_more
                                        </span>
                                    </button>

                                    {/* 子工具列表 */}
                                    <div
                                        className={`overflow-hidden transition-all duration-200 ${
                                            isExpanded ? 'max-h-[60rem] opacity-100' : 'max-h-0 opacity-0'
                                        }`}
                                    >
                                        <div className="flex flex-col gap-1 pl-4 pt-1 pb-2">
                                            {category.tools.map(tool => (
                                                <button
                                                    key={tool.id}
                                                    onClick={() => setActiveTool(tool.id)}
                                                    onContextMenu={(e) => handleContextMenu(e, tool.id, pinnedTools.includes(tool.id))}
                                                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-all duration-200 ${
                                                        activeTool === tool.id
                                                            ? 'bg-gray-200/50 text-gray-900 dark:bg-gray-700/50 dark:text-gray-100 shadow-sm'
                                                            : 'text-gray-500 dark:text-gray-400 hover:bg-gray-200/50 hover:text-gray-900 dark:hover:bg-gray-700/50 dark:hover:text-gray-100'
                                                    }`}
                                                >
                                                    <span
                                                        className="material-symbols-outlined text-xl"
                                                        style={activeTool === tool.id ? { fontVariationSettings: "'FILL' 1" } : {}}
                                                    >
                                                        {tool.icon}
                                                    </span>
                                                    <p className="text-sm font-medium leading-normal">{tool.name}</p>
                                                    {pinnedTools.includes(tool.id) && (
                                                        <span className="material-symbols-outlined text-xs text-amber-500 ml-auto">
                                                            push_pin
                                                        </span>
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </nav>

                {/* 底部：GitHub 和关于 - 固定 */}
                <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-4">
                        <a
                            href="https://github.com/dyqn/dytools"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors flex items-center"
                            title="GitHub"
                        >
                            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
                            </svg>
                        </a>
                        <button
                            onClick={() => setShowAboutDialog(true)}
                            className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors flex items-center"
                            title="关于"
                        >
                            <span className="material-symbols-outlined w-6 h-6 flex items-center justify-center" style={{ fontSize: '24px' }}>info</span>
                        </button>
                    </div>
                    <ThemeToggle />
                </div>
            </aside>

            <BottomNavBar activeTool={activeTool} setActiveTool={setActiveTool} />

            <main className="flex-1 p-6 sm:p-8 md:p-10 pb-20">
                {activeTool === null ? (
                    <ToolHome
                        onSelect={setActiveTool}
                        favorites={favoriteTools}
                        recent={recentTools}
                        onToggleFavorite={toggleFavorite}
                        onClearRecent={clearRecentTools}
                    />
                ) : (
                    <>
                        <div className="mb-4 flex items-center justify-between">
                            <button
                                onClick={() => setActiveTool(null)}
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition-colors hover:text-primary dark:text-gray-400 dark:hover:text-primary"
                            >
                                <span className="material-symbols-outlined text-lg">arrow_back</span>
                                全部工具
                            </button>
                            <button
                                type="button"
                                onClick={() => activeTool && toggleFavorite(activeTool)}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                                    isActiveToolFavorite
                                        ? 'border-amber-300/60 bg-amber-50 text-amber-600 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-400 dark:hover:bg-amber-500/20'
                                        : 'border-border-light text-gray-500 hover:border-primary/40 hover:text-primary dark:border-border-dark dark:text-gray-400 dark:hover:text-primary'
                                }`}
                                title={isActiveToolFavorite ? '取消收藏' : '收藏到首页'}
                                aria-pressed={isActiveToolFavorite}
                            >
                                <StarIcon filled={isActiveToolFavorite} className="h-[18px] w-[18px]" />
                                {isActiveToolFavorite ? '已收藏' : '收藏'}
                            </button>
                        </div>
                        <Suspense fallback={<LoadingFallback />}>
                            <ActiveComponent />
                        </Suspense>
                    </>
                )}
            </main>

            {/* 关于弹窗 */}
            {showAboutDialog && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowAboutDialog(false)}>
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">关于 多元工具箱</h2>
                            <button
                                onClick={() => setShowAboutDialog(false)}
                                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                            >
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>
                        <div className="space-y-4 text-gray-700 dark:text-gray-300">
                            <div className="max-w-xs">
                                <p className="mb-2"><strong>微信公众号：</strong>乔同学</p>
                                <img
                                    src={getAssetUrl('assets/qtx.jpg')}
                                    alt="微信公众号"
                                    className="w-full h-auto object-contain rounded-lg border border-gray-200 dark:border-gray-700"
                                    loading="lazy"
                                />
                            </div>

                            {/* 分隔线 */}
                            <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
                                <h3 className="text-base font-bold text-gray-900 dark:text-white mb-3">隐私政策</h3>
                                <div className="text-sm space-y-2 text-gray-600 dark:text-gray-400">
                                    <p>多元工具箱 尊重并保护您的隐私：</p>
                                    <ul className="list-disc list-inside space-y-1 ml-2">
                                        <li>所有工具均在浏览器本地运行，您的数据不会上传到任何服务器</li>
                                        <li>图片、文档等文件仅在您的设备上处理，处理完成后即被释放</li>
                                        <li>我们不收集、存储或分享您的任何个人数据或文件内容</li>
                                        <li>AI 模型文件会缓存到浏览器本地，以加快后续使用速度</li>
                                    </ul>
                                </div>
                            </div>

                            {/* 版权信息 */}
                            <div className="border-t border-gray-200 dark:border-gray-700 pt-4 text-center text-sm text-gray-500 dark:text-gray-400">
                                <p>© {new Date().getFullYear()} 多元工具箱. All rights reserved.</p>
                                <p className="mt-1">本项目开源于 <a href="https://github.com/dyqn/dytools" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">GitHub</a></p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* 右键菜单 */}
            {contextMenu.visible && contextMenu.toolId && (
                <div
                    className="fixed z-50 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 py-1 min-w-[140px]"
                    style={{
                        left: contextMenu.x,
                        top: contextMenu.y,
                    }}
                    onClick={(e) => e.stopPropagation()}
                >
                    {contextMenu.isPinned ? (
                        <button
                            onClick={() => unpinTool(contextMenu.toolId!)}
                            className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                        >
                            <span className="material-symbols-outlined text-lg">push_pin</span>
                            <span>取消置顶</span>
                        </button>
                    ) : (
                        <button
                            onClick={() => pinTool(contextMenu.toolId!)}
                            className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                        >
                            <span className="material-symbols-outlined text-lg text-amber-500">push_pin</span>
                            <span>置顶</span>
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default App;
