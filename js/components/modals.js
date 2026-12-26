import { store } from '../state.js';
import { ICONS } from '../icons.js';
import {
  FAMILY_COLORS,
  PRESET_TAGS,
  computeDateScores,
  computeEventScores,
  escapeHtml,
  typeEmoji,
  typeLabel,
} from '../utils.js';

export function renderModal() {
  if (!store.modal || !store.data) return '';
  const m = store.modal;
  let title = '';
  let body = '';

  switch (m.type) {
    case 'proposal': {
      const existing = m.proposalId ? store.data.proposals.find((p) => p.id === m.proposalId) : null;
      title = existing ? '編輯提案' : '✨ 新增提案到許願池';
      body = renderProposalModalBody(existing, m.attachToEventId || '');
      break;
    }
    case 'create-event': {
      title = '🗳️ 發起新的投票活動';
      body = renderCreateEventModalBody();
      break;
    }
    case 'add-candidate': {
      const ev = store.data.events.find((e) => e.id === m.eventId);
      if (!ev) return '';
      title = `補充候選地點：${ev.title}`;
      body = renderAddCandidateModalBody(ev);
      break;
    }
    case 'settle-event': {
      const ev = store.data.events.find((e) => e.id === m.eventId);
      if (!ev) return '';
      title = '🏆 結算並定案活動';
      body = renderSettleEventModalBody(ev);
      break;
    }
    case 'rsvp': {
      const ev = store.data.events.find((e) => e.id === m.eventId);
      if (!ev) return '';
      title = '👨‍👩‍👧‍👦 登記出席人數（幾大幾小）';
      body = renderRsvpModalBody(ev, m.familyId);
      break;
    }
    case 'rate-proposal': {
      const p = store.data.proposals.find((x) => x.id === m.proposalId);
      if (!p) return '';
      title = `⭐ 評價：${p.title}`;
      body = renderRateProposalModalBody(p, m.eventId || '');
      break;
    }
    case 'memory': {
      const existing = m.memoryId ? store.data.memories.find((x) => x.id === m.memoryId) : null;
      const fromEvent = m.fromEventId ? store.data.events.find((e) => e.id === m.fromEventId) : null;
      title = existing ? '編輯旅遊回憶' : '📸 新增旅遊照片紀錄';
      body = renderMemoryModalBody(existing, fromEvent);
      break;
    }
    case 'add-photos': {
      const mem = store.data.memories.find((x) => x.id === m.memoryId);
      if (!mem) return '';
      title = `☁️ 補貼 pCloud 照片：${mem.title}`;
      body = renderAddPhotosModalBody(mem);
      break;
    }
    case 'family': {
      const existing = m.familyId ? store.data.families.find((f) => f.id === m.familyId) : null;
      title = existing ? `編輯家庭：${existing.name}` : '👨‍👩‍👧‍👦 新增家庭（一家兩票）';
      body = renderFamilyModalBody(existing);
      break;
    }
    default:
      return '';
  }

  return `
    <div class="modal-backdrop" data-action="modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-modal="true">
        <div class="modal-head">
          <h3 class="modal-title">${escapeHtml(title)}</h3>
          <button type="button" class="icon-btn" data-action="close-modal" aria-label="關閉">
            ${ICONS.close}
          </button>
        </div>
        ${body}
      </div>
    </div>
  `;
}

function renderProposalModalBody(p, attachToEventId) {
  const tags = p?.tags || [];
  return `
    <form id="proposal-form" data-proposal-id="${escapeHtml(p?.id || '')}" data-attach-event-id="${escapeHtml(attachToEventId)}">
      <div class="form-group">
        <label class="form-label">地點／餐廳名稱 *</label>
        <input class="input" name="title" required placeholder="例如：苗栗飛牛牧場、大直港點包廂" value="${escapeHtml(p?.title || '')}" />
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label">類型 *</label>
          <select class="select" name="type">
            <option value="dining" ${p?.type === 'dining' ? 'selected' : ''}>🍽️ 聚餐</option>
            <option value="outing" ${p?.type === 'outing' ? 'selected' : ''}>🏕️ 出遊</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">預算等級</label>
          <select class="select" name="budget">
            <option value="">不限／待估</option>
            <option value="$" ${p?.budget === '$' ? 'selected' : ''}>$ 平價親民</option>
            <option value="$$" ${p?.budget === '$$' ? 'selected' : ''}>$$ 中等舒適</option>
            <option value="$$$" ${p?.budget === '$$$' ? 'selected' : ''}>$$$ 精緻／包棟</option>
          </select>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">地區／縣市</label>
        <input class="input" name="region" placeholder="例如：宜蘭礁溪、台北內湖" value="${escapeHtml(p?.region || '')}" />
      </div>

      <div class="form-group">
        <label class="form-label">Google Maps 或介紹連結</label>
        <input class="input" type="url" name="mapUrl" placeholder="https://maps.app.goo.gl/..." value="${escapeHtml(p?.mapUrl || '')}" />
      </div>

      <div class="form-group">
        <label class="form-label">特色標籤</label>
        <div class="check-grid">
          ${PRESET_TAGS.map((t) => {
            const checked = tags.includes(t);
            return `
              <label class="check-pill ${checked ? 'selected' : ''}" data-toggle-pill>
                <input type="checkbox" name="tags" value="${escapeHtml(t)}" ${checked ? 'checked' : ''} style="display:none;" />
                #${escapeHtml(t)}
              </label>
            `;
          }).join('')}
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">推薦理由／備註</label>
        <textarea class="textarea" name="note" placeholder="寫下為什麼推薦這裡，例如有兒童遊戲區、好停車、烤鴨超好吃...">${escapeHtml(p?.note || '')}</textarea>
      </div>

      <div class="form-group">
        <label class="form-label">封面圖片網址（選填，支援 pCloud 直連圖）</label>
        <input class="input" type="url" name="imageUrl" placeholder="https://filedn.com/..." value="${escapeHtml(p?.imageUrl || '')}" />
      </div>

      <button type="submit" class="btn btn-primary btn-block">
        ${attachToEventId ? '新增提案並加入這場投票' : (p ? '儲存修改' : '丟進提案許願池')}
      </button>
    </form>
  `;
}

function renderCreateEventModalBody() {
  const proposals = store.data.proposals || [];
  return `
    <form id="create-event-form">
      <div class="form-group">
        <label class="form-label">活動名稱 *</label>
        <input class="input" name="title" required placeholder="例如：2027 二月春節後聚餐、三月賞櫻出遊" />
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label">類型</label>
          <select class="select" name="type">
            <option value="dining">🍽️ 聚餐</option>
            <option value="outing">🏕️ 出遊</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">投票截止時間（選填）</label>
          <input class="input" name="deadline" placeholder="例如：1/10 21:00" />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">日期方式（二選一或皆可留空）</label>
        <input class="input mb-8" name="fixedDate" placeholder="若日期已定直接填，例如：2027-02-14 (日) 午餐" />
        <textarea class="textarea" name="dateOptions" placeholder="若還沒定日期，請「一行一個」列出候選日期讓大家一起投：&#10;2/13 (六) 午餐&#10;2/14 (日) 午餐&#10;2/20 (六) 晚餐"></textarea>
        <span class="form-hint">若有填候選日期，投票時大家會一併勾選有空的時間。</span>
      </div>

      <div class="form-group">
        <label class="form-label">從許願池挑選候選地點（可複選，開局後也能隨時補加）</label>
        ${proposals.length === 0
          ? `<div class="text-muted">許願池還沒有提案，建立後可在活動卡片點「補充候選地點」現場新增。</div>`
          : `
            <div class="check-grid">
              ${proposals.map((p) => `
                <label class="check-pill" data-toggle-pill>
                  <input type="checkbox" name="candidateIds" value="${escapeHtml(p.id)}" style="display:none;" />
                  ${typeEmoji(p.type)} ${escapeHtml(p.title)}${p.lastVisitedDate ? ' (去過)' : ''}
                </label>
              `).join('')}
            </div>
          `
        }
      </div>

      <div class="form-group">
        <label class="form-label">活動說明／給大家的話（選填）</label>
        <textarea class="textarea" name="note" placeholder="例如：這趟希望車程 1.5 小時內、要有室內雨備～"></textarea>
      </div>

      <button type="submit" class="btn btn-primary btn-block">立即發起投票</button>
    </form>
  `;
}

function renderAddCandidateModalBody(event) {
  const available = (store.data.proposals || []).filter(
    (p) => !(event.candidateIds || []).includes(p.id)
  );
  return `
    <div>
      <div class="form-label mb-8">方式一：從許願池挑選加入</div>
      ${available.length === 0
        ? `<div class="text-muted mb-8">許願池裡的地點都已經在這場投票裡囉！</div>`
        : `
          <div class="rank-list" style="margin-top:6px;">
            ${available.map((p) => `
              <button
                type="button"
                class="rank-card"
                data-action="pick-existing-candidate"
                data-event-id="${escapeHtml(event.id)}"
                data-proposal-id="${escapeHtml(p.id)}"
              >
                <div class="rank-card-body">
                  <div class="rank-card-title">${typeEmoji(p.type)} ${escapeHtml(p.title)}</div>
                  <div class="rank-card-sub">
                    ${p.region ? `📍 ${escapeHtml(p.region)}` : ''}
                    ${p.lastVisitedDate ? ` · 上次去過 ${escapeHtml(p.lastVisitedDate)}` : ''}
                  </div>
                </div>
                <span class="btn btn-primary btn-xs">加入</span>
              </button>
            `).join('')}
          </div>
        `
      }
      <div class="divider"></div>
      <div class="form-label mb-8">方式二：現場新增全新地點（會同步存入許願池）</div>
      <button
        type="button"
        class="btn btn-forest btn-block"
        data-action="open-proposal-modal"
        data-attach-event-id="${escapeHtml(event.id)}"
      >
        ${ICONS.plus} 新增全新地點並加入投票
      </button>
    </div>
  `;
}

function renderSettleEventModalBody(event) {
  const scores = computeEventScores(event, store.data.votes, store.data.proposals);
  const dateScores = computeDateScores(event, store.data.votes);
  const defaultProposalId = scores[0]?.proposal?.id || event.candidateIds?.[0] || '';
  const defaultDate = dateScores[0]?.option || event.fixedDate || '';
  const hasTie = scores.length >= 2 && scores[0].points > 0 && scores[0].points === scores[1].points;

  return `
    <form id="settle-event-form" data-event-id="${escapeHtml(event.id)}">
      ${hasTie ? `
        <div class="blind-banner">
          <span>⚖️</span>
          <span>前兩名總分同分（${scores[0].points} 分），已優先按「第 1 志願票數」排序，你也可以直接在此拍板最終地點！</span>
        </div>
      ` : ''}

      <div class="form-group">
        <label class="form-label">最終定案地點 *</label>
        <select class="select" name="settledProposalId" required>
          ${scores.map((s, idx) => `
            <option value="${escapeHtml(s.proposal.id)}" ${s.proposal.id === defaultProposalId ? 'selected' : ''}>
              #${idx + 1} ${escapeHtml(s.proposal.title)}（${s.points} 分 / 第一志願 ${s.firstCount} 票）
            </option>
          `).join('')}
        </select>
      </div>

      <div class="form-group">
        <label class="form-label">最終聚會日期</label>
        <input class="input" name="settledDate" value="${escapeHtml(defaultDate)}" placeholder="例如：2027-01-16 (六) 全天" />
        ${dateScores.length ? `<span class="form-hint">日期投票最高票：${escapeHtml(dateScores[0].option)}（${dateScores[0].count} 人有空）</span>` : ''}
      </div>

      <p class="text-muted">定案後會鎖定投票、自動更新該地點「上次去過日期」，並開放各家登記出席「幾大幾小」方便訂位。</p>

      <button type="submit" class="btn btn-forest btn-block">確認結算並定案</button>
    </form>
  `;
}

function renderRsvpModalBody(event, initialFamilyId) {
  const families = store.data.families || [];
  const isAdmin = store.isAdmin();
  const targetFamilyId = initialFamilyId || store.getCurrentMember()?.familyId || families[0]?.id;
  const existing = (store.data.rsvps || []).find(
    (r) => r.eventId === event.id && r.familyId === targetFamilyId
  );
  const adults = existing ? existing.adults : 2;
  const kids = existing ? existing.kids : 0;

  return `
    <form id="rsvp-form" data-event-id="${escapeHtml(event.id)}">
      <div class="form-group">
        <label class="form-label">登記家庭</label>
        <select class="select" name="familyId" ${isAdmin ? '' : 'disabled'}>
          ${families.map((f) => `
            <option value="${escapeHtml(f.id)}" ${f.id === targetFamilyId ? 'selected' : ''}>${escapeHtml(f.name)}</option>
          `).join('')}
        </select>
        ${!isAdmin ? `<input type="hidden" name="familyId" value="${escapeHtml(targetFamilyId)}" />` : ''}
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label">大人人數</label>
          <input class="input" type="number" min="0" max="15" name="adults" value="${adults}" required />
        </div>
        <div class="form-group">
          <label class="form-label">小孩人數</label>
          <input class="input" type="number" min="0" max="15" name="kids" value="${kids}" required />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">訂位備註（選填）</label>
        <input class="input" name="note" value="${escapeHtml(existing?.note || '')}" placeholder="例如：需兒童座椅 1 張、不吃牛、會晚 15 分鐘到" />
      </div>

      <button type="submit" class="btn btn-forest btn-block">儲存我家的出席人數</button>
    </form>
  `;
}

function renderRateProposalModalBody(proposal, eventId) {
  const myRating = (proposal.ratings || []).find(
    (r) => r.memberId === store.memberId && (r.eventId || '') === (eventId || '')
  );
  const stars = myRating ? myRating.stars : 5;
  return `
    <form id="rate-proposal-form" data-proposal-id="${escapeHtml(proposal.id)}" data-event-id="${escapeHtml(eventId)}">
      <div class="form-group">
        <label class="form-label">推薦再訪星等（點擊星星）</label>
        <input type="hidden" name="stars" id="rate-stars-input" value="${stars}" />
        <div class="star-row" id="rate-stars-row">
          ${[1, 2, 3, 4, 5].map((n) => `
            <button type="button" class="star-btn ${n <= stars ? 'filled' : ''}" data-star="${n}" aria-label="${n} 顆星">★</button>
          `).join('')}
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">簡短心得（選填）</label>
        <textarea class="textarea" name="note" placeholder="分享這次去完的感想，給大家以後參考～">${escapeHtml(myRating?.note || '')}</textarea>
      </div>

      <button type="submit" class="btn btn-primary btn-block">送出評分</button>
    </form>
  `;
}

function renderMemoryModalBody(existing, fromEvent) {
  const families = store.data.families || [];
  const winnerProp = fromEvent
    ? store.data.proposals.find((p) => p.id === fromEvent.settledProposalId)
    : null;

  const initTitle = existing?.title || (fromEvent ? `${fromEvent.title}・${winnerProp?.title || ''}` : '');
  const initType = existing?.type || fromEvent?.type || 'outing';
  const initDate = existing?.date || (fromEvent?.settledDate || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
  const initLocation = existing?.location || (winnerProp ? `${winnerProp.region ? winnerProp.region + '・' : ''}${winnerProp.title}` : '');
  const initFamilies = existing?.familyIds || families.map((f) => f.id);

  return `
    <form id="memory-form" data-memory-id="${escapeHtml(existing?.id || '')}" data-event-id="${escapeHtml(existing?.eventId || fromEvent?.id || '')}">
      <div class="form-group">
        <label class="form-label">回憶標題 *</label>
        <input class="input" name="title" required placeholder="例如：宜蘭礁溪溫泉兩天一夜、中秋烤肉聚餐" value="${escapeHtml(initTitle)}" />
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label">類型</label>
          <select class="select" name="type">
            <option value="outing" ${initType === 'outing' ? 'selected' : ''}>🏕️ 出遊</option>
            <option value="dining" ${initType === 'dining' ? 'selected' : ''}>🍽️ 聚餐</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">日期</label>
          <input class="input" type="date" name="date" value="${escapeHtml(initDate)}" />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">地點</label>
        <input class="input" name="location" placeholder="例如：新竹北埔・綠世界" value="${escapeHtml(initLocation)}" />
      </div>

      <div class="form-group">
        <label class="form-label">參與家庭</label>
        <div class="check-grid">
          ${families.map((f) => {
            const checked = initFamilies.includes(f.id);
            return `
              <label class="check-pill ${checked ? 'selected' : ''}" data-toggle-pill>
                <input type="checkbox" name="familyIds" value="${escapeHtml(f.id)}" ${checked ? 'checked' : ''} style="display:none;" />
                <span class="dot" style="background:${escapeHtml(f.color)};width:8px;height:8px;"></span>
                ${escapeHtml(f.name)}
              </label>
            `;
          }).join('')}
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">☁️ pCloud 完整相簿連結（共享資料夾網址，選填）</label>
        <input class="input" type="url" name="pcloudAlbumUrl" placeholder="https://u.pcloud.link/publink/show?code=..." value="${escapeHtml(existing?.pcloudAlbumUrl || '')}" />
        <span class="form-hint">家人點擊「前往 pCloud 看完整原圖」會直接開啟這個相簿下載原圖。</span>
      </div>

      ${!existing ? `
        <div class="form-group">
          <label class="form-label">🖼️ pCloud 精選照片直連網址（選填，一行一張）</label>
          <textarea class="textarea" name="initialPhotos" placeholder="支援批次貼上多行網址，也可在後方加「| 圖說」：&#10;https://filedn.com/.../photo1.jpg | 草皮大合照&#10;https://filedn.com/.../photo2.jpg"></textarea>
          <span class="form-hint">貼在這裡的照片會在 App 內直接顯示縮圖牆，並支援每張單獨點讚與留言！</span>
        </div>
      ` : ''}

      <div class="form-group">
        <label class="form-label">旅程心得／文字紀錄</label>
        <textarea class="textarea" name="note" placeholder="寫下這趟最難忘的趣事或下次再去的筆記...">${escapeHtml(existing?.note || '')}</textarea>
      </div>

      <button type="submit" class="btn btn-primary btn-block">${existing ? '儲存修改' : '建立旅遊回憶相簿'}</button>
    </form>
  `;
}

function renderAddPhotosModalBody(memory) {
  return `
    <form id="add-photos-form" data-memory-id="${escapeHtml(memory.id)}">
      <div class="form-group">
        <label class="form-label">貼上 pCloud 圖片直連網址（一行一張）*</label>
        <textarea class="textarea" style="min-height:140px;" name="photosText" required placeholder="https://filedn.com/.../IMG_001.jpg | 大家在草皮野餐&#10;https://filedn.com/.../IMG_002.jpg | 晚餐烤鴨超大隻&#10;https://filedn.com/.../IMG_003.jpg"></textarea>
        <span class="form-hint">每行填一個 pCloud 直連圖片網址（例如 Public Folder 的 <code>filedn.com</code> 連結），想加圖說可在網址後加上 <code>| 圖說文字</code>。</span>
      </div>
      <button type="submit" class="btn btn-primary btn-block">加入相簿</button>
    </form>
  `;
}

function renderFamilyModalBody(fam) {
  const color = fam?.color || FAMILY_COLORS[0];
  return `
    <form id="family-form" data-family-id="${escapeHtml(fam?.id || '')}">
      <div class="form-group">
        <label class="form-label">家庭名稱 *</label>
        <input class="input" name="name" required placeholder="例如：王家、張家" value="${escapeHtml(fam?.name || '')}" />
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label">👨 爸爸稱呼 *</label>
          <input class="input" name="dadName" required placeholder="例如：王爸" value="${escapeHtml(fam?.dadName || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label">👩 媽媽稱呼 *</label>
          <input class="input" name="momName" required placeholder="例如：王媽" value="${escapeHtml(fam?.momName || '')}" />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">家庭代表色</label>
        <div class="check-grid">
          ${FAMILY_COLORS.map((c) => `
            <label class="check-pill ${c === color ? 'selected' : ''}" data-radio-color>
              <input type="radio" name="color" value="${c}" ${c === color ? 'checked' : ''} style="display:none;" />
              <span class="dot" style="background:${c};width:14px;height:14px;"></span>
            </label>
          `).join('')}
        </div>
      </div>

      ${store.isAdmin() ? `
        <div class="form-group">
          <label class="form-label">管理員權限（可管理家庭名單、改暗號與刪除紀錄）</label>
          <div class="check-grid">
            <label class="check-pill ${fam?.dadIsAdmin ? 'selected' : ''}" data-toggle-pill>
              <input type="checkbox" name="dadIsAdmin" ${fam?.dadIsAdmin ? 'checked' : ''} style="display:none;" />
              👨 爸爸為管理員
            </label>
            <label class="check-pill ${fam?.momIsAdmin ? 'selected' : ''}" data-toggle-pill>
              <input type="checkbox" name="momIsAdmin" ${fam?.momIsAdmin ? 'checked' : ''} style="display:none;" />
              👩 媽媽為管理員
            </label>
          </div>
        </div>
      ` : ''}

      <button type="submit" class="btn btn-forest btn-block">${fam ? '儲存家庭設定' : '新增家庭'}</button>
    </form>
  `;
}

export function parsePhotoLines(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [urlPart, ...captionParts] = line.split('|');
      return {
        url: (urlPart || '').trim(),
        caption: captionParts.join('|').trim(),
      };
    })
    .filter((p) => p.url);
}
