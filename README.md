# AnythingBecomeZelo's Room

一个安静、轻量的个人主页：暖白底色、鼠尾草绿点缀、左侧导航、衬线标题与圆形头像。栏目打开方式类似 shiro.la，点击左侧导航切换内容，而不是沿着一个长页面一直向下滚。

包含 **Inspiration / 灵感**、**Booklist / 书单** 和 **Map / 来访地图**。地图基于 Leaflet + OpenStreetMap，只显示当前访问者由 IP 粗略推断出的一个位置，不需要 API Key。

无需构建工具，可直接部署到 GitHub Pages。

## 页面结构

| 文件 | 作用 |
| --- | --- |
| `index.html` | 页面内容、栏目结构、SEO 与可访问性标记 |
| `assets/css/style.css` | 全站样式、视图切换动画、响应式菜单与地图外观 |
| `assets/js/main.js` | 栏目切换、浏览器历史、移动端菜单、访问者位置地图、头像降级 |
| `assets/vendor/leaflet/` | 本地 Leaflet 1.9.4（含 BSD-2-Clause 许可证） |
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

## 栏目切换

左侧导航共 8 个栏目：

```text
#home #about #favorites #inspiration #booklist #map #now #contact
```

- 点击导航只显示一个栏目，并回到页面顶部，不会继续向下看到下一节。
- 支持浏览器前进/后退；也可以直接访问 `#inspiration` 这样的地址。
- 手机上点击右上角 **Menu** 展开导航，选择栏目后自动收起。
- 关闭 JavaScript 时，所有栏目会退化为普通长页面，仍可阅读。

## 修改内容

### 1. 替换头像

把一张正方形照片命名为 `avatar.jpg`，覆盖项目根目录中的占位图即可。建议尺寸 600×600 以上。

如果图片缺失或加载失败，页面会显示带 `A` 字母的备用圆形头像，不会出现破图。

### 2. 修改灵感 / 书单

目前这两页是明确的空状态占位，没有编造作品或书单。

- 灵感：在 `index.html` 中搜索 `03 / Inspiration`，替换 `.plain-note` 里的说明和标签。
- 书单：搜索 `04 / Booklist`，按同样方式替换占位文字即可。未来可以按「想读 / 在读 / 读完」添加自己的记录。

### 3. 修改占位文字

`index.html` 中搜索 `占位` 或 `待填写`：

- About 区域的引言是明确占位，可替换或删除。
- Favorites 的文本条目保留了中性占位文案。
- Contact 区的 Email 目前是**不可点击的占位**。有真实邮箱后，把该 `span` 换成：

```html
<a class="contact-link" href="mailto:你的邮箱@example.com">Email</a>
```

GitHub 链接保留为 `https://github.com/Megumiar`，并带有 `target="_blank"` 与 `rel="noopener noreferrer"`。

## 来访地图与隐私

- 地图只在打开 **Map** 栏目时初始化；停留在首页或其他栏目时不会请求 IP 定位。
- 地图只显示一个标记：由 IP 粗略推断的城市级位置。**页面不会显示具体 IP 地址。**
- IP 定位按顺序尝试以下无需密钥的公共服务：
  1. `https://ipinfo.io/json`
  2. `https://freeipapi.com/api/json`
  3. `https://api.ip.sb/geoip`
- 查询请求由访问者浏览器直接发往上述服务，页面本身不显示、不保存具体 IP，也不接入访问统计。
- 由于使用的是 IP 定位，结果通常只能到城市级；VPN、代理、移动网络或服务限流都会造成偏差或失败。
- 失败时不会影响其他栏目，会显示「暂时无法获取位置」和「重新定位」按钮。
- 地图底图使用 OpenStreetMap 公共瓦片；如果瓦片失败，会显示提示和「重试加载底图」按钮。
- Leaflet 从本地加载，不依赖 CDN。

OpenStreetMap 公共瓦片适合个人低流量站点。如果未来访问量较大，请改用商业瓦片服务或自建瓦片，并遵守 [OSM 瓦片使用政策](https://operations.osmfoundation.org/policies/tiles/)。

## 部署到 GitHub Pages

仓库根目录已是可直接发布的静态站点，不需要构建步骤。

1. 将站点文件提交并推送到 GitHub 仓库的默认分支（通常是 `main`）。
2. 打开仓库 **Settings → Pages**。
3. 在 **Build and deployment** 下，将 **Source** 选择为 **Deploy from a branch**。
4. **Branch** 选择 `main`，目录选择 **`/ (root)`**，点击 **Save**。
5. 等待 Actions/Pages 构建完成。

站内资源全部使用相对路径（`assets/...`、`avatar.jpg`），因此部署在项目子路径下也能正常工作。

## 兼容性与说明

- 字体从 Google Fonts 加载 DM Serif Display、Noto Sans SC、Noto Serif SC；加载失败会回退到系统衬线/无衬线字体，不影响阅读。
- 页面无框架、无追踪脚本、无密钥，适合静态托管。
- 显示名称写作 **AnythingBecomeZelo**，首页为单行，左侧为紧凑字标；GitHub 账号仍是 `Megumiar`。
- 所有栏目和占位文案都可直接搜索替换，避免误把示例当成真实个人经历。
