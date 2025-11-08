# Auto Download Net Images - Obsidian Plugin

自动下载笔记中的网络图片到本地附件文件夹，并更新链接为本地路径。

## 功能特性

- ✅ 自动检测当前笔记中的所有网络图片链接
- ✅ 支持 Markdown 格式：`![alt](https://...)`
- ✅ 支持 Wiki 格式：`![[https://...]]`
- ✅ 按顺序从前到后依次下载所有图片
- ✅ 自动保存到配置的附件文件夹
- ✅ 自动更新笔记中的链接为本地路径
- ✅ 实时进度通知
- ✅ 可自定义文件命名规则
- ✅ 移动端兼容

## 安装方法

### 开发测试安装

1. 将本项目文件夹复制到你的 Obsidian vault 的 `.obsidian/plugins/` 目录下
2. 确保文件夹名称为 `autodownload-net-image`（与 `manifest.json` 中的 `id` 一致）
3. 在项目目录下运行：
   ```bash
   npm install
   npm run build
   ```
4. 在 Obsidian 中：**设置 → 社区插件 → 已安装插件**，启用 "Auto Download Net Images"

### 从社区插件市场安装（未来）

待插件发布到官方市场后，可直接在 Obsidian 社区插件中搜索安装。

## 使用方法

### 基本使用

1. 打开包含网络图片链接的笔记
2. 打开命令面板（Ctrl/Cmd + P）
3. 搜索并执行：**Download network images in current note**
4. 等待下载完成，查看通知提示

### 设置选项

在 **设置 → 社区插件 → Auto Download Net Images** 中配置：

#### 附件文件夹
- **说明**：图片保存的目标文件夹
- **默认值**：`attachments`
- **支持相对路径**：相对于当前笔记所在文件夹
- **支持绝对路径**：以 `/` 开头，相对于 vault 根目录
- **示例**：
  - `attachments` - 当前笔记文件夹下的 attachments 子文件夹
  - `/assets/images` - vault 根目录下的 assets/images 文件夹

#### 文件命名模式
- **说明**：下载图片的文件命名规则
- **默认值**：`{timestamp}_{original}`
- **支持变量**：
  - `{timestamp}` - 当前时间戳（毫秒）
  - `{original}` - 原始文件名（去除扩展名）
- **示例**：
  - `{timestamp}_{original}` → `1699430400000_example.png`
  - `img_{timestamp}` → `img_1699430400000.png`
  - `{original}` → `example.png`

## 使用示例

### 示例 1：Markdown 格式图片

**原始笔记内容**：
```markdown
# 我的笔记

这是一张网络图片：
![示例图片](https://example.com/images/photo.jpg)

这是另一张图片：
![另一张](https://cdn.example.com/pic.png)
```

**执行命令后**：
```markdown
# 我的笔记

这是一张网络图片：
![示例图片](attachments/1699430400000_photo.jpg)

这是另一张图片：
![另一张](attachments/1699430401000_pic.png)
```

### 示例 2：Wiki 格式图片

**原始笔记内容**：
```markdown
这是 Wiki 格式的图片：
![[https://example.com/image.png]]
```

**执行命令后**：
```markdown
这是 Wiki 格式的图片：
![[attachments/1699430400000_image.png]]
```

## 工作原理

1. **扫描笔记**：使用正则表达式提取所有网络图片链接
2. **顺序处理**：按照图片在笔记中出现的顺序，从前到后依次处理
3. **下载图片**：使用 Obsidian 的 `requestUrl` API 下载图片
4. **保存文件**：根据命名规则生成文件名，保存到附件文件夹
5. **更新链接**：将笔记中的网络链接替换为本地文件路径
6. **通知结果**：显示成功和失败的数量

## 技术特性

- **无外部依赖**：仅依赖 Obsidian API
- **类型安全**：使用 TypeScript 开发
- **错误处理**：下载失败不会中断整个流程
- **文件系统安全**：自动创建不存在的文件夹
- **路径规范化**：使用 `normalizePath` 确保跨平台兼容性

## 开发指南

### 项目结构

```
obsidian-autodownload-net-image-plugin/
├── main.ts              # 插件主文件
├── manifest.json        # 插件元数据
├── package.json         # npm 配置
├── tsconfig.json        # TypeScript 配置
├── esbuild.config.mjs   # 构建配置
└── README.md            # 说明文档
```

### 开发命令

```bash
# 安装依赖
npm install

# 开发模式（监听文件变化）
npm run dev

# 生产构建
npm run build

# 版本更新
npm run version
```

### 核心代码说明

#### 图片链接提取
```typescript
extractNetworkImages(content: string): ImageInfo[]
```
- 匹配 Markdown 和 Wiki 格式的网络图片
- 返回包含 URL、原始匹配文本、位置信息的数组

#### 图片下载
```typescript
async downloadImage(url: string, currentFile: TFile | null): Promise<string | null>
```
- 使用 `requestUrl` 下载图片
- 自动识别文件扩展名
- 生成唯一文件名避免冲突

#### 链接替换
```typescript
generateLocalLink(originalMatch: string, localPath: string): string
```
- 保持原始链接格式（Markdown 或 Wiki）
- 仅替换 URL 为本地路径

## 常见问题

### Q: 下载失败怎么办？
A: 插件会跳过失败的图片继续处理其他图片，最后在通知中显示失败数量。检查网络连接和图片 URL 是否有效。

### Q: 支持哪些图片格式？
A: 支持所有常见格式（jpg, png, gif, webp, svg 等），根据 URL 自动识别扩展名。

### Q: 文件名冲突怎么办？
A: 使用时间戳命名模式可以避免大多数冲突。如需更精细控制，可自定义命名模式。

### Q: 可以批量处理多个笔记吗？
A: 当前版本仅支持当前打开的笔记。未来可能添加批量处理功能。

### Q: 移动端可用吗？
A: 是的，插件已设置 `isDesktopOnly: false`，支持移动端使用。

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License

## 更新日志

### v1.0.0 (2025-11-08)
- 🎉 初始版本发布
- ✨ 支持下载 Markdown 和 Wiki 格式的网络图片
- ✨ 可配置附件文件夹和文件命名规则
- ✨ 实时进度通知
