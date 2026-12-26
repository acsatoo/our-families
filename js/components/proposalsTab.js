import { store } from '../state.js';
import { ICONS } from '../icons.js';
import {
  PRESET_TAGS,
  averageRating,
  escapeHtml,
  formatShortTime,
  getProposalInterestSummary,
  getProposalMemberInterest,
  getProposalStatus,
  getReviewRatings,
  memberDisplayName,
  parseProposalNote,
  safeUrl,
  typeEmoji,
  typeLabel,
} from '../utils.js';

export function renderProposalsTab() {
  const { proposals = [], proposalComments = [], families = [], events = [] } = store.data;

  const statusCounts = { proposing: 0, discussing: 0, confirmed: 0 };
  proposals.forEach((p) => {
    const st = getProposalStatus(p, events);
    statusCounts[st.key] = (statusCounts[st.key] || 0) + 1;
  });

  const filtered = proposals.filter((p) => {
    const st = getProposalStatus(p, events);
    if (store.proposalFilter === 'proposing' && st.key !== 'proposing') return false;
    if (store.proposalFilter === 'discussing' && st.key !== 'discussing') return false;
    if (store.proposalFilter === 'confirmed' && st.key !== 'confirmed') return false;
    if (store.proposalFilter === 'dining' && p.type !== 'dining') return false;
    if (store.proposalFilter === 'outing' && p.type !== 'outing') return false;
    if (store.proposalFilter === 'unvisited' && p.lastVisitedDate) return false;
    if (store.proposalTag && !(p.tags || []).includes(store.proposalTag)) return false;
    return true;
  });

  return `
    <div class="section-head">
      <div>
        <h2 class="section-title">⭐ 提案許願池</h2>
        <p class="section-sub">提案中 → 討論時間與地點 → 出團</p>
      </div>
      <button type="button" class="btn btn-primary btn-sm" data-action="open-proposal-modal">
        ${ICONS.plus} 新增提案
      </button>
    </div>

    <div class="pill-bar">
      <button type="button" class="pill ${store.proposalFilter === 'all' ? 'active' : ''}" data-action="filter-proposals" data-filter="all">
        全部 (${proposals.length})
      </button>
      <button type="button" class="pill ${store.proposalFilter === 'proposing' ? 'active' : ''}" data-action="filter-proposals" data-filter="proposing">
        1. 提案中 (${statusCounts.proposing})
      </button>
      <button type="button" class="pill ${store.proposalFilter === 'discussing' ? 'active' : ''}" data-action="filter-proposals" data-filter="discussing">
        2. 討論時間與地點 (${statusCounts.discussing})
      </button>
      <button type="button" class="pill ${store.proposalFilter === 'confirmed' ? 'active' : ''}" data-action="filter-proposals" data-filter="confirmed">
        3. 出團 (${statusCounts.confirmed})
      </button>
    </div>

    <div class="pill-bar">
      <button type="button" class="pill ${store.proposalFilter === 'dining' ? 'active' : ''}" style="min-height:30px;font-size:0.78rem;" data-action="filter-proposals" data-filter="dining">
        🍽️ 聚餐
      </button>
      <button type="button" class="pill ${store.proposalFilter === 'outing' ? 'active' : ''}" style="min-height:30px;font-size:0.78rem;" data-action="filter-proposals" data-filter="outing">
        🏕️ 出遊
      </button>
      <button type="button" class="pill ${store.proposalTag === '' ? 'active' : ''}" style="min-height:30px;font-size:0.78rem;" data-action="filter-proposal-tag" data-tag="">
        不限標籤
      </button>
      ${PRESET_TAGS.map((tag) => `
        <button type="button" class="pill ${store.proposalTag === tag ? 'active' : ''}" style="min-height:30px;font-size:0.78rem;" data-action="filter-proposal-tag" data-tag="${escapeHtml(tag)}">
          #${escapeHtml(tag)}
        </button>
      `).join('')}
    </div>

    ${filtered.length === 0
      ? `
        <div class="empty-state">
          <div class="empty-state-icon">🧭</div>
          <h3>目前沒有符合條件的提案</h3>
          <p>快把想去的餐廳或景點丟進口袋名單吧！</p>
          <button type="button" class="btn btn-primary btn-sm" data-action="open-proposal-modal">${ICONS.plus} 新增第一個提案</button>
        </div>
      `
      : filtered.map((p) => renderProposalCard(p, proposalComments, families, events)).join('')
    }
  `;
}

function renderProposalCard(p, allComments, families, events) {
  const comments = allComments.filter((c) => c.proposalId === p.id);
  const reviews = getReviewRatings(p.ratings);
  const avg = averageRating(p.ratings);
  const canEdit = p.createdBy === store.memberId || store.isAdmin();
  const { whenText, note: displayNote } = parseProposalNote(p.note);
  const myInterest = getProposalMemberInterest(p, store.memberId);
  const summary = getProposalInterestSummary(p, families);
  const status = getProposalStatus(p, events);

  return `
    <article class="card">
      ${p.imageUrl ? `
        <img
          src="${escapeHtml(safeUrl(p.imageUrl))}"
          alt="${escapeHtml(p.title)}"
          class="proposal-cover"
          loading="lazy"
          onerror="this.style.display='none'"
        />
      ` : ''}

      <div class="card-header">
        <div>
          <div class="tag-row mb-8">
            <span class="badge ${status.badgeClass}">${status.step}. ${status.label}</span>
            <span class="badge ${p.type === 'outing' ? 'badge-outing' : 'badge-dining'}">${typeEmoji(p.type)} ${typeLabel(p.type)}</span>
            ${p.budget ? `<span class="tag">${escapeHtml(p.budget)}</span>` : ''}
            ${p.lastVisitedDate ? `<span class="badge badge-visited">去過 ${escapeHtml(p.lastVisitedDate)}${avg ? ` · ★ ${avg}` : ''}</span>` : ''}
          </div>
          <h3 class="card-title">${escapeHtml(p.title)}</h3>
          <div class="card-meta">
            <span>${ICONS.mapPin} ${p.region ? escapeHtml(p.region) : '地點待討論'}</span>
            <span>📅 ${whenText ? escapeHtml(whenText) : '時間待討論'}</span>
            <span>提案人：${escapeHtml(memberDisplayName(families, p.createdBy))}</span>
          </div>
        </div>
      </div>

      ${displayNote ? `<p class="text-sm" style="margin:6px 0 10px;color:var(--ink-secondary);white-space:pre-line;">${escapeHtml(displayNote)}</p>` : ''}

      ${p.tags?.length ? `
        <div class="tag-row mb-8">
          ${p.tags.map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}
        </div>
      ` : ''}

      <div class="interest-box">
        <div class="interest-head">
          <span class="fw-bold text-sm">🙋 興趣調查（進入投票前先統計）</span>
          <span class="text-muted" style="font-size:0.78rem;">有興趣 ${summary.interestedFamilies.length} 家（${summary.interestedMembers.length} 人）</span>
        </div>
        <div class="interest-btn-row">
          <button
            type="button"
            class="interest-btn ${myInterest === 'interested' ? 'active-yes' : ''}"
            data-action="set-proposal-interest"
            data-proposal-id="${escapeHtml(p.id)}"
            data-interest="interested"
          >
            🙋 有興趣
          </button>
          <button
            type="button"
            class="interest-btn ${myInterest === 'not_interested' ? 'active-no' : ''}"
            data-action="set-proposal-interest"
            data-proposal-id="${escapeHtml(p.id)}"
            data-interest="not_interested"
          >
            😴 暫時沒興趣
          </button>
        </div>
        ${summary.interestedFamilies.length > 0 ? `
          <div class="tag-row mt-8">
            <span class="text-muted" style="font-size:0.76rem;align-self:center;">有興趣家庭：</span>
            ${summary.interestedFamilies.map((f) => `
              <span class="tag" style="background:var(--forest-soft);color:var(--forest-dark);border:1px solid var(--forest-border);">
                <span class="dot" style="background:${escapeHtml(f.color)};width:8px;height:8px;"></span>
                ${escapeHtml(f.name)}
              </span>
            `).join('')}
          </div>
        ` : `<div class="text-muted mt-8" style="font-size:0.78rem;">目前還沒有人表達有興趣，覺得不錯就點一下吧！</div>`}

        ${status.eventId ? `
          <div class="mt-8" style="padding-top:8px;border-top:1px dashed var(--border);">
            <button
              type="button"
              class="btn ${status.key === 'confirmed' ? 'btn-forest' : 'btn-outline'} btn-sm btn-block"
              data-action="jump-to-event"
              data-event-id="${escapeHtml(status.eventId)}"
            >
              ${status.key === 'confirmed' ? '🎉 已出團！查看行程與參加人數 →' : '🗳️ 討論時間與地點中・前往投票 →'}
            </button>
          </div>
        ` : canEdit ? `
          <div class="mt-8" style="padding-top:8px;border-top:1px dashed var(--border);">
            <button
              type="button"
              class="btn btn-primary btn-sm btn-block"
              data-action="open-proposal-to-vote"
              data-proposal-id="${escapeHtml(p.id)}"
            >
              🚀 進入「討論時間與地點」（僅開放給有興趣的 ${summary.interestedFamilies.length} 家）
            </button>
          </div>
        ` : ''}
      </div>

      ${reviews.length ? `
        <div class="comments-box" style="background:var(--honey-soft);">
          <div class="fw-bold text-sm" style="color:#8F5B10;">⭐ 家族再訪評價（平均 ${avg} 分）</div>
          ${reviews.map((r) => `
            <div class="comment-item">
              <div>
                <span class="comment-author">${escapeHtml(memberDisplayName(families, r.memberId))}</span>
                <span>${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</span>
                ${r.note ? ` <span>${escapeHtml(r.note)}</span>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <div class="proposal-footer">
        <div class="btn-row">
          ${p.mapUrl ? `
            <a href="${escapeHtml(safeUrl(p.mapUrl))}" target="_blank" rel="noopener" class="btn btn-outline btn-xs">
              地圖／連結 ${ICONS.external}
            </a>
          ` : ''}
          <button type="button" class="btn btn-soft btn-xs" data-action="open-rate-proposal" data-proposal-id="${escapeHtml(p.id)}">
            ⭐ 評分
          </button>
        </div>
        ${canEdit ? `
          <div class="btn-row">
            <button type="button" class="btn btn-soft btn-xs" data-action="open-proposal-modal" data-proposal-id="${escapeHtml(p.id)}">編輯</button>
            <button type="button" class="btn btn-danger btn-xs" data-action="delete-proposal" data-proposal-id="${escapeHtml(p.id)}">刪除</button>
          </div>
        ` : ''}
      </div>

      <div class="comments-box">
        <div class="text-muted" style="font-size:0.78rem;display:flex;align-items:center;gap:4px;">
          ${ICONS.comment} 討論留言 (${comments.length})
        </div>
        ${comments.map((c) => `
          <div class="comment-item">
            <div>
              <span class="comment-author">${escapeHtml(memberDisplayName(families, c.memberId))}</span>
              <span>${escapeHtml(c.text)}</span>
            </div>
            <span class="comment-time">${formatShortTime(c.createdAt)}</span>
          </div>
        `).join('')}
        <form class="comment-form" data-action="submit-proposal-comment" data-proposal-id="${escapeHtml(p.id)}">
          <input class="input" type="text" name="text" placeholder="留言討論（例如：好停車嗎？要提早訂位嗎？）" required />
          <button type="submit" class="btn btn-soft btn-sm">送出</button>
        </form>
      </div>
    </article>
  `;
}
