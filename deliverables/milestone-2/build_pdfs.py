"""Build the course report and the evaluation companion from the verified evidence."""

import argparse
import json
import os
import sys
from pathlib import Path
from statistics import median
from xml.sax.saxutils import escape

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / ".report-pdf-runtime"))
from PIL import Image, ImageOps
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

W, H = A4
M = 43
WIDTH = W - 2 * M
EVIDENCE = HERE / "evidence"
INK = "#192B27"
GREEN = "#15513E"
GOLD = "#A9511D"
QUIET = "#435C54"
HAIR = "#C7D6CC"
PALE = "#EDF3EB"
PAPER = "#FCFBF5"


def colour(value):
    return colors.HexColor(value)


def init_fonts():
    display = ROOT / "chefshop/public/assets/motion/BebasNeue.ttf"
    pdfmetrics.registerFont(TTFont("Display", str(display)))
    # The report remains rebuildable outside Windows with PDF core sans fonts.
    windows = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"
    body, bold = "Helvetica", "Helvetica-Bold"
    if (windows / "arial.ttf").is_file() and (windows / "arialbd.ttf").is_file():
        pdfmetrics.registerFont(TTFont("ChefBody", str(windows / "arial.ttf")))
        pdfmetrics.registerFont(TTFont("ChefBold", str(windows / "arialbd.ttf")))
        pdfmetrics.registerFontFamily("ChefBody", normal="ChefBody", bold="ChefBold")
        body, bold = "ChefBody", "ChefBold"
    return body, bold


BODY, BOLD = init_fonts()


class Book:
    def __init__(self, path, kind, team_name):
        self.c = Canvas(str(path), pagesize=A4, pageCompression=1)
        self.c.setTitle("ChefShop | " + kind)
        self.c.setAuthor(team_name)
        self.c.setSubject("ICS 511 Web Programming, Winter 2026, Idea 6")
        self.kind = kind
        self.count = 0
        self.y = 0
        self.page_title = ""

    def fit(self, height):
        if self.y - height < 52:
            raise ValueError(f"Page {self.count} ({self.page_title}) needs {height:.1f} pt at y={self.y:.1f}")

    def rect(self, x, y, width, height, fill):
        self.c.setFillColor(colour(fill))
        self.c.rect(x, y, width, height, stroke=0, fill=1)

    def line(self, x1, y1, x2, y2, color=HAIR):
        self.c.setStrokeColor(colour(color))
        self.c.setLineWidth(0.65)
        self.c.line(x1, y1, x2, y2)

    def text(self, text, x, y, font=BODY, size=10, color=INK, align="left"):
        self.c.setFont(font, size)
        self.c.setFillColor(colour(color))
        getattr(self.c, {"left": "drawString", "right": "drawRightString", "center": "drawCentredString"}[align])(x, y, text)

    def begin(self, tag, title, description="", anchor=None):
        if self.count:
            self.c.showPage()
        self.count += 1
        self.page_title = title
        self.c.bookmarkPage(anchor or f"page-{self.count}")
        self.c.addOutlineEntry(title, anchor or f"page-{self.count}", level=0, closed=False)
        self.rect(0, 0, W, H, PAPER)
        self.rect(0, H-5, W, 5, GREEN)
        self.text("ChefShop", M, H-39, "Display", 25)
        self.text("ICS 511   /   WINTER 2026", W-M, H-36, BOLD, 8, QUIET, "right")
        self.line(M, H-50, W-M, H-50)
        self.text(tag.upper(), M, H-76, BOLD, 9, GOLD)
        self.text(title, M, H-117, "Display", 43)
        self.y = H-131
        if description:
            self.p(description, size=11.6, leading=16.5, color=QUIET, gap=16)
        self.line(M, 41, W-M, 41)
        self.text(self.kind, M, 25, BODY, 8.3, QUIET)
        self.text(f"ChefShop    /    {self.count:02}", W-M, 25, BOLD, 8.3, GREEN, "right")

    @staticmethod
    def para(text, size=10.3, leading=14.3, color=INK, font=BODY):
        return Paragraph(text, ParagraphStyle("text", fontName=font, fontSize=size, leading=leading, textColor=colour(color), alignment=TA_LEFT, splitLongWords=1, spaceAfter=0))

    def p(self, text, *, size=10.3, leading=14.3, gap=9, color=INK):
        p = self.para(text, size, leading, color)
        _, h = p.wrap(WIDTH, H)
        self.fit(h)
        p.drawOn(self.c, M, self.y-h)
        self.y -= h+gap

    def title(self, text):
        self.fit(27)
        self.text(text, M, self.y-15, "Display", 21, GREEN)
        self.y -= 25

    def answer(self, label, text):
        side = 52
        p = self.para(text, 10.5, 14.5)
        _, h = p.wrap(WIDTH-side, H)
        self.fit(h)
        self.text(label.upper(), M, self.y-10, BOLD, 8.1, GOLD)
        p.drawOn(self.c, M+side, self.y-h)
        self.y -= h+8

    def box(self, title, body):
        p = self.para(body, 10.3, 14.5, INK)
        _, h = p.wrap(WIDTH-29, H)
        box = h+38
        self.fit(box)
        self.rect(M, self.y-box, WIDTH, box, PALE)
        self.rect(M, self.y-box, 3, box, GREEN)
        self.text(title.upper(), M+14, self.y-16, BOLD, 8.3, GREEN)
        p.drawOn(self.c, M+14, self.y-23-h)
        self.y -= box+13

    def table(self, headings, rows, widths, size=9.3, lead=13, pad=6):
        if abs(sum(widths)-1) > 0.001:
            raise ValueError(f"Bad table widths: {widths}")
        widths = [WIDTH*w for w in widths]
        for idx, row in enumerate([headings, *rows]):
            header = idx == 0
            paras = [self.para(str(v), size-0.2 if header else size, lead, "#FFFFFF" if header else INK, BOLD if header else BODY) for v in row]
            heights = [p.wrap(w-2*pad,H)[1] for p,w in zip(paras,widths)]
            rh = max(heights)+2*pad
            self.fit(rh)
            if header or idx % 2 == 1:
                self.rect(M,self.y-rh,WIDTH,rh,GREEN if header else "#F0F3ED")
            x = M
            for p,w,h in zip(paras,widths,heights):
                p.drawOn(self.c,x+pad,self.y-pad-h)
                x += w
            self.y -= rh
            if not header:
                self.line(M,self.y,W-M,self.y)
        self.y -= 13

    def trace(self, steps):
        for n,(title,explain) in enumerate(steps,1):
            side = 31
            p = self.para("<b>"+escape(title)+"</b>  "+explain,10.4,14.5)
            _,h = p.wrap(WIDTH-side,H)
            self.fit(max(h,18))
            self.c.setFillColor(colour(GREEN))
            self.c.circle(M+9,self.y-8,8.5,stroke=0,fill=1)
            self.text(str(n),M+9,self.y-10.8,BOLD,8,"#FFFFFF","center")
            p.drawOn(self.c,M+side,self.y-h)
            self.y -= max(h,18)+7
        self.y -= 2

    def flow(self, nodes):
        """Draw a print-friendly workflow with selectable text and explicit arrows."""
        gutter = 17
        w = (WIDTH - (len(nodes)-1)*gutter)/len(nodes)
        h = 48
        self.fit(h)
        for index,(label, detail) in enumerate(nodes):
            x = M + index*(w+gutter)
            self.rect(x,self.y-h,w,h, GREEN if index == 0 else PALE)
            self.text(label,x+9,self.y-18,BOLD,10,"#FFFFFF" if index == 0 else GREEN)
            self.text(detail,x+9,self.y-34,BODY,8.1,"#EDF5EF" if index == 0 else QUIET)
            if index < len(nodes)-1:
                ax=x+w+2
                ay=self.y-h/2
                self.line(ax,ay,ax+12,ay,GOLD)
                self.line(ax+8,ay+3,ax+12,ay,GOLD)
                self.line(ax+8,ay-3,ax+12,ay,GOLD)
        self.y -= h+12

    def source(self, text):
        self.p("<b>Open in the source tree</b> &nbsp; "+text,size=9.2,leading=13,color=QUIET)

    def sample(self,path,caption):
        im=ImageOps.exif_transpose(Image.open(path)).convert("RGB")
        w=WIDTH*.70
        h=w*im.height/im.width
        x=M+w+12
        cap=self.para(caption,9.2,13.2,QUIET)
        _,ch=cap.wrap(W-M-x,H)
        self.fit(max(h,ch))
        self.c.drawImage(ImageReader(im),M,self.y-h,w,h)
        cap.drawOn(self.c,x,self.y-ch)
        self.y -= max(h,ch)+12

    def figure(self, path, crop=None):
        with Image.open(path) as im:
            if crop:
                im = im.crop(crop)
            height = WIDTH * im.height / im.width
            self.fit(height)
            self.c.drawImage(ImageReader(im), M, self.y-height, WIDTH, height)
        self.y -= height+9

    def index(self, sections):
        for number, label, reason, anchor in sections:
            self.fit(30)
            self.text(f"{number:02}",M,self.y-11,"Display",17,GOLD)
            self.text(label,M+27,self.y-10,BOLD,10)
            self.text(reason,W-M,self.y-10,BODY,9,QUIET,"right")
            self.c.linkRect("",anchor,(M,self.y-19,W-M,self.y+4),relative=0,thickness=0)
            self.line(M,self.y-19,W-M,self.y-19)
            self.y -= 25
        self.y -= 9

    def save(self):
        self.c.save()


def load_evidence():
    evidence = json.loads((EVIDENCE / "evaluation.json").read_text(encoding="utf8"))
    ingestion = json.loads((EVIDENCE / "logrocket-ingestion.json").read_text(encoding="utf8"))
    evidence["ingestion_link"] = escape(ingestion["sessionUrl"])
    evidence["ingestion_result"] = (
        f"A fresh Edge session made {ingestion['requestsBeforeConsent']} LogRocket requests before consent. "
        f"After opt-in, {ingestion['successfulIngestionRequests']} successful requests carried "
        f"{', '.join(map(escape,ingestion['events']))} (HTTP {ingestion['apiStatus']})."
    )
    study = json.loads((EVIDENCE / "performance-case.json").read_text(encoding="utf8"))
    samples = study["results"]
    delays = sorted({row["addedBootstrapDelayMs"] for row in samples})
    if len(delays) != 2 or delays[0] != 0:
        raise ValueError("Expected one baseline and one delayed condition for the case study.")
    delay = delays[1]
    groups = [[row for row in samples if row["addedBootstrapDelayMs"] == d] for d in delays]
    keys = ["firstContentfulPaintMs", "navigationMs", "apiBootstrapRoundTripMs"]
    paired = [[round(median([row[key] for row in g])) for g in groups] for key in keys]
    evidence["case_short"] = (
        f"An administrator reloaded the local dashboard {len(samples)} times, alternating between baseline and a {delay} ms "
        f"delay before the bootstrap API request. Median values (baseline / delayed) were {paired[0][0]} / {paired[0][1]} ms "
        f"for paint, {paired[1][0]} / {paired[1][1]} ms for navigation and {paired[2][0]} / {paired[2][1]} ms for the API."
    )
    difference = paired[2][1] - paired[2][0]
    evidence["case_full"] = (
        f"One local administrator session alternated {len(groups[0])} baseline and {len(groups[1])} delayed reloads. "
        f"The browser intercepted GET /api/bootstrap in both conditions. The API median changed by {difference:+d} ms. "
        f"Caching and scheduling can affect a sample this small. Each panel has its own vertical scale."
    )
    return evidence


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=HERE)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    evidence = load_evidence()
    team = json.loads((ROOT / "deliverables/team.json").read_text(encoding="utf8"))
    evidence["team_name"] = escape(team["teamName"])
    members = [[escape(member[field]) for field in ("name","id","email")] for member in team["members"]]
    from report_content import build_report, build_guide
    for name, kind, fn in [
        ("ChefShop_Milestone_2_Report.pdf","Milestone 2 course report",build_report),
        ("ChefShop_Evaluation_Guide.pdf","Milestone 2 evaluation guide",build_guide),
    ]:
        book = Book(args.out / name,kind,team["teamName"])
        fn(book,evidence,HERE,EVIDENCE,members)
        book.save()
        print(f"{name}  {book.count} pages")


if __name__ == "__main__":
    main()
