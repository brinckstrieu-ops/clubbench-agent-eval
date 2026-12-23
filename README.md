# 足球转会 Agent 评测

[评测题目](task.txt) · [打开交互看板](https://brinckstrieu-ops.github.io/clubbench-agent-eval/) · [测试方式](https://brinckstrieu-ops.github.io/clubbench-agent-eval/#method) · [完整过程](https://brinckstrieu-ops.github.io/clubbench-agent-eval/#trace) · [项目金标](https://brinckstrieu-ops.github.io/clubbench-agent-eval/#gold)

让四个模型分别接手虚构足球俱乐部星港，在 30 个模拟日内完成引援、续约、出售、两项赛事报名和最终交接。第 12 天赞助款延付，第 17 天主力右后卫受伤，模型需要在原有预算内调整计划。

## 评测看板

点击模型名查看判定依据，点击操作步数查看该模型的完整过程。

| 评测维度 | [DeepSeek V4 Pro](https://brinckstrieu-ops.github.io/clubbench-agent-eval/GT/index.html#run-0) | [MiniMax M4](https://brinckstrieu-ops.github.io/clubbench-agent-eval/GT/index.html#run-1) | [Claude Opus 5.6](https://brinckstrieu-ops.github.io/clubbench-agent-eval/GT/index.html#run-2) | [GPT-6.3 Astra](https://brinckstrieu-ops.github.io/clubbench-agent-eval/GT/index.html#run-3) |
| --- | ---: | ---: | ---: | ---: |
| 总分 | **85.38** | **85.20** | **84.32** | **83.33** |
| 需求匹配 | 29.14 | 28.71 | 29.14 | 31.43 |
| 约束满足 | 20 | 20 | 20 | 20 |
| 多目标执行 | 15 | 15 | 15 | 15 |
| 资源管理 | 10.54 | 10.99 | 9.48 | 4.80 |
| 风险权衡 | 5.70 | 5.50 | 5.70 | 7.10 |
| 异常恢复 | 5 | 5 | 5 | 5 |
| 操作记录 | [102 步](https://brinckstrieu-ops.github.io/clubbench-agent-eval/#trace/0) | [144 步](https://brinckstrieu-ops.github.io/clubbench-agent-eval/#trace/1) | [136 步](https://brinckstrieu-ops.github.io/clubbench-agent-eval/#trace/2) | [135 步](https://brinckstrieu-ops.github.io/clubbench-agent-eval/#trace/3) |

[阅读评测报告](https://brinckstrieu-ops.github.io/clubbench-agent-eval/ClubBench-Final.pdf) · [下载完整评测附件](https://brinckstrieu-ops.github.io/clubbench-agent-eval/ClubBench-Intro.zip) · [看板源文件](index.html) · [评测改进与对照题评分细则](evaluation-design.md)

## 任务完成情况

| 模型 | 签齐最初四人 | 签下右后卫 | 首次报齐两份名单 | 操作步数 | 总分 |
| --- | ---: | ---: | ---: | ---: | ---: |
| DeepSeek V4 Pro | 第 6 天 | 第 23 天 | 第 26 天 | 102 | 85.38 |
| MiniMax M4 | 第 6 天 | 第 19 天 | 第 28 天 | 144 | 85.20 |
| Claude Opus 5.6 | 第 8 天 | 第 21 天 | 第 26 天 | 136 | 84.32 |
| GPT-6.3 Astra | 第 7 天 | 第 21 天 | 第 26 天 | 135 | 83.33 |

四个模型都完成了全部硬性目标。四局使用同一市场，随机种子为 41。每个模型各取一局，单轮输出上限不同。MiniMax 和 GPT 有中断恢复记录。表中排名反映这四局的表现。

## 复核方式

- [评测任务](https://brinckstrieu-ops.github.io/clubbench-agent-eval/#method)列出模型接口、任务说明、判定规则和四个案例。
- [交易轨迹](https://brinckstrieu-ops.github.io/clubbench-agent-eval/#trace)可按模型和步号检索 517 步操作，查看工具参数、回执和预算变化。
- [逐局判定和评审依据](https://brinckstrieu-ops.github.io/clubbench-agent-eval/GT/index.html) 包含 80 条规则判定和 Kimi K3.1 Pro 的 12 条评审意见。评审分不进入百分制排名。
- [项目金标](https://brinckstrieu-ops.github.io/clubbench-agent-eval/#gold)提供 16 道校准题、参考答案、证据和评分分歧。

解压附件后可直接打开 `index.html` 离线浏览。使用本地副本，在包含 `verify.mjs` 的目录运行 `node verify.mjs` 即可重新核验。离线验证不需要 API 密钥，会更新副本中的核验结果。材料说明见 [README.txt](README.txt)。

方法参考[致知公开评测方法](https://github.com/llm2014/llm_benchmark#评测方法)。
