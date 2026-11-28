# AnythingBecomeZelo's Room

一个安静、轻量的个人主页：暖白底色、鼠尾草绿点缀、左侧导航、衬线标题与圆形头像。栏目打开方式类似 shiro.la，点击左侧导航切换内容，而不是沿着一个长页面一直向下滚。

当前栏目：

```text
Home · Inspiration · Booklist · Map · Contact · About
```

About 放在最后，内容采用细线分隔的文本条目，不再使用卡片。无需构建工具，可直接部署到 GitHub Pages。

## 页面结构

| 文件 | 作用 |
| --- | --- |
| `index.html` | 页面内容、栏目结构、SEO 与可访问性标记 |
| `assets/css/style.css` | 全站样式、视图切换动画、响应式菜单、地图与留言表单 |
| `assets/js/main.js` | 栏目切换、浏览器历史、移动端菜单、地图、留言表单、头像降级 |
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

然后访问 `http://localhost:8000`。

## 栏目切换

- 点击左侧导航只显示一个栏目，并回到页面顶部，不会继续向下看到下一节。
- 支持浏览器前进/后退；也可以直接访问 `#contact`、`#about` 这类地址。
- 手机上点击右上角 **Menu** 展开导航，选择栏目后自动收起。
- 关闭 JavaScript 时，所有栏目会退化为普通长页面，仍可阅读。
- About 是最后一个栏目，编号为 `05 / About`。

## 修改内容

### 1. 替换头像

把一张正方形照片命名为 `avatar.jpg`，覆盖项目根目录中的占位图即可。建议尺寸 600×600 以上。

如果图片缺失或加载失败，页面会显示带 `A` 字母的备用圆形头像。

### 2. 修改灵感 / 书单

目前这两页是明确的空状态占位，没有编造作品或书单。

- 灵感：在 `index.html` 中搜索 `01 / Inspiration`，替换 `.plain-note` 里的说明和标签。
- 书单：搜索 `02 / Booklist`，按同样方式替换占位文字。

### 3. 修改 About

About 在 `index.html` 最后，搜索 `05 / About`。内容使用和原本 Favorites 相同的文本行格式：

```html
<div class="plain-item">
  <h3>标题</h3>
  <p>正文。</p>
</div>
```

把占位的「一句话」换成自己的内容，或删除对应的 `plain-item`。

### 4. 联系方式与留言

- Contact 中的 Email 仍是清楚标注的占位。有真实邮箱后，把对应 `span` 换成 `mailto:` 链接。
- GitHub 链接保留为 `https://github.com/Megumiar`。
- 留言表单不依赖后端：提交时会打开一个预填好标题和正文的 GitHub Issue。留言者确认后，内容会出现在仓库的 **Issues** 中。
- 留言是公开的，并且需要 GitHub 账号。仓库需要保持 Issues 开启。
- 表单不会把内容发送到除 GitHub 以外的服务，页面也不记录 IP。

## 来访地图

- 只有打开 **Map** 栏目时才请求定位；其他栏目不会触发。
- 地图上**只显示一个点**：不显示 IP、城市名、地点名称或坐标，也没有点击弹窗。
- 定位按顺序尝试无需密钥的公共服务：
  1. `https://ipinfo.io/json`
  2. `https://freeipapi.com/api/json`
  3. `https://api.ip.sb/geoip`
- 查询请求由访问者浏览器直接发往上述服务，页面不使用 Cookie、不保存 IP，也不接入访问统计。
- 定位失败时显示「暂时无法获取位置」和「重新定位」按钮；瓦片失败时显示「重试加载底图」。两者都不影响其他栏目。
- 地图底图使用 OpenStreetMap 公共瓦片；Leaflet 从本地加载。
- 公共瓦片适合个人低流量站点。访问量较大时请改用商业瓦片或自建瓦片，并遵守 [OSM 瓦片使用政策](https://operations.osmfoundation.org/policies/tiles/)。

## 部署到 GitHub Pages

仓库根目录已是可直接发布的静态站点，不需要构建步骤。

1. 将站点文件提交并推送到 GitHub 仓库的默认分支（通常是 `main`）。
2. 打开仓库 **Settings → Pages**。
3. 在 **Build and deployment** 下，将 **Source** 选择为 **Deploy from a branch**。
4. **Branch** 选择 `main`，目录选择 **`/ (root)`**，点击 **Save**。
5. 等待 Actions/Pages 构建完成。

站内资源全部使用相对路径（`assets/...`、`avatar.jpg`），部署在项目子路径下也能正常工作。

## 兼容性与说明

- 字体从 Google Fonts 加载 DM Serif Display、Noto Sans SC、Noto Serif SC；加载失败会回退到系统字体。
- 页面无框架、无追踪脚本、无密钥。
- 显示名称统一为 **AnythingBecomeZelo**，首页标题为单行；GitHub 账号仍是 `Megumiar`。
- 所有占位内容都可直接搜索替换，避免把示例当成真实个人经历。
