#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
# Python adaptation (c) 2026 RAM梓骞. See NOTICE for upstream credits.
# Licensing notice updated 2026-12-15.
# Distributed without warranty. See LICENSES/GPL-3.0-only for the license.
"""
搜狗词库 .bin -> .txt 转换器 (SGPU 新格式)
参考: imewlconverter 的 SougouBinParser.cs NewParser

核心算法: 通过索引表逐条定位词条偏移，而非顺序扫描。
每个索引项为 4 字节 uint32，值为该词条在字典数据区的相对偏移。

Usage: python3 sogou_bin_parser.py <input.bin> [output.txt]
"""

import json
import struct
import sys

# 拼音索引表 (与 imewlconverter PinyinData 完全一致)
PINYIN_DATA = [
    "a","ai","an","ang","ao","ba","bai","ban","bang","bao","bei","ben","beng","bi","bian","biao",
    "bie","bin","bing","bo","bu","ca","cai","can","cang","cao","ce","cen","ceng","cha","chai",
    "chan","chang","chao","che","chen","cheng","chi","chong","chou","chu","chua","chuai","chuan",
    "chuang","chui","chun","chuo","ci","cong","cou","cu","cuan","cui","cun","cuo","da","dai","dan",
    "dang","dao","de","dei","den","deng","di","dia","dian","diao","die","ding","diu","dong","dou",
    "du","duan","dui","dun","duo","e","ei","en","eng","er","fa","fan","fang","fei","fen","feng",
    "fiao","fo","fou","fu","ga","gai","gan","gang","gao","ge","gei","gen","geng","gong","gou","gu",
    "gua","guai","guan","guang","gui","gun","guo","ha","hai","han","hang","hao","he","hei","hen",
    "heng","hong","hou","hu","hua","huai","huan","huang","hui","hun","huo","ji","jia","jian",
    "jiang","jiao","jie","jin","jing","jiong","jiu","ju","juan","jue","jun","ka","kai","kan","kang",
    "kao","ke","kei","ken","keng","kong","kou","ku","kua","kuai","kuan","kuang","kui","kun","kuo",
    "la","lai","lan","lang","lao","le","lei","leng","li","lia","lian","liang","liao","lie","lin",
    "ling","liu","lo","long","lou","lu","luan","lve","lun","luo","lv","ma","mai","man","mang",
    "mao","me","mei","men","meng","mi","mian","miao","mie","min","ming","miu","mo","mou","mu","na",
    "nai","nan","nang","nao","ne","nei","nen","neng","ni","nian","niang","niao","nie","nin","ning",
    "niu","nong","nou","nu","nuan","nve","nun","nuo","nv","o","ou","pa","pai","pan","pang","pao",
    "pei","pen","peng","pi","pian","piao","pie","pin","ping","po","pou","pu","qi","qia","qian",
    "qiang","qiao","qie","qin","qing","qiong","qiu","qu","quan","que","qun","ran","rang","rao","re",
    "ren","reng","ri","rong","rou","ru","rua","ruan","rui","run","ruo","sa","sai","san","sang",
    "sao","se","sen","seng","sha","shai","shan","shang","shao","she","shei","shen","sheng","shi",
    "shou","shu","shua","shuai","shuan","shuang","shui","shun","shuo","si","song","sou","su","suan",
    "sui","sun","suo","ta","tai","tan","tang","tao","te","ten","teng","ti","tian","tiao","tie",
    "ting","tong","tou","tu","tuan","tui","tun","tuo","wa","wai","wan","wang","wei","wen","weng",
    "wo","wu","xi","xia","xian","xiang","xiao","xie","xin","xing","xiong","xiu","xu","xuan","xue",
    "xun","ya","yan","yang","yao","ye","yi","yin","ying","yo","yong","you","yu","yuan","yue","yun",
    "za","zai","zan","zang","zao","ze","zei","zen","zeng","zha","zhai","zhan","zhang","zhao","zhe",
    "zhei","zhen","zheng","zhi","zhong","zhou","zhu","zhua","zhuai","zhuan","zhuang","zhui","zhun",
    "zhuo","zi","zong","zou","zu","zuan","zui","zun","zuo",
    # 单字母和数字 (新格式扩展)
    "a","b","c","d","e","f","g","h","i","j","k","l","m","n","o","p","q","r","s","t","u","v","w","x","y","z",
    "0","1","2","3","4","5","6","7","8","9","#"
]


def parse(filepath):
    with open(filepath, "rb") as f:
        data = f.read()

    # 检查文件头
    magic = struct.unpack_from("<I", data, 0)[0]
    if magic != 0x55504753:  # "SGPU" 小端
        raise ValueError(f"非SGPU格式, magic=0x{magic:08X}")

    # 新格式: 在偏移 0x38 读取索引/字典元数据 (6个uint32)
    idx_begin, idx_size, word_count, dict_begin, dict_total_size, dict_size = \
        struct.unpack_from("<6I", data, 0x38)

    if (idx_begin < 0x50 or idx_size < word_count * 4 or idx_begin + idx_size > dict_begin
            or dict_begin + dict_size > len(data) or not word_count):
        raise ValueError("SGPU 索引或数据区无效")
    results = []
    errors = 0

    for i in range(word_count):
        try:
            # 从索引表读取词条在字典数据中的偏移
            idx_val = struct.unpack_from("<I", data, idx_begin + 4 * i)[0]
            if idx_val + 13 > dict_size:
                raise ValueError()
            word_off = dict_begin + idx_val

            # 读取词条数据:
            # [2B freq] [2B skip] [5B skip] [2B pinyin_byte_count] [n B pinyin] [2B skip] [2B word_size] [word_data]
            freq = struct.unpack_from("<H", data, word_off)[0]

            py_start = word_off + 2 + 2 + 5  # freq(2) + skip(2) + skip(5)
            n = struct.unpack_from("<H", data, py_start)[0]  # 拼音数据字节数
            if n % 2 or py_start + 4 + n > len(data):
                raise ValueError()
            py_count = n // 2  # 每个拼音索引占2字节

            pys = []
            for j in range(py_count):
                p = struct.unpack_from("<H", data, py_start + 2 + j * 2)[0]
                if p < len(PINYIN_DATA):
                    pys.append(PINYIN_DATA[p])
                else:
                    pys.append("")

            # 拼音后面: skip(2B) + word_size(2B) + word_data
            ws_off = py_start + 2 + n
            word_size = struct.unpack_from("<H", data, ws_off)[0]
            if ws_off + 2 + word_size > dict_begin + dict_size:
                raise ValueError()
            word_bytes = data[ws_off + 2 : ws_off + 2 + word_size]

            # 词数据结构: [2B actual_size] [actual_size bytes UTF-16LE] [2B repeat] [padding]
            actual_size = struct.unpack_from("<H", word_bytes, 0)[0]
            if not actual_size or actual_size % 2 or actual_size + 2 > len(word_bytes) or len(word_bytes) != word_size:
                raise ValueError()
            actual_word_bytes = word_bytes[2 : 2 + actual_size]
            word = actual_word_bytes.decode("utf-16-le")
            if not word.strip() or any(ord(c) < 32 for c in word):
                raise ValueError()

            py_str = "'".join(pys) if pys else ""
            results.append((word, freq, py_str))

        except (struct.error, ValueError):
            errors += 1
    if not results:
        raise ValueError("没有有效 SGPU 词条")
    return results, word_count, errors


def main():
    if len(sys.argv) < 2:
        sys.exit("Usage: python3 sogou_bin_parser.py <input.bin> [output.txt]")
    output = sys.argv[2] if len(sys.argv) > 2 else sys.argv[1].rsplit(".", 1)[0] + ".txt"
    try:
        results, _, errors = parse(sys.argv[1])
        with open(output, "x", encoding="utf-8", newline="\n") as fout:
            for word, freq, py_str in results:
                fout.write(f"{word}\t{freq}\t{py_str}\n")
    except (OSError, ValueError, struct.error):
        sys.exit("搜狗 SGPU 词库无效或输出路径不可写")
    if "--json" in sys.argv[3:]:
        print(json.dumps(dict(source="sogou", mode="frequency", accepted=len(results), skipped=errors)))
    else:
        print(f"转换完成: {len(results)} 条成功, {errors} 条失败")


if __name__ == "__main__":
    main()
