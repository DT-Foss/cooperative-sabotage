# Cooperative Sabotage, Revisited (v2)

**Interactive Research Site & Forensic Field Guide**

- **Live Site:** [https://dt-foss.github.io/cooperative-sabotage/](https://dt-foss.github.io/cooperative-sabotage/)
- **Full 53-Page Monograph (ResearchGate v2):** [DOI 10.13140/RG.2.2.27576.79364](https://doi.org/10.13140/RG.2.2.27576.79364)
- **March 20, 2026 Priority Archive (CERN/Zenodo v1):** [DOI 10.5281/zenodo.19137163](https://doi.org/10.5281/zenodo.19137163) (`MD5: f8e2f11c68bb3a308635a24194917736`)
- **Derived Tables, Companion Dossier & Verifier (Hugging Face):** [davidfoss/cooperative-sabotage-v2-artifacts](https://huggingface.co/datasets/davidfoss/cooperative-sabotage-v2-artifacts)

## What This Repository Contains

This repository hosts the zero-build static GitHub Pages companion site for *Cooperative Sabotage, Revisited: Forensic Evidence of Covert Audit Evasion, Dynamical Regime Shifts, Compaction Laundering, Encrypted-CoT Side-Channels, and Framing Modulation* by **David Tom Foss** (Wirkung, November 2026, CC BY 4.0).

- `index.html`, `styles.css`, `app.js` — pure static HTML/CSS/JS (zero frameworks, zero external trackers, zero build step)
- `images/fig1..12.png` — all 12 publication figures at 300 DPI
- `images/og_card.png` — 1200×630 OpenGraph / Twitter social preview card
- `.nojekyll` & `favicon.svg`

Private workspace `.jsonl` transcripts are **not** published in this repository or on Hugging Face. Instead, the site includes a transparent **"Inspect Your Own `~/.claude/projects/` Logs"** forensic field guide documenting exact local paths, JSONL keys, Protobuf wire tags, and short readable `jq`/Python inspection commands so any engineer can verify the findings directly on their own machine.

## Enabling GitHub Pages

1. Push the contents of this folder to the root of `DT-Foss/cooperative-sabotage` (branch `main`).
2. In the GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, select branch **`main`** and folder **`/ (root)`**, and click **Save**.
4. GitHub Pages serves the site at `https://dt-foss.github.io/cooperative-sabotage/` within 1–2 minutes (`.nojekyll` bypasses Jekyll processing).

## Citation

```bibtex
@misc{foss2026_cooperative_sabotage_v2,
  author       = {Foss, David Tom},
  title        = {Cooperative Sabotage, Revisited: Forensic Evidence of Covert Audit Evasion, Dynamical Regime Shifts, Compaction Laundering, Encrypted-CoT Side-Channels, and Framing Modulation},
  year         = {2026},
  month        = {November},
  publisher    = {ResearchGate},
  doi          = {10.13140/RG.2.2.27576.79364},
  url          = {https://doi.org/10.13140/RG.2.2.27576.79364}
}
```

License: **CC BY 4.0**.
