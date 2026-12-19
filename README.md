# SidBlackOS VM 3.0

作者：SidBlack（[@1mamissi](https://github.com/1mamissi)）

隐私优先的离线一次性 Linux 沙箱。独立 Android 应用 studio.sid.blackvm。v86 在 WebView 内模拟 32 位 x86，启动 Alpine 3.21 系列的 Linux 6.12.114-0-virt。包含 Bash、BusyBox 和 CPython 3.12.16。不申请 Android 权限，无网络，无宿主目录挂载；guest 工作盘在内存中，关闭虚拟机后即消失，除非主动保存快照。无软件仓库、图形桌面和外网。还需 IndexedDB 和 Compression Streams 支持快照。需支持 WebAssembly 和 blob Worker 的现代 Android System WebView。

## 使用
主机 → 启动虚拟机，等待 sid@vm:/work#。输入 uname -a、free -m、busybox --list 或 bash demo.sh。终端按回车发送一行。脚本标签页可以保存多个本地草稿，名字是标签，单次传输上限 16 KiB，客体 /bin/sidrun 通过串口接收文本，以 Python 3（文件名后缀 .py）或 Bash（其他名称）运行临时文件。运行前先退出交互式程序，等提示符出现。Ctrl+C 可以中断。主机页可以暂停、恢复及关机。点击主机的「保存并关闭」等到返回关机页，下次启动将恢复。直接退出、系统终止进程或重载页面会丢失未保存的更改。清除应用数据会清空脚本库。

## 边界
不申请 Android 权限，无网络中继、宿主命令接口、共享磁盘、9p 或目录挂载。guest root 只在虚拟机内有效。用户主动发送的命令与脚本对客体可见。不要在脚本里放密码，不要把它当作恶意软件分析沙箱。模拟器、WebView 和脚本库仍依赖宿主系统，资源耗尽等风险仍存在。

## 构建
本仓库不含预构建的客体镜像、APK 或签名密钥。请先完成下方的客体构建。使用 Java 21、Python 3、Apktool 2.9.3 和 Android apksigner。将环境变量 APKTOOL 与 SIGNER 分别设为两个 jar 的绝对路径，KEY 指向自己的签名密钥库，PASSFILE 指向本地密钥库口令文件，运行 sh build.sh。签名前会执行 align.py，签名后 verify.py 复核所有未压缩条目及资源内容。未附私人密钥，不同签名的包不能直接互相覆盖。

## 生成客体镜像（必需）
在 v86/ 和 external-sandbox-v86/ 中分别解包 npm 的 v86@0.5.494 与 external-sandbox-v86@0.4.0，保留各自的 package/ 目录，运行 python3 prepare.py 下载并校验依赖、生成 app/assets/images.js。也可以按 python.sha256 中的文件名将 PYTHON-PACKAGES.txt 所列 Alpine 包放入 deps/，运行 sha256sum -c python.sha256 验证，若镜像更新请从对应历史版本获取，随后运行 python3 pack.py。该脚本验证上游资源摘要、重新生成精简 initramfs 及 images.js。运行脚本 init 和 sidrun 为原始文本。测试使用 Python Playwright 和 Chromium，CHROME 环境变量指向可用的 Chromium。在构建后分别运行 python3 testui.py、python3 integration.py、python3 scenarios.py。

## 来源与授权
原创部分采用 WTFPL v2。第三方代码、镜像、库、固件及图标保留其各自许可，参见 app/assets/notices.js、v86.txt 和上游 PROVENANCE.md。本地生成的 images.js 含第三方二进制资源，请勿直接提交。此包为个人测试和开发提供，未包含 Linux、Bash、BusyBox 等第三方组件的全部对应源码。公开分发二进制前需补齐相应源码与授权材料。

## 2.1 工具
主机页提供四项快捷入口。工具页提供 APK 清单检查、SHA-256、Base64、JSON、时间戳和 Linux 常用命令。Android 文件选择器提供手动选择的文件，在宿主 WebView 中读取，未传入客体。APK 工具面向单个安装包，仅读取清单与 ZIP 元数据，不验证签名、查毒或运行应用。请勿使用恶意样本。终端粘贴多行命令可确认转入脚本编辑器，检查后手动运行。


## 3.0 使用提示
- 主机 → 虚拟机与快照。关机时可切换三套环境，一次运行一个。每台各一份进度和一份独立备份，均在该应用本地，未加密导出、跨设备迁移和跨版本兼容都不提供。恢复独立备份会替换上次进度。需要回到空白环境时，关机后重置进度。内存及工作盘上限仅在没有进度及备份时可选。工作盘是 tmpfs，文件与内存随快照一起保存，写满内存可能导致客体进程退出。
- 编辑器提供基础关键词着色、行号与自动缩进。草稿由三台环境共享，单次脚本 16 KiB。在 Bash 提示符下运行，Python 交互模式可用 exit() 返回。未集成 pip 或安卓运行环境。
- 文件管理器通过 ttyS1 和 guest.py 操作客体 /work。每个目录最多显示 150 项，文本 16 KiB，跳过符号链接。通过 ••• 可打包 tar.gz，解包仅限普通目录和文件，最多 500 项、展开后 16 MiB。只处理可信文件。首次运行 Python、文件管理及归档可能较慢。
- 资源监视器显示 Linux 客体数据，内核可用内存小于分配值。日志只显示当前终端缓冲区。设备信息来自 WebView，显示的屏幕像素为估算。APK 检查可查看组件计数及首个支持的 v2/v3 签名块内首张证书的指纹，未验证签名及身份。
- 应用不要求 Android 权限。WebView 内存、CPU 和本地存储均使用手机资源。不要使用恶意样本或存放敏感信息。第三方包清单见 PYTHON-PACKAGES.txt。本仓库为公开发布版本。
