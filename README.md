# 数学自习室 · 人工智能数学基础

[打开 GitHub Pages 网站](https://tdzr-lyh.github.io/ai-math-study/) · [手机扫码](study/GitHub二维码.png) · [原同步网址](https://math-study-2632368.tdzr522lyh.chatgpt.site/) · [离线版](study/index.html)

复习内容按教材目录整理，共 13 章、43 节、75 个细目和 86 道原创题，跳过编程操作。第 5、6 章各有速览。第 7 章部分内容对照了出版社样章，其余章节未核对教材全文。

## 使用

- 任何人都可以打开在线版浏览和做题。游客进度保存在当前浏览器中，共用设备上的其他使用者也能看到本机游客记录。
- 点击「登录同步」，在手机、平板和电脑使用同一个 ChatGPT 账号。掌握进度、最近学习的小节、答题结果、错题及复习范围按账号保存。提交后等到「已同步」再切换设备。另一端回到前台时立即拉取，停留在前台时约每 5 秒检查更新。
- 进度不一致时，点开两台设备的同步面板，先核对账号标识尾号，再点「立即同步」。如果显示「等待重试」，请在原设备上恢复联网并打开网站，等未上传的记录同步完成。
- GitHub Pages 上点「登录并连接设备」，确认使用自己的 ChatGPT 账号，再点「确认同步并返回 GitHub」。每台设备单独连接，有效期 30 天。可在同步面板「断开本机同步」。仅在个人设备上授权，勿将浏览器存储内容发给他人。
- 登录后可选择「合并本机游客进度」，只补充云端尚未记录的项目。
- 离线版请下载 `study/index.html` 后用浏览器打开。进度仅保存在当前浏览器中。需要迁移时，在离线版点击「手机同步」导出文件，再在在线版点击「已同步」导入。
- GitHub Pages 从 `main` 的 `docs/` 目录发布。原站点提供账号授权和进度接口，个人记录保存在原 D1 数据库。修改服务端代码需单独发布。其他仓库的副本需要配置自己的服务地址、允许的网页来源和返回地址。

## 编辑和构建

使用 Node.js 22.13 或更高版本。可编辑的知识点、公式、例题与练习在 `study/` 的四个文本文件里。以下命令从仓库根目录执行。

```sh
npm --prefix study ci
npm --prefix study run build
```

构建会检查章节编号、题目结构和公式，并生成 GitHub Pages 版 `docs/index.html`、离线版 `study/index.html`、原站版 `public/study.html` 和服务端章节清单 `db/sections.json`。样章文件位于 `public/sample.pdf`。

## 本地预览同步版

首次运行时安装依赖，构建服务并初始化本地测试数据库。

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_careless_tyger_tiger.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_spotty_betty_brant.sql
npm run dev -- --host 127.0.0.1
```

后续启动只需最后一条命令。使用终端显示的本机地址预览。进度合并逻辑位于 `app/progress.ts`，表结构位于 `db/schema.ts`。本地预览使用测试身份和本地数据库，与正式账号的进度互相独立。
