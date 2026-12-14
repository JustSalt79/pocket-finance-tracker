# Pocket Finance Tracker

手機優先、免建置、資料只存在自己裝置的作帳 PWA。
A mobile-first, zero-build, local-first expense tracker PWA. Your data never leaves your device.

![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

<img src="screenshot.png" alt="Pocket Finance Tracker 快速記帳畫面" width="320">

## 功能 Features

- **快速記帳**：支出／收入／投資／轉帳切換、大金額輸入、分類與帳戶快捷按鈕、日期預設今天、「計入生活費」開關、備註，一手完成
- **紀錄管理**：編輯、刪除、本月收入／支出／投資／生活費／結餘彙總
- **每月計畫**：薪資、獎金、其他收入、固定支出、生活費預算、投資、儲蓄，附範例資料可直接修改，並自動算未分配金額
- **每週生活費**：週一至週日切分，月預算平均分配到該月涵蓋的週數，跨月週分月計算，附進度條與月累計
- **資產負債快照**：現金存款、投資市值、其他資產、貸款與其他負債，自動算淨資產並保留歷史
- **資料管理**：JSON 匯出／匯入備份、CSV 匯出記帳紀錄（Excel 可直接開啟）
- **PWA**：可安裝到手機主畫面，離線可用；深色模式自動跟隨系統

## 快速開始 Quick start

不需要安裝任何東西，也不需要建置（no build step）。

```bash
git clone https://github.com/JustSalt79/pocket-finance-tracker.git
cd pocket-finance-tracker
python3 -m http.server 8000
# 開啟 http://localhost:8000
```

也可以直接用瀏覽器打開 `index.html`，但 PWA 安裝與離線功能需要透過 http(s) 伺服器。

## 部署到 GitHub Pages Deploy

1. 把這個專案推上 GitHub（repo 名稱自訂）。
2. 到 repo 的 **Settings → Pages**。
3. **Source** 選 `Deploy from a branch`，Branch 選 `main`、資料夾選 `/ (root)`，按 Save。
4. 等一兩分鐘，網址會是 `https://<你的帳號>.github.io/<repo 名稱>/`。
5. 用手機瀏覽器開啟該網址，選「加入主畫面」即可像 app 一樣使用。

## 資料隱私 Privacy

- 所有記帳、計畫與資產資料只保存在你裝置瀏覽器的 `localStorage`，**不會上傳到任何伺服器**，也沒有追蹤或分析程式碼。
- 清除瀏覽器資料、換手機或換瀏覽器，資料不會自動跟著走——請定期用「資料」分頁匯出 JSON 備份。
- 匯出的備份檔含有你的個人財務資料，請妥善保管，不要 commit 進 git（`.gitignore` 已預設忽略匯出檔名）。

## 資安說明 Security notes

- 資料以明文存在裝置的 `localStorage`，app 本身沒有密碼鎖：能使用你已解鎖裝置與瀏覽器的人就能看到資料。請用裝置鎖定與可信任的瀏覽器擴充功能保護它。
- `localStorage` 以網域為單位：部署在同一個 `*.github.io` 帳號下的其他網站，理論上能讀取本 app 的資料。不要在同帳號下部署來路不明的程式碼。
- 匯入的備份檔會經過欄位驗證與跳脫處理，CSV 匯出會中和試算表公式注入，頁面也設有 Content-Security-Policy；但仍建議只匯入自己匯出的備份。
- 若你 fork 部署，請保護好你的 GitHub 帳號（開啟兩步驟驗證）：帳號被盜的人可以竄改程式碼，影響所有使用你部署版本的人。
- Data is stored in plaintext `localStorage` with no app-level password. Protect your device and your GitHub account (enable 2FA), and only import backups you exported yourself.

## 自訂方式 Customize

這是一個刻意保持簡單的專案，全部邏輯都在 `app.js`，樣式在 `styles.css`：

| 想改什麼 | 改哪裡 |
| --- | --- |
| 分類清單 | `app.js` 的 `CATEGORIES` |
| 預設帳戶 | `app.js` 的 `DEFAULT_ACCOUNTS` |
| 每月計畫欄位 | `app.js` 的 `PLAN_FIELDS` 與 `examplePlans()` |
| 範例計畫數字 | `app.js` 的 `examplePlans()` |
| 幣別顯示 | `app.js` 的 `fmt()` |
| 主色與版面 | `styles.css` 的 `:root` 變數 |
| App 名稱與圖示 | `manifest.webmanifest`、`icon.svg`、`index.html` 的 `<title>` |

歡迎 fork 後改成自己的版本；也歡迎送 Pull Request，見 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 專案結構 Project structure

```
pocket-finance-tracker/
├── index.html            # 頁面結構
├── styles.css            # 樣式（含深色模式）
├── app.js                # 全部邏輯：記帳、計畫、週彙總、資產、匯出入
├── manifest.webmanifest  # PWA 設定
├── service-worker.js     # 離線快取
└── icon.svg              # App 圖示
```

## 授權 License

[MIT](LICENSE) © JustSalt79
