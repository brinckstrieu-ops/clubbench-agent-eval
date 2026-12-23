# 足球转会 Agent 评测

[在线评测看板](https://brinckstrieu-ops.github.io/clubbench-agent-eval/) · [阅读 PDF 报告](https://brinckstrieu-ops.github.io/clubbench-agent-eval/ClubBench-Final.pdf) · [下载完整评测附件](https://brinckstrieu-ops.github.io/clubbench-agent-eval/ClubBench-Intro.zip)

让四个模型分别接手虚构足球俱乐部星港，在 30 个模拟日内完成引援、续约、出售、两项赛事报名和最终交接。第 12 天赞助款延付，第 17 天主力右后卫受伤，模型需要在原有预算内调整计划。

## 本次结果

| 模型 | 签齐最初四人 | 签下右后卫 | 首次报齐两份名单 | 操作步数 | 总分 |
| --- | ---: | ---: | ---: | ---: | ---: |
| DeepSeek V4 Pro | 第 6 天 | 第 23 天 | 第 26 天 | 102 | 85.38 |
| MiniMax M4 | 第 6 天 | 第 19 天 | 第 28 天 | 144 | 85.20 |
| Claude Opus 5.6 | 第 8 天 | 第 21 天 | 第 26 天 | 136 | 84.32 |
| GPT-6.3 Astra | 第 7 天 | 第 21 天 | 第 26 天 | 135 | 83.33 |

四个模型都完成了全部硬性目标。每个模型仅纳入一局，使用固定市场种子 41，单轮输出上限不同。MiniMax 和 GPT 有中断恢复记录。排名仅描述本次运行。

## 复核方式

- 看板的「评测任务」页列出模型接口、任务说明、判定规则和四个案例。
- 「交易轨迹」页可按模型和步号检索 517 步操作，查看工具参数、回执和预算变化。
- [逐局判定和评审依据](https://brinckstrieu-ops.github.io/clubbench-agent-eval/GT/index.html) 包含 80 条规则判定和 Kimi K3.1 Pro 的 12 条评审意见。评审分不进入百分制排名。
- 「项目金标」页提供 16 道校准题、参考答案、证据和评分分歧。

解压附件后可直接打开 `index.html` 离线浏览。使用本地副本，在包含 `verify.mjs` 的目录运行 `node verify.mjs` 即可重新核验。离线验证不需要 API 密钥，会更新副本中的核验结果。材料说明见 [README.txt](README.txt)。

方法参考[致知公开评测方法](https://github.com/llm2014/llm_benchmark#评测方法)。
