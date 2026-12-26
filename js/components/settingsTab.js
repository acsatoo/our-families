import { store } from '../state.js';
import { getGasUrl, isDemoMode } from '../api.js';
import { ICONS } from '../icons.js';
import { escapeHtml } from '../utils.js';

export function renderSettingsTab() {
  const me = store.getCurrentMember();
  const isAdmin = store.isAdmin();
  const families = store.data.families || [];
  const demo = isDemoMode();
  const gasUrl = getGasUrl();

  return `
    <div class="section-head">
      <div>
        <h2 class="section-title">⚙️ 家庭與設定</h2>
        <p class="section-sub">切換身分、管理各家庭名單與 Google Sheet 連線</p>
      </div>
    </div>

    <!-- 目前登入身分 -->
    <div class="card card-accent-orange">
      <div class="card-header">
        <div>
          <div class="text-muted">目前使用身分</div>
          <h3 class="card-title" style="display:flex;align-items:center;gap:8px;margin-top:4px;">
            <span class="dot" style="background:${escapeHtml(me?.color || '#D96B43')};width:12px;height:12px;"></span>
            <span>${escapeHtml(me?.familyName || '')}・${escapeHtml(me?.name || '')}</span>
            ${isAdmin ? `<span class="badge badge-visited">👑 管理員</span>` : ''}
          </h3>
        </div>
      </div>
      <div class="btn-row mt-8">
        <button type="button" class="btn btn-primary btn-sm" data-action="open-family-modal" data-family-id="${escapeHtml(me?.familyId || '')}">
          ✏️ 編輯我家名稱與稱呼
        </button>
        <button type="button" class="btn btn-outline btn-sm" data-action="switch-member">
          🔄 切換身分
        </button>
        <button type="button" class="btn btn-soft btn-sm" data-action="logout">
          登出群組
        </button>
      </div>
    </div>

    <!-- 家庭名單（一家兩票） -->
    <div class="card card-accent-forest">
      <div class="card-header">
        <div>
          <h3 class="card-title">👨‍👩‍👧‍👦 家庭名單（一家兩票：爸爸、媽媽）</h3>
          <div class="text-muted">目前共 ${families.length} 個家庭・${families.length * 2} 位大人投票權</div>
        </div>
        ${isAdmin ? `
          <button type="button" class="btn btn-forest btn-xs" data-action="open-family-modal">
            ${ICONS.plus} 新增家庭
          </button>
        ` : ''}
      </div>

      <div class="family-select-grid">
        ${families.map((f) => {
          const isMyFamily = f.id === me?.familyId;
          const canEditThis = isAdmin || isMyFamily;
          return `
          <div class="family-group-box">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div class="family-group-title" style="margin:0;">
                <span class="dot" style="background:${escapeHtml(f.color)};"></span>
                <span>${escapeHtml(f.name)}</span>
                ${isMyFamily ? `<span class="badge badge-dining" style="font-size:0.68rem;">我家</span>` : ''}
              </div>
              ${canEditThis ? `
                <div class="btn-row">
                  <button type="button" class="btn btn-soft btn-xs" data-action="open-family-modal" data-family-id="${escapeHtml(f.id)}">編輯</button>
                  ${isAdmin && families.length > 1 ? `<button type="button" class="btn btn-danger btn-xs" data-action="delete-family" data-family-id="${escapeHtml(f.id)}">刪除</button>` : ''}
                </div>
              ` : ''}
            </div>
            <div class="tag-row mt-8">
              <span class="tag">👨 ${escapeHtml(f.dadName)}${f.dadIsAdmin ? '（管理員）' : ''}</span>
              <span class="tag">👩 ${escapeHtml(f.momName)}${f.momIsAdmin ? '（管理員）' : ''}</span>
            </div>
          </div>
          `;
        }).join('')}
      </div>

      ${!isAdmin ? `<p class="text-muted mt-12" style="margin-bottom:0;">你可以隨時修改自己家庭的名稱、爸媽稱呼與代表色；新增／刪除家庭與修改群組暗號由管理員操作。</p>` : ''}
    </div>

    ${isAdmin ? `
      <form class="card" id="update-passcode-form">
        <h3 class="card-title mb-8">🔐 修改家庭群組暗號</h3>
        <div class="form-group">
          <label class="form-label" for="new-passcode-input">新群組暗號（至少 4 碼）</label>
          <input id="new-passcode-input" class="input" type="text" placeholder="輸入新的群組暗號" minlength="4" required />
        </div>
        <button type="submit" class="btn btn-outline btn-sm">更新群組暗號</button>
      </form>
    ` : ''}

    <!-- Google Sheet 資料庫設定 -->
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">📊 Google Sheet 資料庫連線</h3>
          <div class="mt-8">
            ${demo
              ? `<span class="demo-pill">🟡 目前為本機示範模式（資料僅存於此瀏覽器）</span>`
              : `<span class="live-pill">🟢 已連線至你的 Google 試算表</span>`
            }
          </div>
        </div>
      </div>

      <form id="gas-url-form" class="mt-12">
        <div class="form-group">
          <label class="form-label" for="settings-gas-url">Google Apps Script 網頁應用程式網址</label>
          <input
            id="settings-gas-url"
            class="input"
            type="url"
            placeholder="https://script.google.com/macros/s/.../exec"
            value="${escapeHtml(gasUrl)}"
          />
          <span class="form-hint">若部署到 GitHub Pages，也建議直接將此網址填入 repo 內的 <code>config.js</code>，家人開啟連結就不用手動設定。</span>
        </div>
        <div class="btn-row">
          <button type="submit" class="btn btn-primary btn-sm">儲存連線設定</button>
          ${gasUrl ? `
            <button type="button" class="btn btn-line btn-sm" data-action="copy-gas-share-link">
              複製含連線參數的分享網址
            </button>
          ` : ''}
          ${demo ? `
            <button type="button" class="btn btn-soft btn-sm" data-action="reset-demo">
              重設示範資料
            </button>
          ` : ''}
        </div>
      </form>
    </div>
  `;
}
