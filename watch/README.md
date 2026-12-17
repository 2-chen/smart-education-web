# SAIL 腕上三题 · Windows 测试版 v3

适用微雪 ESP32-S3-Touch-AMOLED-2.06 和 2.06-EN，410 × 502 AMOLED、32 MB Flash、8 MB OPI PSRAM。请核对订单型号。其他 2.06 英寸手表即便芯片相同，也可能使用不同的引脚。

**到货前先体验**　解压 Windows 测试包，用浏览器打开根目录的 Preview.html。它直接使用固件渲染的画面、触控区域和英语音频。示例固定为三道题，单科各演示一张翻卡。预览不需要安装 Node.js，也不能连接、清除或更新手表。

**本版变化**　重新绘制首页、练习、小结和设置，支持按下高亮、松开确认、左边缘右滑返回和中途续练。保留平板错题接力、听音选义、数学解法、换位补练与亲子讲解。详见 [设计调研与实机验收清单](RESEARCH.md)。

## 从仓库直接使用

从 GitHub 下载并解压完整仓库。在电脑上双击 watch/Preview.html 可直接预览。烧录时保留根目录下的 `docs/`、`tools/` 和 `watch/`。双击 **`watch/windows/Start.cmd`**，或在仓库根目录运行 `node watch/connect.mjs`。手表专用配对台也能打开网页家长端、教师端及学生端，联动演示请从同一个配对台生成链接。原有 `tools/connect.mjs` 继续提供原版网页配对台，两台服务的数据互相独立。

| 位置 | 用途 |
| --- | --- |
| [windows/](windows/) | 已编译的 USB 和 OTA 固件、校验清单、启动和更新脚本 |
| [SAIL/](SAIL/) | 手表界面、触摸、音频、网络与更新源码 |
| connect.mjs、connect.html | 本机浏览器烧录、USB 配网和学生绑定 |
| watch.mjs、sessions.mjs | 复用原项目题库和会话的手表接口 |
| [vendor/](vendor/) | 离线浏览器烧录工具和依赖许可 |
| [tests/](tests/) | 设备协议测试和桌面渲染测试 |

![手表固件桌面渲染预览](preview.png)

## 到货后第一次烧录

**烧录会覆盖出厂系统、应用和设置。** 先体验出厂功能并备份要保留的数据。仅连接这块手表，使用支持传输数据的 Type-C 线，保持供电，关闭其他串口监视器。微雪的出厂恢复入口见下文。

1. 安装 Node.js 22 或更新的 LTS 版本 https://nodejs.org/zh-cn/download 。完整解压 Windows 测试包到本地文件夹。测试包已带固件和烧录工具，无需 Arduino IDE、Python 或 npm install。
2. 双击仓库的 watch/windows/Start.cmd 或独立测试包根目录的 Start.cmd。保持窗口打开，把显示的整行 http://127.0.0.1 开头、含 /connect# 的地址复制到本机 Chrome 或 Edge。该地址有管理权限，请勿分享。
3. 展开顶部“微雪 2.06 英寸手表 · 首次 USB 烧录”，点“选择 USB 串口并烧录”。确认提示后选手表的 USB JTAG/serial 端口。程序检查 ESP32-S3 与 32 MB Flash，写入后核对校验值。这个检查无法识别同芯片、同容量的其他型号。
4. 等到写入校验完成。若未自动启动，拔线后重新上电。有电池时可长按 PWR 约 6 秒关机，再单击开机。看到“腕上三题”即启动成功。

## 操作与偏好

- **轻点**　按住按钮会高亮，松开时确认。滑出按钮或明显拖动可以取消。熄屏后第一次触摸仅用于唤醒。
- **返回**　点左上角返回键，或者从屏幕左侧边缘向右滑。同步和写入固件时返回操作会暂时禁用。
- **继续**　从练习中回首页后，点原入口即可继续。腕上三题会显示“继续”，单科会显示绿色播放标记。换科会让你确认是否结束当前组。重启、重新绑定或清除连接会丢弃未完成的一组。
- **系统设置**　点“屏幕亮度”依次切换低、中、高。打开“静音练习”会直接显示单词。打开“减弱动效”会关闭切页动画。三项偏好在重启后保留，清除连接时一同重置。
- **小结**　环形分段按题目顺序显示，薄荷绿表示首答正确，淡紫表示补练答对，橙色表示还需复习。下面另有数字统计。

## 先离线练一轮

1. 点“腕上三题”。英语先选“听发音”或“看单词”，再选中文意思。数学直接选结果。选择后显示例句或解法，点“下一题”继续。点左上角可先回首页。
2. 首轮结束，错题各再试一次。正确选项会换位置。小结会分别统计首答和补练。
3. 点“讲一讲”把一道题讲给家人听，点“看提示”核对。这个环节不录音、不额外计分。
4. 首页下方的“每日单词”和“小数乘法”保留翻卡自评。题库沿用网页演示班的 Unit 6 环保词汇和小数乘法，共 16 词、64 道算式。
5. 未绑定时，手表把错题标记和轮换位置保存在本机。重启后新一轮优先练错题，不恢复答题中途的页面。配对后不会补传。清除连接会同时清除离线记录。

约一分钟无触摸会黑屏，轻触一次唤醒。已连接的 Wi-Fi 在黑屏时仍然工作，续航待实测。

## 通过 USB 配网，之后通过 Wi-Fi 联动

1. 手表使用 2.4 GHz Wi-Fi，电脑可用同一路由器的网线或 5 GHz。避免访客网络、校园认证页和设备隔离。只在可信专用网络上允许 Node.js 通过 Windows 防火墙。
2. 在配对台选择电脑的局域网 IPv4，点“开启局域网”。可用 ipconfig 核对当前网卡，避开 VPN 和虚拟网卡。
3. 选择“学生设备 → 五年级三班 → 小禾 → 学习手表”。往下找到“连接微雪手表”。输入 Wi-Fi 名称和密码，点“通过 USB 配网并绑定”，选择串口。此操作自动签发一次性票据，真机不用扫码。重新绑定同一网络时两栏可同时留空。
4. 确认配对台显示“学习手表 在线”。有电池且电量充足时可以拔下 USB。保持电脑和配对台运行。新练习按演示班学生的进度和错题选题，本组题数可能少于离线模式。
5. 想看回传结果，可在配对台为同一个学生单独创建家长窗口。答题后核对成长报告，再试暂停和恢复手表。教师开始课堂或学校暂停时，手表也会暂停。
6. 绑定后断网会暂停并重试，提交后等到确认才计分。主机会话最长 4 小时。关闭局域网、服务重启或过期后，通过 USB 重新绑定。若要退出演示，先在主机断开设备，再在表上点“系统设置 → 连接与更新 → 清除连接 → 确认清除”。

配对台用 HTTP 明文传输，仅用于可信局域网和虚构演示学生。Wi-Fi 名称和密码从浏览器通过 USB 写入手表，成功绑定后与会话凭据一起保存在设备 NVS 中，未启用 Flash 加密。演示班数据保存在电脑内存，服务退出即清除。不要用于真实学生数据。

已绑定时，“腕上三题”优先选未订正错题、到期复习，再补新题或巩固题。页面会显示“平板错题”等来源。补练也计入网页练习记录，首答正确率单独在表上显示。

## 无线更新

旧版升级时，请用新版 Update.cmd 推送固件。旧配对台仅支持翻卡，看到“需新版配对台”时，关闭旧服务，运行新版 Start.cmd 并重新通过 USB 绑定。关闭服务会清空本次演示记录。

1. 先完成一次绑定。拿到新版完整测试包后将它解压到新目录。维持手表供电和 Wi-Fi，不必关闭当前配对台。
2. 在表上点“系统设置 → 连接与更新 → 无线更新”，查看 IP 和本次的 12 位更新码。手表在此页才会监听 TCP 3232，3 分钟无人连接即关闭。
3. 双击**新版**仓库的 watch/windows/Update.cmd 或测试包根目录的 Update.cmd，输入表上的 IP 和更新码。只发送应用镜像。请勿断电，等待进度完成和自动重启。也可用同一版测试包验证无线更新。
4. 输错更新码或中断后，重新打开更新页获取新码。验证采用 HMAC-SHA256 和整包 SHA-256，写入备用分区后再切换。只使用可信来源的测试包。更新码用于授权本次传输，不提供发布者签名或启动失败自动回滚。改变分区表或无法启动时用 USB 重刷。

## 常见问题

- 没有串口时，按 Win + X 查看设备管理器，换一条数据线。按住 BOOT 重新接入 USB，松开后再次选择出现的端口。下载模式烧录后重新上电。
- 首次烧录入口不出现时，请确认解压了完整的测试包。仓库已包含编译好的镜像和浏览器烧录模块，请检查 watch/windows 和 watch/vendor 是否完整。GitHub Pages 上的网页预览不能烧录设备。
- 反复显示重连时，确认配对台仍在运行，重新选择正确的 IPv4 并通过 USB 绑定。如配对台已关，手表仍可从暂停页进入“连接与更新”。
- 手动救援可用乐鑫工具将 watch/windows/SAIL-USB.bin 写入 0x0。SAIL-OTA.bin 只供更新脚本使用，不能写入 0x0。
- 出厂演示恢复 https://docs.waveshare.net/ESP32-S3-Touch-AMOLED-2.06/Firmware-Flashing/ 。官方在线恢复会擦除整片 Flash。
- 开发板说明 https://docs.waveshare.net/ESP32-S3-Touch-AMOLED-2.06/Arduino 。

## 从 GitHub 源码构建

以下供开发者在源码仓库根目录使用。Windows 测试包无需执行这些操作。Linux 工具链使用 Arduino CLI、Node.js 22+、Python 3、Pillow、CairoSVG、含 flite 的 FFmpeg、fonts-noto-cjk 和 GNU coreutils。设置 NOTO 可指定 NotoSansCJK-Regular.ttc 和 NotoSansCJK-Bold.ttc 所在目录。

```bash
git clone https://github.com/waveshareteam/ESP32-S3-Touch-AMOLED-2.06.git ../waveshare-206
git -C ../waveshare-206 checkout 3de8684cc3b27a8b6aa920157ecf399287528181
export WAVESHARE="$(realpath ../waveshare-206)"
export ARDUINO_BOARD_MANAGER_ADDITIONAL_URLS=https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli core update-index
arduino-cli core install esp32:esp32@3.2.0
node --test watch/tests/watch.test.js
python3 watch/assets.py
python3 watch/tests/preview.py
python3 watch/tests/demo.py
g++ -std=c++17 watch/tests/controls.cpp -o watch/build/controls-test
watch/build/controls-test
g++ -std=c++17 watch/tests/study.cpp -o watch/build/study-test
watch/build/study-test
bash watch/build.sh
python3 watch/pack.py
```

输出文件在 watch/windows，完整包在 watch/build/SAIL-Watch-Windows.zip。在仓库根目录运行 npm test --prefix watch 验证手表协议。先运行 npm ci，再运行 npm test 验证原网页。demo.py 为小端桌面系统生成独立的 watch/Preview.html。preview.py 使用 g++ 编译桌面渲染测试并写入 watch/preview.png。

## 实现与资料

- 界面采用与 docs/app.js 的 watch() 对应的翻卡流程、SAIL 标志及为 AMOLED 设计的深色主题。固件直接绘制 RGB565，使用微雪 Arduino_GFX、CO5300 和 FT3168。英语读音由 FFmpeg 的 Flite slt 合成。数学解法从题目中的两个因数生成。暂未支持自建题库、创作台应用和其他型号的手表。
- /sync 增加 watch=1 的精简 JSON 消息。设备和服务器以题库摘要校验行号，沿用现有的自评、时间额度、暂停与重复提交保护。修改演示题库后请重新生成素材并升级固件。
- es8311.c、es8311.h、es8311_reg.h 来自上方固定版本的 examples/arduino/examples/08_ES8311，遵循 Apache-2.0，见 LICENSE-ES8311。Noto 字体许可见 LICENSE-font。vendor/esptool.js 对应 Espressif esptool-js 0.7.1 的原始 bundle.js。可使用 npm ci --prefix watch --ignore-scripts 安装锁定版本并与 watch/node_modules/esptool-js/bundle.js 比较。
- 验证范围为交叉编译、镜像检查、桌面渲染、模拟串口和网络协议。实机屏幕、触摸、音频、供电、Windows USB 写入和 OTA 重启仍需到货后验证。
