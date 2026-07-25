# Slides

The 20-slide main talk targets 25 minutes; six backup slides follow the
conclusion. Every slide includes short speaker notes.

Quarto is a standalone CLI and is not part of the main `uv` environment. This
workspace keeps the local CLI under `.tools/quarto/`.

```bash
./slides/preview.sh
.tools/quarto/bin/quarto render slides
```

The project writes the rendered site to the repository-root `docs/` directory.
That directory is ignored on `main`. Any future Python
packages needed only by executable slide cells belong in
`requirements_quarto.txt`.

Pushing slide changes to `main` runs `.github/workflows/quarto-pages.yml`. The
workflow installs Quarto 1.10.18, renders the deck on GitHub, and publishes only
the generated site to the separate orphan `gh-pages` branch.
