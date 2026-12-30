# momo-scripts

摩卡为 momo 维护的脚本仓库。Loon/QX 远程订阅，更新后自动拉取新版。

## 分类
- `loon/cmcc/` 中国移动签到 Loon 版（签到+AI豆任务+拓展+周三充值日+AI豆苗+兑换，评价/秒杀默认关）
- `qx/cmcc/` 中国移动签到 QX 版
- `loon/smzdm/` 什么值得买签到 Loon 版（签到+领奖）
- `qx/smzdm/` 什么值得买签到 QX 版
- `docs/` 说明文档

## 订阅地址
- 中国移动 Loon 插件: https://raw.githubusercontent.com/hbbjzy/momo-scripts/main/loon/cmcc/cmcc-sign.plugin
- 中国移动 QX 重写: https://raw.githubusercontent.com/hbbjzy/momo-scripts/main/qx/cmcc/cmcc-sign.snippet
- 什么值得买 Loon 插件: https://raw.githubusercontent.com/hbbjzy/momo-scripts/main/loon/smzdm/smzdm-sign.plugin
- 什么值得买 QX 重写: https://raw.githubusercontent.com/hbbjzy/momo-scripts/main/qx/smzdm/smzdm-sign.snippet

## 说明
- 中国移动每天 08:05、什么值得买每天 08:10 自动签到；凭证只存手机本地，不进仓库
- 中国移动原脚本 ZenmoFeiShi/Qx，任务逻辑移植自 mli84/cmcc-auto-checkin
- 什么值得买逻辑移植自 hex-ci/smzdm_script；首次需开 MITM 在 App 签到页手动签到一次抓 Cookie+sk
- 使用抓包接口可能违反平台规则，风险自担
