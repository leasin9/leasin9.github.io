# 开始使用

这个网站使用 VitePress，把 `docs/` 中的 Markdown 文件生成静态 HTML，再通过 GitHub Pages 发布。

## 本地预览

准备 Node.js 22 或更高版本，在仓库根目录运行：

```sh
npm ci
npm run dev
```

打开终端显示的地址即可预览。修改已有文章并保存后，浏览器会自动更新。

## 添加一篇文章

在 `docs/notes/hello.md` 中写下：

```md
# 我的第一篇笔记

今天开始，用 Markdown 记录。

## 一个小发现

- 内容可以直接用列表整理。
- 代码和表格也会自动排版。
```

文件不需要额外的配置头。侧边栏会按文件夹分组，使用文章的第一个一级标题作为名称；没有一级标题时使用文件名。

生成后的地址为 `/notes/hello.html`。可以使用中文文件名，分享链接时浏览器可能将中文编码。

::: tip 新增或删除文件
本地开发时，新增、删除或重命名文章后，请重新运行 `npm run dev` 刷新侧边栏。部署构建会自动读取最新的完整目录。
:::

## 链接与图片

站内文章可以直接通过相对 Markdown 路径关联：

```md
[查看语法示例](../examples/markdown.md)
```

图片可以放在文章旁边，用 `![说明](./image.png)` 引用；也可以统一放在 `docs/public/images/`，用 `![说明](/images/image.png)` 引用。

::: warning Markdown 中的特殊字符
VitePress 支持在 Markdown 中使用 Vue。展示 `<标签>` 或 `{{ 表达式 }}` 等原始代码时，请放进反引号或代码块。
:::

## 第一次发布

1. 在仓库 **Settings → Pages → Build and deployment** 中，将 **Source** 设为 **GitHub Actions**。
2. 将代码推送到 `main` 分支。
3. 等待 **Actions → Deploy GitHub Pages** 工作流执行成功。
4. 访问 [leasin9.github.io](https://leasin9.github.io/)。

之后每次向 `main` 推送修改，都会自动重新发布。也可以在 Actions 页面手动运行工作流。

## 构建与自定义

```sh
npm run build
npm run preview
```

构建结果位于 `docs/.vitepress/dist/`，包含可独立托管的 HTML 和静态资源。请通过 HTTP 服务预览，不要直接双击 HTML 文件。

修改 `docs/index.md` 可以编辑首页，修改 `docs/.vitepress/config.mjs` 可以设置站点标题、导航和描述。

如果未来迁移到 `用户名.github.io/仓库名/` 这样的项目站点，需要同时修改配置中的 `base` 和站内绝对资源路径。
