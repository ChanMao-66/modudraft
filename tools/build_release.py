#!/usr/bin/env python3
"""從目前原始碼建立完整 ZIP 與可離線使用的廚具 HTML。"""

import argparse
import base64
import io
import json
import re
from datetime import date
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[1]
APP_FILES = ("projects.html", "motion.html", "index.html", "modudraft_fixed.html", "manifest.webmanifest", "service-worker.js")
APP_DIRS = ("assets", "icons", "shared", "system-cabinet-prototype", "docs")
THREE_SRC = "tools/vendor/three-r128.min.js"
THREE_LICENSE = "tools/vendor/three-r128-LICENSE.txt"
THREE_URL = f"./{THREE_SRC}"
SITE_URL = "https://chanmao-66.github.io/modudraft/"


def release_date(value):
    try:
        parsed = date.fromisoformat(value)
    except ValueError as error:
        raise argparse.ArgumentTypeError("日期格式為 YYYY-MM-DD") from error
    if value != parsed.isoformat() or not 1980 <= parsed.year <= 2107:
        raise argparse.ArgumentTypeError("請用 YYYY-MM-DD，年份須在 ZIP 支援範圍 1980 至 2107")
    return parsed


def release_label(value):
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value):
        raise argparse.ArgumentTypeError("標籤請使用小寫英數，可用連字號分詞")
    return value


def brand_manifest(files):
    # brand.js 的設定物件使用 JSON 語法，可在不執行瀏覽器程式的情況下同步 PWA。
    source = files["shared/brand.js"].decode("utf-8-sig")
    brand = json.loads(re.search(r"const brand = Object.freeze\((\{.*?\})\);", source, re.DOTALL).group(1))
    manifest = json.loads(files["manifest.webmanifest"])
    manifest["name"] = brand["display"] + " 廚具與系統櫃工作台"
    manifest["short_name"] = brand["chinese"]
    for icon, size in zip(manifest["icons"], ("icon", "largeIcon")):
        icon["src"] = "./" + brand[size]
    return json.dumps(manifest, ensure_ascii=False, indent=2).encode("utf-8") + b"\n"


def snapshot():
    # 直接讀取工作目錄，收錄尚未提交的本版變更，也讓解壓後可離線重建。
    paths = [ROOT / name for name in (*APP_FILES, "tools/build_release.py", "tools/review-smoke.cjs", "tools/studio-check.cjs", "tools/workshop-check.cjs", "tools/vendor/lucide-0.468.0.min.js", "tools/vendor/lucide-LICENSE.txt", THREE_SRC, THREE_LICENSE)]
    paths.extend(path for path in ROOT.glob("*.md") if path.name != "修改紀錄.md")
    for directory in APP_DIRS:
        paths.extend(path for path in (ROOT / directory).rglob("*") if path.is_file())
    return {path.relative_to(ROOT).as_posix(): path.read_bytes() for path in sorted(paths)}


def data_url(content, mime_type):
    encoded = base64.b64encode(content).decode("ascii")
    return f"data:{mime_type};base64,{encoded}"


def make_standalone(files):
    markup = files["modudraft_fixed.html"].decode("utf-8").replace("\r\n", "\n")

    def inline_resource(match, tag):
        filename = match[1]
        contents = files[filename].decode("utf-8")
        if re.search(fr"</{tag}\b", contents, re.IGNORECASE):
            raise ValueError(f"{filename} 包含會提早關閉 <{tag}> 的字串")
        return f"<{tag}>\n/* {filename} */\n{contents}\n</{tag}>"

    # 保留網頁的 CSS、JS 順序，並將圖示和教學預覽一起放入同一份 HTML。
    markup = markup.replace("廚具設計工作台｜", "廚具設計工作台（單檔版）｜", 1)
    markup = re.sub(
        r'^  <link[^\n]*(?:fonts\.(?:googleapis|gstatic)\.com|rel="manifest")[^\n]*>\n',
        "",
        markup,
        flags=re.MULTILINE,
    )
    markup = re.sub(
        r'<link rel="stylesheet" href="\./(shared/[^"?]+)(?:\?[^"\n]+)?">',
        lambda match: inline_resource(match, "style"),
        markup,
    )
    markup = re.sub(
        r'<script src="\./(shared/[^"?]+)(?:\?[^"\n]+)?"></script>',
        lambda match: inline_resource(match, "script"),
        markup,
    )
    markup = re.sub(
        r'"\./(icons/[\w.-]+\.png)"',
        lambda match: f'"{data_url(files[match[1]], "image/png")}"',
        markup,
    )
    tutorial = data_url(files["assets/kitchen-workbench.png"], "image/png")
    markup = markup.replace('assetBase: "./",', f'assetBase: "./",\n        previewImage: "{tutorial}",')
    markup = markup.replace('href="./index.html"', f'href="{SITE_URL}"')

    # 單檔不需網站快取。Three.js 仍在開啟 3D 時載入，授權可直接在檔案中查閱。
    markup = re.sub(
        r'^      if \("serviceWorker" in navigator[^\n]*\n'
        r'        navigator\.serviceWorker\.register\([^\n]+\n      }\n',
        "",
        markup,
        flags=re.MULTILINE,
    )
    # 新版頁尾以單行註冊 PWA；獨立 HTML 無相鄰 service-worker.js。
    markup = re.sub(r'<script>if\("serviceWorker" in navigator[^<]+serviceWorker\.register\("[^"]+"\)[^<]*</script>', "", markup)
    if markup.count(THREE_URL) != 1:
        raise ValueError("廚具的 Three.js 載入位置已變更，請同步調整打包方式")
    markup = markup.replace(THREE_URL, data_url(files[THREE_SRC], "text/javascript"))
    license_text = files[THREE_LICENSE].decode("utf-8").rstrip()
    markup = markup.replace("</head>", f"<!-- Three.js r128\n{license_text}\n-->\n</head>", 1)
    if re.search(r'<(?:link|script|img)\b[^>]*(?:href|src)="\./', markup):
        raise ValueError("廚具單檔仍有未內嵌的相對資源")
    # 單檔搬到空資料夾仍可查圖與操作 3D。只在開啟資源時才解析內頁。
    def inline_page(name):
        page = files[name].decode("utf-8")
        # 內嵌資源頁沒有工作台首頁，不重複打包配置引擎。
        if name == "index.html":
            page = re.sub(r'<script src="\./shared/kitchen-(?:workflow|diagram)\.js[^"]*"></script>', "", page)
        page = re.sub(r'<link rel="manifest"[^>]*>', "", page)
        page = re.sub(r'<link rel="stylesheet" href="\./(shared/[^"?]+)[^"]*">',
                      lambda m: inline_resource(m, "style"), page)
        page = re.sub(r'<script src="\./(shared/[^"?]+)[^"]*"></script>',
                      lambda m: inline_resource(m, "script"), page)
        return re.sub(r'"(?:\./)?icons/modudraft-192-refined.png"',
                      lambda _: '"' + data_url(files["icons/modudraft-192-refined.png"], "image/png") + '"', page)

    def safe_json(obj):
        return json.dumps(obj, ensure_ascii=False).replace("<", "\\u003c")

    motion = inline_page("motion.html").replace('<html lang=', '<html data-scene="0" lang=')
    motion = re.sub(r'"\./tools/vendor/three-r128.min.js[^"]*"',
                    lambda _: '"' + data_url(files[THREE_SRC], "text/javascript") + '"', motion)
    images = {Path(k).stem: data_url(v, "image/jpeg") for k, v in files.items()
              if k.startswith("assets/k4/") and k.endswith(".jpg")}
    pack = safe_json({"images": images, "motion": motion})
    swatches = "\n".join(files[f"shared/k4/swatch{i}.js"].decode("utf-8") for i in range(5))
    hub = re.sub(r'<section id="home">.*?</section>', "", inline_page("index.html"), flags=re.S)
    hub = hub.replace("<main ", f"<script>window.offlinePack={pack};\n{swatches}</script><main ", 1)
    markup = markup.replace("</body>", f'<script type="application/json" id="offline-hub">{safe_json(hub)}</script></body>', 1)
    return markup.encode("utf-8")


def make_zip(files, day):
    # 檔案順序及 ZIP 時間戳都固定，避免檔案複製時間影響產物。
    archive = io.BytesIO()
    stamp = (day.year, day.month, day.day, 0, 0, 0)
    with ZipFile(archive, "w") as zipped:
        for filename, contents in sorted(files.items()):
            info = ZipInfo(f"{day.isoformat()}/{filename}", stamp)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            zipped.writestr(info, contents, compress_type=ZIP_DEFLATED, compresslevel=9)
    return archive.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path, help="發佈檔案的輸出目錄")
    parser.add_argument("--date", required=True, type=release_date, help="發佈日期 YYYY-MM-DD")
    parser.add_argument("--label", required=True, type=release_label, help="檔名標籤，例如 view-update")
    args = parser.parse_args()

    files = snapshot()
    files["manifest.webmanifest"] = brand_manifest(files)
    release_notes = files.get(f"docs/releases/{args.date}.md")
    if release_notes:
        files["修改紀錄.md"] = release_notes
    suffix = f"{args.date}-{args.label}"
    standalone_name = f"MODUDRAFT-Kitchen-{suffix}.html"
    standalone = make_standalone(files)
    files[standalone_name] = standalone
    artifacts = {standalone_name: standalone, f"MODUDRAFT-{suffix}.zip": make_zip(files, args.date)}
    args.output.mkdir(parents=True, exist_ok=True)
    for filename, contents in artifacts.items():
        target = args.output / filename
        target.write_bytes(contents)
        print(f"{target} ({len(contents):,} bytes)")


if __name__ == "__main__":
    main()
