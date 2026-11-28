# AnythingBecomeZelo's Room

一个安静、轻量的个人主页，保留了暖白底色、鼠尾草绿点缀、左侧导航、衬线标题与圆形头像，并新增了基于 **Leaflet + OpenStreetMap** 的「Places / 地图」栏目。

无需构建工具、无需 API Key，可直接部署到 GitHub Pages。

## 页面结构

| 文件 | 作用 |
| --- | --- |
| `index.html` | 页面内容、栏目结构、SEO 与可访问性标记 |
| `assets/css/style.css` | 全站样式、响应式布局、地图与弹窗外观 |
| `assets/js/places.js` | **示例地点数据（增删改地点只改这里）** |
| `assets/js/main.js` | 导航高亮、头像降级、地图初始化与地点列表交互 |
| `assets/vendor/leaflet/` | 本地 Leaflet 1.9.4（含 BSD-2-Clause 许可证），避免依赖 CDN 才能显示地图 |
| `avatar.jpg` | 占位头像，替换同名文件即可 |
| `favicon.svg` | 站点图标 |
| `.nojekyll` | 让 GitHub Pages 跳过 Jekyll 处理静态资源 |

## 本地预览

不要直接双击用 `file://` 打开。请在项目根目录启动一个本地静态服务器：

```bash
# 任选一种
python -m http.server 8000
npx serve .
```

然后访问：

```text
http://localhost:8000
```

## 修改内容

### 1. 替换头像

把一张正方形照片命名为 `avatar.jpg`，覆盖项目根目录中的占位图即可。建议尺寸 600×600 以上。

如果图片缺失或加载失败，页面会显示带 `A` 字母的备用圆形头像，不会出现破图。

### 2. 修改地点

打开 `assets/js/places.js`，编辑 `SAMPLE_PLACES` 数组。每一项的结构如下：

```js
{
  name: "示例 · 新的地点",
  category: "书店",
  lat: 35.0116,   // 纬度：-90 到 90
  lng: 135.7681,  // 经度：-180 到 180
  description: "一句话描述。"
}
```

- **添加**：复制一项，粘贴到数组中并修改内容。
- **删除**：删除整个 `{ ... }` 项，注意保留前后项之间的逗号。
- **修改**：直接改字段。地图标记、弹窗和下方地点列表会自动同步。
- 当前所有地点均标为「示例」，不是真实旅行记录。请只替换成你确认过的信息。

经纬度可以从 OpenStreetMap 的地点页面获取：右键地点 →「显示地址」或查看 URL 中的 `#map=.../lat/lng`。

### 3. 修改占位文字

`index.html` 中搜索 `占位` 或 `待填写`：

- About 区域的引言是明确占位，可替换或删除。
- Favorites 的两张卡片保留了中性占位文案。
- Contact 区的 Email 目前是**不可点击的占位**。有真实邮箱后，把该 `span` 换成：

```html
<a class="contact-link" href="mailto:你的邮箱@example.com">Email</a>
```

GitHub 链接已保留，并带有 `target="_blank"` 与 `rel="noopener noreferrer"`。

### 4. 导航栏目

导航与栏目的 `href="#id"` / `id` 一一对应：

```text
#home #about #favorites #places #now #contact
```

增删栏目时，请同时修改 `index.html` 中的导航链接、`section` 的 `id` 和 `assets/js/main.js` 中自动读取的栏目逻辑（脚本会自动观察所有 `main section[id]`，通常不需要改 JS）。

## 地图说明

- 地图库为本地 `assets/vendor/leaflet/leaflet.js`，不依赖第三方 CDN 加载 Leaflet。
- 地图瓦片来自 OpenStreetMap 公共瓦片服务：`https://tile.openstreetmap.org/{z}/{x}/{y}.png`，不需要 API Key。
- 缩放入口：右上角 `+ / −` 按钮、双指缩放；地图默认关闭滚轮缩放，避免在桌面端滚动页面时误操作。
- 如果瓦片不可用，页面不会报错中断，会显示一条友好提示与「重试加载底图」按钮；标记和地点列表仍可浏览，整页其他内容不受影响。
- 如果 Leaflet 本身加载失败，地图区域会显示备用说明，地点列表保留为可阅读内容。

OpenStreetMap 公共瓦片适合个人低流量站点。如果未来访问量较大，请改用商业瓦片服务或自建瓦片，并遵守 [OSM 瓦片使用政策](https://operations.osmfoundation.org/policies/tiles/)。

## 部署到 GitHub Pages

仓库根目录已是可直接发布的静态站点，不需要构建步骤。

1. 将站点文件提交并推送到 GitHub 仓库的默认分支（通常是 `main`）。

   > 如果这个目录里还放着与主页无关的文件或项目，请不要直接 `git add -A`。只提交上表中列出的站点文件与 `assets/` 目录，避免把无关内容发布到公网。

2. 打开仓库 **Settings → Pages**。
3. 在 **Build and deployment** 下，将 **Source** 选择为 **Deploy from a branch**。
4. **Branch** 选择 `main`，目录选择 **`/ (root)`**，点击 **Save**。
5. 等待 Actions/Pages 构建完成，页面会出现在：
   - 用户主页仓库 `username.github.io`：`https://username.github.io/`
   - 普通项目仓库：`https://username.github.io/仓库名/`

站内资源全部使用相对路径（`assets/...`、`avatar.jpg`），因此部署在项目子路径下也能正常工作。

> 本仓库预设的发布方式是 **分支部署、根目录 `/`**。如果以后把站点移入 `docs/`，需要把 Pages 的目录改成 `/docs`。

## 兼容性与说明

- 字体从 Google Fonts 加载 DM Serif Display、Noto Sans SC、Noto Serif SC；加载失败会回退到系统衬线/无衬线字体，不影响阅读。
- 页面无框架、无追踪脚本、无密钥，适合静态托管。
- 所有示例地点和占位文案都可直接搜索替换，避免误把示例当成真实个人经历。
