# Carl's Film Stats

A static site built from `Movies_Top_20.xlsx`: diary, films, actors, directors, deceased people (born, died, age at death), franchises and remakes, all cross-linked.

## Refresh after a workbook update

```
pip install openpyxl
python3 build.py path/to/Movies_Top_20.xlsx
git add data/site.json && git commit -m "Refresh data" && git push
```

`build.py` rewrites `data/site.json`; the pages (`index.html`, `app.js`, `style.css`) read it in the browser. GitHub Pages serves the `main` branch root.
