<div align="center">
  一个纯前端的多功能在线工具站，提供实用的日常工具。

  所有工具(除翻译外)均在本地运行，数据不会上传到服务器。

  部分 AI / OCR 工具首次使用时会下载模型并缓存到浏览器本地。

  在线访问：https://tools.dyqn.com

  本项目基于 <a href="https://github.com/zstar1003/FreeTool" target="_blank" rel="noopener noreferrer">FreeTool</a> 二次开发。
</div>

## 包含功能

- 文本工具
  - 在线翻译
  - 代码高亮
  - 文本格式化
  - JSON 格式化
  - XML 格式化
  - 文本差异对比
  - Base64 编解码
  - URL 编解码
  - Markdown 预览
  - 正则测试器
  - 文本行处理
  - 字数统计器
  - 命名格式转换器

- 图片工具
  - 图片格式转换
  - 图片快速编辑
  - 多图自由拼接
  - 图片圆角处理
  - 图片 OCR 识别
  - 模板快速拼接
  - 图片水印去除
  - 颜色格式转换
  - 二维码生成器
  - 图片压缩
  - CSS 渐变生成器
  - 配色方案生成器
  - 图片取色器

- 数据工具
  - 表格格式转换
  - 时间戳转换
  - 数学公式编辑
  - 思维导图
  - 绘图画布
  - 单位换算器
  - JWT 解析器
  - 哈希生成器
  - 进制转换器
  - AES 文本加解密
  - Cron 表达式生成器

- 媒体工具
  - 视频比例转换
  - PDF 转 PPT
  - PDF 转长图

- 其它工具
  - 图片转提示词
  - 简历生成器
  - 提示词生成器
  - MBTI 人格测试
  - 随机密码生成器
  - UUID 生成器
  - 随机数生成器
  - 随机抽签分组

Tips：可通过鼠标右键，将高频使用的工具进行置顶。

## 本地运行

**前置要求**: Node.js 22.13+（推荐 24 LTS）

1. 克隆项目:
   ```bash
   git clone https://github.com/dyqn/dytools.git
   cd FreeTool
   ```

2. 安装依赖:
   ```bash
   pnpm install
   ```

3. 启动开发服务器:
   ```bash
   pnpm dev
   ```

4. 访问 `http://localhost:3000`

## 构建生产版本

```bash
pnpm build
```

构建产物将输出到 `dist` 目录。


## 📄 License

详见 [LICENSE](LICENSE) 文件

## 🤝 贡献

如果发现问题，欢迎提交 Issue 和 Pull Request！
