"""Bind an agent-authored offline HTML fragment without prescribing layout or CSS."""
import json
import re
import sys
from html import escape
from html.parser import HTMLParser

TOKEN = re.compile(r"\{\{([\w.]+)\}\}")
BLOCKED = set("""html head body script link base meta iframe frame frameset object embed form
                 input button select textarea template noscript title foreignobject animate
                 animatetransform set audio video source img image use""".split())
LABELS = {
    "inferred": "推断", "confirmed": "已确认", "rejected": "已否定", "insufficient": "证据不足",
    "strong": "强", "medium": "中", "weak": "弱", "low": "低可见", "partial": "部分可见",
    "visible": "较可见",
}


def check_style(value):
    if re.search(r"@import|url\s*\(\s*(?!#)|image-set\s*\(|https?:|file:|\\|\{\{", value, re.I):
        raise ValueError("样式只允许本地静态内容")


def people_panel(data):
    candidates = data.get("people", {}).get("candidates", [])
    if not candidates:
        return ""
    presence = data["methodology"].get("quality", {}).get("frequencyMode") == "presence"
    title = "我的输入法记住了谁？" if presence else "我常提到谁？"
    note = ("这份词库只有词条，无法判断提及频率。" if presence else
            "按词库词频从高到低排列。词频无法还原聊天或提及次数。")
    rows = []
    for item in candidates:
        word = escape(item["word"])
        count = "" if presence else '<small>词频 ' + str(item["freq"]) + '</small>'
        message = word + "，我用 IME Know You 翻了翻词库，发现连我的输入法都认识你了 😂 你的输入法认识我吗？"
        rows.append(
            '<li data-ime-person><div><strong>' + word + '</strong> ' + count + '</div>'
            '<details><summary aria-label="分享给他，' + word + '">分享给他</summary>'
            '<textarea readonly rows="4" aria-label="微信文案">' + message + '</textarea>'
            '<label><input type="checkbox"> 附上项目链接</label> '
            '<button type="button">复制微信文案</button> <span role="status"></span>'
            '</details></li>')
    return ('<details><summary>' + title + '</summary><section data-ime-people><p>' + note +
            '称呼可能重名或识别有误。认出对方后，只发一句话，别转发整份报告。</p>'
            '<ul>' + "".join(rows) + '</ul></section></details>')


class Report(HTMLParser):
    def __init__(self, data):
        super().__init__(convert_charrefs=False)
        self.data = data
        self.parts = []
        self.used = set()
        self.in_style = False

    def handle_starttag(self, tag, attrs):
        if tag in BLOCKED or ':' in tag:
            raise ValueError("不允许的元素 " + tag)
        for name, value in attrs:
            value = value or ""
            if (name.startswith("on") or name.startswith("data-ime-") or
                    name in ("src", "srcset", "srcdoc", "action", "formaction", "ping", "background") or
                    (name.endswith("href") and not value.startswith("#")) or "{{" in value):
                raise ValueError("不允许的属性或属性引用 " + name)
            if name == "style":
                check_style(value)
        self.in_style = tag == "style"
        self.parts.append(self.get_starttag_text())

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        self.in_style = False

    def handle_endtag(self, tag):
        if tag in BLOCKED:
            raise ValueError("不允许的结束标签 " + tag)
        self.in_style = False
        self.parts.append("</" + tag + ">")

    def handle_entityref(self, name):
        self.parts.append("&" + name + ";")

    def handle_charref(self, name):
        self.parts.append("&#" + name + ";")

    def handle_data(self, text):
        if self.in_style:
            check_style(text)
            self.parts.append(text)
            return
        if "{{" in TOKEN.sub("", text) or "}}" in TOKEN.sub("", text):
            raise ValueError("无法识别的数据引用")
        self.parts.append(TOKEN.sub(self.resolve, text))

    def resolve(self, match):
        key = match.group(1)
        fields = key.split(".")
        self.used.add(key)
        if key == "people":
            return people_panel(self.data)
        if key == "exportFeedback":
            return '<button type="button" data-ime-export>导出我的校正</button>'
        if fields[0] == "feedback" and len(fields) == 2 and fields[1].isdigit():
            insight = self.data["insights"][int(fields[1])]
            buttons = ''.join('<button type="button" aria-pressed="false">' + label + '</button>'
                              for label in ("像我", "部分像", "不像"))
            return '<span data-ime-feedback="' + escape(insight["id"]) + '">' + buttons + '</span>'
        if fields[0] not in ("profile", "signals", "insights", "actions", "opportunities",
                             "languageMap", "methodology") and key != "meta.uniqueEntries":
            raise ValueError("未开放的字段 " + key)
        value = self.data
        for field in fields:
            if isinstance(value, list) and field.isdigit():
                value = value[int(field)]
            elif isinstance(value, dict) and field in value:
                value = value[field]
            else:
                raise ValueError("字段不存在 " + key)
        if isinstance(value, list) and all(isinstance(v, str) for v in value):
            value = " · ".join(value) or "暂无"
        if not isinstance(value, (str, float, int)):
            raise ValueError("请引用文本、数字或字符串数组 " + key)
        if fields[-1] in ("evidenceLevel", "status", "visibilityLevel"):
            value = LABELS.get(value, value)
        return escape(str(value))

    def render(self, draft):
        self.feed(draft)
        self.close()
        required = {"meta.uniqueEntries", "profile.disclaimer", "methodology.limitations", "exportFeedback"}
        for i, item in enumerate(self.data["insights"]):
            required.add("feedback." + str(i))
            for field in ("claim", "status", "evidenceLevel", "supportingEvidence",
                          "counterEvidence", "alternativeExplanation", "limitations"):
                key = "insights.%d.%s" % (i, field)
                value = item[field]
                if isinstance(value, list) and value and key not in self.used:
                    required.update(key + "." + str(j) for j in range(len(value)))
                else:
                    required.add(key)
        missing = required - self.used
        if missing:
            raise ValueError("缺少数据引用 " + ", ".join(sorted(missing)))
        return "".join(self.parts)


if __name__ == "__main__":
    try:
        payload = json.load(sys.stdin)
        print(Report(payload["data"]).render(payload["draft"]))
    except (ValueError, KeyError, IndexError, TypeError) as error:
        sys.exit(str(error))
