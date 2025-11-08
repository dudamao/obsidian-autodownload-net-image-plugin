# 测试说明

## 如何测试插件

1. **将插件安装到 Obsidian**：
   ```bash
   # 假设你的 vault 路径是 ~/Documents/MyVault
   # 将整个插件文件夹复制到 plugins 目录
   cp -r /Users/duyikang/master/02_dev/obsidian-autodownload-net-image-plugin ~/Documents/MyVault/.obsidian/plugins/autodownload-net-image
   ```

2. **在 Obsidian 中启用插件**：
   - 打开 Obsidian
   - 进入 **设置 → 社区插件**
   - 关闭安全模式（如果需要）
   - 在已安装插件列表中找到 "Auto Download Net Images"
   - 启用插件

3. **创建测试笔记**：
   创建一个新笔记，输入以下内容：

   ```markdown
   # 测试网络图片下载

   ## Markdown 格式图片
   ![GitHub Logo](https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png)

   ## 另一个示例
   ![Obsidian Icon](https://obsidian.md/images/obsidian-logo-gradient.svg)

   ## Wiki 格式（如果使用）
   ![[https://picsum.photos/200/300]]
   ```

4. **执行下载命令**：
   - 在测试笔记中，打开命令面板（Ctrl/Cmd + P）
   - 搜索 "Download network images"
   - 执行命令
   - 观察通知提示

5. **验证结果**：
   - 检查笔记中的链接是否已更新为本地路径
   - 检查 `attachments` 文件夹（或你配置的文件夹）是否包含下载的图片
   - 确认图片在笔记中正常显示

## 配置测试

1. **修改附件文件夹**：
   - 设置 → 社区插件 → Auto Download Net Images
   - 将 "附件文件夹" 改为 `images` 或其他路径
   - 再次执行下载命令，验证图片保存到新路径

2. **修改文件命名模式**：
   - 尝试不同的命名模式：
     - `{original}` - 仅使用原始文件名
     - `img_{timestamp}` - 自定义前缀
     - `{timestamp}` - 仅使用时间戳
   - 验证生成的文件名是否符合预期

## 预期行为

✅ **正常情况**：
- 找到网络图片时显示 "发现 X 个网络图片，开始下载..."
- 下载过程中显示进度 "正在下载: 1/3"
- 完成后显示 "下载完成! 成功: X, 失败: X"
- 笔记中的链接自动更新为本地路径

✅ **没有网络图片**：
- 显示 "未找到网络图片链接"

✅ **部分失败**：
- 成功的图片链接被更新
- 失败的图片链接保持不变
- 通知中显示成功和失败的数量

## 故障排查

### 问题：插件未出现在已安装列表中
- 检查文件夹名称是否为 `autodownload-net-image`
- 确认 `main.js` 和 `manifest.json` 存在
- 尝试重启 Obsidian

### 问题：下载失败
- 检查网络连接
- 确认图片 URL 可访问
- 查看开发者控制台（Ctrl/Cmd + Shift + I）的错误信息

### 问题：图片保存位置不对
- 检查设置中的附件文件夹配置
- 确认路径格式（相对/绝对路径）

## 开发模式测试

如果你要修改代码并实时测试：

1. **启动开发模式**：
   ```bash
   cd /Users/duyikang/master/02_dev/obsidian-autodownload-net-image-plugin
   npm run dev
   ```

2. **每次修改后**：
   - 保存文件（自动编译）
   - 在 Obsidian 中重新加载插件：
     - Ctrl/Cmd + P → "Reload app without saving"
     - 或关闭并重新打开 Obsidian

3. **查看日志**：
   - 打开开发者控制台查看 `console.log` 输出
   - 查看错误堆栈信息
