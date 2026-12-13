# SAIL by SLAI

[在线预览](https://zhichao-chang.github.io/smart-education-web/) · [手表](https://zhichao-chang.github.io/smart-education-web/#watch) · [耳机](https://zhichao-chang.github.io/smart-education-web/#audio)

学生个人学习工作台的交互原型。网页使用虚构学习档案和本地样题。GitHub Pages 从 main 分支的 docs 目录发布。

## 学生创作和练习

在首页输入「Unit 6 每天 5 词，先选义再例句填词」，核对预览后保存。可以继续用一句话调整，例如「改成耳机版，先听昨天错的词，停顿五秒再读例句」。五年级上册 Unit 6 包含 16 个环境主题词和自编例句。词目参考[同步词汇资料](https://zy.21cnjy.com/25742702)，未核实具体学校教学进度。

- 平板支持多步练习和例句填词。手表用翻卡自评。耳机与玩偶音响支持听练、留白和跟读。设备均为网页交互预览。
- 错题优先读取当前学生同一资料的已完成题组，后续答对就移出待练列表。听完后可自评，单纯播放不计入答对。
- [共创社区](https://zhichao-chang.github.io/smart-education-web/#commons)支持试用、收藏、改编、建议信息和撤回。每页最多 6 个方法，收藏没有公开计数。试用不记成绩。
- 同一浏览器的学习空间共用书架，个人数据存放在该站点的 localStorage。切换空间不需要密码，适合虚构数据和可信设备。不同浏览器用方法链接导入，后续更改和撤回不会同步。链接只携带最近 6 代内置练习配置、匿名标识与使用场景，接收者可再分享。导入的个人资料或 GPT 新编题目需要换成内置资料再分享。

## 本地 GPT 创作

GitHub Pages 运行本地规则引擎。需要 GPT 时，在电脑安装 Node.js 24.5 或更高版本，将 OPENAI_API_KEY 保存在环境变量或项目根目录的 .env，运行以下命令。macOS 也可双击 tools/start.command。

```sh
node --use-env-proxy --env-file-if-exists=.env tools/studio.mjs
```

打开 http://127.0.0.1:8786/ 。确认「用 GPT 创作」或「用 GPT 调整」后，本机服务将需求文字与可选的内置练习配置发给 OpenAI。每次生成会产生 API 费用。默认模型为 gpt-4.1-mini，可通过 SAIL_MODEL 指定支持结构化输出的模型。返回的资料可先逐条核对再保存。生成结果仅作为练习配置和题目使用。不要在需求里填写学生身份信息。服务监听本机回环地址，每分钟最多处理 6 次生成请求。

用 `npm test` 运行无需 API 的测试。静态模式可用 `npm run dev` 启动。
