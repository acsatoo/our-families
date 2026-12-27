import { store } from './state.js';
import { getGasUrl, isDemoMode, resetDemoDatabase, setGasUrl } from './api.js';
import { ICONS } from './icons.js';
import {
  DECLINE_MARKER,
  INTEREST_EVENT_ID,
  buildLineInviteText,
  buildLineNudgeText,
  buildLineSettledText,
  copyToClipboard,
  encodeEventNote,
  encodeMemoryNote,
  encodeProposalNote,
  escapeHtml,
  getProposalInterestSummary,
  memberDisplayName,
  parseEventNote,
  parseProposalNote,
  showToast,
} from './utils.js';
import { bindAuthEvents, renderAuthScreen } from './components/auth.js';
import { getVoteDraft, renderEventsTab } from './components/eventsTab.js';
import { renderProposalsTab } from './components/proposalsTab.js';
import { renderMemoriesTab } from './components/memoriesTab.js';
import { renderSettingsTab } from './components/settingsTab.js';
import { renderLightbox } from './components/lightbox.js';
import {
  getEventCalendarOptions,
  getInlineCandidates,
  handleCalendarAction,
  handleInlineCandidateAction,
  parsePhotoLines,
  renderModal,
  resetEventCalendar,
  resetInlineCandidates,
} from './components/modals.js';

const appEl = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const lightboxRoot = document.getElementById('lightbox-root');

function render() {
  const me = store.getCurrentMember();

  // 尚未驗證暗號或尚未選擇身分
  if (!store.data || !me) {
    appEl.innerHTML = renderAuthScreen();
    modalRoot.innerHTML = '';
    lightboxRoot.innerHTML = '';
    bindAuthEvents(appEl);
    return;
  }

  const openEventsCount = (store.data.events || []).filter((e) => e.status === 'open').length;
  const demo = isDemoMode();
  const version = String(window.APP_CONFIG?.APP_VERSION || '').trim();

  let tabContent = '';
  if (store.activeTab === 'events') tabContent = renderEventsTab();
  else if (store.activeTab === 'proposals') tabContent = renderProposalsTab();
  else if (store.activeTab === 'memories') tabContent = renderMemoriesTab();
  else if (store.activeTab === 'settings') tabContent = renderSettingsTab();

  appEl.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <div class="brand">
          <img src="./icons/icon.svg" alt="我們這幾家" class="brand-icon" />
          <div>
            <div class="brand-title">${escapeHtml(store.data.appName || '我們這幾家')}${version ? ` <span class="version-tag">${escapeHtml(version)}</span>` : ''}</div>
            <div class="brand-sub">
              ${demo ? `<span class="demo-pill">示範模式</span>` : `<span class="live-pill">Google Sheet 同步中</span>`}
            </div>
          </div>
        </div>
        <div class="header-actions">
          <button type="button" class="identity-chip" data-action="switch-member" title="點擊切換家庭或爸媽身分">
            <span class="dot" style="background:${escapeHtml(me.color)};"></span>
            <span>${escapeHtml(memberDisplayName(store.data.families, me.id))}</span>
          </button>
          <button type="button" class="icon-btn ${store.syncing ? 'spinning' : ''}" data-action="sync-now" title="重新同步最新資料" aria-label="重新同步">
            ${ICONS.refresh}
          </button>
        </div>
      </header>

      <main class="app-main">
        ${tabContent}
      </main>

      <nav class="bottom-nav" aria-label="主導覽列">
        <button type="button" class="nav-item ${store.activeTab === 'events' ? 'active' : ''}" data-action="nav" data-tab="events">
          ${ICONS.vote}
          <span>活動提案</span>
          ${openEventsCount > 0 ? `<span class="nav-badge">${openEventsCount}</span>` : ''}
        </button>
        <button type="button" class="nav-item ${store.activeTab === 'proposals' ? 'active' : ''}" data-action="nav" data-tab="proposals">
          ${ICONS.wishlist}
          <span>許願池</span>
        </button>
        <button type="button" class="nav-item ${store.activeTab === 'memories' ? 'active' : ''}" data-action="nav" data-tab="memories">
          ${ICONS.camera}
          <span>旅遊回憶</span>
        </button>
        <button type="button" class="nav-item ${store.activeTab === 'settings' ? 'active' : ''}" data-action="nav" data-tab="settings">
          ${ICONS.settings}
          <span>家庭設定</span>
        </button>
      </nav>
    </div>
  `;

  modalRoot.innerHTML = renderModal();
  lightboxRoot.innerHTML = renderLightbox();
}

/* ==================== Global Click Delegation ==================== */

document.addEventListener('click', async (e) => {
  // Check pill visual toggle inside modals
  const togglePill = e.target.closest('[data-toggle-pill]');
  if (togglePill) {
    const input = togglePill.querySelector('input[type="checkbox"]');
    if (input) {
      setTimeout(() => togglePill.classList.toggle('selected', input.checked), 0);
    }
  }

  const radioColor = e.target.closest('[data-radio-color]');
  if (radioColor) {
    const group = radioColor.parentElement;
    if (group) {
      group.querySelectorAll('[data-radio-color]').forEach((el) => el.classList.remove('selected'));
      radioColor.classList.add('selected');
    }
  }

  // Star rating picker
  const starBtn = e.target.closest('[data-star]');
  if (starBtn) {
    const val = Number(starBtn.dataset.star);
    const input = document.getElementById('rate-stars-input');
    const row = document.getElementById('rate-stars-row');
    if (input && row) {
      input.value = String(val);
      row.querySelectorAll('[data-star]').forEach((b) => {
        b.classList.toggle('filled', Number(b.dataset.star) <= val);
      });
    }
    return;
  }

  const target = e.target.closest('[data-action]');
  if (!target) return;

  const action = target.dataset.action;

  // Calendar picker actions (update DOM in place without wiping form inputs)
  if (action && action.startsWith('cal-')) {
    handleCalendarAction(action, target.dataset);
    return;
  }

  // Inline candidate builder actions inside create-event modal
  if (action && action.startsWith('inline-cand-')) {
    handleInlineCandidateAction(action, target.dataset);
    return;
  }

  // Modal backdrop click (only when clicking the backdrop itself)
  if (action === 'modal-backdrop') {
    if (e.target === target) store.closeModal();
    return;
  }

  switch (action) {
    case 'pick-member':
      store.selectMember(target.dataset.memberId);
      showToast(`已切換為 ${store.getCurrentMember()?.name || ''}`, 'success');
      break;

    case 'switch-member':
      store.selectMember('');
      break;

    case 'logout':
      store.logout();
      showToast('已登出群組');
      break;

    case 'sync-now':
      await store.runAction('sync', {}, '已更新至最新資料');
      break;

    case 'nav':
      if (target.dataset.tab === 'events') store.selectedEventId = '';
      store.setTab(target.dataset.tab);
      break;

    case 'go-memories':
      store.setTab('memories');
      break;

    case 'filter-events':
      store.eventFilter = target.dataset.filter;
      store.selectedEventId = '';
      store.notify();
      break;

    case 'open-event-detail':
      store.manualBackToList = false;
      store.selectedEventId = target.dataset.eventId;
      store.notify();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      break;

    case 'jump-to-event': {
      const ev = store.data.events.find((e) => e.id === target.dataset.eventId);
      if (!ev) return;
      store.manualBackToList = false;
      store.eventFilter = ev.status === 'closed' ? 'confirmed' : 'discussing';
      store.selectedEventId = ev.id;
      store.setTab('events');
      break;
    }

    case 'close-event-detail':
      store.manualBackToList = true;
      store.selectedEventId = '';
      store.notify();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      break;

    case 'choose-attend-join': {
      const draft = getVoteDraft(target.dataset.eventId);
      draft.rsvpChoice = 'join';
      draft.editing = true;
      store.notify();
      break;
    }

    case 'submit-decline': {
      const eventId = target.dataset.eventId;
      await store.runAction(
        'submitVote',
        { eventId, rankedIds: [DECLINE_MARKER], availableDates: [] },
        '已登記「這次不參加」，感謝回覆！'
      );
      store.voteDrafts[eventId] = {
        rsvpChoice: 'decline',
        rankedIds: [],
        availableDates: [],
        editing: false,
      };
      store.notify();
      break;
    }

    case 'filter-proposals':
      store.proposalFilter = target.dataset.filter;
      store.notify();
      break;

    case 'filter-proposal-tag':
      store.proposalTag = target.dataset.tag;
      store.notify();
      break;

    /* ---- Voting Interactions ---- */
    case 'toggle-draft-date': {
      const eventId = target.dataset.eventId;
      const opt = target.dataset.dateOpt;
      const draft = getVoteDraft(eventId);
      const idx = draft.availableDates.indexOf(opt);
      if (idx >= 0) draft.availableDates.splice(idx, 1);
      else draft.availableDates.push(opt);
      store.notify();
      break;
    }

    case 'toggle-draft-rank': {
      const eventId = target.dataset.eventId;
      const pid = target.dataset.proposalId;
      const isRank = target.dataset.voteMode === 'rank';
      const draft = getVoteDraft(eventId);
      const idx = draft.rankedIds.indexOf(pid);
      if (idx >= 0) {
        draft.rankedIds.splice(idx, 1);
      } else {
        if (isRank && draft.rankedIds.length >= 3) {
          showToast('最多可選 3 個志願！若要更換請先點一下已選的卡片取消');
          return;
        }
        draft.rankedIds.push(pid);
      }
      store.notify();
      break;
    }

    case 'submit-vote': {
      const eventId = target.dataset.eventId;
      const draft = getVoteDraft(eventId);
      const ev = store.data.events.find((x) => x.id === eventId);
      if (draft.rankedIds.length === 0 && draft.availableDates.length === 0) {
        showToast('請至少點選 1 個志願地點（或勾選日期）再送出喔！', 'error');
        return;
      }
      if ((ev?.candidateIds?.length || 0) > 0 && draft.rankedIds.length === 0) {
        showToast('別忘了至少點選 1 個想去的地點志願！', 'error');
        return;
      }
      await store.runAction(
        'submitVote',
        { eventId, rankedIds: draft.rankedIds, availableDates: draft.availableDates },
        '投票完成！現在可以看到各家即時戰況囉 🎉'
      );
      draft.editing = false;
      store.notify();
      break;
    }

    case 'start-edit-vote': {
      const draft = getVoteDraft(target.dataset.eventId);
      draft.rsvpChoice = 'join';
      draft.editing = true;
      store.notify();
      break;
    }

    case 'cancel-edit-vote': {
      delete store.voteDrafts[target.dataset.eventId];
      store.notify();
      break;
    }

    /* ---- LINE Copy Actions ---- */
    case 'copy-line-invite': {
      const ev = store.data.events.find((x) => x.id === target.dataset.eventId);
      if (!ev) return;
      const text = buildLineInviteText(ev, store.data.proposals);
      await copyToClipboard(text);
      showToast('已複製投票開跑通知，直接貼到家庭 LINE 群組即可！', 'success');
      break;
    }

    case 'copy-line-nudge': {
      const ev = store.data.events.find((x) => x.id === target.dataset.eventId);
      if (!ev) return;
      const text = buildLineNudgeText(ev, store.data.families, store.data.votes);
      await copyToClipboard(text);
      showToast('已複製催票名單，貼到 LINE 群組呼叫還沒投的爸媽！', 'success');
      break;
    }

    case 'copy-line-settled': {
      const ev = store.data.events.find((x) => x.id === target.dataset.eventId);
      if (!ev) return;
      const text = buildLineSettledText(ev, store.data.proposals, store.data.families, store.data.rsvps);
      await copyToClipboard(text);
      showToast('已複製定案地點與出席人數摘要！', 'success');
      break;
    }

    /* ---- Modal Openers ---- */
    case 'close-modal':
      store.closeModal();
      break;

    case 'open-create-event':
      resetEventCalendar();
      resetInlineCandidates();
      store.openModal('create-event');
      break;

    case 'open-create-sub-event': {
      const parent = store.data.events.find((x) => x.id === target.dataset.parentId);
      if (!parent) return;
      const winner = store.data.proposals.find((p) => p.id === parent.settledProposalId);
      const kind = target.dataset.kind || 'dining';
      const label = kind === 'hotel' ? '飯店／住宿' : '餐廳';
      resetEventCalendar();
      resetInlineCandidates();
      store.openModal('create-event', {
        parentEventId: parent.id,
        parentTitle: parent.title,
        suggestedTitle: `${winner ? winner.title + '・' : parent.title + '・'}${label}投票`,
        suggestedType: kind === 'hotel' ? 'outing' : 'dining',
        suggestedFixedDate: parent.settledDate || parent.fixedDate || '',
      });
      break;
    }

    case 'open-add-candidate':
      store.openModal('add-candidate', { eventId: target.dataset.eventId });
      break;

    case 'pick-existing-candidate':
      await store.runAction(
        'addCandidateToEvent',
        { eventId: target.dataset.eventId, proposalId: target.dataset.proposalId },
        '已加入此活動的候選地點！'
      );
      store.closeModal();
      break;

    case 'open-settle-event':
      store.openModal('settle-event', { eventId: target.dataset.eventId });
      break;

    case 'open-rerun-event': {
      const ev = store.data.events.find((x) => x.id === target.dataset.eventId);
      if (!ev) return;
      const { parentEventId, allowedFamilyIds, voteMode, note: cleanNote } = parseEventNote(ev.note);
      const parentEv = parentEventId ? store.data.events.find((x) => x.id === parentEventId) : null;
      const nextTitle = /（新一輪）$/.test(ev.title) ? ev.title : `${ev.title}（新一輪）`;
      resetEventCalendar();
      resetInlineCandidates();
      store.openModal('create-event', {
        parentEventId,
        parentTitle: parentEv?.title || '',
        allowedFamilyIds,
        suggestedVoteMode: voteMode,
        suggestedTitle: nextTitle,
        suggestedType: ev.type,
        suggestedFixedDate: ev.fixedDate || '',
        preselectedCandidateIds: [...(ev.candidateIds || [])],
        suggestedNote: cleanNote,
      });
      break;
    }

    case 'reopen-event':
      if (!confirm('確定要重新開放這場活動的投票嗎？')) return;
      await store.runAction('reopenEvent', { eventId: target.dataset.eventId }, '已重新開放投票');
      store.eventFilter = 'open';
      store.notify();
      break;

    case 'delete-event':
      if (!confirm('確定要刪除這場投票活動嗎？')) return;
      await store.runAction('deleteEvent', { eventId: target.dataset.eventId }, '已刪除活動');
      store.selectedEventId = '';
      store.notify();
      break;

    case 'open-rsvp-modal':
      store.openModal('rsvp', { eventId: target.dataset.eventId, familyId: target.dataset.familyId });
      break;

    case 'open-proposal-modal':
      store.openModal('proposal', {
        proposalId: target.dataset.proposalId || '',
        attachToEventId: target.dataset.attachEventId || '',
        asProposal: target.dataset.asProposal === '1',
      });
      break;

    case 'promote-wishlist-to-proposal': {
      const p = store.data.proposals.find((x) => x.id === target.dataset.proposalId);
      if (!p) return;
      const { whenText, note } = parseProposalNote(p.note);
      await store.runAction(
        'upsertProposal',
        { proposal: { ...p, note: encodeProposalNote(whenText, note, true) } },
        '已放入「活動提案 → 1. 提案中」啦！'
      );
      store.eventFilter = 'proposing';
      store.setTab('events');
      break;
    }

    case 'demote-proposal-to-wishlist': {
      const p = store.data.proposals.find((x) => x.id === target.dataset.proposalId);
      if (!p) return;
      const { whenText, note } = parseProposalNote(p.note);
      await store.runAction(
        'upsertProposal',
        { proposal: { ...p, note: encodeProposalNote(whenText, note, false) } },
        '已移回許願池收藏！'
      );
      break;
    }

    case 'delete-proposal':
      if (!confirm('確定要刪除這個提案嗎？')) return;
      await store.runAction('deleteProposal', { proposalId: target.dataset.proposalId }, '已刪除提案');
      break;

    case 'set-proposal-interest': {
      const proposalId = target.dataset.proposalId;
      const isInterested = target.dataset.interest === 'interested';
      await store.runAction(
        'rateProposal',
        { proposalId, eventId: INTEREST_EVENT_ID, stars: isInterested ? 5 : 1, note: '' },
        isInterested ? '已標記「有興趣」🙋' : '已標記「暫時沒興趣」'
      );
      break;
    }

    case 'open-proposal-to-vote': {
      const proposal = store.data.proposals.find((p) => p.id === target.dataset.proposalId);
      if (!proposal) return;
      const summary = getProposalInterestSummary(proposal, store.data.families);
      if (summary.interestedFamilyIds.length === 0) {
        showToast('目前還沒有任何家庭表達「有興趣」，請至少有 1 個家庭有興趣後再進入投票！', 'error');
        return;
      }
      resetEventCalendar();
      resetInlineCandidates();
      store.openModal('create-event', {
        suggestedTitle: proposal.title,
        suggestedType: proposal.type,
        allowedFamilyIds: summary.interestedFamilyIds,
        preselectedCandidateIds: [proposal.id],
      });
      break;
    }

    case 'open-rate-proposal':
      store.openModal('rate-proposal', {
        proposalId: target.dataset.proposalId,
        eventId: target.dataset.eventId || '',
      });
      break;

    /* ---- Memories & Photos ---- */
    case 'open-memory-modal':
      store.openModal('memory', { memoryId: target.dataset.memoryId || '' });
      break;

    case 'open-create-memory-from-event':
      store.openModal('memory', { fromEventId: target.dataset.eventId });
      break;

    case 'open-add-photos-modal':
      store.openModal('add-photos', { memoryId: target.dataset.memoryId });
      break;

    case 'delete-memory':
      if (!confirm('確定要刪除這篇旅遊回憶嗎？')) return;
      await store.runAction('deleteMemory', { memoryId: target.dataset.memoryId }, '已刪除旅遊回憶');
      break;

    case 'toggle-memory-like':
      await store.runAction('toggleMemoryLike', { memoryId: target.dataset.memoryId });
      break;

    case 'toggle-photo-like':
      await store.runAction('togglePhotoLike', { photoId: target.dataset.photoId });
      break;

    case 'delete-memory-photo': {
      if (!confirm('確定要從相簿移除這張照片連結嗎？（不會刪除你 pCloud 裡的原檔）')) return;
      await store.runAction('deleteMemoryPhoto', { photoId: target.dataset.photoId }, '已移除照片');
      if (store.lightbox) {
        const left = (store.data.memoryPhotos || []).filter((p) => p.memoryId === store.lightbox.memoryId);
        if (left.length === 0) store.closeLightbox();
        else {
          store.lightbox.photoIndex = Math.min(store.lightbox.photoIndex, left.length - 1);
          store.notify();
        }
      }
      break;
    }

    case 'delete-memory-comment':
      await store.runAction('deleteMemoryComment', { commentId: target.dataset.commentId }, '已刪除留言');
      break;

    case 'open-lightbox':
      store.openLightbox(target.dataset.memoryId, Number(target.dataset.photoIndex) || 0);
      break;

    case 'close-lightbox':
      store.closeLightbox();
      break;

    case 'lightbox-prev':
    case 'lightbox-next': {
      if (!store.lightbox) return;
      const photos = (store.data.memoryPhotos || []).filter((p) => p.memoryId === store.lightbox.memoryId);
      if (photos.length <= 1) return;
      const delta = action === 'lightbox-next' ? 1 : -1;
      store.lightbox.photoIndex = (store.lightbox.photoIndex + delta + photos.length) % photos.length;
      store.notify();
      break;
    }

    /* ---- Settings ---- */
    case 'open-family-modal':
      store.openModal('family', { familyId: target.dataset.familyId || '' });
      break;

    case 'delete-family':
      if (!confirm('確定要刪除這個家庭嗎？')) return;
      await store.runAction('deleteFamily', { familyId: target.dataset.familyId }, '已移除家庭');
      break;

    case 'copy-gas-share-link': {
      const url = new URL(window.location.href);
      url.searchParams.set('gas', getGasUrl());
      await copyToClipboard(url.toString());
      showToast('已複製含 Google 試算表連線參數的分享連結！', 'success');
      break;
    }

    case 'reset-demo':
      if (!confirm('確定要將示範資料重設回初始範例嗎？')) return;
      resetDemoDatabase();
      await store.authenticate(store.passcode || '8888');
      showToast('已重設本機示範資料', 'success');
      break;
  }
});

/* ==================== Form Submit Delegation ==================== */

document.addEventListener('submit', async (e) => {
  const form = e.target;
  if (!(form instanceof HTMLFormElement)) return;

  // Proposal comment
  if (form.dataset.action === 'submit-proposal-comment') {
    e.preventDefault();
    const input = form.querySelector('input[name="text"]');
    const text = input?.value.trim() || '';
    if (!text) return;
    await store.runAction('addProposalComment', { proposalId: form.dataset.proposalId, text }, '留言已送出');
    return;
  }

  // Memory / Photo comment
  if (form.dataset.action === 'submit-memory-comment') {
    e.preventDefault();
    const input = form.querySelector('input[name="text"]');
    const text = input?.value.trim() || '';
    if (!text) return;
    await store.runAction(
      'addMemoryComment',
      { memoryId: form.dataset.memoryId, photoId: form.dataset.photoId || '', text },
      '留言已送出'
    );
    return;
  }

  // Proposal create / edit
  if (form.id === 'proposal-form') {
    e.preventDefault();
    const fd = new FormData(form);
    const attachEventId = form.dataset.attachEventId || '';
    const existingId = form.dataset.proposalId || '';
    const tempId = existingId || `prop_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const regionSelect = String(fd.get('regionSelect') || '').trim();
    const regionOther = String(fd.get('regionOther') || '').trim();
    const region = regionSelect === '其他' ? regionOther : regionSelect;
    const asProposal = form.dataset.asProposal === '1';
    const proposal = {
      id: tempId,
      title: fd.get('title'),
      type: fd.get('type'),
      budget: fd.get('budget'),
      region,
      mapUrl: fd.get('mapUrl'),
      tags: fd.getAll('tags'),
      note: encodeProposalNote(fd.get('whenText'), fd.get('note'), asProposal),
      imageUrl: fd.get('imageUrl'),
    };
    const msg = existingId
      ? '已更新內容'
      : (asProposal ? '已發布至「1. 提案中」！' : '已收藏進許願池！');
    await store.runAction('upsertProposal', { proposal }, msg);
    if (attachEventId) {
      await store.runAction('addCandidateToEvent', { eventId: attachEventId, proposalId: tempId }, '已同步加入此投票活動！');
    }
    store.closeModal();
    return;
  }

  // Create event
  if (form.id === 'create-event-form') {
    e.preventDefault();
    const fd = new FormData(form);
    const calendarDates = getEventCalendarOptions();
    const extraDates = String(fd.get('dateOptions') || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const dateOptions = Array.from(new Set([...calendarDates, ...extraDates]));
    const deadlineDate = String(fd.get('deadlineDate') || '').trim();
    const deadlineTime = String(fd.get('deadlineTime') || '').trim();
    const deadline = deadlineDate
      ? (deadlineTime ? `${deadlineDate} ${deadlineTime}` : deadlineDate)
      : '';
    const parentEventId = form.dataset.parentEventId || '';
    const allowedFamilyIds = String(form.dataset.allowedFamilies || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const newCandidates = getInlineCandidates();
    for (const nc of newCandidates) {
      await store.runAction('upsertProposal', { proposal: nc });
    }
    const candidateIds = Array.from(new Set([
      ...fd.getAll('candidateIds'),
      ...newCandidates.map((nc) => nc.id),
    ]));
    const voteMode = String(fd.get('voteMode') || 'checkbox');
    const event = {
      title: fd.get('title'),
      type: fd.get('type'),
      deadline,
      fixedDate: fd.get('fixedDate'),
      dateOptions,
      candidateIds,
      note: encodeEventNote(parentEventId, fd.get('note'), allowedFamilyIds, voteMode),
    };
    await store.runAction('createEvent', { event }, '新投票活動已發起！快複製通知貼到 LINE 群組吧 🎉');
    resetInlineCandidates();
    store.manualBackToList = false;
    store.eventFilter = 'discussing';
    store.closeModal();
    return;
  }

  // Settle event
  if (form.id === 'settle-event-form') {
    e.preventDefault();
    const fd = new FormData(form);
    await store.runAction(
      'settleEvent',
      {
        eventId: form.dataset.eventId,
        settledProposalId: fd.get('settledProposalId'),
        settledDate: fd.get('settledDate'),
      },
      '方案已確定！請各家確認最終參加人數吧 🏆'
    );
    store.eventFilter = 'closed';
    store.selectedEventId = form.dataset.eventId;
    store.closeModal();
    return;
  }

  // RSVP headcount
  if (form.id === 'rsvp-form') {
    e.preventDefault();
    const fd = new FormData(form);
    await store.runAction(
      'saveRsvp',
      {
        eventId: form.dataset.eventId,
        familyId: fd.get('familyId'),
        adults: Number(fd.get('adults')) || 0,
        kids: Number(fd.get('kids')) || 0,
        note: fd.get('note'),
      },
      '已更新出席人數！'
    );
    store.closeModal();
    return;
  }

  // Rate proposal
  if (form.id === 'rate-proposal-form') {
    e.preventDefault();
    const fd = new FormData(form);
    await store.runAction(
      'rateProposal',
      {
        proposalId: form.dataset.proposalId,
        eventId: form.dataset.eventId || '',
        stars: Number(fd.get('stars')) || 5,
        note: fd.get('note'),
      },
      '感謝你的再訪評分 ⭐'
    );
    store.closeModal();
    return;
  }

  // Memory create / edit
  if (form.id === 'memory-form') {
    e.preventDefault();
    const fd = new FormData(form);
    const memory = {
      id: form.dataset.memoryId || '',
      eventId: form.dataset.eventId || '',
      title: fd.get('title'),
      type: fd.get('type'),
      date: fd.get('date'),
      location: fd.get('location'),
      pcloudAlbumUrl: fd.get('pcloudAlbumUrl'),
      familyIds: fd.getAll('familyIds'),
      note: encodeMemoryNote(fd.get('pcloudUploadUrl'), fd.get('note')),
    };
    const initialPhotos = parsePhotoLines(fd.get('initialPhotos') || '');
    await store.runAction(
      'upsertMemory',
      { memory, initialPhotos },
      memory.id ? '已更新旅遊回憶' : '已建立旅遊回憶相簿 📸'
    );
    store.activeTab = 'memories';
    store.closeModal();
    return;
  }

  // Add photos to memory
  if (form.id === 'add-photos-form') {
    e.preventDefault();
    const fd = new FormData(form);
    const photos = parsePhotoLines(fd.get('photosText') || '');
    if (photos.length === 0) {
      showToast('請至少貼上 1 個有效的圖片網址', 'error');
      return;
    }
    await store.runAction(
      'addMemoryPhotos',
      { memoryId: form.dataset.memoryId, photos },
      `已新增 ${photos.length} 張照片到相簿！`
    );
    store.closeModal();
    return;
  }

  // Family save
  if (form.id === 'family-form') {
    e.preventDefault();
    const fd = new FormData(form);
    const family = {
      id: form.dataset.familyId || '',
      name: fd.get('name'),
      dadName: fd.get('dadName'),
      momName: fd.get('momName'),
      color: fd.get('color') || '#D96B43',
      dadIsAdmin: fd.get('dadIsAdmin') === 'on',
      momIsAdmin: fd.get('momIsAdmin') === 'on',
    };
    await store.runAction('saveFamily', { family }, family.id ? '已更新家庭資料' : '已新增家庭');
    store.closeModal();
    return;
  }

  // Update passcode
  if (form.id === 'update-passcode-form') {
    e.preventDefault();
    const val = document.getElementById('new-passcode-input')?.value.trim() || '';
    if (val.length < 4) {
      showToast('群組暗號請至少 4 個字元', 'error');
      return;
    }
    await store.runAction('updatePasscode', { newPasscode: val }, '群組暗號已更新！記得通知各位家人喔');
    form.reset();
    return;
  }

  // Update GAS URL
  if (form.id === 'gas-url-form') {
    e.preventDefault();
    const url = document.getElementById('settings-gas-url')?.value.trim() || '';
    setGasUrl(url);
    showToast(url ? '已儲存 Google 試算表網址，正在重新驗證連線...' : '已切換回本機示範模式', 'success');
    store.data = null;
    store.notify();
    if (store.passcode) {
      try {
        await store.authenticate(store.passcode);
      } catch (err) {
        showToast(err.message || '請重新輸入新試算表的群組暗號', 'error');
      }
    }
  }
});

/* ==================== Conditional Form Fields ==================== */

document.addEventListener('change', (e) => {
  const target = e.target;
  if (!(target instanceof HTMLSelectElement)) return;
  if (target.id === 'proposal-region-select') {
    const otherInput = document.getElementById('proposal-region-other');
    if (otherInput) {
      const show = target.value === '其他';
      otherInput.style.display = show ? '' : 'none';
      if (show) otherInput.focus();
    }
  }
  if (target.id === 'inline-cand-region-select') {
    const otherInput = document.getElementById('inline-cand-region-other');
    if (otherInput) {
      const show = target.value === '其他';
      otherInput.style.display = show ? '' : 'none';
      if (show) otherInput.focus();
    }
  }
});

/* ==================== Keyboard Shortcuts (Lightbox / Modal) ==================== */

document.addEventListener('keydown', (e) => {
  if (store.lightbox) {
    if (e.key === 'Escape') store.closeLightbox();
    else if (e.key === 'ArrowLeft') document.querySelector('[data-action="lightbox-prev"]')?.click();
    else if (e.key === 'ArrowRight') document.querySelector('[data-action="lightbox-next"]')?.click();
  } else if (store.modal && e.key === 'Escape') {
    store.closeModal();
  }
});

/* ==================== Init & PWA Service Worker ==================== */

store.subscribe(render);

async function boot() {
  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  if (store.passcode) {
    try {
      await store.authenticate(store.passcode);
    } catch (_) {
      store.passcode = '';
      store.notify();
    }
  } else {
    render();
  }
}

boot();
