# StartPage 隐私政策（Privacy Policy）

生效日期：2026-12-25

**StartPage** 是一款运行在本地浏览器的新标签页扩展。我们重视用户隐私，不设立任何开发者服务器，不要求登录账号，也不收集、上传或出售任何个人数据。

## 1. 本地存储的数据

以下数据**仅保存在您的本地浏览器中**（`localStorage`、`chrome.storage.local` 与 `IndexedDB`），不会传输给开发者：

- 您的偏好设置（页面样式、深浅主题、莫奈配色开关、字体与布局配置）
- 自定义快捷方式、书签同步列表与网站图标缓存
- 您自行选择的本地图片或视频壁纸
- 便签内容、稍后阅读列表、本地搜索历史与会话快照

您可随时在扩展设置中导出、清空或通过卸载扩展彻底删除全部本地数据。

## 2. 第三方网络请求

在您主动使用对应功能时，浏览器会直接向以下第三方公共接口发送必要请求：

- **天气查询**：当您配置了城市名称并开启天气组件时，向 [Open-Meteo](https://open-meteo.com/)（`geocoding-api.open-meteo.com`、`api.open-meteo.com`）请求该城市的公开天气预报。
- **搜索联想**：当您在搜索框输入关键词时，向您当前选择的搜索引擎（Bing 或 Baidu）请求搜索补全建议。
- **网站图标**：当浏览器本地缓存缺少某快捷方式的图标时，通过浏览器内置图标缓存或公共图标服务（DuckDuckGo Icons、Google Favicon、Favicon.im、FaviconKit、favicon.cccyun.cc）获取网站公开图标并缓存在本地；请求中仅包含目标网站域名。
- **诗词与金句**：当您开启诗词/金句组件时，向您选择的公开文本接口请求一句诗词或金句，不发送您的个人数据。接口包括今日诗词（`v1.jinrishici.com`）、一言 Hitokoto（`v1.hitokoto.cn`、`international.v1.hitokoto.cn`）与扇贝每日金句（`apiv3.shanbay.com`）。

以上请求均由您的浏览器直接发起，不经过任何开发者中转服务器。

## 3. 权限使用说明

- `storage` / `unlimitedStorage`：保存您的个性化配置、本地壁纸与快捷方式图标缓存。
- `bookmarks`：在您主动点击导入或使用收藏菜单时读取浏览器书签。
- `favicon`：读取浏览器本地已缓存的网站图标以显示在快捷方式上。
- `tabs`：用于「会话快照」（保存/恢复当前打开的标签页）与「稍后阅读」（记录当前标签页链接）。
- `notifications`：在您通过快捷键保存会话快照或加入稍后阅读时弹出完成提示。

## 4. 联系方式

如有隐私相关问题，请通过 GitHub 仓库 Issue 联系我们：  
https://github.com/xushengping666/startpage-newtab/issues
