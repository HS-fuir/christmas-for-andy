# Christmas for Andy

送给 Andy 大王的交互式圣诞卡。交互设计参考 [catwithtudou/christmas-tree 的公开 README](https://github.com/catwithtudou/christmas-tree)。音乐使用公版《Jingle Bells》旋律，在浏览器中实时合成。

## 本地预览

在项目目录打开 PowerShell，运行：

```powershell
python -m http.server 8000
```

在浏览器打开 [http://localhost:8000](http://localhost:8000)。星树、礼盒和音乐使用项目内的文件。Three.js 无法初始化时，星树会自动切换到 Canvas 渲染。

点击「开启圣诞惊喜」会播放音乐，选择「安静观赏」会静音进入。鼠标或手指可以拖动星树。「好运」礼盒收起后，星树会短暂散开。系统启用减少动态效果时，页面会停用自动旋转和礼盒动画。

手势功能需要 HTTPS 或 localhost、摄像头权限和 Google 托管的 [MediaPipe 手势模型](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task)。摄像头画面在浏览器中处理。关闭手势会释放摄像头。

## 修改内容

- 在 `index.html` 中编辑标题、欢迎语和署名。
- 在 `main.js` 的 `gifts` 数组中编辑三份祝福。
- 在 `styles.css` 中修改界面配色，在 `scene.js` 的 `PALETTE` 中调整星树配色。

## GitHub Pages

站点可从仓库根目录直接发布，无需构建。通过 **Settings → Pages → Deploy from a branch** 选择 **main / (root)**，保存后等待 GitHub 完成部署。发布时需保留 `index.html`、`styles.css`、`main.js`、`scene.js`、`vendor/` 和 `.nojekyll`。

GitHub Free 仅支持从公开仓库发布 Pages。私有仓库需要支持此功能的套餐。普通 GitHub Pages 站点可公开访问，站点上会显示 Andy 的称呼、祝福和署名。[GitHub Pages 发布文档](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

## 第三方依赖

- Three.js 0.160.0，MIT，详见 [许可证](./vendor/three-LICENSE.txt)。
- MediaPipe Tasks Vision 0.10.14，Apache 2.0，详见 [许可证](./vendor/mediapipe-LICENSE.txt)。
