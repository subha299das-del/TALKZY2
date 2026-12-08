from collections import deque
from pathlib import Path
from PIL import Image, ImageSequence

ASSETS = Path("mobile/assets")
FILES = [
    "level-1-bronze.gif",
    "level-2-silver.gif",
    "level-3-green.gif",
    "level-4-blue.gif",
    "level-5-purple.gif",
    "level-6-red.gif",
]

def is_checkerboard_pixel(r, g, b):
    # The uploaded checkerboard is neutral light grey/white. Restrict removal
    # to edge-connected pixels so pale details inside each crest stay intact.
    return min(r, g, b) >= 140 and max(r, g, b) - min(r, g, b) <= 38

def remove_edge_background(frame):
    rgba = frame.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    seen = bytearray(w * h)
    q = deque()

    def add(x, y):
        i = y * w + x
        if seen[i]:
            return
        seen[i] = 1
        r, g, b, a = px[x, y]
        if a and is_checkerboard_pixel(r, g, b):
            q.append((x, y))

    for x in range(w):
        add(x, 0)
        add(x, h - 1)
    for y in range(h):
        add(0, y)
        add(w - 1, y)

    while q:
        x, y = q.popleft()
        r, g, b, a = px[x, y]
        px[x, y] = (r, g, b, 0)
        if x: add(x - 1, y)
        if x + 1 < w: add(x + 1, y)
        if y: add(x, y - 1)
        if y + 1 < h: add(x, y + 1)

    return rgba

def to_gif_frame(rgba):
    # Keep 255 opaque colours available and reserve palette index 255 for alpha.
    rgb = Image.new("RGB", rgba.size, (0, 0, 0))
    rgb.paste(rgba, mask=rgba.getchannel("A"))
    pal = rgb.quantize(colors=255, method=Image.Quantize.FASTOCTREE)
    pal_data = pal.getpalette()
    if len(pal_data) < 768:
        pal_data += [0] * (768 - len(pal_data))
    pal_data[765:768] = [0, 0, 0]
    pal.putpalette(pal_data)
    alpha = rgba.getchannel("A")
    mask = alpha.point(lambda v: 255 if v < 128 else 0)
    pal.paste(255, mask=mask)
    return pal

for name in FILES:
    path = ASSETS / name
    if not path.is_file():
        raise SystemExit(f"Missing expected animated badge: {path}")
    with Image.open(path) as source:
        durations = []
        frames = []
        for frame in ImageSequence.Iterator(source):
            durations.append(frame.info.get("duration", source.info.get("duration", 100)))
            frames.append(to_gif_frame(remove_edge_background(frame)))
        if len(frames) < 2:
            raise SystemExit(f"{name} is not animated; refusing to replace it.")
        frames[0].save(
            path,
            save_all=True,
            append_images=frames[1:],
            duration=durations,
            loop=source.info.get("loop", 0),
            disposal=2,
            transparency=255,
            optimize=False,
        )
    print(f"Removed edge-connected checkerboard and preserved {len(frames)} frames: {name}")
