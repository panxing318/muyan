# Muyan

[访问网站](https://panxing318.github.io/muyan/)

个人作品集，包含 FujiVision、Aether Motion、AlphaView Pro、VocaVerse，以及四个实时图形实验。中英文内容与字体、图片均随站点提供。

## 浏览

直接打开 `index.html`，或将整个目录交给任意静态服务器。无需安装依赖或配置密钥。

- 首页用左右键、左右滑动或箭头切换场景。顶部声波按钮控制本地合成的环境音，默认关闭。
- 作品详情可用左右键切换，Esc 关闭。
- 实验室可调整图形密度与速度，移动指针改变构图，暂停后可导出当前帧。「游走」使用模拟的随机路径，不读取市场行情。
- 选择语言后，浏览器会在本地记住设置。

## 维护

| 文件 | 内容 |
| --- | --- |
| `index.html` | 导航、首页、关于我、外部链接及分享信息 |
| `main.js` | 作品资料、双语切换、场景与声音 |
| `studio.js` | Canvas 作品封面、绘图实验与 PNG 导出 |
| `style.css` | 字体、色彩、布局、响应式样式 |
| `assets/` | 插图、分享预览、字体与许可 |

GitHub Pages 使用 `main` 分支根目录。迁移域名时请一并更新 `index.html` 的 canonical、og:url 与 og:image。

## 视觉说明

山、海、光门、相机和市场图形是以 ImageGen 创作的概念插图。人物是虚构的视觉形象。其余动效、几何图形与声音由浏览器生成。英文字体使用 Manrope 和 IBM Plex Mono，字体许可随文件提供。
