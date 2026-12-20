"""Preview the original SVG card art. Requires Pillow and NumPy."""
import importlib.util
import math
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

spec = importlib.util.spec_from_file_location("canvas_preview", Path(__file__).with_name("render-scenes.py"))
canvas = importlib.util.module_from_spec(spec)
spec.loader.exec_module(canvas)
NUMBER = r"[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?"


def arc_points(x, y, rx, ry, rotation, large, sweep, ex, ey):
    rx, ry = abs(rx), abs(ry)
    if not rx or not ry or (x == ex and y == ey):
        return [(ex, ey)]
    phi = math.radians(rotation)
    co, si = math.cos(phi), math.sin(phi)
    xp, yp = co*(x-ex)/2+si*(y-ey)/2, -si*(x-ex)/2+co*(y-ey)/2
    scale = xp*xp/(rx*rx)+yp*yp/(ry*ry)
    if scale > 1:
        rx *= math.sqrt(scale)
        ry *= math.sqrt(scale)
    top = max(0, rx*rx*ry*ry-rx*rx*yp*yp-ry*ry*xp*xp)
    bottom = max(1e-12, rx*rx*yp*yp+ry*ry*xp*xp)
    k = (-1 if bool(large) == bool(sweep) else 1)*math.sqrt(top/bottom)
    cxp, cyp = k*rx*yp/ry, -k*ry*xp/rx
    cx, cy = co*cxp-si*cyp+(x+ex)/2, si*cxp+co*cyp+(y+ey)/2
    a = math.atan2((yp-cyp)/ry, (xp-cxp)/rx)
    b = math.atan2((-yp-cyp)/ry, (-xp-cxp)/rx)
    span = (b-a) % (2*math.pi)
    if not sweep:
        span -= 2*math.pi
    return [(cx+co*rx*math.cos(t)-si*ry*math.sin(t),
             cy+si*rx*math.cos(t)+co*ry*math.sin(t))
            for t in (a+span*i/40 for i in range(1, 41))]


def path_data(r, data):
    tokens = re.findall(r"[A-Za-z]|"+NUMBER, data)
    i, command, x, y, sx, sy = 0, "", 0, 0, 0, 0
    sizes = dict(M=2, L=2, H=1, V=1, Q=4, C=6, A=7, S=4, T=2)
    last_control = None
    last_type = ""
    while i < len(tokens):
        if tokens[i].isalpha():
            command = tokens[i]
            i += 1
            if command.upper() == "Z":
                r.command(["closePath"])
                x, y = sx, sy
                last_type = "Z"
                continue
        op = command.upper()
        if op not in sizes:
            raise ValueError("Unsupported SVG path command "+command)
        n = sizes[op]
        a = list(map(float, tokens[i:i+n]))
        i += n
        relative = command.islower()
        def point(px, py):
            return (px+x, py+y) if relative else (px, py)
        if op in ("M", "L", "T"):
            end = point(*a)
            if op == "M":
                r.command(["moveTo", *end])
                sx, sy = end
                command = "l" if relative else "L"
            elif op == "T":
                control = (2*x-last_control[0], 2*y-last_control[1]) if last_type in ("Q", "T") else (x, y)
                r.command(["quadraticCurveTo", *control, *end])
                last_control = control
            else:
                r.command(["lineTo", *end])
        elif op in ("H", "V"):
            end = ((x+a[0] if relative else a[0]), y) if op == "H" else (x, (y+a[0] if relative else a[0]))
            r.command(["lineTo", *end])
        elif op in ("Q", "C", "S"):
            pts = [point(*a[j:j+2]) for j in range(0, n, 2)]
            if op == "S":
                control = (2*x-last_control[0], 2*y-last_control[1]) if last_type in ("C", "S") else (x, y)
                pts.insert(0, control)
            r.command(["quadraticCurveTo" if op == "Q" else "bezierCurveTo", *sum((list(p) for p in pts), [])])
            last_control, end = pts[-2], pts[-1]
        else:
            end = point(*a[-2:])
            for p in arc_points(x, y, *a[:5], *end):
                r.command(["lineTo", *p])
        x, y = end
        last_type = op


def transform(r, value):
    for name, args in re.findall(r"(\w+)\(([^)]*)\)", value or ""):
        a = list(map(float, re.findall(NUMBER, args)))
        if name == "translate":
            r.command(["translate", a[0], a[1] if len(a)>1 else 0])
        elif name == "scale":
            r.command(["scale", a[0], a[1] if len(a)>1 else a[0]])
        elif name == "rotate":
            if len(a)>2:
                r.command(["translate", a[1], a[2]])
            r.command(["rotate", math.radians(a[0])])
            if len(a)>2:
                r.command(["translate", -a[1], -a[2]])
        elif name == "matrix":
            r.command(["transform", *a])


def render(file):
    root = ET.parse(file).getroot()
    r = canvas.Renderer(240, 144)
    definitions = {}
    for el in root.iter():
        if el.tag.split("}")[-1] == "linearGradient":
            stops = [(float(s.attrib.get("offset", "0").rstrip("%"))/(100 if "%" in s.attrib.get("offset", "") else 1),
                      s.attrib.get("stop-color", "#000")) for s in el]
            definitions[el.attrib["id"]] = (el.attrib, stops)

    def paint_style(value):
        match = re.fullmatch(r"url\(#([^)]*)\)", value or "")
        if not match or match[1] not in definitions:
            return value
        attrs, stops = definitions[match[1]]
        pts = [p for sub in r.paths for p in sub]
        if not pts:
            return "#000"
        x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts)
        y0, y1 = min(p[1] for p in pts), max(p[1] for p in pts)
        def frac(s):
            return float(s.rstrip("%"))/(100 if "%" in s else 1)
        coords = (x0+(x1-x0)*frac(attrs.get("x1", "0")), y0+(y1-y0)*frac(attrs.get("y1", "0")),
                  x0+(x1-x0)*frac(attrs.get("x2", "1")), y0+(y1-y0)*frac(attrs.get("y2", "0")))
        key = len(r.gradients)+1
        r.gradients[key] = (coords, stops)
        return {"gradient": key}

    def visit(el, inherited):
        tag = el.tag.split("}")[-1]
        if tag in ("defs", "linearGradient", "stop"):
            return
        attrs = {**inherited, **el.attrib}
        r.command(["save"])
        transform(r, el.attrib.get("transform"))
        opacity = r.state["globalAlpha"]*float(el.attrib.get("opacity", 1))
        r.command(["set", "globalAlpha", opacity])
        if tag == "svg" and el is not root:
            x, y = float(el.attrib.get("x", 0)), float(el.attrib.get("y", 0))
            w, h = float(el.attrib["width"]), float(el.attrib["height"])
            vx, vy, vw, vh = map(float, el.attrib.get("viewBox", "0 0 100 100").split())
            s = min(w/vw, h/vh)
            r.command(["translate", x+(w-vw*s)/2-vx*s, y+(h-vh*s)/2-vy*s])
            r.command(["scale", s, s])
        def num(key, default=0):
            return float(el.attrib.get(key, default))
        if tag in ("rect", "circle", "ellipse", "path", "line", "polygon"):
            r.command(["beginPath"])
            if tag == "rect":
                r.command(["roundRect", num("x"), num("y"), num("width"), num("height"), num("rx")])
            elif tag in ("circle", "ellipse"):
                rx, ry = (num("r"), num("r")) if tag == "circle" else (num("rx"), num("ry"))
                r.command(["ellipse", num("cx"), num("cy"), rx, ry, 0, 0, math.pi*2])
            elif tag == "path":
                path_data(r, el.attrib["d"])
            elif tag == "line":
                r.command(["moveTo", num("x1"), num("y1")])
                r.command(["lineTo", num("x2"), num("y2")])
            else:
                points = list(map(float, re.findall(NUMBER, el.attrib["points"])))
                r.command(["moveTo", *points[:2]])
                for i in range(2, len(points), 2):
                    r.command(["lineTo", *points[i:i+2]])
                r.command(["closePath"])
            fill, stroke = attrs.get("fill", "#000"), attrs.get("stroke", "none")
            if fill != "none":
                r.command(["set", "fillStyle", paint_style(fill)])
                r.command(["fill"])
            if stroke != "none":
                r.command(["set", "strokeStyle", paint_style(stroke)])
                r.command(["set", "lineWidth", float(attrs.get("stroke-width", 1))])
                r.command(["stroke"])
        elif tag == "text":
            r.command(["set", "fillStyle", attrs.get("fill", "#000")])
            r.command(["set", "font", attrs.get("font-size", "12")+"px Fredoka"])
            r.command(["set", "textAlign", "center" if attrs.get("text-anchor") == "middle" else "start"])
            r.command(["fillText", el.text or "", num("x"), num("y")])
        for child in el:
            visit(child, attrs)
        r.command(["restore"])
    visit(root, {})
    return r.image.resize((240, 144), Image.Resampling.LANCZOS).convert("RGB")


def main():
    folder = Path(sys.argv[1])
    files = sorted(folder.glob("*.svg"))
    font = ImageFont.truetype(str(canvas.FONT), 12)
    sheet = Image.new("RGB", (3*122+8, math.ceil(len(files)/3)*143+8), "#242529")
    draw = ImageDraw.Draw(sheet)
    for i, file in enumerate(files):
        art = render(file).resize((165, 99), Image.Resampling.LANCZOS)
        x, y = 8+(i%3)*122, 8+(i//3)*143
        tile = Image.new("RGB", (110, 135), "#4c455d")
        tile.paste(art, (-27, 35))
        d = ImageDraw.Draw(tile)
        d.text((8, 8), file.stem.upper(), font=font, fill="#fff3df")
        d.rounded_rectangle((8, 24, 35, 26), radius=1, fill="#fff3df")
        sheet.paste(tile, (x, y))
    sheet.save(folder / "cards.png")


if __name__ == "__main__":
    main()
