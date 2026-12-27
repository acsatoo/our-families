import { store } from '../state.js';
import { ICONS } from '../icons.js';
import {
  FAMILY_COLORS,
  PRESET_TAGS,
  TAIWAN_CITIES,
  computeDateScores,
  computeEventScores,
  escapeHtml,
  parseMemoryNote,
  parseProposalNote,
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
      const asProposal = Boolean(m.asProposal);
      title = existing
        ? '編輯項目'
        : (asProposal ? '💡 新增活動提案' : '⭐ 新增許願口袋名單');
      body = renderProposalModalBody(existing, m.attachToEventId || '', asProposal);
      break;
    }
    case 'create-event': {
      title = m.parentEventId ? '🧩 發起附屬投票（飯店／餐廳）' : '🗳️ 發起新的投票活動';
      body = renderCreateEventModalBody(m);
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

function renderProposalModalBody(p, attachToEventId, asProposal = false) {
  const tags = p?.tags || [];
  const rawRegion = String(p?.region || '').trim();
  const isPresetCity = rawRegion && TAIWAN_CITIES.includes(rawRegion);
  const isOtherRegion = rawRegion && !isPresetCity;
  const selectedRegion = isPresetCity ? rawRegion : (isOtherRegion ? '其他' : '');
  const { whenText, isActiveProposal, note: initNote } = parseProposalNote(p?.note || '');
  const keepAsProposal = p ? isActiveProposal : asProposal;
  const hasMoreDetails = Boolean(p && (p.budget || whenText || p.mapUrl || tags.length || initNote || p.imageUrl));
  return `
    <form id="proposal-form" data-proposal-id="${escapeHtml(p?.id || '')}" data-attach-event-id="${escapeHtml(attachToEventId)}" data-as-proposal="${keepAsProposal ? '1' : '0'}">
      <div class="form-group">
        <label class="form-label">名稱／想法 *</label>
        <input class="input" name="title" required placeholder="例如：苗栗飛牛牧場、二月吃燒肉" value="${escapeHtml(p?.title || '')}" />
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
          <label class="form-label">縣市（選填）</label>
          <select class="select" name="regionSelect" id="proposal-region-select">
            <option value="" ${selectedRegion === '' ? 'selected' : ''}>待討論</option>
            ${TAIWAN_CITIES.map((city) => `
              <option value="${escapeHtml(city)}" ${selectedRegion === city ? 'selected' : ''}>${escapeHtml(city)}</option>
            `).join('')}
            <option value="其他" ${selectedRegion === '其他' ? 'selected' : ''}>其他（自填）</option>
          </select>
        </div>
      </div>

      <input
        class="input mb-8"
        id="proposal-region-other"
        name="regionOther"
        placeholder="請自行填寫地點（例如：日本沖繩、海外旅遊）"
        value="${isOtherRegion ? escapeHtml(rawRegion) : ''}"
        style="${isOtherRegion ? '' : 'display:none;'}"
      />

      <details class="more-fields-box" ${hasMoreDetails ? 'open' : ''}>
        <summary class="text-sm fw-bold" style="cursor:pointer;color:var(--ink-secondary);">＋ 補充更多細節（預算／時間／地圖／標籤／備註，皆選填）</summary>
        <div class="mt-12">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">預算等級</label>
              <select class="select" name="budget">
                <option value="">不限／待估</option>
                <option value="$" ${p?.budget === '$' ? 'selected' : ''}>$ 平價親民</option>
                <option value="$$" ${p?.budget === '$$' ? 'selected' : ''}>$$ 中等舒適</option>
                <option value="$$$" ${p?.budget === '$$$' ? 'selected' : ''}>$$$ 精緻／包棟</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">預計時間</label>
              <input class="input" name="whenText" placeholder="例如：三月週末、待討論" value="${escapeHtml(whenText)}" />
            </div>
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
            <textarea class="textarea" name="note" placeholder="寫下為什麼推薦這裡，例如有兒童遊戲區、好停車...">${escapeHtml(initNote)}</textarea>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">封面圖片網址（選填）</label>
            <input class="input" type="url" name="imageUrl" placeholder="https://..." value="${escapeHtml(p?.imageUrl || '')}" />
          </div>
        </div>
      </details>

      <button type="submit" class="btn btn-primary btn-block mt-12">
        ${attachToEventId ? '新增並加入這場投票' : (p ? '儲存修改' : (keepAsProposal ? '發布至「1. 提案中」' : '收藏進許願池'))}
      </button>
    </form>
  `;
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const TIME_SLOTS = ['', '全天', '午餐', '晚餐'];
const QUICK_DAYS = [1, 2, 3, 4, 5];

let calState = {
  year: new Date().getFullYear(),
  month: new Date().getMonth(), // 0-indexed
  durationDays: 1,
  slot: '',
  // 每個已選「行程」：{ key: 'YYYY-MM-DD' (開始日), startKey, endKey, days, label, slot }
  selected: [],
};

export function resetEventCalendar() {
  const now = new Date();
  calState = {
    year: now.getFullYear(),
    month: now.getMonth(),
    durationDays: 1,
    slot: '',
    selected: [],
  };
}

export function getEventCalendarOptions() {
  return calState.selected
    .slice()
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((d) => (d.days === 1 && d.slot ? `${d.label} ${d.slot}` : d.label));
}

function buildDateKey(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function dateObjToKey(dt) {
  return buildDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

function buildDateLabel(y, m, d) {
  const dow = WEEKDAYS[new Date(y, m, d).getDay()];
  return `${y}/${m + 1}/${d} (${dow})`;
}

function buildTripOption(y, m, d, durationDays, slot) {
  const startDt = new Date(y, m, d);
  const startKey = dateObjToKey(startDt);
  const startLabel = buildDateLabel(startDt.getFullYear(), startDt.getMonth(), startDt.getDate());
  if (durationDays <= 1) {
    return {
      key: startKey,
      startKey,
      endKey: startKey,
      days: 1,
      label: startLabel,
      slot,
    };
  }
  const endDt = new Date(y, m, d + durationDays - 1);
  const endKey = dateObjToKey(endDt);
  const endLabel = buildDateLabel(endDt.getFullYear(), endDt.getMonth(), endDt.getDate());
  return {
    key: `${startKey}__${endKey}`,
    startKey,
    endKey,
    days: durationDays,
    label: `${startLabel} ～ ${endLabel}（${durationDays}天）`,
    slot: '',
  };
}

export function renderCalendarPickerHtml() {
  const { year, month, durationDays, slot, selected } = calState;
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const todayKey = buildDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  const cells = [];
  for (let i = 0; i < firstDow; i += 1) {
    cells.push('<span class="cal-day empty" aria-hidden="true"></span>');
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const key = buildDateKey(year, month, d);
    const dow = (firstDow + d - 1) % 7;
    const isWeekend = dow === 0 || dow === 6;
    const isToday = key === todayKey;

    let isStart = false;
    let isEnd = false;
    let inRange = false;
    selected.forEach((trip) => {
      if (key >= trip.startKey && key <= trip.endKey) {
        inRange = true;
        if (key === trip.startKey) isStart = true;
        if (key === trip.endKey) isEnd = true;
      }
    });

    const classes = ['cal-day'];
    if (isWeekend) classes.push('weekend');
    if (isToday) classes.push('today');
    if (inRange) classes.push(isStart || isEnd ? 'selected' : 'in-range');

    cells.push(`
      <button
        type="button"
        class="${classes.join(' ')}"
        data-action="cal-toggle-day"
        data-date-key="${key}"
        data-year="${year}"
        data-month="${month}"
        data-day="${d}"
        aria-pressed="${inRange ? 'true' : 'false'}"
        title="${durationDays > 1 ? `點擊設為 ${durationDays} 天行程的出發日` : '點擊選取／取消此日期'}"
      >${d}</button>
    `);
  }

  const sortedSelected = selected.slice().sort((a, b) => a.key.localeCompare(b.key));

  return `
    <div class="cal-picker">
      <div class="cal-duration-bar">
        <span class="text-sm fw-bold">預計幾天：</span>
        <div class="cal-quick-days">
          ${QUICK_DAYS.map((n) => `
            <button
              type="button"
              class="cal-slot-btn ${durationDays === n ? 'active' : ''}"
              data-action="cal-set-days"
              data-days="${n}"
            >${n}天</button>
          `).join('')}
        </div>
        <div class="cal-days-stepper">
          <button type="button" class="stepper-btn cal-step-btn" data-action="cal-dec-days" aria-label="減少天數">−</button>
          <span class="cal-days-val">${durationDays} 天</span>
          <button type="button" class="stepper-btn cal-step-btn" data-action="cal-inc-days" aria-label="增加天數">＋</button>
        </div>
      </div>
      <div class="form-hint mb-8">
        ${durationDays === 1
          ? '目前為「1 天行程」：點任一天即可加入候選日期（可多選）。'
          : `目前為「${durationDays} 天行程」：點一下<strong>出發日</strong>，會自動框選連續 <strong>${durationDays} 天</strong>算成一個完整行程（可多選多個梯次）。`
        }
      </div>

      <div class="cal-head">
        <button type="button" class="icon-btn cal-nav" data-action="cal-prev-month" aria-label="上個月">${ICONS.chevLeft}</button>
        <div class="cal-title">${year} 年 ${month + 1} 月</div>
        <button type="button" class="icon-btn cal-nav" data-action="cal-next-month" aria-label="下個月">${ICONS.chevRight}</button>
      </div>

      <div class="cal-weekdays">
        ${WEEKDAYS.map((w, idx) => `<span class="${idx === 0 || idx === 6 ? 'weekend' : ''}">${w}</span>`).join('')}
      </div>

      <div class="cal-grid">
        ${cells.join('')}
      </div>

      ${durationDays === 1 ? `
        <div class="cal-slot-bar">
          <span class="text-muted" style="font-size:0.78rem;">點擊預設時段：</span>
          ${TIME_SLOTS.map((s) => `
            <button
              type="button"
              class="cal-slot-btn ${slot === s ? 'active' : ''}"
              data-action="cal-set-slot"
              data-slot="${escapeHtml(s)}"
            >${s || '不限時段'}</button>
          `).join('')}
        </div>
      ` : ''}

      ${sortedSelected.length > 0 ? `
        <div class="cal-selected-box">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span class="text-sm fw-bold">已選 ${sortedSelected.length} 個${durationDays > 1 ? `（各 ${durationDays} 天）` : ''}候選行程</span>
            <button type="button" class="text-muted" style="font-size:0.78rem;text-decoration:underline;" data-action="cal-clear-dates">全部清除</button>
          </div>
          <div class="tag-row">
            ${sortedSelected.map((item) => `
              <button
                type="button"
                class="cal-selected-chip"
                data-action="cal-remove-day"
                data-date-key="${item.key}"
                title="點擊移除此行程"
              >📅 ${escapeHtml(item.label)}${item.days === 1 && item.slot ? ` ${escapeHtml(item.slot)}` : ''} <span>✕</span></button>
            `).join('')}
          </div>
        </div>
      ` : `
        <div class="form-hint mt-8">尚未選擇任何行程；必須滿足 ${durationDays} 天才算一個候選行程喔！</div>
      `}
    </div>
  `;
}

export function updateCalendarMount() {
  const mount = document.getElementById('cal-picker-mount');
  if (mount) mount.innerHTML = renderCalendarPickerHtml();
}

function setDurationDays(nextDays) {
  const clamped = Math.max(1, Math.min(30, Number(nextDays) || 1));
  if (clamped === calState.durationDays) return;
  calState.durationDays = clamped;
  // 天數改變後清除不符合天數的已選行程
  calState.selected = calState.selected.filter((item) => item.days === clamped);
  updateCalendarMount();
}

export function handleCalendarAction(action, dataset) {
  if (action === 'cal-prev-month') {
    calState.month -= 1;
    if (calState.month < 0) {
      calState.month = 11;
      calState.year -= 1;
    }
    updateCalendarMount();
    return true;
  }
  if (action === 'cal-next-month') {
    calState.month += 1;
    if (calState.month > 11) {
      calState.month = 0;
      calState.year += 1;
    }
    updateCalendarMount();
    return true;
  }
  if (action === 'cal-set-days') {
    setDurationDays(dataset.days);
    return true;
  }
  if (action === 'cal-inc-days') {
    setDurationDays(calState.durationDays + 1);
    return true;
  }
  if (action === 'cal-dec-days') {
    setDurationDays(calState.durationDays - 1);
    return true;
  }
  if (action === 'cal-set-slot') {
    calState.slot = dataset.slot || '';
    updateCalendarMount();
    return true;
  }
  if (action === 'cal-toggle-day') {
    const trip = buildTripOption(
      Number(dataset.year),
      Number(dataset.month),
      Number(dataset.day),
      calState.durationDays,
      calState.slot
    );
    const idx = calState.selected.findIndex((item) => item.key === trip.key);
    if (idx >= 0) {
      calState.selected.splice(idx, 1);
    } else {
      calState.selected.push(trip);
    }
    updateCalendarMount();
    return true;
  }
  if (action === 'cal-remove-day') {
    calState.selected = calState.selected.filter((item) => item.key !== dataset.dateKey);
    updateCalendarMount();
    return true;
  }
  if (action === 'cal-clear-dates') {
    calState.selected = [];
    updateCalendarMount();
    return true;
  }
  return false;
}

let inlineCandidates = [];

export function resetInlineCandidates() {
  inlineCandidates = [];
}

export function getInlineCandidates() {
  return inlineCandidates.slice();
}

export function renderInlineCandidatesHtml() {
  return `
    <div class="inline-cand-box">
      <div class="inline-cand-row">
        <input class="input" id="inline-cand-title" type="text" placeholder="現場新增地點或餐廳名稱..." />
        <select class="select" id="inline-cand-type" style="width:108px;flex-shrink:0;">
          <option value="dining">🍽️ 餐廳</option>
          <option value="outing">🏕️ 地點</option>
        </select>
      </div>
      <div class="inline-cand-row mt-8">
        <select class="select" id="inline-cand-region-select" style="flex:1;">
          <option value="">縣市（選填）</option>
          ${TAIWAN_CITIES.map((city) => `<option value="${escapeHtml(city)}">${escapeHtml(city)}</option>`).join('')}
          <option value="其他">其他（自行填寫）</option>
        </select>
        <button type="button" class="btn btn-forest btn-sm" data-action="inline-cand-add" style="flex-shrink:0;">＋ 加入</button>
      </div>
      <input
        class="input mt-8"
        id="inline-cand-region-other"
        type="text"
        placeholder="請自行填寫地點（例如：日本沖繩）"
        style="display:none;"
      />
      ${inlineCandidates.length > 0 ? `
        <div class="tag-row mt-8">
          ${inlineCandidates.map((c, idx) => `
            <button
              type="button"
              class="cal-selected-chip"
              data-action="inline-cand-remove"
              data-cand-idx="${idx}"
              title="點擊移除"
            >${c.type === 'outing' ? '🏕️' : '🍽️'} ${escapeHtml(c.title)}${c.region ? ` (${escapeHtml(c.region)})` : ''} <span>✕</span></button>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

export function handleInlineCandidateAction(action, dataset) {
  if (action === 'inline-cand-add') {
    const titleEl = document.getElementById('inline-cand-title');
    const typeEl = document.getElementById('inline-cand-type');
    const regionSel = document.getElementById('inline-cand-region-select');
    const regionOther = document.getElementById('inline-cand-region-other');
    const selVal = (regionSel?.value || '').trim();
    const region = selVal === '其他' ? (regionOther?.value || '').trim() : selVal;
    const title = (titleEl?.value || '').trim();
    if (!title) {
      titleEl?.focus();
      return true;
    }
    inlineCandidates.push({
      id: `prop_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      type: typeEl?.value === 'outing' ? 'outing' : 'dining',
      region,
      mapUrl: '',
      budget: '',
      tags: [],
      note: '',
      imageUrl: '',
    });
    const mount = document.getElementById('inline-cand-mount');
    if (mount) mount.innerHTML = renderInlineCandidatesHtml();
    return true;
  }
  if (action === 'inline-cand-remove') {
    const idx = Number(dataset.candIdx);
    if (!Number.isNaN(idx)) inlineCandidates.splice(idx, 1);
    const mount = document.getElementById('inline-cand-mount');
    if (mount) mount.innerHTML = renderInlineCandidatesHtml();
    return true;
  }
  return false;
}

function renderCreateEventModalBody(meta = {}) {
  const proposals = store.data.proposals || [];
  const families = store.data.families || [];
  const initTitle = meta.suggestedTitle || '';
  const initType = meta.suggestedType || 'dining';
  const initFixedDate = meta.suggestedFixedDate || '';
  const parentEventId = meta.parentEventId || '';
  const parentTitle = meta.parentTitle || '';
  const allowedFamilyIds = Array.isArray(meta.allowedFamilyIds) ? meta.allowedFamilyIds : [];
  const preselectedIds = Array.isArray(meta.preselectedCandidateIds) ? meta.preselectedCandidateIds : [];
  const allowedNames = allowedFamilyIds
    .map((fid) => families.find((f) => f.id === fid)?.name)
    .filter(Boolean)
    .join('、');

  return `
    <form id="create-event-form" data-parent-event-id="${escapeHtml(parentEventId)}" data-allowed-families="${escapeHtml(allowedFamilyIds.join(','))}">
      ${allowedFamilyIds.length > 0 ? `
        <div class="blind-banner" style="margin-top:0;background:var(--forest-soft);border-color:var(--forest-border);color:var(--forest-dark);">
          <span>🔒</span>
          <span>此投票僅開放給先前表達「有興趣」的家庭：<strong>${escapeHtml(allowedNames)}</strong></span>
        </div>
      ` : ''}
      ${parentEventId ? `
        <div class="blind-banner" style="margin-top:0;background:var(--forest-soft);border-color:var(--forest-border);color:var(--forest-dark);">
          <span>🔗</span>
          <span>此投票將附屬於 <strong>${escapeHtml(parentTitle)}</strong>，送出後兩邊會自動關聯！</span>
        </div>
      ` : ''}

      <div class="form-group">
        <label class="form-label">活動名稱 *</label>
        <input class="input" name="title" required placeholder="例如：2027 二月春節後聚餐、三月賞櫻出遊" value="${escapeHtml(initTitle)}" />
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label">類型</label>
          <select class="select" name="type">
            <option value="dining" ${initType === 'dining' ? 'selected' : ''}>🍽️ 聚餐／餐廳</option>
            <option value="outing" ${initType === 'outing' ? 'selected' : ''}>🏕️ 出遊／飯店住宿</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">投票方式</label>
          <select class="select" name="voteMode">
            <option value="checkbox" ${meta.suggestedVoteMode !== 'rank' ? 'selected' : ''}>☑️ 直覺複選（最簡單）</option>
            <option value="rank" ${meta.suggestedVoteMode === 'rank' ? 'selected' : ''}>🥇 前 3 志願計分</option>
          </select>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">投票截止日期與時間（選填）</label>
        <div class="form-row">
          <input class="input" type="date" name="deadlineDate" />
          <input class="input" type="time" name="deadlineTime" value="21:00" />
        </div>
        <span class="form-hint">直接點選截止日期，預設時間 21:00（可自行調整）。</span>
      </div>

      <div class="form-group">
        <label class="form-label">可行日期選擇（點月曆直接多選）</label>
        ${initFixedDate ? `
          <div class="text-muted mb-8" style="font-size:0.82rem;">已自動帶入主行程日期：<strong>${escapeHtml(initFixedDate)}</strong>（若需改投日期可直接在下方月曆點選）</div>
        ` : ''}
        <div id="cal-picker-mount">
          ${renderCalendarPickerHtml()}
        </div>
        <details class="mt-8" ${initFixedDate ? 'open' : ''}>
          <summary class="text-muted" style="cursor:pointer;font-size:0.82rem;">＋ 日期已確定或想手動補充文字時段</summary>
          <div class="mt-8">
            <input class="input mb-8" name="fixedDate" value="${escapeHtml(initFixedDate)}" placeholder="若日期已定直接填，例如：2027-02-14 (日) 午餐" />
            <textarea class="textarea" style="min-height:68px;" name="dateOptions" placeholder="可補充其他自訂候選時段（一行一個），會與月曆選取結果合併"></textarea>
          </div>
        </details>
      </div>

      <div class="form-group">
        <label class="form-label">現場新增地點／餐廳（送出時會同步存入許願池）</label>
        <div id="inline-cand-mount">
          ${renderInlineCandidatesHtml()}
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">或從許願池勾選既有口袋名單（可複選）</label>
        ${proposals.length === 0
          ? `<div class="text-muted">許願池目前還沒有提案，可直接用上方「現場新增地點／餐廳」加入！</div>`
          : `
            <div class="check-grid">
              ${proposals.map((p) => {
                const checked = preselectedIds.includes(p.id);
                return `
                  <label class="check-pill ${checked ? 'selected' : ''}" data-toggle-pill>
                    <input type="checkbox" name="candidateIds" value="${escapeHtml(p.id)}" ${checked ? 'checked' : ''} style="display:none;" />
                    ${typeEmoji(p.type)} ${escapeHtml(p.title)}${p.lastVisitedDate ? ' (去過)' : ''}
                  </label>
                `;
              }).join('')}
            </div>
          `
        }
      </div>

      <div class="form-group">
        <label class="form-label">活動說明／給大家的話（選填）</label>
        <textarea class="textarea" name="note" placeholder="例如：這趟希望車程 1.5 小時內、要有室內雨備～">${escapeHtml(meta.suggestedNote || '')}</textarea>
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

      ${scores.length > 0 ? `
        <div class="mb-8">
          <div class="form-label mb-8">📊 地點投票結果總覽</div>
          ${scores.map((s, idx) => `
            <div class="score-row ${idx === 0 && s.points > 0 ? 'winner' : ''}" style="padding:8px 10px;margin-bottom:6px;">
              <div class="score-top">
                <span class="text-sm fw-bold">#${idx + 1} ${escapeHtml(s.proposal.title)}</span>
                <span class="text-sm fw-bold" style="color:var(--primary-dark);">${s.points} 分</span>
              </div>
              <div class="text-muted" style="font-size:0.74rem;">第 1 志願 ${s.firstCount} 票・第 2 志願 ${s.secondCount} 票・第 3 志願 ${s.thirdCount} 票</div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${dateScores.length > 0 ? `
        <div class="mb-8">
          <div class="form-label mb-8">📅 日期投票結果總覽</div>
          ${dateScores.map((ds, idx) => `
            <div class="score-row ${idx === 0 && ds.count > 0 ? 'winner' : ''}" style="padding:8px 10px;margin-bottom:6px;">
              <div class="score-top">
                <span class="text-sm fw-bold">${escapeHtml(ds.option)}</span>
                <span class="text-sm fw-bold" style="color:var(--forest-dark);">${ds.count} 人可</span>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <div class="divider"></div>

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

      <p class="text-muted">確定方案後會鎖定投票、呈現最終結果，並開放各家確認最終參加人數（幾大幾小）與同步 Google 日曆。</p>

      <div class="btn-row">
        <button type="submit" class="btn btn-forest" style="flex:1;">✅ 確定方案並確認人數</button>
        <button type="button" class="btn btn-outline" data-action="open-rerun-event" data-event-id="${escapeHtml(event.id)}">🔄 調整再投</button>
      </div>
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
  const { pcloudUploadUrl: initUploadUrl, note: initNote } = parseMemoryNote(existing?.note || '');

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
        <span class="form-hint">家人點擊「看完整原圖相簿」會直接開啟這個相簿下載原圖。</span>
      </div>

      <div class="form-group">
        <label class="form-label">📤 pCloud 收圖連結（File Request 上傳網址，選填）</label>
        <input class="input" type="url" name="pcloudUploadUrl" placeholder="https://u.pcloud.link/publink/show?code=..." value="${escapeHtml(initUploadUrl)}" />
        <span class="form-hint">填寫後卡片會顯示「上傳照片到 pCloud」按鈕（若留空，將自動套用 <code>config.js</code> 內的預設收圖連結）。</span>
      </div>

      <div class="form-group">
        <label class="form-label">旅程心得／文字紀錄</label>
        <textarea class="textarea" name="note" placeholder="寫下這趟最難忘的趣事或下次再去的筆記...">${escapeHtml(initNote)}</textarea>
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
