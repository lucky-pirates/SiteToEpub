# Generuje ikony rozšírenia SiteToEpub bez externých knižníc.
import zlib, struct, os

PAPER = (0xEE, 0xE5, 0xCF)
SPINE = (0x30, 0x46, 0x33)
GREEN = (0x53, 0x68, 0x4B)
RUST = (0xA3, 0x51, 0x2D)
MUTED = (0x76, 0x6F, 0x5E)

SS = 4  # supersampling


def rrect(x0, y0, x1, y1, r):
    def inside(x, y):
        if x < x0 or x > x1 or y < y0 or y > y1:
            return False
        cx = min(max(x, x0 + r), x1 - r)
        cy = min(max(y, y0 + r), y1 - r)
        dx, dy = x - cx, y - cy
        return dx * dx + dy * dy <= r * r
    return inside


def compose(size):
    n = size * SS
    buf = [[(0, 0, 0, 0.0) for _ in range(n)] for _ in range(n)]

    book = rrect(0.13, 0.09, 0.87, 0.91, 0.07)
    spine = rrect(0.13, 0.09, 0.315, 0.91, 0.07)
    lines = [rrect(0.40, y, x1, y + 0.055, 0.027)
             for y, x1 in ((0.30, 0.66), (0.455, 0.72), (0.61, 0.60))]
    mark_body = rrect(0.695, 0.06, 0.795, 0.36, 0.005)

    def mark(x, y):
        if not mark_body(x, y):
            return False
        # zárez do fáborka zdola
        if y > 0.29:
            return abs(x - 0.745) > (y - 0.29) / 0.07 * 0.052
        return True

    for j in range(n):
        y = (j + 0.5) / n
        row = buf[j]
        for i in range(n):
            x = (i + 0.5) / n
            if mark(x, y):
                row[i] = RUST + (1.0,)
            elif book(x, y):
                if spine(x, y):
                    row[i] = SPINE + (1.0,)
                elif any(l(x, y) for l in lines):
                    row[i] = MUTED + (1.0,)
                else:
                    row[i] = PAPER + (1.0,)
    return buf, n


def downsample(buf, n, size, grey=False):
    out = bytearray()
    for py in range(size):
        out.append(0)  # filter none
        for px in range(size):
            r = g = b = a = 0.0
            for j in range(SS):
                row = buf[py * SS + j]
                for i in range(SS):
                    cr, cg, cb, ca = row[px * SS + i]
                    r += cr * ca
                    g += cg * ca
                    b += cb * ca
                    a += ca
            k = SS * SS
            if a > 0:
                r, g, b = r / a, g / a, b / a
            a = a / k
            if grey:
                l = 0.299 * r + 0.587 * g + 0.114 * b
                # jemne odfarbené a priehľadnejšie
                r = g = b = l
                a *= 0.55
            out += bytes((int(r + 0.5), int(g + 0.5), int(b + 0.5), int(a * 255 + 0.5)))
    return bytes(out)


def png(raw, size):
    def chunk(tag, data):
        c = tag + data
        return struct.pack(">I", len(data)) + c + struct.pack(">I", zlib.crc32(c) & 0xFFFFFFFF)
    hdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", hdr)
            + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
dest = os.environ.get("ICON_DIR", dest)
os.makedirs(dest, exist_ok=True)
for size in (16, 32, 48, 128):
    buf, n = compose(size)
    for grey in (False, True):
        name = "icon-%d%s.png" % (size, "-off" if grey else "")
        with open(os.path.join(dest, name), "wb") as f:
            f.write(png(downsample(buf, n, size, grey), size))
        print(name)
