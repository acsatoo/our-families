import { store } from '../state.js';
import { ICONS } from '../icons.js';
import { renderProposalCard } from './proposalsTab.js';
import {
  DECLINE_MARKER,
  RANK_MEDALS,
  RANK_POINTS,
  averageRating,
  buildGoogleCalendarUrl,
  computeDateScores,
  computeEventScores,
  escapeHtml,
  getEventParticipationCounts,
  getMemberVoteStatus,
  getProposalMemberInterest,
  getProposalStatus,
  memberDisplayName,
  parseEventNote,
  parseProposalNote,
  safeUrl,
  typeEmoji,
  typeLabel,
} from '../utils.js';

export function getVoteDraft(eventId) {
  if (!store.voteDrafts[eventId]) {
    const myVote = (store.data?.votes || []).find(
      (v) => v.eventId === eventId && v.memberId === store.memberId
    );
    const status = getMemberVoteStatus(eventId, store.data?.votes, store.memberId);
    const cleanRanked = myVote
      ? (myVote.rankedIds || []).filter((id) => id !== DECLINE_MARKER)
      : [];
    store.voteDrafts[eventId] = {
      rsvpChoice: status === 'joined' ? 'join' : (status === 'declined' ? 'decline' : ''),
      rankedIds: cleanRanked,
      availableDates: myVote ? [...(myVote.availableDates || [])] : [],
      editing: status === 'pending',
    };
  }
  return store.voteDrafts[eventId];
}

export function renderEventsTab() {
  const { events = [], proposals = [], proposalComments = [], families = [], votes = [], rsvps = [], memories = [] } = store.data;

  // 若已點選單一活動，顯示完整細節頁（附返回列表按鈕）
  if (store.selectedEventId) {
    const selectedEvent = events.find((e) => e.id === store.selectedEventId);
    if (selectedEvent) {
      return `
        <div class="detail-topbar">
          <button type="button" class="btn btn-soft btn-sm" data-action="close-event-detail">
            ← 返回活動提案
          </button>
          <span class="badge ${selectedEvent.status === 'open' ? 'badge-visited' : 'badge-open'}">
            ${selectedEvent.status === 'open' ? '2. 討論時間與地點' : '3. 出團'}
          </span>
        </div>
        ${selectedEvent.status === 'open'
          ? renderOpenEventCard(selectedEvent, events, proposals, families, votes)
          : renderClosedEventCard(selectedEvent, events, proposals, families, votes, rsvps, memories)
        }
      `;
    }
    store.selectedEventId = '';
  }

  // 相容舊 filter 名稱
  const activeStage = store.eventFilter === 'open'
    ? 'discussing'
    : (store.eventFilter === 'closed' ? 'confirmed' : (store.eventFilter || 'discussing'));

  const proposingList = proposals.filter((p) => {
    const { isActiveProposal } = parseProposalNote(p.note);
    return isActiveProposal && getProposalStatus(p, events).key === 'proposing';
  });
  const openEvents = events.filter((e) => e.status === 'open');
  const closedEvents = events.filter((e) => e.status === 'closed');

  // 「⚡ 待你回覆」快捷區塊：直接列出所有尚未處理的提案與投票，原地一鍵完成
  const myFamilyId = store.getCurrentMember()?.familyId;
  const pendingProposals = proposingList.filter((p) => !getProposalMemberInterest(p, store.memberId));
  const pendingEvents = openEvents.filter((ev) => {
    const { allowedFamilyIds } = parseEventNote(ev.note);
    const eligible = allowedFamilyIds.length === 0 || allowedFamilyIds.includes(myFamilyId);
    return eligible && getMemberVoteStatus(ev.id, votes, store.memberId) === 'pending';
  });
  const totalPending = pendingProposals.length + pendingEvents.length;

  const todoHtml = totalPending > 0 ? `
    <div class="todo-banner">
      <div class="todo-head">
        <span>⚡ 待你回覆（${totalPending} 件）</span>
        <span class="text-muted" style="font-size:0.78rem;">直接在這裡一鍵完成</span>
      </div>
      <div class="todo-list">
        ${pendingProposals.map((p) => `
          <div class="todo-row">
            <div style="min-width:0;flex:1;">
              <div class="fw-bold text-sm">💡 ${escapeHtml(p.title)}</div>
              <div class="text-muted" style="font-size:0.75rem;">1. 提案中・還沒表達興趣</div>
            </div>
            <div class="btn-row" style="flex-shrink:0;">
              <button type="button" class="btn btn-forest btn-xs" data-action="set-proposal-interest" data-proposal-id="${escapeHtml(p.id)}" data-interest="interested">有興趣</button>
              <button type="button" class="btn btn-soft btn-xs" data-action="set-proposal-interest" data-proposal-id="${escapeHtml(p.id)}" data-interest="not_interested">沒興趣</button>
            </div>
          </div>
        `).join('')}
        ${pendingEvents.map((ev) => `
          <div class="todo-row">
            <div style="min-width:0;flex:1;">
              <div class="fw-bold text-sm">🗳️ ${escapeHtml(ev.title)}</div>
              <div class="text-muted" style="font-size:0.75rem;">2. 討論時間與地點${ev.deadline ? `・截止 ${escapeHtml(ev.deadline)}` : ''}</div>
            </div>
            <div class="btn-row" style="flex-shrink:0;">
              <button type="button" class="btn btn-primary btn-xs" data-action="open-event-detail" data-event-id="${escapeHtml(ev.id)}">去投票</button>
              <button type="button" class="btn btn-soft btn-xs" data-action="submit-decline" data-event-id="${escapeHtml(ev.id)}">不參加</button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';

  let contentHtml = '';
  if (activeStage === 'proposing') {
    contentHtml = proposingList.length === 0
      ? `
        <div class="empty-state">
          <div class="empty-state-icon">💡</div>
          <h3>目前沒有「提案中」的點子</h3>
          <p>可以直接新增提案，或到「許願池」挑一個口袋名單按「提出來揪團」放進這裡！</p>
          <button type="button" class="btn btn-primary btn-sm" data-action="open-proposal-modal" data-as-proposal="1">${ICONS.plus} 新增提案</button>
        </div>
      `
      : proposingList.map((p) => renderProposalCard(p, proposalComments, families, events, 'proposal')).join('');
  } else if (activeStage === 'discussing' && openEvents.length === 1 && !store.manualBackToList) {
    // 只有 1 場進行中投票時直接展開，省去多點一次卡片
    contentHtml = renderOpenEventCard(openEvents[0], events, proposals, families, votes);
  } else {
    const shown = activeStage === 'confirmed' ? closedEvents : openEvents;
    contentHtml = shown.length === 0
      ? `
        <div class="empty-state">
          <div class="empty-state-icon">${activeStage === 'discussing' ? '🗓️' : '🏆'}</div>
          <h3>${activeStage === 'discussing' ? '目前沒有「討論時間與地點」的活動' : '還沒有已出團的紀錄'}</h3>
          <p>${activeStage === 'discussing' ? '可以先從「1. 提案中」推入投票，或直接發起一場新的投票！' : '完成投票並確定方案後，會自動出現在「3. 出團」並開放確認參加人數。'}</p>
          ${activeStage === 'discussing' ? `<button type="button" class="btn btn-primary btn-sm" data-action="open-create-event">${ICONS.plus} 發起新投票</button>` : ''}
        </div>
      `
      : `
        <div class="event-compact-list">
          ${shown.map((ev) => renderCompactEventCard(ev, events, proposals, families, votes, rsvps)).join('')}
        </div>
      `;
  }

  return `
    <div class="section-head">
      <div>
        <h2 class="section-title">🗳️ 活動提案</h2>
        <p class="section-sub">1. 提案中 → 2. 討論時間與地點 → 3. 出團</p>
      </div>
      ${activeStage === 'proposing'
        ? `<button type="button" class="btn btn-primary btn-sm" data-action="open-proposal-modal" data-as-proposal="1">${ICONS.plus} 新增提案</button>`
        : `<button type="button" class="btn btn-primary btn-sm" data-action="open-create-event">${ICONS.plus} 發起投票</button>`
      }
    </div>

    ${todoHtml}

    <div class="pill-bar">
      <button type="button" class="pill ${activeStage === 'proposing' ? 'active' : ''}" data-action="filter-events" data-filter="proposing">
        1. 提案中 (${proposingList.length})
      </button>
      <button type="button" class="pill ${activeStage === 'discussing' ? 'active' : ''}" data-action="filter-events" data-filter="discussing">
        2. 討論時間與地點 (${openEvents.length})
      </button>
      <button type="button" class="pill ${activeStage === 'confirmed' ? 'active' : ''}" data-action="filter-events" data-filter="confirmed">
        3. 出團 (${closedEvents.length})
      </button>
    </div>

    ${contentHtml}
  `;
}

function renderCompactEventCard(event, allEvents, proposals, families, votes, rsvps) {
  const { parentEventId } = parseEventNote(event.note);
  const parentEvent = parentEventId ? allEvents.find((e) => e.id === parentEventId) : null;

  if (event.status === 'open') {
    const { allowedFamilyIds } = parseEventNote(event.note);
    const counts = getEventParticipationCounts(event.id, families, votes, allowedFamilyIds);
    const myStatus = getMemberVoteStatus(event.id, votes, store.memberId);
    const pct = counts.total ? Math.round((counts.responded / counts.total) * 100) : 0;
    const isRestricted = allowedFamilyIds.length > 0;
    const myFamilyId = store.getCurrentMember()?.familyId;
    const isEligible = !isRestricted || allowedFamilyIds.includes(myFamilyId);
    const statusPill = !isEligible
      ? `<span class="voter-pill declined">🔒 僅限有興趣家庭</span>`
      : myStatus === 'joined'
        ? `<span class="voter-pill done">✓ 已參加並投票</span>`
        : myStatus === 'declined'
          ? `<span class="voter-pill declined">本次不參加</span>`
          : `<span class="voter-pill pending">尚未回覆</span>`;

    return `
      <button
        type="button"
        class="event-compact-card"
        data-action="open-event-detail"
        data-event-id="${escapeHtml(event.id)}"
      >
        <div class="event-compact-top">
          <div style="min-width:0;text-align:left;">
            <div class="tag-row mb-8">
              <span class="badge ${event.type === 'outing' ? 'badge-outing' : 'badge-dining'}">${typeEmoji(event.type)} ${typeLabel(event.type)}</span>
              ${isRestricted ? `<span class="badge badge-visited">🔒 ${allowedFamilyIds.length} 家限定</span>` : ''}
              ${parentEvent ? `<span class="badge badge-visited">↳ ${escapeHtml(parentEvent.title)}</span>` : ''}
            </div>
            <div class="event-compact-title">${escapeHtml(event.title)}</div>
            <div class="event-compact-meta">
              ${event.deadline ? `<span>⏰ 截止 ${escapeHtml(event.deadline)}</span>` : ''}
              <span>已回覆 <strong>${counts.responded} / ${counts.total}</strong> 人（參加 ${counts.joined}）</span>
            </div>
          </div>
          <span class="event-compact-arrow" aria-hidden="true">${ICONS.chevRight}</span>
        </div>
        <div class="progress-bar-track" style="margin:8px 0 6px;">
          <div class="progress-bar-fill" style="width:${pct}%;"></div>
        </div>
        <div class="event-compact-bottom">
          ${statusPill}
          <span class="text-muted" style="font-size:0.78rem;">點擊進入查看＆投票 ›</span>
        </div>
      </button>
    `;
  }

  // 已定案活動精簡卡
  const winner = proposals.find((p) => p.id === event.settledProposalId);
  const eventRsvps = rsvps.filter((r) => r.eventId === event.id);
  const totalAdults = eventRsvps.reduce((s, r) => s + (r.adults || 0), 0);
  const totalKids = eventRsvps.reduce((s, r) => s + (r.kids || 0), 0);
  const childCount = allEvents.filter((e) => parseEventNote(e.note).parentEventId === event.id).length;

  return `
    <button
      type="button"
      class="event-compact-card closed"
      data-action="open-event-detail"
      data-event-id="${escapeHtml(event.id)}"
    >
      <div class="event-compact-top">
        <div style="min-width:0;text-align:left;">
          <div class="tag-row mb-8">
            <span class="badge ${event.type === 'outing' ? 'badge-outing' : 'badge-dining'}">${typeEmoji(event.type)} ${typeLabel(event.type)}</span>
            <span class="badge badge-closed">已定案</span>
            ${childCount > 0 ? `<span class="badge badge-visited">🧩 ${childCount} 個延伸投票</span>` : ''}
          </div>
          <div class="event-compact-title">${escapeHtml(event.title)}</div>
          <div class="event-compact-meta">
            <span>🏆 ${winner ? escapeHtml(winner.title) : '已結算'}</span>
            <span>📅 ${escapeHtml(event.settledDate || event.fixedDate || '日期待定')}</span>
          </div>
        </div>
        <span class="event-compact-arrow" aria-hidden="true">${ICONS.chevRight}</span>
      </div>
      <div class="event-compact-bottom" style="margin-top:8px;">
        <span class="voter-pill done">出席 ${totalAdults} 大 ${totalKids} 小</span>
        <span class="text-muted" style="font-size:0.78rem;">點擊看詳情／日曆／子投票 ›</span>
      </div>
    </button>
  `;
}

function renderParticipationTracker(event, families, votes, allowedFamilyIds = []) {
  const counts = getEventParticipationCounts(event.id, families, votes, allowedFamilyIds);
  const pct = counts.total ? Math.round((counts.responded / counts.total) * 100) : 0;
  const shownFamilies = counts.eligibleFamilies;

  return `
    <div class="participation-box">
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.86rem;">
        <span class="fw-bold">回覆進度（參加 ${counts.joined}・不參加 ${counts.declined}）</span>
        <span class="fw-bold" style="color:var(--forest-dark);">${counts.responded} / ${counts.total} 位大人</span>
      </div>
      <div class="progress-bar-track">
        <div class="progress-bar-fill" style="width:${pct}%;"></div>
      </div>
      <div class="family-voter-rows">
        ${shownFamilies.map((f) => {
          const dadStatus = getMemberVoteStatus(event.id, votes, `${f.id}_dad`);
          const momStatus = getMemberVoteStatus(event.id, votes, `${f.id}_mom`);
          const badgeFor = (name, roleIcon, status) => {
            const label = name === '待定' ? `${roleIcon} 待定` : escapeHtml(name);
            if (status === 'joined') return `<span class="voter-pill done">${label} 參加✓</span>`;
            if (status === 'declined') return `<span class="voter-pill declined">${label} 不參加</span>`;
            return `<span class="voter-pill pending">${label} 待回覆</span>`;
          };
          return `
            <div class="family-voter-row">
              <span style="display:flex;align-items:center;gap:6px;font-weight:600;">
                <span class="dot" style="background:${escapeHtml(f.color)};"></span>
                ${escapeHtml(f.name)}
              </span>
              <span style="display:flex;gap:6px;">
                ${badgeFor(f.dadName, '👨', dadStatus)}
                ${badgeFor(f.momName, '👩', momStatus)}
              </span>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderOpenEventCard(event, allEvents, proposals, families, votes) {
  const myVote = votes.find((v) => v.eventId === event.id && v.memberId === store.memberId);
  const myStatus = getMemberVoteStatus(event.id, votes, store.memberId);
  const hasJoined = myStatus === 'joined';
  const hasDeclined = myStatus === 'declined';
  const draft = getVoteDraft(event.id);
  const isEditing = myStatus === 'pending' || draft.editing;
  const canManage = event.createdBy === store.memberId || store.isAdmin();
  const { parentEventId, allowedFamilyIds, note: displayNote } = parseEventNote(event.note);
  const parentEvent = parentEventId ? allEvents.find((e) => e.id === parentEventId) : null;
  const isRestricted = allowedFamilyIds.length > 0;
  const myFamilyId = store.getCurrentMember()?.familyId;
  const isEligible = !isRestricted || allowedFamilyIds.includes(myFamilyId);

  const candidates = (event.candidateIds || [])
    .map((id) => proposals.find((p) => p.id === id))
    .filter(Boolean);

  let bodySection = '';
  if (!isEligible) {
    const eligibleNames = families
      .filter((f) => allowedFamilyIds.includes(f.id))
      .map((f) => f.name)
      .join('、');
    bodySection = `
      <div class="blind-banner" style="background:var(--bg-soft);border-color:var(--border-strong);color:var(--ink-secondary);">
        <span>${ICONS.lock}</span>
        <div>
          <strong>本場投票僅開放給先前對提案表達「有興趣」的家庭參與</strong>
          <div class="text-muted mt-8" style="font-size:0.82rem;">開放投票家庭：${escapeHtml(eligibleNames || '無')}</div>
        </div>
      </div>
    `;
  } else if (hasDeclined && !draft.editing) {
    bodySection = `
      <div class="blind-banner" style="background:var(--bg-soft);border-color:var(--border-strong);color:var(--ink-secondary);">
        <span>🙏</span>
        <div style="flex:1;">
          <strong>你已回覆這次不參加</strong>（不會出現在催票名單中）。
          <div class="mt-8">
            <button type="button" class="btn btn-forest btn-xs" data-action="choose-attend-join" data-event-id="${escapeHtml(event.id)}">
              改為參加並投票
            </button>
          </div>
        </div>
      </div>
    `;
  } else if (isEditing) {
    bodySection = renderVotingForm(event, candidates, draft, hasJoined);
  } else {
    bodySection = renderLiveResults(event, proposals, families, votes, myVote);
  }

  return `
    <article class="card card-accent-orange" data-event-id="${escapeHtml(event.id)}">
      <div class="card-header">
        <div>
          <div class="tag-row mb-8">
            <span class="badge ${event.type === 'outing' ? 'badge-outing' : 'badge-dining'}">${typeEmoji(event.type)} ${typeLabel(event.type)}</span>
            <span class="badge badge-open">投票進行中</span>
            ${parentEvent ? `<span class="badge badge-visited">↳ 附屬於：${escapeHtml(parentEvent.title)}</span>` : ''}
          </div>
          <h3 class="card-title">${escapeHtml(event.title)}</h3>
          <div class="card-meta">
            <span>發起人：${escapeHtml(memberDisplayName(families, event.createdBy))}</span>
            ${event.fixedDate ? `<span>📅 ${escapeHtml(event.fixedDate)}</span>` : ''}
            ${event.deadline ? `<span>⏰ 截止 ${escapeHtml(event.deadline)}</span>` : ''}
          </div>
        </div>
      </div>

      ${displayNote ? `<p class="text-sm" style="margin:6px 0 10px;color:var(--ink-secondary);">${escapeHtml(displayNote)}</p>` : ''}

      <div class="btn-row">
        <button type="button" class="btn btn-line btn-xs" data-action="copy-line-invite" data-event-id="${escapeHtml(event.id)}">
          ${ICONS.share} 複製投票通知給 LINE
        </button>
        <button type="button" class="btn btn-soft btn-xs" data-action="copy-line-nudge" data-event-id="${escapeHtml(event.id)}">
          ⏰ 一鍵催票
        </button>
      </div>

      ${renderParticipationTracker(event, families, votes, allowedFamilyIds)}

      ${bodySection}

      <div class="divider"></div>
      <div class="btn-row" style="justify-content:space-between;align-items:center;">
        <button type="button" class="btn btn-outline btn-xs" data-action="open-add-candidate" data-event-id="${escapeHtml(event.id)}">
          ${ICONS.plus} 補充候選地點
        </button>
        ${canManage ? `
          <button type="button" class="btn btn-danger btn-xs" data-action="delete-event" data-event-id="${escapeHtml(event.id)}">
            刪除活動
          </button>
        ` : ''}
      </div>

      ${canManage ? `
        <div class="creator-decision-box">
          <div class="fw-bold text-sm" style="margin-bottom:4px;">👑 發起者決策區（投票結果出來後可選擇）</div>
          <div class="text-muted" style="font-size:0.78rem;margin-bottom:8px;">你可以直接呈現最終投票結果拍板地點與日期、調整內容重開新一輪投票，或確定方案後確認各家參加人數。</div>
          <div class="btn-row">
            <button type="button" class="btn btn-forest btn-xs" style="flex:1;" data-action="open-settle-event" data-event-id="${escapeHtml(event.id)}">
              📊 呈現結果並確定方案
            </button>
            <button type="button" class="btn btn-outline btn-xs" style="flex:1;" data-action="open-rerun-event" data-event-id="${escapeHtml(event.id)}">
              🔄 調整內容再次投票
            </button>
          </div>
        </div>
      ` : ''}
    </article>
  `;
}

function renderVotingForm(event, candidates, draft, hasVoted) {
  const hasDateOptions = Array.isArray(event.dateOptions) && event.dateOptions.length > 0;
  const { voteMode } = parseEventNote(event.note);
  const isRank = voteMode === 'rank';

  return `
    ${!hasVoted ? `
      <div class="attend-selected-bar">
        <span class="fw-bold text-sm" style="color:var(--forest-dark);">直接勾選即可投票</span>
        <button type="button" class="btn btn-soft btn-xs" data-action="submit-decline" data-event-id="${escapeHtml(event.id)}" ${store.syncing ? 'disabled' : ''}>🙏 這次不參加</button>
      </div>
      <div class="blind-banner">
        <span>${ICONS.lock}</span>
        <span><strong>防跟風機制：</strong>送出後即可查看目前戰況與各家回覆！</span>
      </div>
    ` : ''}

    ${hasDateOptions ? `
      <div class="mt-12">
        <div class="form-label">1. 你有空的日期／時段（可複選）</div>
        <div class="date-grid">
          ${event.dateOptions.map((opt) => {
            const selected = draft.availableDates.includes(opt);
            return `
              <button
                type="button"
                class="date-option-btn ${selected ? 'selected' : ''}"
                data-action="toggle-draft-date"
                data-event-id="${escapeHtml(event.id)}"
                data-date-opt="${escapeHtml(opt)}"
              >
                <span>📅 ${escapeHtml(opt)}</span>
                <span>${selected ? '✓ 我可以' : '點此勾選'}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    ` : ''}

    <div class="mt-12">
      <div class="form-label">${hasDateOptions ? '2. ' : ''}${isRank ? '依序點選你最想去的「前 3 志願」（第 1 名 3 分・第 2 名 2 分・第 3 名 1 分）' : '勾選你想去的地點／餐廳（可複選，每項 1 票）'}</div>
      <div class="form-hint">${isRank ? '點一下卡片設為志願，再點一次可取消；只選 1～2 個也能送出。' : '覺得不錯的都可以勾，點一下選取、再點一次取消。'}</div>

      ${candidates.length === 0
        ? `<div class="text-muted mt-8">尚未加入候選地點，請點下方「補充候選地點」。</div>`
        : `
          <div class="rank-list">
            ${candidates.map((p) => {
              const rankIdx = draft.rankedIds.indexOf(p.id);
              const isPicked = rankIdx >= 0;
              const rankClass = isPicked ? (isRank ? `rank-${rankIdx + 1}` : 'rank-1') : '';
              return `
                <button
                  type="button"
                  class="rank-card ${rankClass}"
                  data-action="toggle-draft-rank"
                  data-event-id="${escapeHtml(event.id)}"
                  data-proposal-id="${escapeHtml(p.id)}"
                  data-vote-mode="${voteMode}"
                >
                  <div class="rank-medal">
                    ${isRank
                      ? (isPicked ? `<span style="font-size:1.1rem;">${RANK_MEDALS[rankIdx]}</span><span>${RANK_POINTS[rankIdx]}分</span>` : `<span>點選</span><span>排序</span>`)
                      : (isPicked ? `<span style="font-size:1.25rem;">✓</span><span>已選</span>` : `<span>點此</span><span>勾選</span>`)
                    }
                  </div>
                  <div class="rank-card-body">
                    <div class="rank-card-title">
                      <span>${escapeHtml(p.title)}</span>
                      ${p.budget ? `<span class="tag">${escapeHtml(p.budget)}</span>` : ''}
                    </div>
                    <div class="rank-card-sub">
                      ${p.region ? `📍 ${escapeHtml(p.region)} ` : ''}
                      ${p.lastVisitedDate ? `<span class="badge badge-visited">上次去過 ${escapeHtml(p.lastVisitedDate)}</span>` : ''}
                    </div>
                    ${p.note ? `<div class="rank-card-sub">${escapeHtml(p.note)}</div>` : ''}
                    ${p.tags?.length ? `<div class="tag-row mt-8">${p.tags.slice(0, 4).map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}</div>` : ''}
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        `
      }
    </div>

    <div class="btn-row mt-12">
      <button
        type="button"
        class="btn btn-primary"
        style="flex:1;"
        data-action="submit-vote"
        data-event-id="${escapeHtml(event.id)}"
        ${store.syncing ? 'disabled' : ''}
      >
        ${hasVoted ? '更新我的投票' : '送出我的投票並看戰況'}
      </button>
      ${hasVoted ? `
        <button type="button" class="btn btn-soft" data-action="submit-decline" data-event-id="${escapeHtml(event.id)}">
          改為不參加
        </button>
        <button type="button" class="btn btn-soft" data-action="cancel-edit-vote" data-event-id="${escapeHtml(event.id)}">
          取消
        </button>
      ` : ''}
    </div>
  `;
}

function renderLiveResults(event, proposals, families, votes, myVote) {
  const scores = computeEventScores(event, votes, proposals);
  const maxPoints = Math.max(1, scores[0]?.points || 1);
  const dateScores = computeDateScores(event, votes);
  const { voteMode } = parseEventNote(event.note);
  const isRank = voteMode === 'rank';
  const unit = isRank ? '分' : '票';

  return `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
      <span class="badge badge-open">✓ 你已完成投票・目前即時戰況</span>
      <button type="button" class="btn btn-outline btn-xs" data-action="start-edit-vote" data-event-id="${escapeHtml(event.id)}">
        修改我的投票
      </button>
    </div>

    ${dateScores.length > 0 ? `
      <div class="mb-8">
        <div class="form-label mb-8">📅 日期人氣統計</div>
        ${dateScores.map((ds, i) => `
          <div class="score-row ${i === 0 && ds.count > 0 ? 'winner' : ''}">
            <div class="score-top">
              <span class="fw-bold">${escapeHtml(ds.option)}</span>
              <span class="score-points">${ds.count} 人可</span>
            </div>
            <div class="score-voters">
              ${ds.voters.length
                ? ds.voters.map((mid) => `<span class="mini-vote-chip">${escapeHtml(memberDisplayName(families, mid))}</span>`).join('')
                : `<span class="text-muted">尚無人勾選</span>`
              }
            </div>
          </div>
        `).join('')}
      </div>
    ` : ''}

    <div>
      <div class="form-label mb-8">🏆 地點${isRank ? '志願總分' : '得票'}排行</div>
      ${scores.map((item, idx) => {
        const pct = Math.round((item.points / maxPoints) * 100);
        const myRankIdx = (myVote?.rankedIds || []).indexOf(item.proposal.id);
        return `
          <div class="score-row ${idx === 0 && item.points > 0 ? 'winner' : ''}">
            <div class="score-top">
              <div>
                <span class="fw-bold">${idx < 3 && item.points > 0 ? RANK_MEDALS[idx] + ' ' : ''}${escapeHtml(item.proposal.title)}</span>
                ${myRankIdx >= 0 ? `<span class="badge badge-dining" style="margin-left:4px;">${isRank ? `你的第 ${myRankIdx + 1} 志願` : '✓ 你有投'}</span>` : ''}
              </div>
              <span class="score-points">${item.points} ${unit}</span>
            </div>
            <div class="score-bar-track">
              <div class="score-bar-fill" style="width:${pct}%;"></div>
            </div>
            <div class="text-muted" style="font-size:0.78rem;">
              ${isRank
                ? `🥇 第1志願 ${item.firstCount} 票・🥈 第2志願 ${item.secondCount} 票・🥉 第3志願 ${item.thirdCount} 票`
                : `共 ${item.voters.length} 位大人支持`
              }
              ${item.proposal.mapUrl ? ` · <a href="${escapeHtml(safeUrl(item.proposal.mapUrl))}" target="_blank" rel="noopener">地圖 ↗</a>` : ''}
            </div>
            ${item.voters.length ? `
              <div class="score-voters">
                ${item.voters.map((v) => `<span class="mini-vote-chip">${isRank ? `${RANK_MEDALS[v.rank - 1]} ` : ''}${escapeHtml(memberDisplayName(families, v.memberId))}</span>`).join('')}
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderClosedEventCard(event, allEvents, proposals, families, votes, rsvps, memories) {
  const winner = proposals.find((p) => p.id === event.settledProposalId);
  const scores = computeEventScores(event, votes, proposals);
  const eventRsvps = rsvps.filter((r) => r.eventId === event.id);
  const totalAdults = eventRsvps.reduce((s, r) => s + (r.adults || 0), 0);
  const totalKids = eventRsvps.reduce((s, r) => s + (r.kids || 0), 0);
  const myFamilyId = store.getCurrentMember()?.familyId;
  const linkedMemory = memories.find((m) => m.eventId === event.id);
  const canManage = event.createdBy === store.memberId || store.isAdmin();
  const avg = winner ? averageRating(winner.ratings) : null;
  const gcalUrl = buildGoogleCalendarUrl(event, proposals, families, rsvps);
  const { parentEventId } = parseEventNote(event.note);
  const parentEvent = parentEventId ? allEvents.find((e) => e.id === parentEventId) : null;
  const childEvents = allEvents.filter((e) => parseEventNote(e.note).parentEventId === event.id);

  return `
    <article class="card card-accent-forest">
      <div class="card-header">
        <div>
          <div class="tag-row mb-8">
            <span class="badge ${event.type === 'outing' ? 'badge-outing' : 'badge-dining'}">${typeEmoji(event.type)} ${typeLabel(event.type)}</span>
            <span class="badge badge-closed">已定案</span>
            ${parentEvent ? `<span class="badge badge-visited">↳ 附屬於：${escapeHtml(parentEvent.title)}</span>` : ''}
            ${avg ? `<span class="badge badge-visited">★ ${avg}</span>` : ''}
          </div>
          <h3 class="card-title">${escapeHtml(event.title)}</h3>
          <div class="card-meta">
            <span>📅 ${escapeHtml(event.settledDate || event.fixedDate || '日期待定')}</span>
          </div>
        </div>
      </div>

      <div class="score-row winner">
        <div class="text-muted" style="font-size:0.78rem;">🏆 最終定案地點</div>
        <div class="fw-bold" style="font-size:1.08rem;margin-top:2px;">
          ${winner ? escapeHtml(winner.title) : '未指定地點'}
        </div>
        ${winner?.region || winner?.mapUrl ? `
          <div class="card-meta">
            ${winner.region ? `<span>📍 ${escapeHtml(winner.region)}</span>` : ''}
            ${winner.mapUrl ? `<a href="${escapeHtml(safeUrl(winner.mapUrl))}" target="_blank" rel="noopener">開啟 Google 地圖 ↗</a>` : ''}
          </div>
        ` : ''}
      </div>

      <div class="rsvp-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="fw-bold text-sm">👨‍👩‍👧‍👦 出席人數登記（方便訂位）</span>
          <button
            type="button"
            class="btn btn-forest btn-xs"
            data-action="open-rsvp-modal"
            data-event-id="${escapeHtml(event.id)}"
            data-family-id="${escapeHtml(myFamilyId || '')}"
          >
            登記我家人數
          </button>
        </div>
        <div class="rsvp-summary-big">
          共 ${totalAdults} 大 ${totalKids} 小（合計 ${totalAdults + totalKids} 人）
        </div>
        <div class="rsvp-list">
          ${families.map((f) => {
            const r = eventRsvps.find((x) => x.familyId === f.id);
            return `
              <div class="rsvp-row">
                <span style="display:flex;align-items:center;gap:6px;font-weight:600;">
                  <span class="dot" style="background:${escapeHtml(f.color)};"></span>
                  ${escapeHtml(f.name)}
                </span>
                <span>
                  ${r
                    ? `<strong>${r.adults} 大 ${r.kids} 小</strong>${r.note ? ` <span class="text-muted">(${escapeHtml(r.note)})</span>` : ''}`
                    : `<span class="text-muted">尚未登記</span>`
                  }
                </span>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="sub-events-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="fw-bold text-sm">🧩 延伸投票（飯店／餐廳／行程）</span>
          <div class="btn-row">
            <button
              type="button"
              class="btn btn-outline btn-xs"
              data-action="open-create-sub-event"
              data-parent-id="${escapeHtml(event.id)}"
              data-kind="hotel"
            >🏨 選飯店</button>
            <button
              type="button"
              class="btn btn-outline btn-xs"
              data-action="open-create-sub-event"
              data-parent-id="${escapeHtml(event.id)}"
              data-kind="dining"
            >🍽️ 選餐廳</button>
          </div>
        </div>
        ${childEvents.length === 0
          ? `<div class="text-muted mt-8" style="font-size:0.8rem;">地點確定後，可以直接在這裡發起「選飯店」或「選餐廳」等附屬投票！</div>`
          : `
            <div class="sub-event-list">
              ${childEvents.map((ce) => {
                const ceWinner = ce.settledProposalId ? proposals.find((p) => p.id === ce.settledProposalId) : null;
                return `
                  <div class="sub-event-row">
                    <div style="min-width:0;">
                      <div class="fw-bold text-sm">${escapeHtml(ce.title)}</div>
                      <div class="text-muted" style="font-size:0.78rem;">
                        ${ce.status === 'open'
                          ? '🗳️ 進行中（切換至上方「進行中」即可投票）'
                          : `🏆 已定案：${ceWinner ? escapeHtml(ceWinner.title) : '已結算'}`
                        }
                      </div>
                    </div>
                    <button
                      type="button"
                      class="btn btn-soft btn-xs"
                      data-action="open-event-detail"
                      data-event-id="${escapeHtml(ce.id)}"
                    >查看</button>
                  </div>
                `;
              }).join('')}
            </div>
          `
        }
      </div>

      <details class="mt-12">
        <summary class="text-sm fw-bold" style="cursor:pointer;color:var(--ink-secondary);">📊 查看完整開票分數明細</summary>
        <div class="mt-8">
          ${scores.map((item, idx) => `
            <div class="score-row">
              <div class="score-top">
                <span>${idx + 1}. ${escapeHtml(item.proposal.title)}</span>
                <strong>${item.points} 分</strong>
              </div>
              <div class="score-voters">
                ${item.voters.map((v) => `<span class="mini-vote-chip">${RANK_MEDALS[v.rank - 1]} ${escapeHtml(memberDisplayName(families, v.memberId))}</span>`).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </details>

      <div class="divider"></div>
      <div class="btn-row">
        <a
          href="${escapeHtml(gcalUrl)}"
          target="_blank"
          rel="noopener"
          class="btn btn-primary btn-xs"
        >
          📅 加入 Google 日曆 ${ICONS.external}
        </a>
        <button type="button" class="btn btn-line btn-xs" data-action="copy-line-settled" data-event-id="${escapeHtml(event.id)}">
          ${ICONS.share} 複製定案＆人數給 LINE
        </button>
        ${winner ? `
          <button type="button" class="btn btn-soft btn-xs" data-action="open-rate-proposal" data-proposal-id="${escapeHtml(winner.id)}" data-event-id="${escapeHtml(event.id)}">
            ⭐ 再訪評分
          </button>
        ` : ''}
        ${linkedMemory
          ? `<button type="button" class="btn btn-outline btn-xs" data-action="go-memories">📸 查看旅遊相簿</button>`
          : `<button type="button" class="btn btn-outline btn-xs" data-action="open-create-memory-from-event" data-event-id="${escapeHtml(event.id)}">📸 建立旅遊照片紀錄</button>`
        }
        ${canManage ? `
          <button type="button" class="btn btn-soft btn-xs" data-action="reopen-event" data-event-id="${escapeHtml(event.id)}">
            重開投票
          </button>
        ` : ''}
      </div>
    </article>
  `;
}
