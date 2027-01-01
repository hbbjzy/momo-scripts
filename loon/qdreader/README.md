# 起点读书签到

原作者：Yuheng0101/X（★1,097，无许可证），出处 https://github.com/Yuheng0101/X/tree/main/Tasks/QDReader ，摩卡移植到本仓库，仅个人使用。

## 风险提示

`qdreader.js` 为混淆代码（base64 + RC4 加密载荷，运行时 eval，内层 javascript-obfuscator 混淆），无法从源码审计 Cookie 是否只存本地、请求是否只发 `h5.if.qidian.com`。2027-01-01 已告知用户，用户明确回复「接受风险，继续移植」后移植。脚本原样保留，未改写。

## 功能

多账号自动签到（Cookie 按 uid 存本地），默认仅签到 + 领取奖励。激励任务 / 每日任务 / 每日抽奖 / 每周兑换 / 章节卡片 / 大咖荐书为可选开关，默认关（Loon 插件 Argument 按钮；QX 版需 BoxJs 配置对应 QDREADER_* 变量）。

## 用法

- Loon：订阅 `loon/qdreader/qdreader-sign.plugin`，开 MITM，打开起点 App → 我的 → 福利中心抓 Cookie，每天 02:11 自动签到。
- QX：导入 `qx/qdreader/qdreader-sign.snippet` 重写，开 MITM 抓 Cookie；定时任务可能需手动添加（见 snippet 内 task_local）。

未真机验证。
