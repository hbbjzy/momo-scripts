# 中国移动签到任务移植说明

来源：mli84/cmcc-auto-checkin（Python）→ 现有 QX/Loon JS。请求只发 `*.10086.cn`，无外传。**未真机验证**，以下均为代码移植 + `node --check` 语法通过 + 无 CK 路径冒烟测试。

## 已移植（默认开）
- AI豆任务（--tasks）：taskList/taskInfo/finishTask/getTaskAward，含开放平台握手（hlwyxhdhub getOneTaskInfo→openFinish）、status=1 补领、外部合作区跳过、公众号任务放弃。jumpUrl 到访只允许 wx.10086.cn（原版允许外域，此处按只发10086收紧，外域任务可能完不成）。
- 拓展活动（--games）：周六游戏中心/追剧领福利/玩游戏抽话费三活动各自 SSO 换票、打卡、diyTask 代币任务、diyLottery 抽奖（窗口：周六12点后/周日，北京时间）。
- 周三充值日（--wed）：HLWHD 独立会话、任务三级回退（直报→jt握手→补报）、抽拼图、集齐领取。黑名单 yqyh/czhf/llym/dlhd 跳过。
- AI豆苗（--seed）：dev.coc.10086.cn，coc3 ticket 先试现有凭证、失败 autoLogin 现签（mint 现保存完整 Set-Cookie 串为 coc3Ticket）、探活、签到防重、浏览/分享任务、领气泡、阳光值汇总。
- AI豆兑换（gold）：四档顶格、库存>100、最多8轮；修正原版失败重选同档问题（加排除名单）。

## 默认关（开关在脚本顶部 CMCC_MODULES）
- `rate:false` 评价有礼满分评价；`rateExchange:false` 评价币兑换。活动 2026-12-31 结束，注意时效。
- `seckill:false` 签到页秒杀：校时/选场/最多6发；距开抢>120秒退出（QX/Loon 不能长驻，需 cron 提前1-2分钟触发）。
- `wedSeckill:false` 周三秒杀：仅开关占位，长驻等待未移植，打开也只会提示跳过。

## 未移植
- 追剧「看精彩视频」任务：接口在 v.cmcc-cs.cn，非10086域名，按只发10086要求跳过（拓展活动其余部分照常）。
- 话费余额查询、流量 Widget、辽宁专属：不在本次范围。

## 需真机验证
- 各活动 SSO 换票（jwt 跨 hub）、HLWHD cookie 落名、AI豆苗截断/完整 ticket 能否换 token、dev.coc.10086.cn 在 QX/Loon 的 TLS 连通性、任务完成判定与到账。
- 每模块独立 try/catch，失败只进汇总通知，不影响主签到。结果汇总一条通知。
- MITM 新增主机名 dev.coc.10086.cn（plugin/snippet 已更新）；任务超时改 300 秒。
- 凭证状态复用原 $prefs 结构，新增字段：coc3Ticket、seedLastSignDate、seedLastSignCount。
