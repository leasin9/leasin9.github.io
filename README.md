# leasin9.github.io

一个基于 VitePress 的个人 Markdown 网站。文章放进 `docs/` 就能生成 HTML，文件夹自动成为侧边栏分组，无需逐篇配置导航。

包含中文首页、全文搜索、代码高亮、页内目录、深浅主题和 GitHub Pages 自动部署。

## 快速开始

需要 Node.js 22 或更高版本。

```sh
npm ci
npm run dev
```

打开终端显示的本地地址。编辑文章后即时预览；新增、删除或重命名文件后重启开发服务，以更新侧边栏。

## 写文章

新建 `docs/notes/my-note.md`：

```md
# 我的笔记

这里开始写正文。
```

构建时会生成 `/notes/my-note.html`，并自动加入侧边栏。文章不需要 YAML 头，侧边栏标题取第一个一级标题，没有则使用文件名。

- 站内链接：`[另一篇文章](./hello.md)`。
- 文章图片：放在文章旁边，用 `![说明](./image.png)` 引用。
- 公共资源：放在 `docs/public/`，例如 `docs/public/images/demo.png` 使用 `/images/demo.png` 引用。
- `docs/index.md` 是首页，不会作为普通文章出现在侧边栏。
- 其他目录中的 `index.md` 对应目录首页，例如 `docs/notes/index.md` 对应 `/notes/`。
- 隐藏目录和 `public/` 不参与侧边栏生成。
- Markdown 支持 Vue 语法；原始尖括号和双花括号代码请放在反引号或代码块内。

## 发布到 GitHub Pages

1. 将本项目提交并推送到仓库的 `main` 分支。
2. 打开仓库 **Settings → Pages → Build and deployment**，将 **Source** 设为 **GitHub Actions**。
3. 在 **Actions** 中查看 **Deploy GitHub Pages**。如果初次推送时尚未启用 Pages，可在启用后手动运行工作流。
4. 工作流成功后访问 **https://leasin9.github.io/**。

后续只需提交 Markdown 修改并推送到 `main`，网站就会自动更新。Pull Request 会运行测试和构建，不会发布。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 开发预览 |
| `npm test` | 验证自动侧边栏逻辑 |
| `npm run build` | 生成静态 HTML，并检查站内文章链接 |
| `npm run preview` | 通过 HTTP 预览构建结果 |

构建产物位于 `docs/.vitepress/dist/`，不会提交到 Git。

## 目录

```text
docs/
├── .vitepress/
│   ├── config.mjs        # 站点设置、导航和搜索
│   └── sidebar.mjs       # 根据 Markdown 自动生成侧边栏
├── index.md             # 首页
├── guide/               # 使用说明
├── examples/            # Markdown 示例
└── notes/               # 个人笔记
.github/workflows/
└── deploy.yml           # 测试、构建与 Pages 部署
```

修改 `docs/.vitepress/config.mjs` 可以调整标题、描述和顶部导航；修改 `docs/index.md` 可以调整首页。

使用 VitePress 稳定版 1.6.4，并通过 `package.json` 的 `overrides` 将 Vite 固定为 6.4.5，避开旧版开发服务器的已知漏洞。升级 VitePress 后可重新检查是否还需要此覆盖配置。

当前按 `leasin9.github.io` 根域名配置，保留 `.html` 地址，支持 GitHub Pages 直接访问和刷新。迁移到项目子路径时需要调整 `base` 和绝对资源路径。

参考：[VitePress 文档](https://vitepress.dev/)、[GitHub Pages 部署说明](https://vitepress.dev/guide/deploy#github-pages)。
