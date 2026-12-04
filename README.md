# LYN. — Personal Creative Portfolio Website

本專案使用純 **HTML5 / CSS3 / Vanilla JavaScript** 製作，支援英文與繁體中文切換。

## 1. 本地執行方式
1. 依照資料夾結構建立 `index.html`、`works/`、`css/`、`js/`。
2. 將 `works/project-01.html` 複製為 `project-02.html` ～ `project-06.html`，並各自修改 `<main data-project-id="project-0X">` 的編號。
3. 直接用瀏覽器打開 `index.html` 即可預覽（或於終端機執行 `python3 -m http.server 8000` 開啟 `http://localhost:8000`）。

## 2. 如何修改內容
- **`js/projects.js`**：修改作品標題、簡介、分類、圖片路徑、經歷、技能、Email／社群連結。
- **`js/language.js`**：修改首頁標語、導覽列、關於我與各區塊標題之中英文文案。
- **`documents/resume.pdf`**：將你的履歷 PDF 放進 `documents/` 資料夾並命名為 `resume.pdf`。