import { store } from '../state.js';
import { ICONS } from '../icons.js';
import {
  escapeHtml,
  formatShortTime,
  memberDisplayName,
  parseMemoryNote,
  safeUrl,
  typeEmoji,
  typeLabel,
} from '../utils.js';

export function renderMemoriesTab() {
  const { memories = [], memoryPhotos = [], memoryComments = [], families = [] } = store.data;
  const sorted = [...memories].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const globalUploadUrl = String(window.APP_CONFIG?.PCLOUD_UPLOAD_URL || '').trim();

  return `
    <div class="section-head">
      <div>
        <h2 class="section-title">📸 旅遊照片紀錄</h2>
        <p class="section-sub">串接 pCloud 精選直連照與完整相簿・每張照片皆可點讚留言</p>
      </div>
      <div class="btn-row">
        ${globalUploadUrl ? `
          <a
            href="${escapeHtml(safeUrl(globalUploadUrl))}"
            target="_blank"
            rel="noopener"
            class="btn btn-forest btn-sm"
          >
            📤 上傳照片
          </a>
        ` : ''}
        <button type="button" class="btn btn-primary btn-sm" data-action="open-memory-modal">
          ${ICONS.plus} 新增回憶
        </button>
      </div>
    </div>

    ${sorted.length === 0
      ? `
        <div class="empty-state">
          <div class="empty-state-icon">📷</div>
          <h3>還沒有旅遊照片紀錄</h3>
          <p>可以從已定案的聚會建立相簿，或手動補記以前一起出遊的精彩回憶並貼上 pCloud 照片連結！</p>
          <button type="button" class="btn btn-primary btn-sm" data-action="open-memory-modal">${ICONS.plus} 新增第一本回憶相簿</button>
        </div>
      `
      : sorted.map((m) => renderMemoryCard(m, memoryPhotos, memoryComments, families)).join('')
    }
  `;
}

function renderMemoryCard(memory, allPhotos, allComments, families) {
  const photos = allPhotos.filter((ph) => ph.memoryId === memory.id);
  const wholeComments = allComments.filter((c) => c.memoryId === memory.id && !c.photoId);
  const likes = memory.likes || [];
  const iLiked = likes.includes(store.memberId);
  const canDelete = memory.createdBy === store.memberId || store.isAdmin();

  const joinedFamilies = (memory.familyIds || [])
    .map((fid) => families.find((f) => f.id === fid))
    .filter(Boolean);

  const { pcloudUploadUrl, note: displayNote } = parseMemoryNote(memory.note);
  const uploadUrl = pcloudUploadUrl || String(window.APP_CONFIG?.PCLOUD_UPLOAD_URL || '').trim();
  const gridClass = photos.length === 1 ? 'count-1' : photos.length === 2 ? 'count-2' : '';

  return `
    <article class="card card-accent-honey" data-memory-id="${escapeHtml(memory.id)}">
      <div class="card-header">
        <div>
          <div class="tag-row mb-8">
            <span class="badge ${memory.type === 'outing' ? 'badge-outing' : 'badge-dining'}">${typeEmoji(memory.type)} ${typeLabel(memory.type)}</span>
            ${memory.date ? `<span class="tag">📅 ${escapeHtml(memory.date)}</span>` : ''}
          </div>
          <h3 class="card-title">${escapeHtml(memory.title)}</h3>
          <div class="card-meta">
            ${memory.location ? `<span>${ICONS.mapPin} ${escapeHtml(memory.location)}</span>` : ''}
            <span>紀錄者：${escapeHtml(memberDisplayName(families, memory.createdBy))}</span>
          </div>
        </div>
      </div>

      ${joinedFamilies.length ? `
        <div class="tag-row mb-8">
          ${joinedFamilies.map((f) => `
            <span class="tag" style="background:var(--bg);border:1px solid var(--border);">
              <span class="dot" style="background:${escapeHtml(f.color)};width:8px;height:8px;"></span>
              ${escapeHtml(f.name)}
            </span>
          `).join('')}
        </div>
      ` : ''}

      ${displayNote ? `<p class="text-sm" style="margin:6px 0 10px;color:var(--ink-secondary);white-space:pre-line;">${escapeHtml(displayNote)}</p>` : ''}

      ${(memory.pcloudAlbumUrl || uploadUrl) ? `
        <div class="btn-row mb-8">
          ${memory.pcloudAlbumUrl ? `
            <a
              href="${escapeHtml(safeUrl(memory.pcloudAlbumUrl))}"
              target="_blank"
              rel="noopener"
              class="btn btn-forest btn-sm"
              style="flex:1;"
            >
              ☁️ 看完整原圖相簿 ${ICONS.external}
            </a>
          ` : ''}
          ${uploadUrl ? `
            <a
              href="${escapeHtml(safeUrl(uploadUrl))}"
              target="_blank"
              rel="noopener"
              class="btn btn-primary btn-sm"
              style="flex:1;"
            >
              📤 上傳照片到 pCloud ${ICONS.external}
            </a>
          ` : ''}
        </div>
      ` : ''}

      ${photos.length > 0 ? `
        <div class="memory-photo-grid ${gridClass}">
          ${photos.map((ph, idx) => {
            const phLikes = ph.likes || [];
            const phLikedByMe = phLikes.includes(store.memberId);
            const phCommentCount = allComments.filter((c) => c.photoId === ph.id).length;
            return `
              <button
                type="button"
                class="photo-tile"
                data-action="open-lightbox"
                data-memory-id="${escapeHtml(memory.id)}"
                data-photo-index="${idx}"
                aria-label="放大查看照片 ${idx + 1}"
              >
                <img src="${escapeHtml(safeUrl(ph.url))}" alt="${escapeHtml(ph.caption || memory.title)}" loading="lazy" />
                <div class="photo-tile-badges">
                  ${phLikes.length > 0 ? `<span class="photo-mini-stat ${phLikedByMe ? 'liked' : ''}">❤️ ${phLikes.length}</span>` : ''}
                  ${phCommentCount > 0 ? `<span class="photo-mini-stat">💬 ${phCommentCount}</span>` : ''}
                </div>
              </button>
            `;
          }).join('')}
        </div>
        <div class="text-muted" style="font-size:0.76rem;text-align:right;">👆 點擊任一張照片可放大瀏覽、單張點讚與留言</div>
      ` : `
        <div class="text-muted" style="padding:10px 0;">尚未貼上精選預覽照，歡迎任何大人補貼 pCloud 圖片直連網址！</div>
      `}

      <div class="like-bar">
        <div class="btn-row">
          <button
            type="button"
            class="like-btn ${iLiked ? 'liked' : ''}"
            data-action="toggle-memory-like"
            data-memory-id="${escapeHtml(memory.id)}"
          >
            ${iLiked ? ICONS.heartFilled : ICONS.heart}
            <span>${iLiked ? '已按讚' : '按讚'} (${likes.length})</span>
          </button>
          <button
            type="button"
            class="btn btn-outline btn-sm"
            data-action="open-add-photos-modal"
            data-memory-id="${escapeHtml(memory.id)}"
          >
            ${ICONS.plus} 補貼照片
          </button>
        </div>

        <div class="btn-row">
          <button type="button" class="btn btn-soft btn-xs" data-action="open-memory-modal" data-memory-id="${escapeHtml(memory.id)}">編輯</button>
          ${canDelete ? `<button type="button" class="btn btn-danger btn-xs" data-action="delete-memory" data-memory-id="${escapeHtml(memory.id)}">刪除</button>` : ''}
        </div>
      </div>

      ${likes.length > 0 ? `
        <div class="liked-by-text">
          ❤️ ${likes.map((id) => escapeHtml(memberDisplayName(families, id))).join('、')} 覺得很讚
        </div>
      ` : ''}

      <div class="comments-box">
        <div class="text-muted" style="font-size:0.78rem;display:flex;align-items:center;gap:4px;">
          ${ICONS.comment} 回憶總留言 (${wholeComments.length})
        </div>
        ${wholeComments.map((c) => {
          const canDelComment = c.memberId === store.memberId || store.isAdmin();
          return `
            <div class="comment-item">
              <div>
                <span class="comment-author">${escapeHtml(memberDisplayName(families, c.memberId))}</span>
                <span>${escapeHtml(c.text)}</span>
              </div>
              <div style="display:flex;align-items:center;gap:6px;">
                <span class="comment-time">${formatShortTime(c.createdAt)}</span>
                ${canDelComment ? `<button type="button" class="text-muted" style="font-size:0.72rem;" data-action="delete-memory-comment" data-comment-id="${escapeHtml(c.id)}" title="刪除留言">✕</button>` : ''}
              </div>
            </div>
          `;
        }).join('')}
        <form class="comment-form" data-action="submit-memory-comment" data-memory-id="${escapeHtml(memory.id)}" data-photo-id="">
          <input class="input" type="text" name="text" placeholder="留一句這趟旅程的心得或感謝..." required />
          <button type="submit" class="btn btn-soft btn-sm">送出</button>
        </form>
      </div>
    </article>
  `;
}
