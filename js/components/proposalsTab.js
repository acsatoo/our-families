import { store } from '../state.js';
import { ICONS } from '../icons.js';
import {
  PRESET_TAGS,
  averageRating,
  escapeHtml,
  formatShortTime,
  memberDisplayName,
  safeUrl,
  typeEmoji,
  typeLabel,
} from '../utils.js';

export function renderProposalsTab() {
  const { proposals = [], proposalComments = [], families = [] } = store.data;

  const filtered = proposals.filter((p) => {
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
        <p class="section-sub">平常滑到好店或親子景點就先丟進來，開投票直接挑！</p>
      </div>
      <button type="button" class="btn btn-primary btn-sm" data-action="open-proposal-modal">
        ${ICONS.plus} 新增提案
      </button>
    </div>

    <div class="pill-bar">
      <button type="button" class="pill ${store.proposalFilter === 'all' ? 'active' : ''}" data-action="filter-proposals" data-filter="all">
        全部 (${proposals.length})
      </button>
      <button type="button" class="pill ${store.proposalFilter === 'dining' ? 'active' : ''}" data-action="filter-proposals" data-filter="dining">
        🍽️ 聚餐
      </button>
      <button type="button" class="pill ${store.proposalFilter === 'outing' ? 'active' : ''}" data-action="filter-proposals" data-filter="outing">
        🏕️ 出遊
      </button>
      <button type="button" class="pill ${store.proposalFilter === 'unvisited' ? 'active' : ''}" data-action="filter-proposals" data-filter="unvisited">
        ✨ 還沒去過
      </button>
    </div>

    <div class="pill-bar">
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
      : filtered.map((p) => renderProposalCard(p, proposalComments, families)).join('')
    }
  `;
}

function renderProposalCard(p, allComments, families) {
  const comments = allComments.filter((c) => c.proposalId === p.id);
  const avg = averageRating(p.ratings);
  const canEdit = p.createdBy === store.memberId || store.isAdmin();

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
            <span class="badge ${p.type === 'outing' ? 'badge-outing' : 'badge-dining'}">${typeEmoji(p.type)} ${typeLabel(p.type)}</span>
            ${p.budget ? `<span class="tag">${escapeHtml(p.budget)}</span>` : ''}
            ${p.lastVisitedDate ? `<span class="badge badge-visited">去過 ${escapeHtml(p.lastVisitedDate)}${avg ? ` · ★ ${avg}` : ''}</span>` : ''}
          </div>
          <h3 class="card-title">${escapeHtml(p.title)}</h3>
          <div class="card-meta">
            ${p.region ? `<span>${ICONS.mapPin} ${escapeHtml(p.region)}</span>` : ''}
            <span>提案人：${escapeHtml(memberDisplayName(families, p.createdBy))}</span>
          </div>
        </div>
      </div>

      ${p.note ? `<p class="text-sm" style="margin:6px 0 10px;color:var(--ink-secondary);">${escapeHtml(p.note)}</p>` : ''}

      ${p.tags?.length ? `
        <div class="tag-row mb-8">
          ${p.tags.map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}
        </div>
      ` : ''}

      ${p.ratings?.length ? `
        <div class="comments-box" style="background:var(--honey-soft);">
          <div class="fw-bold text-sm" style="color:#8F5B10;">⭐ 家族再訪評價（平均 ${avg} 分）</div>
          ${p.ratings.map((r) => `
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
