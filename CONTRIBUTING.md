# Contributing 貢獻指南

謝謝你想讓 Pocket Finance Tracker 變得更好！
Thanks for helping improve Pocket Finance Tracker!

## 原則 Principles

- **保持簡單**：純 HTML/CSS/JavaScript、無建置步驟、無框架。新增功能前先想想能不能用原生方式完成。
- **隱私優先**：不得加入任何上傳、追蹤或分析使用者財務資料的程式碼。資料只存在使用者裝置。
- **手機優先**：主要操作要能一手完成，觸控目標夠大，版面在小螢幕不橫向溢出。

## 開發方式 Development

```bash
python3 -m http.server 8000
# 開啟 http://localhost:8000
```

改完後請確認：

1. 記帳新增／編輯／刪除正常，重新整理後資料還在。
2. 每月計畫、每週生活費、資產負債彙總數字正確。
3. JSON 匯出後能再匯入還原；CSV 能用試算表開啟。
4. 手機寬度（約 390px）下沒有橫向捲動。

## 送出變更 Submitting changes

1. Fork 這個 repo，從 `main` 開新分支。
2. 完成修改，commit 訊息簡短說明改了什麼與為什麼。
3. 開 Pull Request，描述變更內容與測試方式。
4. 若是 bug 回報，請附上重現步驟、瀏覽器與裝置資訊（**不要**附上你的真實財務資料）。

## 授權 License

送出貢獻即表示你同意你的貢獻以 [MIT License](LICENSE) 授權釋出。
