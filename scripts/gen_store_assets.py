# -*- coding: utf-8 -*-
"""앱인토스 스토어 등록용 이미지 생성: 앱 로고(600x600) + 썸네일(1932x828)."""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "store")
os.makedirs(OUT, exist_ok=True)

FONT_RG = "C:/Windows/Fonts/MalangmalangR.ttf"  # 한컴 말랑말랑 — 친근한 둥근 글꼴
FONT_BD = "C:/Windows/Fonts/MalangmalangB.ttf"
# 하위호환 별칭(다른 함수에서 사용)
MALGUN    = FONT_RG
MALGUN_BD = FONT_BD
EMOJI     = "C:/Windows/Fonts/seguiemj.ttf"

# 브랜드 컬러
ORANGE      = (249, 115, 22)   # orange-500
ORANGE_DEEP = (234, 88, 12)    # orange-600
ORANGE_LITE = (255, 138, 51)
BLACK       = (17, 17, 17)
INK         = (31, 41, 55)
GRAY        = (120, 120, 120)
CARD_BG     = (249, 250, 251)
BORDER      = (235, 237, 240)
WHITE       = (255, 255, 255)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def vgradient(w, h, top, bottom):
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        d.line([(0, y), (w, y)], fill=lerp(top, bottom, y / max(1, h - 1)))
    return img


def diag_gradient(w, h, c1, c2):
    """좌상 → 우하 대각 그라데이션."""
    img = Image.new("RGB", (w, h))
    px = img.load()
    mx = w + h
    for y in range(h):
        for x in range(0, w, 2):
            t = (x + y) / mx
            c = lerp(c1, c2, t)
            px[x, y] = c
            if x + 1 < w:
                px[x + 1, y] = c
    return img


def soft_light(img, cx, cy, radius, strength=70):
    """부드러운 하이라이트(좌상단 광택)."""
    glow = Image.new("L", img.size, 0)
    gd = ImageDraw.Draw(glow)
    gd.ellipse([cx - radius, cy - radius, cx + radius, cy + radius], fill=strength)
    glow = glow.filter(ImageFilter.GaussianBlur(radius / 2))
    white = Image.new("RGB", img.size, WHITE)
    img.paste(white, (0, 0), glow)
    return img


def emoji_img(ch, size):
    f = ImageFont.truetype(EMOJI, size)
    layer = Image.new("RGBA", (int(size * 1.4), int(size * 1.4)), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.text((size * 0.2, size * 0.1), ch, font=f, embedded_color=True)
    return layer.crop(layer.getbbox())


def text_centered(d, cx, y, text, font, fill, shadow=None):
    bb = d.textbbox((0, 0), text, font=font)
    w = bb[2] - bb[0]
    x = cx - w / 2 - bb[0]
    if shadow:
        off, col = shadow
        d.text((x + off, y + off), text, font=font, fill=col)
    d.text((x, y), text, font=font, fill=fill)
    return w


def rounded_card(size, radius, fill):
    card = Image.new("RGBA", size, (0, 0, 0, 0))
    cd = ImageDraw.Draw(card)
    cd.rounded_rectangle([0, 0, size[0] - 1, size[1] - 1], radius=radius, fill=fill)
    return card


def paste_with_shadow(base, card, x, y, blur=18, alpha=80, dy=10):
    sh = Image.new("RGBA", base.size, (0, 0, 0, 0))
    mask = card.split()[3]
    shcol = Image.new("RGBA", card.size, (120, 40, 0, alpha))
    sh.paste(shcol, (x, y + dy), mask)
    sh = sh.filter(ImageFilter.GaussianBlur(blur))
    base.alpha_composite(sh)
    base.alpha_composite(card.convert("RGBA"), (x, y))


# ────────────────────────────────────────────────────────────
# 1) 앱 로고 600x600 — 흰 배경 + "당신의장터" 워드마크
# ────────────────────────────────────────────────────────────
def build_logo():
    S = 600
    img = Image.new("RGB", (S, S), WHITE).convert("RGBA")
    d = ImageDraw.Draw(img)

    # 두 줄 워드마크: "당신의" / "장터" — 친근한 둥근 글꼴(한컴 말랑말랑)
    f = ImageFont.truetype("C:/Windows/Fonts/MalangmalangB.ttf", 210)
    line_gap = 14
    bb1 = d.textbbox((0, 0), "당신의", font=f)
    bb2 = d.textbbox((0, 0), "장터", font=f)
    h1 = bb1[3] - bb1[1]
    h2 = bb2[3] - bb2[1]
    total_h = h1 + line_gap + h2
    y0 = (S - total_h) // 2

    # 1행: "당신의" — 검정
    text_centered(d, S / 2, y0 - bb1[1], "당신의", f, BLACK)
    # 2행: "장터" — 검정
    text_centered(d, S / 2, y0 + h1 + line_gap - bb2[1], "장터", f, BLACK)

    img.convert("RGB").save(os.path.join(OUT, "app-logo-600.png"))
    print("saved app-logo-600.png")


# ────────────────────────────────────────────────────────────
# 2) 썸네일 1932x828 — 흰 배경 + 핵심 기능 3가지만
# ────────────────────────────────────────────────────────────
def build_thumbnail():
    W, H = 1932, 828
    img = Image.new("RGB", (W, H), WHITE).convert("RGBA")
    d = ImageDraw.Draw(img)

    # ── 좌측 브랜드 블록 ──
    lx = 130
    f_brand = ImageFont.truetype(FONT_BD, 240)
    bbb = d.textbbox((0, 0), "당장", font=f_brand)
    by = 300
    d.text((lx - bbb[0], by - bbb[1]), "당장", font=f_brand, fill=BLACK)

    # 태그라인 (오렌지 포인트)
    f_tag = ImageFont.truetype(FONT_BD, 44)
    d.text((lx, by + (bbb[3] - bbb[1]) + 48), "전통시장 마감할인 플랫폼", font=f_tag, fill=ORANGE)

    # ── 우측 핵심 기능 3카드 ──
    FEATURES = [
        ("🔥", "마감 임박 할인", "닫기 전 떨이를 한눈에"),
        ("🏪", "동네 전통시장", "가까운 가게 모아보기"),
        ("🎫", "간편 주문·픽업", "줄 안 서고 바로 픽업"),
    ]

    def feature_card(emoji_ch, title, sub, w=300, h=380):
        card = rounded_card((w, h), 36, CARD_BG)
        cd = ImageDraw.Draw(card)
        cd.rounded_rectangle([0, 0, w - 1, h - 1], radius=36, outline=BORDER, width=2)
        # 이모지 원형 배경
        circ_d = 132
        cx = (w - circ_d) // 2
        cy = 44
        cd.ellipse([cx, cy, cx + circ_d, cy + circ_d], fill=WHITE, outline=BORDER, width=2)
        em = emoji_img(emoji_ch, 76)
        card.alpha_composite(em, (cx + (circ_d - em.width) // 2, cy + (circ_d - em.height) // 2))
        # 제목
        f_t = ImageFont.truetype(FONT_BD, 38)
        tb = cd.textbbox((0, 0), title, font=f_t)
        cd.text(((w - (tb[2] - tb[0])) // 2 - tb[0], 218), title, font=f_t, fill=BLACK)
        # 부제
        f_s = ImageFont.truetype(FONT_RG, 26)
        sb = cd.textbbox((0, 0), sub, font=f_s)
        cd.text(((w - (sb[2] - sb[0])) // 2 - sb[0], 286), sub, font=f_s, fill=GRAY)
        return card

    cw, gap = 300, 56
    total = len(FEATURES) * cw + (len(FEATURES) - 1) * gap
    start_x = W - 130 - total
    cy = (H - 380) // 2
    for i, (em, title, sub) in enumerate(FEATURES):
        card = feature_card(em, title, sub)
        paste_with_shadow(img, card, start_x + i * (cw + gap), cy, blur=24, alpha=40, dy=12)

    img.convert("RGB").save(os.path.join(OUT, "thumbnail-1932x828.png"))
    print("saved thumbnail-1932x828.png")


if __name__ == "__main__":
    build_logo()
    build_thumbnail()
    print("DONE ->", os.path.abspath(OUT))
