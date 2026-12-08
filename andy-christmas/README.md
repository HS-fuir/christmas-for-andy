# Christmas for Andy
独立实现的 Three.js / MediaPipe 静态网页，交互设计参考 catwithtudou/christmas-tree 的公开 README；未复制原项目源码（源码获取失败）。音乐为公版 Jingle Bells 旋律的实时合成，非真实钢琴录音。

## 本地运行（Windows）
解压后在该目录打开 PowerShell，运行 `python -m http.server 8000`，浏览器访问 http://localhost:8000 。需要联网加载 Three.js、MediaPipe 和模型。摄像头可选，画面在浏览器本地处理。

## 部署
将 index.html、main.js、README.md 上传到自己的 GitHub 仓库根目录。GitHub Pages: Settings → Pages → Deploy from a branch → main / (root) → Save。或 Vercel 导入仓库，Framework Other，构建命令留空，输出目录为 . 。等待平台生成 HTTPS 链接后用手机测试再分享。公开网页中的祝福和名字任何知道链接的人均可能访问。

## 修改
index.html 中修改欢迎标题、署名；main.js 中 gifts 数组修改三份祝福，gold/green 修改配色。音乐按钮控制合成音乐，触屏拖动旋转，散开按钮切换形态。摄像头权限拒绝时仍可使用按钮。第二份礼物触发星河散开动画（关闭祝福卡后可观看）。

## 验收
检查手机和电脑页面、三个礼盒、音乐播放/暂停、触屏拖动、聚合/散开、允许及拒绝摄像头。外部 CDN 和模型需要网络可达；部分地区可能无法访问，必要时自托管依赖。当前环境未执行浏览器/WebGL 或真实摄像头测试，未部署。
