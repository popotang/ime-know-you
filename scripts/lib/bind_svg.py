"""Bind a static SVG to verified share data. No HTML, scripts or network resources."""
import json
import re
import sys
import xml.etree.ElementTree as ET

NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)
TAGS = set("""svg g title desc text tspan path rect circle ellipse line polyline polygon
              defs linearGradient radialGradient stop clipPath mask pattern image""".split())
ATTRS = set("""x y x1 x2 y1 y2 dx dy width height cx cy r rx ry fx fy d points transform
               fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin
               stroke-opacity stroke-dasharray stroke-dashoffset opacity id clip-path clip-rule
               mask font-family font-size font-style font-weight letter-spacing text-anchor
               dominant-baseline viewBox preserveAspectRatio gradientUnits gradientTransform
               offset stop-color stop-opacity patternUnits patternTransform""".split())
TOKEN = re.compile(r"\{\{([^{}]+)\}\}")


def bind(payload):
    svg, brief = payload["svg"], payload["brief"]
    if "<!" in svg or "<?" in svg:
        raise ValueError("请移除声明、实体和注释")
    root = ET.fromstring(svg)
    if root.tag != "{%s}svg" % NS or root.get("viewBox") != "0 0 900 1200":
        raise ValueError('需要标准 SVG 命名空间和 viewBox="0 0 900 1200"')
    root.set("width", "900")
    root.set("height", "1200")
    words = {item["word"]: item["freq"] for item in brief["publicWords"]}
    fields = {key: brief[key] for key in ("entries", "activeDomains", "professionalWordCount",
                                         "publicTitle", "roleLabel", "headline")}
    for signal in brief["signals"]:
        fields["signal:" + signal["name"]] = signal["strength"]
    brand = brief["brand"]
    if brand:
        fields.update(brand=brand["name"], cta=brand["cta"])
    used = set()

    def resolve(match):
        key = match.group(1)
        used.add(key)
        kind, _, name = key.partition(":")
        if kind in ("word", "freq") and name in words:
            if kind == "word":
                return name
            if words[name] is None:
                raise ValueError("无可靠词频，不能引用 freq")
            return format(words[name], ",")
        if kind == "gap":
            pair = name.split("|")
            if len(pair) == 2 and all(w in words for w in pair):
                if any(words[w] is None for w in pair):
                    raise ValueError("无可靠词频，不能引用 gap")
                return format(abs(words[pair[0]] - words[pair[1]]), ",")
        if key in fields and fields[key] != "":
            return format(fields[key], ",") if isinstance(fields[key], int) else fields[key]
        raise ValueError("缺少公开数据 " + key)

    def text(value):
        if not value:
            return value
        literal = TOKEN.sub("", value)
        if re.search(r"[{}\d]|(?:https?|file):|/Users/|/home/|[\\]", literal, re.I):
            raise ValueError("文案中的数字请使用公开数据占位符，不能含路径或网址")
        return TOKEN.sub(resolve, value)

    for el in root.iter():
        if el is not root and el.tag == "{%s}svg" % NS:
            raise ValueError("只允许一个 SVG 根元素，请用 g 分组")
        tag = el.tag.split("}")[-1]
        if tag not in TAGS or el.tag != "{%s}%s" % (NS, tag):
            raise ValueError("不支持元素 " + tag)
        if tag == "image":
            if el.get("href") != "{{qr}}" or not payload.get("qr"):
                raise ValueError("image 只允许使用已配置的 {{qr}}")
            del el.attrib["href"]
            used.add("qr")
        for attr, value in el.attrib.items():
            if attr not in ATTRS or re.search(r"[{}\\<>]|/|:|&", value):
                raise ValueError("不支持属性或属性值 " + attr)
            if "(" in value and attr not in ("transform", "gradientTransform", "patternTransform"):
                if not re.fullmatch(r"url\(#[\w.-]+\)|rgba?\([\d.,% ]+\)", value):
                    raise ValueError("只支持本地渐变、图案或颜色")
        if tag == "image":
            el.set("href", payload["qr"])
        if tag not in ("text", "tspan") and el.text and TOKEN.search(el.text):
            raise ValueError("请在 text 或 tspan 内引用数据")
        el.text = text(el.text)
        if tag != "tspan" and el.tail and TOKEN.search(el.tail):
            raise ValueError("请在 text 或 tspan 内引用数据")
        el.tail = text(el.tail)
    if brand and not {"brand", "cta"}.issubset(used):
        raise ValueError("品牌已启用，请加入 {{brand}} 和 {{cta}}")
    if payload.get("qr") and "qr" not in used:
        raise ValueError("请为品牌二维码预留 image 并引用 {{qr}}")
    if not any(k in ("entries", "activeDomains", "professionalWordCount") or
               k.startswith(("word:", "freq:", "gap:", "signal:")) for k in used):
        raise ValueError("至少引用一项可回查的公开数据")
    visible = "".join(root.itertext()).casefold()
    if re.search(r"(?:https?|file):|/Users/|/home/", visible, re.I):
        raise ValueError("文案含路径或网址")
    if any(word.casefold() in visible for word in payload["sensitive"]):
        raise ValueError("文案含人物或敏感词")
    return ET.tostring(root, encoding="unicode")


if __name__ == "__main__":
    try:
        print(bind(json.load(sys.stdin)))
    except (ValueError, ET.ParseError) as error:
        sys.exit(str(error))
