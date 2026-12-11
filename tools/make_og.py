"""Draw docs/og.png: the social card for Lock Check."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

SIZE = (1200, 630)
BG = "#12111c"
PANEL = "#1a1830"
LINE = "#2e2b48"
TEXT = "#ece9fb"
MUTED = "#a8a3c4"
ACCENT = "#a78bfa"

FONTS = Path("C:/Windows/Fonts")
out = Path(__file__).resolve().parent.parent / "docs" / "og.png"


def font(name, size):
    return ImageFont.truetype(str(FONTS / name), size)


img = Image.new("RGB", SIZE, BG)
d = ImageDraw.Draw(img)

# Title block
d.text((72, 96), "LOCK CHECK", font=font("consola.ttf", 26), fill=ACCENT)
d.text((72, 150), "A page behind", font=font("segoeuib.ttf", 76), fill=TEXT)
d.text((72, 238), "a password.", font=font("segoeuib.ttf", 76), fill=TEXT)
d.text((72, 350), "Write it, lock it, host it anywhere.", font=font("segoeui.ttf", 30), fill=MUTED)
d.text((72, 394), "The host serves ciphertext.", font=font("segoeui.ttf", 30), fill=MUTED)

for i, label in enumerate(["AES-GCM 256", "PBKDF2 · 310k", "no server"]):
    x = 72 + i * 210
    d.rounded_rectangle((x, 470, x + 190, 514), radius=22, outline=LINE, width=1)
    d.text((x + 20, 481), label, font=font("segoeui.ttf", 19), fill=MUTED)

# Lock screen card on the right
card = (720, 120, 1130, 510)
d.rounded_rectangle(card, radius=22, fill=PANEL, outline=LINE, width=1)
d.text((760, 168), "Locked page", font=font("segoeuib.ttf", 34), fill=TEXT)
d.text((760, 218), "This page is encrypted.", font=font("segoeui.ttf", 21), fill=MUTED)
d.text((760, 248), "Type the password to read it.", font=font("segoeui.ttf", 21), fill=MUTED)

d.rounded_rectangle((760, 306, 990, 358), radius=10, outline=LINE, width=1)
d.text((778, 318), "••••••••••", font=font("segoeui.ttf", 24), fill=MUTED)
d.rounded_rectangle((1002, 306, 1096, 358), radius=10, fill=ACCENT)
d.text((1020, 319), "Unlock", font=font("segoeuib.ttf", 21), fill="#17152a")

d.text((760, 392), "AES-GCM 256, key from", font=font("segoeui.ttf", 18), fill="#7d7899")
d.text((760, 416), "PBKDF2-SHA-256, 310,000 rounds.", font=font("segoeui.ttf", 18), fill="#7d7899")

img.save(out, optimize=True)
print("wrote", out, out.stat().st_size, "bytes")
