/**
 * 我們這幾家 — 連線設定檔
 *
 * 部署到 GitHub Pages 前，請將下方 GAS_WEB_APP_URL 填入你的 Google Apps Script 網路應用程式網址
 * （格式例如：https://script.google.com/macros/s/AKfycb.../exec）
 *
 * 若保留為空字串 ''，App 會自動進入「本機示範模式」（預設暗號 8888），
 * 方便你在尚未設定試算表前先體驗完整功能，也可隨時在 App 的「家庭與設定」頁貼上 GAS 網址切換。
 */
window.APP_CONFIG = {
  APP_NAME: '我們這幾家',
  APP_VERSION: 'v19',
  GAS_WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbxTbt0BeMNL314L1YYH7jLeAGVmN3BkGSm5tYa_uQOi6Cm_mt1tPskyAB_9fkaO77AG/exec',
  // pCloud 預設收圖連結（File Request 上傳網址）：填入後，「旅遊回憶」分頁與各相簿卡片會自動出現「上傳照片」按鈕
  // 範例：'https://u.pcloud.link/publink/show?code=...'
  PCLOUD_UPLOAD_URL: '',
};
