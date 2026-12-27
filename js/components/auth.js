import { store } from '../state.js';
import { isDemoMode } from '../api.js';
import { escapeHtml, showToast } from '../utils.js';

export function renderAuthScreen() {
  const demo = isDemoMode();
  const version = String(window.APP_CONFIG?.APP_VERSION || '').trim();

  // 步驟一：尚未驗證群組暗號
  if (!store.data) {
    return `
      <div class="auth-screen">
        <div class="auth-hero">
          <img src="./icons/icon.svg" alt="我們這幾家" />
          <h1>我們這幾家${version ? ` <span class="version-tag">${escapeHtml(version)}</span>` : ''}</h1>
          <p>提案口袋名單・前 3 志願投票・pCloud 旅遊回憶相簿</p>
          ${demo
            ? `<span class="demo-pill">✨ 本機示範模式（預設暗號：8888）</span>`
            : `<span class="live-pill">🟢 已連線至 Google 試算表</span>`
          }
        </div>

        <form class="card card-accent-orange" id="passcode-form">
          <div class="form-group">
            <label class="form-label" for="passcode-input">請輸入家庭群組暗號</label>
            <input
              id="passcode-input"
              class="input"
              type="password"
              inputmode="text"
              autocomplete="current-password"
              placeholder="${demo ? '示範模式請輸入 8888' : '請輸入家庭群組暗號'}"
              value="${demo ? '8888' : ''}"
              required
            />
            <span class="form-hint">首次進入需輸入群組暗號，驗證後手機會自動記住你的身分。</span>
          </div>
          <button type="submit" class="btn btn-primary btn-block" ${store.syncing ? 'disabled' : ''}>
            ${store.syncing ? '驗證連線中...' : '進入我們這幾家'}
          </button>
        </form>
      </div>
    `;
  }

  // 步驟二：已驗證暗號，選擇所屬家庭與大人身分（一家兩票：爸爸、媽媽）
  const families = store.data.families || [];
  return `
    <div class="auth-screen">
      <div class="auth-hero">
        <img src="./icons/icon.svg" alt="我們這幾家" />
        <h1>歡迎回來！</h1>
        <p>請選擇你是哪個家庭的大人（一家兩票：爸爸、媽媽）</p>
      </div>

      <div class="card card-accent-forest">
        <div class="family-select-grid">
          ${families.map((f) => `
            <div class="family-group-box">
              <div class="family-group-title">
                <span class="dot" style="background:${escapeHtml(f.color)};"></span>
                <span>${escapeHtml(f.name)}</span>
              </div>
              <div class="member-btn-row">
                <button
                  type="button"
                  class="member-choice-btn"
                  data-action="pick-member"
                  data-member-id="${escapeHtml(f.id)}_dad"
                >
                  <span>👨 ${escapeHtml(f.dadName || '爸爸')}</span>
                  ${f.dadIsAdmin ? `<span class="badge badge-visited" style="font-size:0.68rem;">管理員</span>` : ''}
                </button>
                <button
                  type="button"
                  class="member-choice-btn"
                  data-action="pick-member"
                  data-member-id="${escapeHtml(f.id)}_mom"
                >
                  <span>👩 ${escapeHtml(f.momName || '媽媽')}</span>
                  ${f.momIsAdmin ? `<span class="badge badge-visited" style="font-size:0.68rem;">管理員</span>` : ''}
                </button>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="mt-12" style="text-align:center;">
          <button type="button" class="btn btn-soft btn-sm" data-action="logout">
            重新輸入群組暗號
          </button>
        </div>
      </div>
    </div>
  `;
}

export function bindAuthEvents(container) {
  const form = container.querySelector('#passcode-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const passcode = container.querySelector('#passcode-input')?.value.trim() || '';
      if (!passcode) return;
      try {
        await store.authenticate(passcode);
        showToast('群組驗證成功！請選擇你的身分', 'success');
      } catch (err) {
        showToast(err.message || '暗號驗證失敗', 'error');
      }
    });
  }
}
