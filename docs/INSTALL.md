# 安装与配置

> 返回 [README](../README.md)。

## 安装（3 步）

1. **解压**发布包（右键 → 全部解压，别在压缩包里直接点开）
2. 地址栏打开 **edge://extensions** → 右下角打开 **开发人员模式**
3. 点 **加载解压缩的扩展** → 选择解压出来、里面能看到 **manifest.json** 的文件夹

新开一个标签页就生效了。

> Chrome 用户把地址换成 **chrome://extensions**，步骤一样。
>
> 想省事：解压后双击 **一键安装.bat**，它会复制文件、生成桌面快捷方式，然后你只需做完上面第 2~3 步。

### 下载器 / 音乐组件（可选）

需要 **SPBridge.exe**（Windows 原生宿主）：

1. 双击解压目录里的 **tools\安装下载器.bat**
2. **完全关闭浏览器**（任务管理器确认没有 msedge.exe），重新打开

验证：地址栏打开 **http://127.0.0.1:6806/ping**，有 JSON 返回即正常。

- 下载器：网页下载自动进扩展面板，支持 1–64 线程分段下载（分片数与并发按服务器实测自适应；默认直连，失败自动切代理）
- 音乐组件：播放器（如 [SPlayer](https://github.com/imsyy/SPlayer)）放歌时，屏幕边缘出现黑胶唱片，点开有封面、控制、进度、音量

卸载注册：**tools\卸载下载器.bat**。

## 宿主构建（SPBridge）

```bash
cd tools/SPBridge
dotnet publish -c Release -r win-x64 --self-contained false -p:PublishSingleFile=true -o ../../pcl
```

宿主本地接口（仅 127.0.0.1:6806）：`/ping` `/status` `/add` `/pause|resume|remove` `/nowplaying` `/media` `/cover` `/volume`。
