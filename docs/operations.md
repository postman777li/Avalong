# 线上运行与维护

游戏入口：https://avalong.onrender.com 。本地 E:/Avalon；唯一仓库 https://github.com/postman777li/Avalong 。

## 免费资源与隔离

- Render：avalong / srv-dc96kvlg1s2s73ahch3g，Singapore，Docker，Free，单实例，自动发布关闭，健康检查/ready。2026-12-04实际控制台确认Free，无付费资源。
- Neon：独立avalong项目 bitter-waterfall-21661770，Singapore，production分支 br-soft-tree-biyi8wzk，Postgres18，Free plan。没有复用8cards或玩具大乱斗数据库与凭证。
- 原Render工作区已有一个免费Postgres，平台拒绝第二个免费库，因此使用新Neon免费项目；未升级、删除或修改旧项目。
- DATABASE_URL只保存在Render环境变量，不进入Git、分享链接或本说明。Docker设置NODE_ENV=production，端口使用Render的PORT，监听0.0.0.0。

## 玩家流程

4–10人：创建房间，复制邀请链接，朋友输入昵称加入；全员准备，房主开始。身份及查验各自私有，公开信息仅角色池、任务与合法记录。讨论使用朋友自选的语音工具。

刷新可恢复当前座位；进入大厅后必须手动点恢复，不能无条件自动拉回旧局。主动离开立即清除本机凭证，当前局取消，不计输赢，其他玩家回等待房间。房主离开自动转交。房主可取消无法继续的局，并在等待时移除离线玩家。

掉线暂停新动作，不判负。全员离线默认5分钟过期，维护每10秒运行；无Socket的HTTP连接约25秒无心跳后算离线。重开清空身份、线索与旧任务，重新洗牌。

## 数据和发布

生产表avalong_rooms保存完整私密快照、会话摘要、版本和成功请求ID。单实例串行处理动作，提交成功后广播。数据库故障不回退内存。现schema=1；不兼容规则升级要迁移，不能清空数据库强行重启。

发布前npm test、npm run build，确认没有朋友正在游戏。GitHub代码更新后，在本服务Manual Deploy中选择Deploy latest commit。只操作本服务，不要改toy-battle或8cards。Render免费服务休眠后的首次唤醒可能等待约一分钟。套餐额度以平台当前Free plan为准，额度不足时停止并告知，不自动购买升级。

## 验证工具

- npm test：规则与本地真实服务强制重启、过期等。
- node scripts/smoke.mjs https://avalong.onrender.com：六客户端完整公网对局。
- node scripts/restart-smoke.mjs https://avalong.onrender.com：建立四席、保存一张未揭露任务牌；出现READY_FOR_RESTART后在本服务重启/重新发布，待服务恢复后按回车，核对身份、秘密牌和请求去重。
- browser-companions.mjs仅供显式浏览器验收，不在产品内自动生成玩家。

测试数据不可公开打印座位凭证或身份快照；备份须保存在私密位置，不提交Git。自动客户端、浏览器模拟和真实异地设备分开记录。

## 圆桌单屏操作与自选角色

房间顶部“选角色”打开配置侧栏；房主可在“配置方式”切换默认/自选。正邪人数锁定，摩根固定，其余按同阵营与组件重复上限选取。点击应用后全员重新准备；这里只设置角色池，开局仍随机发身份。

对局全部主操作位于圆桌控制区；点玩家牌选队员/目标，再点击对应确认按钮。身份、线索、记录、规则和管理使用顶部工具打开，不需要滚动主页面。手机将操作区固定在同屏下半部分，所有座位仍可见。金色座位光晕、操作区、文字与浏览器标签页共同提示轮到自己；减少动画设置会关闭闪烁。

自选角色公网维护检查：node scripts/configuration-smoke.mjs https://avalong.onrender.com（创建独立测试房间并自动离开）。

## 2026-12-05 记录与讨论

“记录”默认打开任务总览，按最新任务在上方排列。每张卡片显示真实昵称、队伍、领袖、魔法持有者和公开结果；事件日志单独一个标签，关键队伍行突出显示。

最终讨论保留五分钟参考倒计时，但房主可随时点“结束讨论，进入最终任务”；其他玩家不能结束。提前结束是玩家授权的网页约定，不改变接下来的猎杀/指认规则，也不直接判定胜负。
