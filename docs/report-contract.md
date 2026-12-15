# 报告数据与设计接口

`data.json` 是分析记录，不规定页面结构。先用 `--validate` 核查，再根据本次目标编写全新的私密设计稿。生成器只负责校验、绑定和本地交互，不调用模型。

## 词频与覆盖

将证据包的 `dataQuality` 原样复制到 `methodology.quality`。其 `frequencyMode` 必须与 `--word-source` 匹配，旧版带词频数据可省略。生成器在所有输出之前核对模式和证据。

- `frequency` 使用下文的 `词(频次)` 标签。
- `presence` 使用原词（如 `需求`）。所有证据、分组、命中词、公开词都省略次数和括号。人物候选的 `freq` 也必须为空或省略。私密报告会补充数据限制，公开素材的 `freq` 为 `null`，只允许展示词条、覆盖和可核实的问题。

## 数据约定

- `meta.schemaVersion` 为 2，`meta.uniqueEntries` 取标准化后的去重词条数。可保留生成时间和源文件名供本人回查。
- `profile` 含 `headline`、`disclaimer`、`role`，可加 `narrative`。角色含 `label`、`status`、`evidenceLevel`。仅用户明确认可后使用 confirmed。
- `insights` 是非空数组。每项含唯一字符串 `id`、`type`、`title`、`claim`、`status`、`evidenceLevel`、`supportingEvidence`、`counterEvidence`、`alternativeExplanation`、`limitations`、`reflectionQuestion` 和布尔值 `public`。支持证据、反证和局限分别为字符串数组。支持证据用 `词(频次)`，反证可为具体保留意见。缺少支持时使用 insufficient，避免用推断填空。
- 状态取 inferred、confirmed、rejected、insufficient。强度取 strong、medium、weak、insufficient。
- `signals.industries` 和 `signals.functions` 是数组。每项含 `name`、`strength`（扫描器的 relativeStrength，范围 0–100）、`evidenceLevel`、`evidence`（词频标签数组）。可选 `languageMap.groups` 按 name 分组，items 为词频标签数组。
- `opportunities` 为主题数组。每项含 `topic`、`visibilityLevel`（visible、partial、low）、`evidenceLevel`、`observedTerms`、`unseenTerms`、`limitation`。两个 terms 字段都是数组。观察项只引用实际词条，推荐用 exact 模式生成可直接核对的词频。可加 `reflectionQuestion` 和 `action`。
- `actions` 为行动数组，每项含 `title` 和 `detail`。无相关主题或行动时相应数组可为空。
- 可选 `people.candidates` 为原词对象数组，如 `[{"word":"老陈"},{"word":"周老师"}]`。生成器按词库核对原词，去重并取回词频。手填的 `freq` 必须与词库一致。候选自动从公开素材中过滤，其他写法也要加入 `privacy.sensitiveWords`。
- `privacy.publicWords` 为允许公开的词频标签数组，默认空。公开岗位、文案和称号分别取 `publicRole`、`publicHeadline`、`publicTitle`。用 `showPublicTitle: false` 禁用称号。只选用 public 为 true 的推断或确认项，指定 `publicInsightIds` 时再取交集，空数组关闭全部洞察。
- `methodology.quality` 取证据包的 dataQuality，`methodology.limitations` 为非空字符串数组。

## 私密 HTML 设计稿

交付给 `--report-design` 的文件是 HTML 片段。使用自己的 `<style>`、语义标签、内联 SVG 和原生折叠交互。文档外壳、编码、视口和本地反馈脚本由生成器提供。不要写 html/head/body、JavaScript、表单、外部链接、外部资源或 CSS 导入。页内锚点可用。

在文本节点用双花括号引用字段。数组从 0 开始，字符串数组可整体引用或逐项引用，值会转义。状态和证据等级自动转换为中文。引用不能放进属性或样式。标题、分组、阅读顺序和图形均由作者决定，不能手写虚构词频。下表约束信息覆盖，不指定位置或版式。

| 范围 | 引用 |
|---|---|
| 全文至少一次 | `{{meta.uniqueEntries}}`、`{{profile.disclaimer}}`、`{{methodology.limitations}}`、`{{exportFeedback}}` |
| 每条洞察（将 0 换为相应下标） | `{{insights.0.claim}}`、`{{insights.0.status}}`、`{{insights.0.evidenceLevel}}`、`{{insights.0.supportingEvidence}}`、`{{insights.0.counterEvidence}}`、`{{insights.0.alternativeExplanation}}`、`{{insights.0.limitations}}`、`{{feedback.0}}` |
| 按需选用 | `{{profile.role.label}}`、`{{signals.functions.0.strength}}`、`{{opportunities.0.limitation}}`、`{{actions.0.detail}}` 等 |
| 人物候选 | 仅 `{{people}}`，自动折叠，无候选时省略 |

将 `{{people}}` 单独放在允许块级内容的容器中。词频可用时按词频降序列出称呼，只有词条时按字面排序。可用 `[data-ime-people]` 和 `[data-ime-person]` 调整样式。给长称呼、可选链接和复制提示留空间。

「分享给他」展开当前称呼的微信文案预览，点击「复制微信文案」才写入剪贴板。文案只含当前称呼、技能名和问句，勾选后附上固定的项目地址。剪贴板不可用时提示手动复制。不会联系微信、发起网络请求或把名单写入校正记录。

禁止引用 privacy、源文件路径和人物原始记录。若使用主题、角色或图形，请在相邻正文中说明相应局限。程序可核对字段和词频，文案、可读性与图形比例由作者复核。

用 `[data-ime-feedback]`、`[aria-pressed="true"]`、`[data-ime-export]` 自定义交互外观。校正以报告内容摘要区分，浏览器允许时保存在 localStorage。导出文件只含版本、时间、洞察 ID 和本人选择，仍应私密保存。校正不会自动改写源数据。
