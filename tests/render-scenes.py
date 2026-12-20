"""Render recorded Canvas commands for visual QA. Requires Pillow and NumPy."""
import copy
import json
import math
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageColor, ImageDraw, ImageFont

SCALE = 2
FONT = Path(__file__).resolve().parents[1] / "Fredoka.ttf"
IDENTITY = (1, 0, 0, 1, 0, 0)


def multiply(m, n):
    a, b, c, d, e, f = m
    g, h, i, j, k, l = n
    return (a*g+c*h, b*g+d*h, a*i+c*j, b*i+d*j, a*k+c*l+e, b*k+d*l+f)


def transform(m, x, y):
    a, b, c, d, e, f = m
    return ((a*x+c*y+e)*SCALE, (b*x+d*y+f)*SCALE)


def color(value):
    if not isinstance(value, str):
        return (0, 0, 0, 255)
    try:
        return ImageColor.getcolor(value, "RGBA")
    except ValueError:
        return (0, 0, 0, 255)


class Renderer:
    def __init__(self, width=360, height=720):
        self.image = Image.new("RGBA", (width*SCALE, height*SCALE), "#242529")
        self.state = dict(matrix=IDENTITY, fillStyle="#000", strokeStyle="#000",
                          lineWidth=1, globalAlpha=1, font="10px sans-serif", textAlign="start")
        self.stack, self.paths, self.gradients = [], [], {}

    def point(self, x, y):
        return transform(self.state["matrix"], x, y)

    def move(self, p):
        self.paths.append([p])

    def line(self, p):
        if not self.paths:
            self.move(p)
        else:
            self.paths[-1].append(p)

    def curve(self, points):
        if not self.paths:
            self.move(points[-1])
            return
        start = self.paths[-1][-1]
        pts = [start, *points]
        for i in range(1, 21):
            t = i/20
            work = list(pts)
            while len(work) > 1:
                work = [((1-t)*a[0]+t*b[0], (1-t)*a[1]+t*b[1])
                        for a, b in zip(work, work[1:])]
            self.line(work[0])

    def arc(self, x, y, rx, ry, rot, start, end, reverse=False):
        if reverse:
            while end > start:
                end -= 2*math.pi
        else:
            while end < start:
                end += 2*math.pi
        span = max(-2*math.pi, min(2*math.pi, end-start))
        count = max(3, min(120, int(abs(span)*max(rx, ry)*3)+2))
        for i in range(count+1):
            a = start+span*i/count
            u, v = rx*math.cos(a), ry*math.sin(a)
            self.line(self.point(x+u*math.cos(rot)-v*math.sin(rot),
                                 y+u*math.sin(rot)+v*math.cos(rot)))

    def paint(self, stroke=False):
        paths = [p for p in self.paths if len(p) > 1]
        if not paths:
            return
        m = self.state["matrix"]
        width = max(1, round(self.state["lineWidth"]*SCALE*math.sqrt(abs(m[0]*m[3]-m[1]*m[2]))))
        mask = Image.new("L", self.image.size)
        draw = ImageDraw.Draw(mask)
        for p in paths:
            if stroke:
                draw.line(p, fill=255, width=width, joint="curve")
                if width > 2:
                    r = width/2
                    for x, y in (p[0], p[-1]):
                        draw.ellipse((x-r, y-r, x+r, y+r), fill=255)
            elif len(p) >= 3:
                draw.polygon(p, fill=255)
        box = mask.getbbox()
        if not box:
            return
        mask = mask.crop(box)
        style = self.state["strokeStyle" if stroke else "fillStyle"]
        alpha = max(0, min(1, self.state["globalAlpha"]))
        if isinstance(style, dict) and style.get("gradient") in self.gradients:
            coords, stops = self.gradients[style["gradient"]]
            if not stops:
                return
            x0, y0, x1, y1 = coords
            yy, xx = np.mgrid[box[1]:box[3], box[0]:box[2]]
            dx, dy = x1-x0, y1-y0
            t = np.clip(((xx-x0)*dx+(yy-y0)*dy)/max(1e-8, dx*dx+dy*dy), 0, 1)
            stops = sorted(stops)
            positions = [s[0] for s in stops]
            colors = [color(s[1]) for s in stops]
            data = np.stack([np.interp(t, positions, [c[k] for c in colors])
                             for k in range(4)], axis=-1).astype("uint8")
            layer = Image.fromarray(data, "RGBA")
        else:
            layer = Image.new("RGBA", mask.size, color(style))
        a = np.asarray(mask, dtype=np.float32)*np.asarray(layer.getchannel("A"), dtype=np.float32)/255*alpha
        layer.putalpha(Image.fromarray(a.astype("uint8")))
        self.image.alpha_composite(layer, (box[0], box[1]))

    def rect(self, x, y, w, h):
        self.paths = [[self.point(x, y), self.point(x+w, y),
                       self.point(x+w, y+h), self.point(x, y+h)]]

    def command(self, cmd):
        op, *a = cmd
        if op == "set":
            self.state[a[0]] = a[1]
        elif op == "save":
            self.stack.append(self.state.copy())
        elif op == "restore":
            if self.stack:
                self.state = self.stack.pop()
        elif op in ("translate", "scale", "rotate", "transform", "setTransform"):
            if op == "translate":
                n = (1, 0, 0, 1, *a)
            elif op == "scale":
                n = (a[0], 0, 0, a[1], 0, 0)
            elif op == "rotate":
                c, s = math.cos(a[0]), math.sin(a[0])
                n = (c, s, -s, c, 0, 0)
            else:
                n = tuple(a)
            self.state["matrix"] = n if op == "setTransform" else multiply(self.state["matrix"], n)
        elif op == "gradient":
            self.gradients[a[0]] = [(*self.point(a[1], a[2]), *self.point(a[3], a[4])), []]
        elif op == "stop":
            self.gradients[a[0]][1].append((a[1], a[2]))
        elif op == "beginPath":
            self.paths = []
        elif op == "moveTo":
            self.move(self.point(*a[:2]))
        elif op == "lineTo":
            self.line(self.point(*a[:2]))
        elif op == "closePath":
            if self.paths:
                self.paths[-1].append(self.paths[-1][0])
        elif op == "quadraticCurveTo":
            self.curve([self.point(*a[:2]), self.point(*a[2:])])
        elif op == "bezierCurveTo":
            self.curve([self.point(*a[i:i+2]) for i in (0, 2, 4)])
        elif op == "arc":
            self.arc(a[0], a[1], a[2], a[2], 0, a[3], a[4], a[5] if len(a)>5 else False)
        elif op == "ellipse":
            self.arc(*a[:7], a[7] if len(a)>7 else False)
        elif op == "roundRect":
            x, y, w, h, r = a[:5]
            r = min(r, w/2, h/2)
            self.paths = []
            for cx, cy, start in ((x+w-r, y+r, -math.pi/2), (x+w-r, y+h-r, 0),
                                  (x+r, y+h-r, math.pi/2), (x+r, y+r, math.pi)):
                self.arc(cx, cy, r, r, 0, start, start+math.pi/2)
        elif op in ("fill", "stroke"):
            self.paint(op == "stroke")
        elif op in ("fillRect", "strokeRect"):
            self.rect(*a[:4])
            self.paint(op == "strokeRect")
        elif op == "fillText":
            text, x, y = a[:3]
            size = re.search(r"([\d.]+)px", self.state["font"])
            font = ImageFont.truetype(str(FONT), max(1, round((float(size[1]) if size else 12)*SCALE)))
            anchor = "ms" if self.state["textAlign"] == "center" else "ls"
            ImageDraw.Draw(self.image).text(self.point(x, y), str(text), font=font,
                                            fill=color(self.state["fillStyle"]), anchor=anchor)
        elif op == "image":
            _, _, commands, x, y, w, h = a
            if commands:
                _, iw, ih, data, _, _ = commands[-1]
                im = Image.frombytes("RGBA", (iw, ih), bytes(data))
                im = im.resize((round(w*SCALE), round(h*SCALE)), Image.Resampling.NEAREST)
                self.image.alpha_composite(im, tuple(round(v) for v in self.point(x, y)))


def main():
    folder = Path(sys.argv[1])
    previews = []
    for file in sorted(folder.glob("*.json")):
        renderer = Renderer()
        for command in json.loads(file.read_text(encoding="utf-8")):
            renderer.command(command)
        image = renderer.image.resize((360, 720), Image.Resampling.LANCZOS).convert("RGB")
        image.save(folder / (file.stem+".png"))
        previews.append((file.stem, image))
    sheet = Image.new("RGB", (4*190, math.ceil(len(previews)/4)*390), "#242529")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype(str(FONT), 15)
    for i, (name, image) in enumerate(previews):
        x, y = i%4*190, i//4*390
        sheet.paste(image.resize((180, 360), Image.Resampling.LANCZOS), (x+5, y+23))
        draw.text((x+8, y+3), name, fill="white", font=font)
    sheet.save(folder / "contact-sheet.png")


if __name__ == "__main__":
    main()
