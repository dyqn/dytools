import type { Lang } from '../i18n/ui';

export type CategoryId = 'text' | 'image' | 'data' | 'media' | 'ai';

export interface ToolMeta {
  id: string;
  icon: string;
  category: CategoryId;
  name: Record<Lang, string>;
  shortName: Record<Lang, string>;
  description: Record<Lang, string>;
}

export interface CategoryMeta {
  id: CategoryId;
  icon: string;
  name: Record<Lang, string>;
  tools: ToolMeta[];
}

const tool = (
  id: string,
  icon: string,
  category: CategoryId,
  zhName: string,
  enName: string,
  zhShort: string,
  enShort: string,
  zhDesc: string,
  enDesc: string,
): ToolMeta => ({
  id,
  icon,
  category,
  name: { zh: zhName, en: enName },
  shortName: { zh: zhShort, en: enShort },
  description: { zh: zhDesc, en: enDesc },
});

export const TOOL_CATEGORIES: CategoryMeta[] = [
  {
    id: 'text',
    icon: 'text_fields',
    name: { zh: '文本工具', en: 'Text Tools' },
    tools: [
      tool('translate', 'translate', 'text', '在线翻译', 'Online Translation', '翻译', 'Translate',
        '多语言文本互译，支持自动检测源语言。', 'Translate text between languages with automatic source detection.'),
      tool('code-highlight', 'code', 'text', '代码高亮', 'Code Highlighter', '代码', 'Code',
        '粘贴代码，生成带语法高亮的精美 HTML。', 'Paste code and generate beautifully syntax-highlighted HTML.'),
      tool('text-editor', 'article', 'text', '纯文本编辑器', 'Plain Text Editor', '文本', 'Text',
        '专注纯文本写作，自动保存并实时统计字数。', 'A focused plain-text writing space with autosave and live word count.'),
      tool('rich-text-editor', 'format_color_text', 'text', '富文本编辑器', 'Rich Text Editor', '富文本', 'Rich',
        '所见即所得编辑文字，支持样式、列表、图片与链接。', 'WYSIWYG editing with styles, lists, images, and links.'),
      tool('text-formatter', 'description', 'text', '文本格式化', 'Text Formatter', '格式化', 'Format',
        '清理多余空格、空行并统一排版格式。', 'Clean up extra spaces and blank lines and normalize formatting.'),
      tool('json-formatter', 'data_object', 'text', 'JSON 格式化', 'JSON Formatter', 'JSON', 'JSON',
        '格式化、压缩与校验 JSON 数据。', 'Format, minify, and validate JSON data.'),
      tool('xml-formatter', 'code', 'text', 'XML 格式化', 'XML Formatter', 'XML', 'XML',
        '格式化与压缩 XML 内容，支持折叠查看。', 'Format and minify XML with a collapsible tree view.'),
      tool('text-diff', 'compare', 'text', '文本差异对比', 'Text Diff', '对比', 'Diff',
        '逐行对比两段文本，快速定位差异。', 'Compare two texts line by line and spot differences quickly.'),
      tool('base64', 'data_array', 'text', 'Base64 编解码', 'Base64 Encoder / Decoder', 'Base64', 'Base64',
        '文本与 Base64 互转，支持中文与 URL 安全模式。', 'Encode and decode Base64 with full Unicode and URL-safe support.'),
      tool('url-encoder', 'link', 'text', 'URL 编解码', 'URL Encoder / Decoder', 'URL编码', 'URL',
        '对网址或参数进行百分号编码与解码。', 'Percent-encode and decode URLs and query parameters.'),
      tool('markdown-preview', 'preview', 'text', 'Markdown 预览', 'Markdown Preview', 'MD预览', 'Markdown',
        '书写 Markdown 并实时渲染，可导出 HTML。', 'Write Markdown with live preview and export to HTML.'),
      tool('regex-tester', 'regular_expression', 'text', '正则测试器', 'Regex Tester', '正则', 'Regex',
        '实时测试正则表达式，高亮结果并查看捕获组。', 'Test regex live with highlighted matches and capture groups.'),
      tool('text-line-tool', 'format_list_numbered', 'text', '文本行处理', 'Text Line Tools', '行处理', 'Lines',
        '逐行去重、排序、清理空行与添加序号。', 'Deduplicate, sort, clean blank lines, and number lines.'),
      tool('word-counter', 'abc', 'text', '字数统计器', 'Word Counter', '字数统计', 'Words',
        '实时统计中英文字符、词数、行数与阅读时长。', 'Count characters, words, lines, and reading time in real time.'),
      tool('case-converter', 'match_case', 'text', '命名格式转换器', 'Case Converter', '命名转换', 'Case',
        '驼峰、下划线、连字符等命名格式实时互转。', 'Convert between camelCase, snake_case, kebab-case, and more.'),
      tool('text-masker', 'shield', 'text', '文本脱敏器', 'Text Masker', '脱敏', 'Masker',
        '一键打码手机号、身份证、银行卡、邮箱与 IP，本地处理。', 'Mask phone numbers, ID cards, bank cards, emails, and IPs locally.'),
      tool('encoding-converter', 'text_snippet', 'text', '编码检测与转码', 'Encoding Converter', '编码转码', 'Encoding',
        '自动识别 GBK / GB18030 / Big5 并转为 UTF-8，修复中文乱码。', 'Detect GBK, GB18030, Big5, and UTF-16 and convert to UTF-8 locally.'),
      tool('text-polisher', 'auto_awesome', 'text', '文本润色与排版规范化', 'Text Polisher', '文本润色', 'Polisher',
        '按规则统一中英文空格、标点、空白与常见错别字，本地处理。', 'Normalize CJK/Latin spacing, punctuation, whitespace, and common typos locally.'),
      tool('list-cleaner', 'filter_list', 'text', '列表清洗与格式校验', 'List Cleaner', '列表清洗', 'Cleaner',
        '批量去重、去空并校验手机号、邮箱、网址与身份证号，按指定分隔符导出。', 'Deduplicate, trim, and validate phone numbers, emails, URLs, and ID cards.'),
    ],
  },
  {
    id: 'image',
    icon: 'image',
    name: { zh: '图片工具', en: 'Image Tools' },
    tools: [
      tool('image-converter', 'image', 'image', '图片格式转换', 'Image Converter', '图片转换', 'Convert',
        '在 PNG、JPG、WebP 等格式之间转换图片。', 'Convert images between PNG, JPG, WebP, and more.'),
      tool('ai-image-detection', 'policy', 'image', 'AI图片检测', 'AI Image Detector', 'AI检测', 'AI Detect',
        '分析图片特征，检测是否由 AI 生成。', 'Analyze image features to detect whether it was AI-generated.'),
      tool('image-editor', 'edit', 'image', '图片快速编辑', 'Quick Image Editor', '编辑', 'Edit',
        '裁剪、旋转并调整图片尺寸与色彩。', 'Crop, rotate, resize, and adjust image colors.'),
      tool('image-comparison', 'layers', 'image', '多图自由拼接', 'Image Stitcher', '拼接', 'Stitch',
        '将多张图片自由拼接为一张长图。', 'Combine multiple images into one long image freely.'),
      tool('image-round-corner', 'rounded_corner', 'image', '图片圆角处理', 'Rounded Corners', '圆角', 'Corners',
        '批量设置图片圆角半径，导出圆角图。', 'Batch apply corner radius and export rounded images.'),
      tool('image-ocr', 'document_scanner', 'image', '图片OCR识别', 'Image OCR', 'OCR', 'OCR',
        '识别图片中的文字并复制或导出结果。', 'Extract text from images and copy or export the result.'),
      tool('photo-collage', 'grid_view', 'image', '模板快速拼接', 'Photo Collage', '模板拼接', 'Collage',
        '使用内置模板快速拼接多张图片。', 'Quickly combine multiple photos using built-in templates.'),
      tool('image-watermark-remover', 'healing', 'image', '图片水印去除', 'Watermark Remover', '去水印', 'Watermark',
        '涂抹去除图片中的水印与多余杂物。', 'Paint over watermarks and unwanted objects to remove them.'),
      tool('pcb-art', 'developer_board', 'image', 'PCB艺术画', 'PCB Artwork', 'PCB艺术画', 'PCB Art',
        '将图片转换为 PCB 风格的艺术画。', 'Turn images into PCB-style artwork.'),
      tool('color-converter', 'palette', 'image', '颜色格式转换', 'Color Converter', '颜色转换', 'Color',
        'HEX、RGB、HSL 互转，查看配色梯度与对比度。', 'Convert between HEX, RGB, and HSL with shades and contrast hints.'),
      tool('qr-code-generator', 'qr_code', 'image', '二维码生成器', 'QR Code Generator', '二维码', 'QR Code',
        '输入文本或链接生成二维码，自定义颜色与尺寸。', 'Turn text or links into QR codes with custom colors and sizes.'),
      tool('image-compressor', 'compress', 'image', '图片压缩', 'Image Compressor', '压缩', 'Compress',
        '本地压缩图片，可调质量、尺寸与输出格式。', 'Compress images locally with adjustable quality, size, and format.'),
      tool('gradient-generator', 'gradient', 'image', 'CSS 渐变生成器', 'CSS Gradient Generator', '渐变', 'Gradient',
        '可视化调配线性与径向渐变，复制 CSS 代码。', 'Build linear and radial gradients visually and copy the CSS.'),
      tool('color-palette', 'colorize', 'image', '配色方案生成器', 'Color Palette Generator', '配色', 'Palette',
        '由主色生成互补、类似、三角色等协调配色。', 'Generate complementary, analogous, triadic, and other palettes from a base color.'),
      tool('image-color-picker', 'photo_filter', 'image', '图片取色器', 'Image Color Picker', '取色', 'Pick Color',
        '从图片中提取主色调色板，支持点击取色。', 'Extract dominant colors from an image and pick any pixel.'),
      tool('exif-cleaner', 'hide_image', 'image', 'EXIF 查看与清除', 'EXIF Cleaner', 'EXIF清除', 'EXIF',
        '查看照片的 GPS 定位与设备信息，一键擦除全部元数据。', 'Inspect GPS and camera metadata, then strip all EXIF data locally.'),
      tool('image-watermark', 'branding_watermark', 'image', '图片批量加水印', 'Batch Image Watermark', '加水印', 'Watermark',
        '批量添加文字或 Logo 水印，支持平铺、四角与居中，打包下载。', 'Batch add text or logo watermarks with tiling and corner placement.'),
      tool('qr-code-decoder', 'qr_code_scanner', 'image', '二维码解码', 'QR Code Decoder', '二维码解码', 'QR Decode',
        '上传图片或摄像头扫码，本地解析内容并提示可疑链接特征。', 'Decode QR codes from images or camera and flag suspicious links locally.'),
      tool('background-remover', 'content_cut', 'image', '本地抠图去背景', 'Background Remover', '抠图去背景', 'Cutout',
        '自动识别纯色背景并输出透明 PNG，点击取色、容差与羽化可调。', 'Remove solid backgrounds and export transparent PNGs locally.'),
      tool('heic-converter', 'image', 'image', 'HEIC 转 JPG / PNG', 'HEIC Converter', 'HEIC转换', 'HEIC',
        '批量把 iPhone 的 HEIC / HEIF 照片转为 JPG 或 PNG 并打包下载。', 'Batch convert HEIC / HEIF photos to JPG or PNG locally.'),
      tool('id-photo', 'badge', 'image', '证件照制作与指定 KB 压缩', 'ID Photo Maker', '证件照', 'ID Photo',
        '一寸二寸常用尺寸裁剪换底，精确压到报名系统要求的 KB 以内。', 'Crop ID photos to standard sizes, change background, and hit an exact KB target.'),
    ],
  },
  {
    id: 'data',
    icon: 'analytics',
    name: { zh: '数据工具', en: 'Data Tools' },
    tools: [
      tool('table-converter', 'table_chart', 'data', '表格格式转换', 'Table Converter', '表格', 'Table',
        '在 Excel、CSV、Markdown 等表格格式间转换。', 'Convert between Excel, CSV, Markdown, and other table formats.'),
      tool('timestamp-converter', 'schedule', 'data', '时间戳转换', 'Timestamp Converter', '时间戳', 'Timestamp',
        'Unix 时间戳与日期时间互转，自动识别秒与毫秒。', 'Convert Unix timestamps to dates and back, with auto-detection of seconds and milliseconds.'),
      tool('math-formula', 'functions', 'data', '数学公式编辑', 'Math Formula Editor', '公式', 'Formula',
        '可视化编辑数学公式并导出 LaTeX。', 'Visually edit math formulas and export LaTeX.'),
      tool('mind-map', 'account_tree', 'data', '思维导图', 'Mind Map', '导图', 'Mind Map',
        '快速创建、编辑与整理思维导图。', 'Create, edit, and organize mind maps quickly.'),
      tool('drawing', 'draw', 'data', '绘图画布', 'Drawing Canvas', '绘图', 'Draw',
        '在浏览器中自由绘制图形与标注。', 'Draw shapes and annotations freely in the browser.'),
      tool('unit-converter', 'swap_horiz', 'data', '单位换算器', 'Unit Converter', '单位换算', 'Units',
        '长度、重量、温度等单位即时互转。', 'Instantly convert length, weight, temperature, and more.'),
      tool('jwt-decoder', 'vpn_key', 'data', 'JWT 解析器', 'JWT Decoder', 'JWT', 'JWT',
        '解析 JWT Token，查看声明与过期状态。', 'Decode JWT tokens and inspect claims and expiry.'),
      tool('hash-generator', 'tag', 'data', '哈希生成器', 'Hash Generator', '哈希', 'Hash',
        '为文本或文件生成 SHA 系列摘要。', 'Generate SHA digests for text or files.'),
      tool('base-converter', 'calculate', 'data', '进制转换器', 'Base Converter', '进制', 'Base',
        '在 2 到 36 进制之间互转，支持大整数。', 'Convert between bases 2 to 36 with big integers.'),
      tool('aes-encrypt', 'lock', 'data', 'AES 文本加解密', 'AES Text Encryption', 'AES加密', 'AES',
        '用口令在本地加密与解密文本，基于 AES-GCM。', 'Encrypt and decrypt text locally with a password using AES-GCM.'),
      tool('cron-generator', 'event_repeat', 'data', 'Cron 表达式生成器', 'Cron Expression Generator', 'Cron', 'Cron',
        '可视化生成 Cron 表达式并预览执行时间。', 'Build Cron expressions visually and preview run times.'),
      tool('chinese-amount', 'payments', 'data', '金额中文大写', 'Chinese Amount Converter', '金额大写', 'Amount',
        '数字金额与人民币大写互转，自动处理零、角分与「整」。', 'Convert between numbers and Chinese RMB uppercase amounts.'),
      tool('date-calculator', 'calendar_month', 'data', '日期计算器', 'Date Calculator', '日期计算', 'Date',
        '计算日期间隔、工作日、倒计时与周岁年龄，支持排除节假日。', 'Calculate date intervals, workdays, countdowns, and age.'),
      tool('loan-calculator', 'account_balance', 'data', '房贷计算器', 'Loan Calculator', '房贷计算', 'Loan',
        '等额本息与等额本金对比，测算提前还款缩短年限或减少月供。', 'Compare repayment methods and evaluate early loan repayment.'),
      tool('csv-chart', 'bar_chart', 'data', 'CSV 一键出图表', 'CSV to Chart', 'CSV图表', 'Chart',
        '粘贴 CSV 生成柱状图、折线图或饼图，导出 SVG / PNG。', 'Turn CSV data into bar, line, or pie charts and export SVG or PNG.'),
      tool('subtitle-converter', 'subtitles', 'data', '字幕格式转换与时间轴偏移', 'Subtitle Converter', '字幕转换', 'Subtitles',
        'SRT 与 WebVTT 互转，支持毫秒级整体时间轴偏移与序号重排。', 'Convert between SRT and WebVTT and shift subtitle timing locally.'),
      tool('sqlite-viewer', 'database', 'data', 'SQLite 本地查看器', 'SQLite Viewer', 'SQLite', 'SQLite',
        '本地打开 SQLite 数据库，浏览表数据、执行只读 SELECT 并导出 CSV。', 'Open SQLite files locally, browse tables, run read-only queries, and export CSV.'),
      tool('aa-splitter', 'call_split', 'data', 'AA 分摊与最少转账', 'AA Splitter', 'AA分摊', 'Split Bill',
        '按人数或权重精确分摊费用，并算出最少转账笔数的结算方案。', 'Split bills by weight and compute the minimum number of transfers.'),
      tool('salary-calculator', 'payments', 'data', '个税与到手工资核算', 'Salary & Tax Calculator', '个税计算', 'Salary Tax',
        '累计预扣法逐月算个税与五险一金，对比年终奖两种计税方式。', 'Monthly income tax by cumulative withholding, plus year-end bonus tax comparison.'),
      tool('url-parser', 'link', 'data', 'URL 解析与查询参数编辑器', 'URL Parser & Editor', 'URL解析', 'URL Parser',
        '拆分链接组成部分，表格化编辑查询参数并自动编码重建。', 'Break down a URL and edit query parameters in a visual table.'),
      tool('batch-renamer', 'drive_file_rename_outline', 'data', '批量重命名与打包下载', 'Batch Renamer', '批量重命名', 'Renamer',
        '用模板变量与查找替换批量改名，实时对照预览并打包 ZIP。', 'Rename files with templates and rules, preview, then download as a ZIP.'),
      tool('mermaid-editor', 'account_tree', 'data', 'Mermaid 图表编辑器', 'Mermaid Diagram Editor', 'Mermaid', 'Mermaid',
        '写文本生成流程图、时序图、甘特图，导出 SVG 与高清 PNG。', 'Write text to render flowcharts, sequence diagrams, and Gantt charts; export SVG/PNG.'),
    ],
  },
  {
    id: 'media',
    icon: 'perm_media',
    name: { zh: '媒体工具', en: 'Media Tools' },
    tools: [
      tool('video-aspect-converter', 'aspect_ratio', 'media', '视频比例转换', 'Video Aspect Converter', '视频', 'Video',
        '裁剪或调整视频画面比例与尺寸。', 'Crop or adjust video aspect ratio and dimensions.'),
      tool('video-to-gif', 'gif', 'media', '视频转 GIF 与抽帧', 'Video to GIF & Frame Extractor', '视频转GIF', 'Video GIF',
        '截取片段生成 GIF 动图，或等间隔批量抽帧导出 PNG，本地处理。', 'Turn video clips into GIFs or extract frames as PNGs locally.'),
      tool('audio-cutter', 'audio_file', 'media', '音频剪切与合并', 'Audio Cutter & Merger', '音频剪切', 'Audio',
        '裁剪音频片段、顺序拼接、调节音量与淡入淡出，导出 WAV。', 'Trim, merge, and fade audio clips locally and export WAV.'),
      tool('pdf-to-ppt', 'slideshow', 'media', 'PDF转PPT', 'PDF to PPT', 'PPT', 'PPT',
        '将 PDF 页面转换为可编辑的 PPT 文件。', 'Convert PDF pages into editable PowerPoint slides.'),
      tool('pdf-to-image', 'photo_library', 'media', 'PDF转长图', 'PDF to Long Image', '长图', 'Long Image',
        '把 PDF 页面高清导出为长图。', 'Export PDF pages as high-quality long images.'),
      tool('pdf-merge-split', 'merge', 'media', 'PDF 合并与拆分', 'PDF Merge & Split', 'PDF合并', 'PDF Merge',
        '本地合并、拆分、删除与旋转 PDF 页面，不上传文件。', 'Merge, split, delete, and rotate PDF pages locally.'),
    ],
  },
  {
    id: 'ai',
    icon: 'smart_toy',
    name: { zh: '其它工具', en: 'Other Tools' },
    tools: [
      tool('password-generator', 'password', 'ai', '随机密码生成器', 'Password Generator', '密码', 'Password',
        '自定义长度与字符组合，在本地生成高强度密码。', 'Generate strong passwords locally with custom length and character sets.'),
      tool('vram-calculator', 'memory', 'ai', '显存计算器', 'VRAM Calculator', '显存', 'VRAM',
        '估算模型训练与推理所需的显存大小。', 'Estimate VRAM required for model training and inference.'),
      tool('image-to-prompt', 'image_search', 'ai', '图片转提示词', 'Image to Prompt', '提示词', 'Img2Prompt',
        '根据图片生成可用于 AI 绘图的提示词。', 'Generate AI art prompts from an image.'),
      tool('resume-generator', 'description', 'ai', '简历生成器', 'Resume Builder', '简历', 'Resume',
        '填写信息，快速生成规范排版的简历。', 'Fill in your details and generate a well-formatted resume.'),
      tool('prompt-generator', 'psychology', 'ai', '提示词生成器', 'Prompt Generator', '提示词生成', 'Prompt',
        '按使用场景生成结构化的 AI 提示词。', 'Generate structured AI prompts for different scenarios.'),
      tool('mbti-test', 'mood', 'ai', 'MBTI人格测试', 'MBTI Test', 'MBTI', 'MBTI',
        '通过简短问卷了解你的 MBTI 人格类型。', 'Discover your MBTI personality type with a short questionnaire.'),
      tool('uuid-generator', 'fingerprint', 'ai', 'UUID 生成器', 'UUID Generator', 'UUID', 'UUID',
        '批量生成 UUID v4，可选格式与大小写。', 'Generate UUID v4 in bulk with format and case options.'),
      tool('random-number', 'casino', 'ai', '随机数生成器', 'Random Number Generator', '随机数', 'Random',
        '按范围与数量生成安全随机数，可设整数或小数。', 'Generate secure random numbers in a custom range as integers or decimals.'),
      tool('random-picker', 'groups', 'ai', '随机抽签分组', 'Random Picker', '抽签', 'Picker',
        '名单随机抽取、洗牌与分组，本地运行。', 'Draw, shuffle, and group a list of names locally.'),
    ],
  },
];

export const TOOLS: ToolMeta[] = TOOL_CATEGORIES.flatMap((category) => category.tools);

export const TOOL_MAP = new Map<string, ToolMeta>(TOOLS.map((item) => [item.id, item]));

export const CATEGORY_MAP = new Map<CategoryId, CategoryMeta>(
  TOOL_CATEGORIES.map((category) => [category.id, category]),
);

export const BOTTOM_NAV_IDS = [
  'translate',
  'code-highlight',
  'text-formatter',
  'json-formatter',
  'math-formula',
  'image-converter',
  'ai-image-detection',
  'image-editor',
  'image-comparison',
  'image-round-corner',
  'photo-collage',
  'image-ocr',
  'pcb-art',
  'table-converter',
  'pdf-to-ppt',
  'pdf-to-image',
  'resume-generator',
  'prompt-generator',
];

export const getTool = (id: string): ToolMeta | undefined => TOOL_MAP.get(id);

export const getCategoryName = (id: string, lang: Lang): string => {
  const tool = TOOL_MAP.get(id);
  if (!tool) return '';
  return CATEGORY_MAP.get(tool.category)?.name[lang] ?? '';
};

/** 工具页路径：中文根路径，英文加 /en 前缀 */
export const toolHref = (id: string, lang: Lang): string =>
  lang === 'zh' ? `/tools/${id}/` : `/en/tools/${id}/`;
