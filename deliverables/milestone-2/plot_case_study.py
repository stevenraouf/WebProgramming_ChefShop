"""Render the local timing trials and medians for the evaluation guide."""

import json
from pathlib import Path
from statistics import median

import matplotlib

matplotlib.use("Agg")
from matplotlib import pyplot as plt
from matplotlib.ticker import MaxNLocator


EVIDENCE = Path(__file__).resolve().parent / "evidence"
METRICS = [
    ("First contentful paint", "firstContentfulPaintMs"),
    ("Angular navigation", "navigationMs"),
    ("Bootstrap API trip", "apiBootstrapRoundTripMs"),
]


def main():
    rows = json.loads((EVIDENCE / "performance-case.json").read_text(encoding="utf-8"))["results"]
    delays = sorted({row["addedBootstrapDelayMs"] for row in rows})
    if len(delays) != 2 or delays[0] != 0:
        raise ValueError("Expected one baseline and one delayed condition.")
    colors = ["#165340", "#9A4A16"]
    paper = "#FCFBF5"
    fig, axes = plt.subplots(1, 3, figsize=(8.25, 2.75), facecolor=paper)
    fig.subplots_adjust(left=.083, right=.987, top=.72, bottom=.22, wspace=.44)
    fig.text(.0,.957,"Local experiment", fontsize=14, color="#192B27", fontweight="bold", va="top")
    fig.text(.0,.832,f"Each point is one reload. Horizontal lines and labels show medians. Delayed adds {delays[1]} ms before bootstrap.",
             fontsize=8.7, color="#435C54")
    for ax, (title, key) in zip(axes, METRICS):
        ax.set_facecolor(paper)
        ax.set_title(title,fontsize=10.0, fontweight="bold", color="#192B27", pad=4)
        labels = []
        for i, delay in enumerate(delays):
            values = [row[key] for row in rows if row["addedBootstrapDelayMs"] == delay]
            m = median(values)
            jitter = [(j-(len(values)-1)/2)*.13 for j in range(len(values))]
            ax.scatter([i+j for j in jitter], values, marker="o" if i==0 else "D",
                       s=24, color=colors[i], zorder=3, edgecolors=paper, linewidths=.5)
            ax.hlines(m,i-.25,i+.25,color=colors[i],linewidth=2.1,zorder=2)
            labels.append(f"{'Baseline' if i==0 else 'Delayed'}\n{m:g} ms")
        ax.set_xlim(-.46,1.46)
        ax.set_ylim(bottom=0)
        ax.yaxis.set_major_locator(MaxNLocator(nbins=3,integer=True))
        ax.set_axisbelow(True)
        ax.grid(axis="y",color="#D1DAD2",linewidth=.65)
        ax.tick_params(axis="both",which="both",length=0,pad=3,labelsize=8.2,labelcolor="#435C54")
        ax.set_xticks([0,1], labels=labels)
        ax.set_ylabel("ms", fontsize=8.5, labelpad=2,color="#435C54")
        for spine in ax.spines.values():
            spine.set_visible(False)
    fig.savefig(EVIDENCE / "local-performance-trials.png", dpi=220, bbox_inches="tight", pad_inches=.08)
    plt.close(fig)


if __name__ == "__main__":
    main()
