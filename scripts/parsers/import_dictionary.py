#!/usr/bin/env python3
"""Normalize a local personal dictionary. Only aggregate counts go to stdout."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import stat
import struct
import subprocess
import sys
import tempfile

from baidu_bak_parser import BAIDU_START, baidu_rows

MS_HEADER = bytes.fromhex("55 aa 88 81 02 00 60 00 55 aa 55 aa")
MS_OFFSET, MS_SIZE = 0x2400, 60
QQ_ROW = re.compile(r"([a-zA-ZüÜv:]+(?:'[a-zA-ZüÜv:]+)*)[ \t]+(\S+)[ \t]+([0-9]+)(?:,.*)?")
MAX_FREQ = 9007199254740991  # Number.MAX_SAFE_INTEGER
INPUT_HINT = ("请提供个人词库文件的路径。还没导出？请先从桌面输入法导出个人词库"
              "（搜狗或百度 .bin、微软 ChsPinyinUDL.dat、QQ 拼音 .txt），也可使用 .tsv 词频表。")


def microsoft_rows(raw):
    """ChsPinyinUDL v2 stores UTF-16 code units, not a usage counter."""
    if len(raw) < MS_OFFSET:
        raise ValueError("微软拼音自学习词库头不完整")
    count = struct.unpack_from("<I", raw, 12)[0]
    if count > (len(raw) - MS_OFFSET) // MS_SIZE:
        raise ValueError("微软拼音自学习词库已截断")
    for offset in range(MS_OFFSET, MS_OFFSET + count * MS_SIZE, MS_SIZE):
        length = raw[offset + 10]
        if not 1 <= length <= 12:
            yield None
            continue
        try:
            term = raw[offset + 12:offset + 12 + length * 2].decode("utf-16le")
        except UnicodeDecodeError:
            yield None
            continue
        yield term, None, ""


def text_rows(lines, qq):
    for line in lines:
        if qq:
            match = QQ_ROW.fullmatch(line)
            if not match:
                yield None
                continue
            pinyin, word, number = match.groups()
        else:
            fields = line.split("\t")
            if len(fields) not in (2, 3):
                yield None
                continue
            word, number = fields[:2]
            pinyin = fields[2] if len(fields) == 3 else ""
        if not re.fullmatch(r"[0-9]{1,16}", number) or int(number) > MAX_FREQ:
            yield None
            continue
        yield word, int(number), pinyin


def identify(raw):
    if raw.startswith(MS_HEADER):
        return "microsoft", microsoft_rows(raw)
    if raw.startswith(b"mschxudp"):
        raise ValueError("这是自定义短语，请导出微软拼音自学习词库 ChsPinyinUDL.dat")
    if raw.startswith(BAIDU_START):
        return "baidu", baidu_rows(raw)
    if raw.startswith(b"SGSG"):
        raise ValueError("不支持搜狗 SGSG 旧版，请先转为带词频的文本")
    try:
        if raw.startswith((b"\xff\xfe", b"\xfe\xff")):
            text = raw.decode("utf-16")
        elif raw[1:2] == b"\0":
            text = raw.decode("utf-16le")
        else:
            text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise ValueError("无法识别词库格式或文本编码") from None
    if "\x00" in text:
        raise ValueError("不支持或已损坏的二进制词库")
    if text.startswith("#ime-know-you/"):
        raise ValueError("请提供原始导出，已转换的文件可直接交给扫描器")
    lines = [line.strip(" ") for line in text.splitlines() if line.strip()]
    # A bare three-column English phrase or a TSV row is not a QQ export.
    qq = any(QQ_ROW.fullmatch(line) and re.search(r"[\u3400-\u9fff]", line.split(",")[0])
             for line in lines)
    if qq and any(re.fullmatch(r"[^\t]+\t[0-9]+(?:\t[^\t]*)?", line) for line in lines):
        raise ValueError("检测到混合或有歧义的文本格式，请分开导入")
    if not qq and not any("\t" in line for line in lines):
        raise ValueError("无法识别词库，请使用支持的个人词库导出文件")
    return ("qq" if qq else "tsv"), text_rows(lines, qq)


def clean_field(value):
    return not re.search(r"[\x00-\x1f\x7f\x85\u2028\u2029\ufffd]", value)


def normalize(raw, output):
    source, rows = identify(raw)
    mode = "presence" if source in ("baidu", "microsoft") else "frequency"
    accepted = skipped = 0
    with output.open("w", encoding="utf-8", newline="\n") as out:
        if mode == "presence":
            out.write(f"#ime-know-you/v1\t{source}\tpresence\n")
        for row in rows:
            if not row:
                skipped += 1
                continue
            word, frequency, pinyin = row
            if not word.strip() or not clean_field(word + pinyin) or word.strip().startswith("#ime-know-you/"):
                skipped += 1
                continue
            value = "-" if frequency is None else str(frequency)
            out.write(word.strip() + "\t" + value + ("\t" + pinyin if pinyin else "") + "\n")
            accepted += 1
    if not accepted:
        raise ValueError("没有有效个人词条，请检查备份版本或导出类型")
    return dict(source=source, mode=mode, accepted=accepted, skipped=skipped)


def convert(source, destination=None):
    try:
        info = source.stat()
    except (FileNotFoundError, NotADirectoryError):
        raise ValueError("未找到指定文件，请核对文件名和位置。" + INPUT_HINT) from None
    except PermissionError:
        raise ValueError("无法访问词库，请检查读取权限或提供可读取的副本。") from None
    if stat.S_ISDIR(info.st_mode):
        raise ValueError("收到的是文件夹，请指定其中的词库文件。" + INPUT_HINT)
    if not stat.S_ISREG(info.st_mode):
        raise ValueError("请选择具体文件。" + INPUT_HINT)
    if not info.st_size:
        raise ValueError("词库文件为空，请重新导出个人词库。")
    if destination is None:
        suffix = ".normalized.txt" if source.suffix.lower() == ".txt" else ".txt"
        destination = source.with_suffix(suffix)
    if destination.exists() or destination.is_symlink():
        raise ValueError("输出文件已存在，请指定新的输出路径")
    destination.parent.mkdir(parents=True, exist_ok=True)
    # Only publish a fully parsed file. Keep the standalone GPL program separate.
    with tempfile.TemporaryDirectory(dir=destination.parent) as temp:
        staged = Path(temp) / "words.txt"
        with source.open("rb") as f:
            if f.read(4) == b"SGPU":
                cmd = [sys.executable, str(Path(__file__).with_name("sogou_bin_parser.py")),
                       str(source), str(staged), "--json"]
                run = subprocess.run(cmd, capture_output=True)
                if run.returncode:
                    raise ValueError("搜狗 SGPU 解析失败，请检查文件完整性")
                result = json.loads(run.stdout)
            else:
                f.seek(0)
                result = normalize(f.read(), staged)
        # Exclusive creation also protects against symlinks and concurrent runs.
        with staged.open("rb") as src:
            dst = open(destination, "xb", opener=private_file)
            try:
                with dst:
                    shutil.copyfileobj(src, dst)
            except BaseException:
                destination.unlink()
                raise
    return result


def private_file(path, flags):
    return os.open(path, flags, 0o600)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, nargs="?", help=INPUT_HINT)
    parser.add_argument("output", type=Path, nargs="?")
    args = parser.parse_args()
    if args.input is None:
        parser.error(INPUT_HINT)
    try:
        print(json.dumps(convert(args.input, args.output)))
    except (ValueError, OSError) as exc:
        message = exc.strerror if isinstance(exc, OSError) else str(exc)
        sys.exit(f"词库导入失败: {message}")
