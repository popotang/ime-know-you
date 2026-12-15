"""Baidu desktop personal backup format. See docs/parser-contract.md for sources."""
import re

# The encoded <cnword> section marker distinguishes these backups from QQ text.
BAIDU_START = b"\xff\xfeYjEOr9jYFr9lYF5LIY-lrqq6B\0"
ALPHABET = b"qogjOuCRNkfil5p4SQ3LAmxGKZTdesvB6z_YPahMI9t80rJyHW1DEwFbc7nUVX2-"
CODES = {byte: pos for pos, byte in enumerate(ALPHABET)}
MASK = b"$#8-"


def decode_record(line):
    # Four printable characters store three low sextets and one shared high sextet.
    payload, tail = line[:-2], line[-2:]
    if len(payload) % 4 or tail not in (b"A\0", b"B\0", b"C\0"):
        raise ValueError("invalid record length")
    decoded = bytearray()
    values = map(CODES.__getitem__, payload)
    for a, b, c, high in zip(values, values, values, values):
        for part, shift in zip((a, b, c), (4, 2, 0)):
            decoded.append(part + 64 * ((high >> shift) & 3))
    padding = (65 - tail[0]) % 3
    if padding:
        if decoded[-padding:] != bytes(padding):
            raise ValueError("invalid padding")
        del decoded[-padding:]
    # Unmask then rotate complete little-endian blocks by three bits.
    clear = bytearray(v ^ MASK[i % 4] for i, v in enumerate(decoded))
    for start in range(0, len(clear) - 3, 4):
        block = clear[start:start + 4]
        for i, byte in enumerate(block):
            clear[start + i] = ((byte << 3) & 255) | (block[i - 1] >> 5)
    return clear.decode("utf-16le")


def baidu_rows(raw):
    if not raw.endswith(b"\n\0"):
        raise ValueError("百度词库末尾不完整")
    records = raw[2:].split(b"\n\0")
    sections = ("<cnword>", "<enword>", "<sysusrword>")
    index = -1
    for record in records:
        if not record:
            continue
        try:
            text = decode_record(record)
        except (KeyError, ValueError):
            yield None
            continue
        if text in sections:
            index += 1
            if index >= len(sections) or text != sections[index]:
                raise ValueError("百度词库分段顺序异常")
        elif index == 0:
            # Only import personal Chinese entries. Numeric ranking semantics are unverified.
            match = re.fullmatch(r"(.+)\(([^()\s]+)\) +[0-9]+(?: .*)?", text)
            yield (match[1], None, match[2].replace("|", "'")) if match else None
    if index != 2:
        raise ValueError("百度词库分段不完整或版本不兼容")
