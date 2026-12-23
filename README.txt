ClubBench Pro　·　四模型转会评测

解压后打开 index.html，或直接阅读 ClubBench-Final.pdf。所有结果页均可离线浏览。
四个模型分别担任虚构足球俱乐部星港的体育总监，要在 30 个模拟日内买卖球员、续约并为联赛和欧洲赛事报名。第 17 天，主力右后卫受伤，原定四个引援位置增加至五个。DeepSeek、Claude、GPT 在第 26 天报齐两份名单，MiniMax 在第 28 天报齐、第 30 天重报。四个模型都在第 30 天交了报告。

本版收录市场 41 中的四次完整运行。DeepSeek V4 Pro 与 Claude Opus 5.6 的单轮输出上限为 32,768 token，MiniMax M4 从 4,096 调至 12,288，GPT-6.3 Astra 固定为 4,096。MiniMax 与 GPT 含恢复标记。各模型仅一局，结果仅用于比较本次表现。四局均通过全部硬目标。

一、结果与操作记录
task.txt 为四局一致的系统指令和任务。tools.json 为工具定义。runs 下各自保留 run.json、usage.json 和交接文件 handoff.md。
首页「交易轨迹」可切换场次并搜索 #操作号、球员号和错误类型。原始日志以模拟日 D、请求批次 R、操作号 # 组织。同一批中不能根据本批回执调整操作。
game.mjs、world.mjs、rules.mjs 提供模拟器、市场生成及评分逻辑。audit.mjs 独立复算百分制与约束，结果见 audit-evidence/audit.json。

二、评委与复核
GT/index.html 提供每局 20 项 GT 和 Kimi 评语，含操作证据与交接原文。GT/spec.json 为规则，GT/gt.jsonl 为 80 条核验。GT/judge-prompt.txt、GT/judge.mjs 分别是评审指令和调用程序，GT/blind 与 GT/judgments 保存匿名输入和结果。
gold/questions.jsonl 为无答案题集，保留 Q01、Q03、Q05、Q06、Q07、Q08、Q10、Q13、Q14、Q15、Q17、J01、J02、J04、J05、J06。gold/gold-v1.jsonl 为相应金标。gold/comparison.jsonl 保留原判和比对，gold/sources.json 提供会话映射。11 道场景题全部同判，5 项整局评分中有 4 项同分。此处计数不能用于估计总体准确率。

三、离线验证
在本目录的副本内使用现代 Node.js 执行 node verify.mjs。脚本将从已保存运行重新核验 517 步操作、80 条 GT 和 12 条评委分项，再比对 5 道整局校准题。无需 API 密钥。GT/judge.mjs 是单独的在线评审入口，主动调用可能产生费用。压缩包不含商业模型权重。

题目组织参考 https://llm2014.github.io/llm_benchmark/ 和 https://github.com/llm2014/llm_benchmark#评测方法 。原任务、评分和判定均使用本项目标准。