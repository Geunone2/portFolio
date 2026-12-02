#!/usr/bin/env python3
"""
웹폰트 만들기: Google Fonts 에서 받은 가변 TTF 를 필요한 글자만 남겨 woff2 로 줄인다.
(Noto Serif KR 원본은 한글 전체가 들어 있어 23.7MB 라 그대로 쓸 수 없다)

  pip install fonttools brotli
  python3 scripts/subset-fonts.py <폰트 폴더>

<폰트 폴더>는 Cormorant_Garamond/ 와 Noto_Serif_KR/ 가 들어 있는 폴더(예: ~/Downloads/Cormorant_Garamond,Noto_Serif_KR).
결과는 public/assets/fonts/ 에 쓴다. 문구를 고쳐 새 글자가 생기면(KS X 1001 에 없는 한글) 이 스크립트를 다시 실행한다.

- Cormorant Garamond: 한글 글리프가 없다. 라틴과 문장부호만 남긴다. (한글은 font-display 폰트 목록의 다음 글꼴인 Noto Serif KR 로 그려진다)
- Noto Serif KR: 라틴 + 문장부호 + KS X 1001 한글 2350자 + src/ 소스에 쓰인 모든 글자.
- 둘 다 굵기 축은 400~700 으로 줄인다.
"""
import glob
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "assets" / "fonts"
WGHT = (400, 700)
ASCII = "".join(chr(c) for c in range(0x20, 0x7F))
PUNCT = "·–—‘’“”•…←↑→↓↔×÷°±≈≤≥π ©®™€₩ℓ"


def is_hangul(ch: str) -> bool:
    return 0xAC00 <= ord(ch) <= 0xD7A3


def ksx1001_hangul() -> str:
    chars = []
    for hi in range(0xB0, 0xC9):
        for lo in range(0xA1, 0xFF):
            try:
                ch = bytes([hi, lo]).decode("euc-kr")
            except UnicodeDecodeError:
                continue
            if is_hangul(ch):
                chars.append(ch)
    return "".join(chars)


def source_chars() -> str:
    """src/ 와 index.html 에 쓰인 글자(이모지 등 글꼴에 없을 글자는 걸러진다)"""
    files = [f for ext in ("ts", "tsx", "css", "html") for f in glob.glob(str(ROOT / "src" / "**" / f"*.{ext}"), recursive=True)]
    files.append(str(ROOT / "index.html"))
    text = set()
    for f in files:
        text |= set(Path(f).read_text(encoding="utf-8"))
    return "".join(ch for ch in text if ord(ch) < 0x2F00 or is_hangul(ch))


def build(src: Path, text: str, dest: Path) -> None:
    font = TTFont(src, lazy=False)
    options = subset.Options()
    options.layout_features = ["*"]
    options.notdef_outline = True
    options.name_IDs = ["*"]
    subsetter = subset.Subsetter(options)
    subsetter.populate(text="".join(sorted(set(text))))
    subsetter.subset(font)
    font = instancer.instantiateVariableFont(font, {"wght": WGHT})  # 굵기 축 줄이기는 서브셋 뒤에 해야 gvar 오류가 없다
    font.flavor = "woff2"
    font.save(dest)
    print(f"{dest.relative_to(ROOT)}  {dest.stat().st_size // 1024} KB")


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    fonts = Path(sys.argv[1]).expanduser()
    OUT.mkdir(parents=True, exist_ok=True)
    used = source_chars()
    latin = ASCII + PUNCT + "".join(ch for ch in used if ord(ch) < 0x2F00)
    build(fonts / "Cormorant_Garamond" / "CormorantGaramond-VariableFont_wght.ttf", latin, OUT / "CormorantGaramond-Variable.woff2")
    build(fonts / "Noto_Serif_KR" / "NotoSerifKR-VariableFont_wght.ttf", ASCII + PUNCT + used + ksx1001_hangul(), OUT / "NotoSerifKR-Variable.woff2")


if __name__ == "__main__":
    main()
