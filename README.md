# 我們這幾家 🏡

給幾個家庭一起**提案口袋名單、投票下次聚餐或出遊地點、登記出席幾大幾小，並珍藏 pCloud 旅遊照片回憶**的手機版網頁（PWA）。

- **零建置步驟（Zero-Build）**：純 HTML / CSS / ES Modules，不需安裝 Node.js，直接放 **GitHub Pages** 即可上線。
- **資料庫免費又透明**：使用你自己的 **Google Sheet**（透過 Google Apps Script API 讀寫，永不休眠）。
- **照片放自己的 pCloud**：每場旅遊回憶可放 pCloud 共享相簿連結＋多張直連預覽圖，且支援**單張照片點讚與留言**。

---

## 一、本機立即預覽（示範模式）

在專案資料夾執行以下指令即可在瀏覽器體驗完整功能（內建 3 個家庭範例資料，預設群組暗號 **`8888`**）：

```bash
python3 -m http.server 8080
```

打開瀏覽器前往 `http://localhost:8080` 即可操作！

---

## 二、5 分鐘串接你的 Google Sheet 資料庫

1. 到 Google Drive 建立一份新的 **Google 試算表**（例如命名為「我們這幾家資料庫」）。
2. 點選試算表上方選單：**擴充功能** → **Apps Script**。
3. 清空編輯器原本的內容，將本專案中 `gas/Code.gs` 的全部程式碼複製貼上並按 **儲存**（`Cmd/Ctrl + S`）。
4. 在上方函式下拉選單選擇 **`initSheets`**，點選 **執行**：
   - 第一次執行會要求授權：點「審查權限」→ 選你的 Google 帳號 → 若出現未驗證警告，點「進階」→「前往…（不安全）」→「允許」。
   - 執行完成後回到試算表，會看到自動建立好的 10 個工作表（`Settings`、`Families`、`Proposals`、`ProposalComments`、`Events`、`Votes`、`Rsvps`、`Memories`、`MemoryPhotos`、`MemoryComments`）與預設暗號 `8888`。
5. 回到 Apps Script 編輯器右上角，點選 **部署** → **新增部署作業**：
   - 類型選擇：**網頁應用程式**
   - 執行身分：**我**
   - 誰可以存取：**所有人**
   - 按「部署」後，複製產生的 **網頁應用程式網址**（格式為 `https://script.google.com/macros/s/....../exec`）。
6. 將該網址貼入本專案的 `config.js` 中的 `GAS_WEB_APP_URL`（之後家人點你的 GitHub Pages 網址就不必手動貼設定！）。

> **安全小提醒**：群組暗號存放在你私人的 Google Sheet `Settings` 分頁中，前端程式碼完全不含任何 Google API 金鑰或暗號，因此 GitHub repo 設為 Public 也完全安全。上線後請用管理員身分進 App「家庭設定」修改預設暗號 `8888` 並編輯你們真實的家庭與爸媽稱呼！

---

## 三、3 分鐘部署到 GitHub Pages

1. 在 GitHub 建立一個新的 Repository（例如 `our-families`）。
2. 將本資料夾所有檔案上傳（或 `git push`）到 `main` 分支（別忘了先把步驟二的 GAS 網址填進 `config.js`）。
3. 打開 Repository 的 **Settings** → 左側選單 **Pages**：
   - Source 選擇 **Deploy from a branch**
   - Branch 選擇 **main**、資料夾選 **/ (root)** → 點 **Save**。
4. 等待約 1～2 分鐘，就能透過 `https://<你的GitHub帳號>.github.io/our-families/` 開啟！
5. **加到手機主畫面（PWA）**：
   - **iPhone Safari**：打開網址 → 點底部「分享」→「加入主畫面」。
   - **Android Chrome**：打開網址 → 點右上角選單 →「安裝應用程式／加到主畫面」。

---

## 四、pCloud 旅遊照片連結使用方式

在「旅遊回憶」新增或補貼照片時，支援兩種 pCloud 連結並用：

1. **完整原圖相簿連結（共享資料夾）**：
   - 在 pCloud 對該次旅遊資料夾按「分享連結（Share Link）」，複製 `https://u.pcloud.link/publink/show?code=...` 貼到「pCloud 完整相簿連結」欄位。
   - 家人點「前往 pCloud 看完整原圖相簿」就能直接瀏覽與下載全套原圖。
2. **精選預覽照直連網址（App 內縮圖牆＋單張點讚留言）**：
   - 將精選照片放進 pCloud 的 **Public Folder**，右鍵取得 Direct Link（格式通常為 `https://filedn.com/.../photo.jpg`），即可在 App 內直接呈現縮圖牆，並支援點開放大、對每張照片按愛心與留言！
   - 支援一次貼上多行網址，若想加圖說只要在網址後方加上 `| 圖說`：
     ```text
     https://filedn.com/xxx/trip1.jpg | 大草皮合照
     https://filedn.com/xxx/trip2.jpg | 烤鴨超好吃
     ```
