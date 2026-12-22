"""Add a monthly report PDF to the site.
Usage (Windows):  py tools\\add_report.py "C:\\path\\November_Report.pdf" 2026-11
Copies the PDF to reports/YYYY-MM_Monthly_Report.pdf (metadata removed if pypdf is installed)
and adds it to reports/index.json. The Reports page lists newest first."""
import sys, json, shutil, os, datetime
if len(sys.argv) != 3:
    sys.exit(__doc__)
src, month = sys.argv[1], sys.argv[2]
try:
    y, m = month.split("-"); label = datetime.date(int(y), int(m), 1).strftime("%B") + " Report"
except Exception:
    sys.exit("Month must look like 2026-11")
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rep = os.path.join(root, "reports"); os.makedirs(rep, exist_ok=True)
name = f"{month}_Monthly_Report.pdf"; dst = os.path.join(rep, name)
try:
    from pypdf import PdfReader, PdfWriter
    w = PdfWriter()
    for pg in PdfReader(src).pages: w.add_page(pg)
    w.add_metadata({}); 
    with open(dst, "wb") as f: w.write(f)
    print("Copied with PDF metadata removed.")
except ImportError:
    shutil.copyfile(src, dst); print("Copied as is (install pypdf to strip PDF metadata).")
ip = os.path.join(rep, "index.json")
items = json.load(open(ip)) if os.path.exists(ip) else []
items = [i for i in items if i["month"] != month] + [{"month": month, "label": label, "file": name}]
items.sort(key=lambda i: i["month"], reverse=True)
json.dump(items, open(ip, "w"), indent=1)
print(f"Added {label} -> reports/{name}")
