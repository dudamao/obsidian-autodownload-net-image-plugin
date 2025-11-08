import { App, Editor, MarkdownView, Notice, Plugin, PluginSettingTab, Setting, TFile, normalizePath, requestUrl } from 'obsidian';

interface ImageDownloaderSettings {
	attachmentFolder: string;
	filenamePattern: string;
}

const DEFAULT_SETTINGS: ImageDownloaderSettings = {
	attachmentFolder: 'attachments',
	filenamePattern: '{timestamp}_{original}'
}

interface ImageInfo {
	url: string;
	match: string;
	startIndex: number;
	endIndex: number;
}

export default class ImageDownloaderPlugin extends Plugin {
	settings: ImageDownloaderSettings;

	async onload() {
		await this.loadSettings();

		// 添加下载网络图片的命令
		this.addCommand({
			id: 'download-net-images',
			name: 'Download network images in current note',
			editorCallback: async (editor: Editor, view: MarkdownView) => {
				await this.downloadImagesInNote(editor, view);
			}
		});

		// 添加设置选项卡
		this.addSettingTab(new ImageDownloaderSettingTab(this.app, this));
	}

	async downloadImagesInNote(editor: Editor, view: MarkdownView) {
		const content = editor.getValue();
		const imageInfos = this.extractNetworkImages(content);

		if (imageInfos.length === 0) {
			new Notice('未找到网络图片链接');
			return;
		}

		new Notice(`发现 ${imageInfos.length} 个网络图片，开始下载...`);

		let successCount = 0;
		let failCount = 0;
		let newContent = content;

		// 从后往前处理，避免位置偏移问题
		for (let i = imageInfos.length - 1; i >= 0; i--) {
			const imageInfo = imageInfos[i];
			
			try {
				new Notice(`正在下载: ${i + 1}/${imageInfos.length}`);
				
				// 下载图片
				const localPath = await this.downloadImage(imageInfo.url, view.file);
				
				if (localPath) {
					// 生成新的本地链接
					const newLink = this.generateLocalLink(imageInfo.match, localPath);
					
					// 替换链接
					newContent = 
						newContent.substring(0, imageInfo.startIndex) + 
						newLink + 
						newContent.substring(imageInfo.endIndex);
					
					successCount++;
				} else {
					failCount++;
				}
			} catch (error) {
				console.error(`下载失败: ${imageInfo.url}`, error);
				failCount++;
			}
		}

		// 更新笔记内容
		if (successCount > 0) {
			editor.setValue(newContent);
		}

		// 显示结果通知
		new Notice(`下载完成! 成功: ${successCount}, 失败: ${failCount}`);
	}

	/**
	 * 提取笔记中的所有网络图片链接
	 */
	extractNetworkImages(content: string): ImageInfo[] {
		const imageInfos: ImageInfo[] = [];
		
		// Markdown 格式: ![alt](http://...)
		const markdownRegex = /!\[([^\]]*)\]\((https?:\/\/[^\)]+)\)/g;
		
		// Wiki 格式: ![[http://...]]
		const wikiRegex = /!\[\[(https?:\/\/[^\]]+)\]\]/g;
		
		let match;
		
		// 匹配 Markdown 格式
		while ((match = markdownRegex.exec(content)) !== null) {
			imageInfos.push({
				url: match[2],
				match: match[0],
				startIndex: match.index,
				endIndex: match.index + match[0].length
			});
		}
		
		// 匹配 Wiki 格式
		while ((match = wikiRegex.exec(content)) !== null) {
			imageInfos.push({
				url: match[1],
				match: match[0],
				startIndex: match.index,
				endIndex: match.index + match[0].length
			});
		}
		
		// 按照出现顺序排序
		imageInfos.sort((a, b) => a.startIndex - b.startIndex);
		
		return imageInfos;
	}

	/**
	 * 下载图片到本地
	 */
	async downloadImage(url: string, currentFile: TFile | null): Promise<string | null> {
		try {
			// 下载图片
			const response = await requestUrl({ url });
			
			if (response.status !== 200) {
				throw new Error(`HTTP ${response.status}`);
			}

			// 获取文件扩展名
			const extension = this.getExtensionFromUrl(url) || 'png';
			
			// 生成文件名
			const filename = this.generateFilename(url, extension);
			
			// 获取附件文件夹路径
			const attachmentFolder = await this.getAttachmentFolder(currentFile);
			
			// 生成完整路径
			const filePath = normalizePath(`${attachmentFolder}/${filename}`);
			
			// 保存文件
			const arrayBuffer = response.arrayBuffer;
			await this.app.vault.adapter.writeBinary(filePath, arrayBuffer);
			
			return filePath;
		} catch (error) {
			console.error('下载图片失败:', error);
			return null;
		}
	}

	/**
	 * 从 URL 获取文件扩展名
	 */
	getExtensionFromUrl(url: string): string | null {
		try {
			const urlObj = new URL(url);
			const pathname = urlObj.pathname;
			const match = pathname.match(/\.([a-zA-Z0-9]+)$/);
			return match ? match[1] : null;
		} catch {
			return null;
		}
	}

	/**
	 * 生成文件名
	 */
	generateFilename(url: string, extension: string): string {
		const timestamp = Date.now();
		
		// 从 URL 中提取原始文件名
		let originalName = 'image';
		try {
			const urlObj = new URL(url);
			const pathname = urlObj.pathname;
			const parts = pathname.split('/');
			const lastPart = parts[parts.length - 1];
			if (lastPart) {
				originalName = lastPart.replace(/\.[^.]+$/, ''); // 移除扩展名
				originalName = originalName.replace(/[^a-zA-Z0-9_-]/g, '_'); // 清理文件名
			}
		} catch {
			// 使用默认名称
		}

		// 应用文件命名模式
		let filename = this.settings.filenamePattern
			.replace('{timestamp}', timestamp.toString())
			.replace('{original}', originalName);
		
		return `${filename}.${extension}`;
	}

	/**
	 * 获取附件文件夹路径
	 */
	async getAttachmentFolder(currentFile: TFile | null): Promise<string> {
		let folder = this.settings.attachmentFolder;
		
		// 如果使用相对路径且有当前文件
		if (currentFile && !folder.startsWith('/')) {
			const fileFolder = currentFile.parent?.path || '';
			folder = fileFolder ? `${fileFolder}/${folder}` : folder;
		}
		
		const normalizedPath = normalizePath(folder);
		
		// 确保文件夹存在
		if (!(await this.app.vault.adapter.exists(normalizedPath))) {
			await this.app.vault.adapter.mkdir(normalizedPath);
		}
		
		return normalizedPath;
	}

	/**
	 * 生成本地链接
	 */
	generateLocalLink(originalMatch: string, localPath: string): string {
		// 如果原始是 Markdown 格式
		if (originalMatch.startsWith('![') && originalMatch.includes('](')) {
			const altMatch = originalMatch.match(/!\[([^\]]*)\]/);
			const alt = altMatch ? altMatch[1] : '';
			return `![${alt}](${localPath})`;
		}
		
		// 如果原始是 Wiki 格式
		if (originalMatch.startsWith('![[')) {
			return `![[${localPath}]]`;
		}
		
		// 默认使用 Markdown 格式
		return `![](${localPath})`;
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}

class ImageDownloaderSettingTab extends PluginSettingTab {
	plugin: ImageDownloaderPlugin;

	constructor(app: App, plugin: ImageDownloaderPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const {containerEl} = this;

		containerEl.empty();

		containerEl.createEl('h2', {text: '网络图片下载设置'});

		new Setting(containerEl)
			.setName('附件文件夹')
			.setDesc('图片保存的文件夹路径（相对于当前笔记或 vault 根目录）')
			.addText(text => text
				.setPlaceholder('attachments')
				.setValue(this.plugin.settings.attachmentFolder)
				.onChange(async (value) => {
					this.plugin.settings.attachmentFolder = value || 'attachments';
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('文件命名模式')
			.setDesc('支持的变量: {timestamp} - 时间戳, {original} - 原始文件名')
			.addText(text => text
				.setPlaceholder('{timestamp}_{original}')
				.setValue(this.plugin.settings.filenamePattern)
				.onChange(async (value) => {
					this.plugin.settings.filenamePattern = value || '{timestamp}_{original}';
					await this.plugin.saveSettings();
				}));
	}
}
