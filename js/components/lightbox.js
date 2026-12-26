import { store } from '../state.js';
import { ICONS } from '../icons.js';
import {
  escapeHtml,
  formatShortTime,
  memberDisplayName,
  safeUrl,
} from '../utils.js';

export function renderLightbox() {
  if (!store.lightbox || !store.data) return '';
  const { memoryId, photoIndex } = store.lightbox;
  const memory = (store.data.memories || []).find((m) => m.id === memoryId);
  const photos = (store.data.memoryPhotos || []).filter((ph) => ph.memoryId === memoryId);
  if (!memory || photos.length === 0) return '';

  const safeIndex = Math.max(0, Math.min(photoIndex, photos.length - 1));
  const photo = photos[safeIndex];
  const families = store.data.families || [];
  const likes = photo.likes || [];
  const iLiked = likes.includes(store.memberId);
  const comments = (store.data.memoryComments || []).filter((c) => c.photoId === photo.id);
  const canDeletePhoto = photo.addedBy === store.memberId || store.isAdmin();

  return `
    <div class="lightbox-backdrop" role="dialog" aria-modal="true" aria-label="照片詳情">
      <div class="lightbox-top">
        <div style="min-width:0;">
          <div style="font-weight:700;font-size:0.95rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            ${escapeHtml(memory.title)}
          </div>
          <div style="font-size:0.78rem;opacity:0.8;">
            第 ${safeIndex + 1} / ${photos.length} 張・上傳者：${escapeHtml(memberDisplayName(families, photo.addedBy))}
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          ${canDeletePhoto ? `
            <button
              type="button"
              class="btn btn-danger btn-xs"
              data-action="delete-memory-photo"
              data-photo-id="${escapeHtml(photo.id)}"
            >
              ${ICONS.trash} 刪除
            </button>
          ` : ''}
          <button type="button" class="icon-btn" style="background:rgba(255,255,255,0.16);border:none;color:#fff;" data-action="close-lightbox" aria-label="關閉">
            ${ICONS.close}
          </button>
        </div>
      </div>

      <div class="lightbox-stage">
        ${photos.length > 1 ? `
          <button type="button" class="lightbox-nav-btn prev" data-action="lightbox-prev" aria-label="上一張">
            ${ICONS.chevLeft}
          </button>
        ` : ''}
        <img src="${escapeHtml(safeUrl(photo.url))}" alt="${escapeHtml(photo.caption || memory.title)}" />
        ${photos.length > 1 ? `
          <button type="button" class="lightbox-nav-btn next" data-action="lightbox-next" aria-label="下一張">
            ${ICONS.chevRight}
          </button>
        ` : ''}
      </div>

      <div class="lightbox-sheet">
        ${photo.caption ? `<div class="fw-bold" style="font-size:0.96rem;">${escapeHtml(photo.caption)}</div>` : ''}

        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <button
            type="button"
            class="like-btn ${iLiked ? 'liked' : ''}"
            data-action="toggle-photo-like"
            data-photo-id="${escapeHtml(photo.id)}"
          >
            ${iLiked ? ICONS.heartFilled : ICONS.heart}
            <span>${iLiked ? '已給這張按讚' : '給這張照片按讚'} (${likes.length})</span>
          </button>
          <a href="${escapeHtml(safeUrl(photo.url))}" target="_blank" rel="noopener" class="text-muted" style="font-size:0.8rem;">
            開啟原圖 ${ICONS.external}
          </a>
        </div>

        ${likes.length > 0 ? `
          <div class="liked-by-text" style="margin:0;">
            ❤️ ${likes.map((id) => escapeHtml(memberDisplayName(families, id))).join('、')} 喜歡這張照片
          </div>
        ` : ''}

        <div class="comments-box" style="margin-top:4px;">
          <div class="text-muted" style="font-size:0.78rem;display:flex;align-items:center;gap:4px;">
            ${ICONS.comment} 這張照片的留言 (${comments.length})
          </div>
          ${comments.length === 0
            ? `<div class="text-muted" style="font-size:0.82rem;">還沒有人留言，搶頭香誇一下這張照片吧！</div>`
            : comments.map((c) => {
              const canDel = c.memberId === store.memberId || store.isAdmin();
              return `
                <div class="comment-item">
                  <div>
                    <span class="comment-author">${escapeHtml(memberDisplayName(families, c.memberId))}</span>
                    <span>${escapeHtml(c.text)}</span>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;">
                    <span class="comment-time">${formatShortTime(c.createdAt)}</span>
                    ${canDel ? `<button type="button" class="text-muted" style="font-size:0.72rem;" data-action="delete-memory-comment" data-comment-id="${escapeHtml(c.id)}">✕</button>` : ''}
                  </div>
                </div>
              `;
            }).join('')
          }
          <form class="comment-form" data-action="submit-memory-comment" data-memory-id="${escapeHtml(memory.id)}" data-photo-id="${escapeHtml(photo.id)}">
            <input class="input" type="text" name="text" placeholder="針對這張照片留言..." required />
            <button type="submit" class="btn btn-primary btn-sm">留言</button>
          </form>
        </div>
      </div>
    </div>
  `;
}
