import React, { lazy, Suspense } from 'react';
import { I18nProvider } from '../../i18n/react';
import { t, type Lang } from '../../i18n/ui';

// 工具注册表：批次 2 会随迁移逐步补齐
const REGISTRY: Record<string, React.LazyExoticComponent<React.FC>> = {
  'translate': lazy(() => import('../../../components/TranslateTool')),
  'code-highlight': lazy(() => import('../../../components/CodeHighlightTool')),
  'text-editor': lazy(() => import('../../../components/TextEditorTool')),
  'rich-text-editor': lazy(() => import('../../../components/RichTextEditorTool')),
  'text-diff': lazy(() => import('../../../components/TextDiffTool')),
  'text-formatter': lazy(() => import('../../../components/TextFormatterTool')),
  'json-formatter': lazy(() => import('../../../components/JsonFormatterTool')),
  'xml-formatter': lazy(() => import('../../../components/XmlFormatterTool')),
  'image-converter': lazy(() => import('../../../components/ImageConverterTool')),
  'ai-image-detection': lazy(() => import('../../../components/AIImageDetectionTool')),
  'image-editor': lazy(() => import('../../../components/ImageEditorTool')),
  'image-comparison': lazy(() => import('../../../components/ImageComparisonTool')),
  'image-round-corner': lazy(() => import('../../../components/ImageRoundCornerTool')),
  'image-ocr': lazy(() => import('../../../components/ImageOcrTool')),
  'photo-collage': lazy(() => import('../../../components/PhotoCollageTool')),
  'image-watermark-remover': lazy(() => import('../../../components/ImageWatermarkRemoverTool')),
  'pcb-art': lazy(() => import('../../../components/PcbArtTool')),
  'table-converter': lazy(() => import('../../../components/TableConverter')),
  'math-formula': lazy(() => import('../../../components/MathFormulaEditor')),
  'mind-map': lazy(() => import('../../../components/MindMapTool')),
  'drawing': lazy(() => import('../../../components/DrawingTool')),
  'video-aspect-converter': lazy(() => import('../../../components/VideoAspectConverter')),
  'pdf-to-ppt': lazy(() => import('../../../components/PdfToPptTool')),
  'pdf-to-image': lazy(() => import('../../../components/PdfToImageTool')),
  'vram-calculator': lazy(() => import('../../../components/VRAMCalculatorTool')),
  'image-to-prompt': lazy(() => import('../../../components/ImageToPromptTool')),
  'resume-generator': lazy(() => import('../../../components/ResumeGeneratorTool')),
  'prompt-generator': lazy(() => import('../../../components/PromptGeneratorTool')),
  'mbti-test': lazy(() => import('../../../components/MBTITestTool')),
  'base64': lazy(() => import('../../../components/Base64Tool')),
  'qr-code-generator': lazy(() => import('../../../components/QrCodeGeneratorTool')),
  'color-converter': lazy(() => import('../../../components/ColorConverterTool')),
  'password-generator': lazy(() => import('../../../components/PasswordGeneratorTool')),
  'url-encoder': lazy(() => import('../../../components/UrlEncoderTool')),
  'timestamp-converter': lazy(() => import('../../../components/TimestampConverterTool')),
  'markdown-preview': lazy(() => import('../../../components/MarkdownPreviewTool')),
  'image-compressor': lazy(() => import('../../../components/ImageCompressorTool')),
  'regex-tester': lazy(() => import('../../../components/RegexTesterTool')),
  'unit-converter': lazy(() => import('../../../components/UnitConverterTool')),
  'jwt-decoder': lazy(() => import('../../../components/JwtDecoderTool')),
  'uuid-generator': lazy(() => import('../../../components/UuidGeneratorTool')),
  'hash-generator': lazy(() => import('../../../components/HashGeneratorTool')),
  'base-converter': lazy(() => import('../../../components/BaseConverterTool')),
  'text-line-tool': lazy(() => import('../../../components/TextLineTool')),
  'gradient-generator': lazy(() => import('../../../components/GradientGeneratorTool')),
  'word-counter': lazy(() => import('../../../components/WordCounterTool')),
  'aes-encrypt': lazy(() => import('../../../components/AesEncryptTool')),
  'color-palette': lazy(() => import('../../../components/ColorPaletteTool')),
  'random-number': lazy(() => import('../../../components/RandomNumberTool')),
  'case-converter': lazy(() => import('../../../components/CaseConverterTool')),
  'image-color-picker': lazy(() => import('../../../components/ImageColorPickerTool')),
  'cron-generator': lazy(() => import('../../../components/CronGeneratorTool')),
  'random-picker': lazy(() => import('../../../components/RandomPickerTool')),
  'pdf-merge-split': lazy(() => import('../../../components/PdfMergeSplitTool')),
  'exif-cleaner': lazy(() => import('../../../components/ExifCleanerTool')),
  'text-masker': lazy(() => import('../../../components/TextMaskerTool')),
  'chinese-amount': lazy(() => import('../../../components/ChineseAmountTool')),
  'encoding-converter': lazy(() => import('../../../components/EncodingConverterTool')),
  'image-watermark': lazy(() => import('../../../components/ImageWatermarkTool')),
  'qr-code-decoder': lazy(() => import('../../../components/QrCodeDecoderTool')),
  'date-calculator': lazy(() => import('../../../components/DateCalculatorTool')),
  'loan-calculator': lazy(() => import('../../../components/LoanCalculatorTool')),
  'csv-chart': lazy(() => import('../../../components/CsvChartTool')),
  'video-to-gif': lazy(() => import('../../../components/VideoToGifTool')),
  'subtitle-converter': lazy(() => import('../../../components/SubtitleConverterTool')),
  'background-remover': lazy(() => import('../../../components/BackgroundRemoverTool')),
  'text-polisher': lazy(() => import('../../../components/TextPolisherTool')),
  'heic-converter': lazy(() => import('../../../components/HeicConverterTool')),
  'sqlite-viewer': lazy(() => import('../../../components/SqliteViewerTool')),
  'audio-cutter': lazy(() => import('../../../components/AudioCutterTool')),
  'list-cleaner': lazy(() => import('../../../components/ListCleanerTool')),
  'aa-splitter': lazy(() => import('../../../components/AaSplitterTool')),
  'id-photo': lazy(() => import('../../../components/IdPhotoTool')),
  'salary-calculator': lazy(() => import('../../../components/SalaryCalculatorTool')),
  'url-parser': lazy(() => import('../../../components/UrlParserTool')),
  'batch-renamer': lazy(() => import('../../../components/BatchRenamerTool')),
  'mermaid-editor': lazy(() => import('../../../components/MermaidEditorTool')),
};

interface Props {
  slug: string;
  lang: Lang;
}

const LoadingFallback: React.FC<{ lang: Lang }> = ({ lang }) => (
  <div className="flex h-96 w-full items-center justify-center">
    <div className="flex flex-col items-center gap-3">
      <div className="spinner" style={{ width: '32px', height: '32px', borderWidth: '3px' }}></div>
      <p className="text-sm text-gray-500 dark:text-gray-400">{t(lang, 'loading')}</p>
    </div>
  </div>
);

const ToolIsland: React.FC<Props> = ({ slug, lang }) => {
  const ToolComponent = REGISTRY[slug];
  if (!ToolComponent) {
    return (
      <div className="rounded-xl border border-dashed border-border-light bg-surface-light/60 p-6 text-sm text-gray-500 dark:border-border-dark dark:bg-surface-dark/40 dark:text-gray-400">
        {t(lang, 'toolMigrating')}
      </div>
    );
  }
  return (
    <I18nProvider lang={lang}>
      <Suspense fallback={<LoadingFallback lang={lang} />}>
        <div data-tool-ready>
          <ToolComponent />
        </div>
      </Suspense>
    </I18nProvider>
  );
};

export default ToolIsland;
