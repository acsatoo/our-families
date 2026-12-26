import { createInitialDemoState } from './demoData.js';

const DEMO_DB_KEY = 'our_families_demo_db_v2';
const GAS_URL_KEY = 'our_families_gas_url_v1';

export function getGasUrl() {
  const fromQuery = new URLSearchParams(window.location.search).get('gas');
  if (fromQuery && /^https:\/\/script\.google\.com\//i.test(fromQuery)) {
    localStorage.setItem(GAS_URL_KEY, fromQuery.trim());
    return fromQuery.trim();
  }
  const saved = localStorage.getItem(GAS_URL_KEY);
  if (saved !== null) return saved.trim();
  return String(window.APP_CONFIG?.GAS_WEB_APP_URL || '').trim();
}

export function setGasUrl(url) {
  const clean = String(url || '').trim();
  localStorage.setItem(GAS_URL_KEY, clean);
}

export function isDemoMode() {
  return !getGasUrl();
}

export function resetDemoDatabase() {
  const fresh = createInitialDemoState();
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify(fresh));
  return fresh;
}

function loadDemoDb() {
  try {
    const raw = localStorage.getItem(DEMO_DB_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  const fresh = createInitialDemoState();
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify(fresh));
  return fresh;
}

function saveDemoDb(db) {
  db.syncedAt = new Date().toISOString();
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
  return db;
}

function newId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function isDemoAdmin(db, memberId) {
  for (const f of db.families) {
    if (memberId === `${f.id}_dad`) return Boolean(f.dadIsAdmin);
    if (memberId === `${f.id}_mom`) return Boolean(f.momIsAdmin);
  }
  return false;
}

/**
 * 統一 API 呼叫層：
 * - 若有設定 GAS_WEB_APP_URL，直接呼叫 Google Apps Script 讀寫 Google Sheet
 * - 若未設定，則在本機 LocalStorage 示範資料庫執行完全相同的邏輯
 */
export async function callApi(action, payload = {}) {
  const gasUrl = getGasUrl();
  if (gasUrl) {
    const res = await fetch(gasUrl, {
      method: 'POST',
      // 使用 text/plain 避免 Google Apps Script CORS preflight 阻擋
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...payload }),
    });
    if (!res.ok) {
      throw new Error(`無法連線到 Google 試算表後端（HTTP ${res.status}）`);
    }
    const json = await res.json();
    if (!json.ok) {
      throw new Error(json.error || '操作失敗，請稍後再試');
    }
    return json.data;
  }

  return handleDemoAction(action, payload);
}

async function handleDemoAction(action, body) {
  const db = loadDemoDb();
  const passcode = String(body.passcode || '').trim();
  const expected = String(db.passcode || '8888').trim();
  if (passcode !== expected) {
    throw new Error('群組暗號不正確！（示範模式預設暗號為 8888）');
  }

  const memberId = body.memberId || '';
  const now = new Date().toISOString();

  switch (action) {
    case 'auth':
    case 'sync':
      return sanitizeDemoSnapshot(db);

    case 'upsertProposal': {
      const p = body.proposal;
      const existing = db.proposals.find((x) => x.id === p.id);
      if (existing) {
        if (existing.createdBy && existing.createdBy !== memberId && !isDemoAdmin(db, memberId)) {
          throw new Error('只有提案者或管理員可以編輯這個提案');
        }
        Object.assign(existing, {
          title: String(p.title || '').trim(),
          type: p.type === 'outing' ? 'outing' : 'dining',
          region: String(p.region || '').trim(),
          mapUrl: String(p.mapUrl || '').trim(),
          budget: String(p.budget || '').trim(),
          tags: Array.isArray(p.tags) ? p.tags : [],
          note: String(p.note || '').trim(),
          imageUrl: String(p.imageUrl || '').trim(),
        });
      } else {
        db.proposals.unshift({
          id: p.id || newId('prop'),
          title: String(p.title || '').trim(),
          type: p.type === 'outing' ? 'outing' : 'dining',
          region: String(p.region || '').trim(),
          mapUrl: String(p.mapUrl || '').trim(),
          budget: String(p.budget || '').trim(),
          tags: Array.isArray(p.tags) ? p.tags : [],
          note: String(p.note || '').trim(),
          imageUrl: String(p.imageUrl || '').trim(),
          createdBy: memberId,
          createdAt: now,
          lastVisitedDate: '',
          ratings: [],
        });
      }
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'deleteProposal': {
      const idx = db.proposals.findIndex((x) => x.id === body.proposalId);
      if (idx >= 0) {
        const target = db.proposals[idx];
        if (target.createdBy !== memberId && !isDemoAdmin(db, memberId)) {
          throw new Error('只有提案者或管理員可以刪除這個提案');
        }
        db.proposals.splice(idx, 1);
      }
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'addProposalComment': {
      const clean = String(body.text || '').trim();
      if (!clean) throw new Error('留言內容不可空白');
      db.proposalComments.push({
        id: newId('pc'),
        proposalId: body.proposalId,
        memberId,
        text: clean,
        createdAt: now,
      });
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'rateProposal': {
      const prop = db.proposals.find((x) => x.id === body.proposalId);
      if (!prop) throw new Error('找不到該地點');
      prop.ratings = (prop.ratings || []).filter(
        (r) => !(r.memberId === memberId && (r.eventId || '') === (body.eventId || ''))
      );
      prop.ratings.push({
        memberId,
        stars: Math.max(1, Math.min(5, Number(body.stars) || 5)),
        note: String(body.note || '').trim(),
        eventId: body.eventId || '',
        createdAt: now,
      });
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'createEvent': {
      const ev = body.event;
      db.events.unshift({
        id: newId('evt'),
        title: String(ev.title || '').trim(),
        type: ev.type === 'outing' ? 'outing' : 'dining',
        status: 'open',
        fixedDate: String(ev.fixedDate || '').trim(),
        dateOptions: Array.isArray(ev.dateOptions) ? ev.dateOptions : [],
        candidateIds: Array.isArray(ev.candidateIds) ? ev.candidateIds : [],
        deadline: String(ev.deadline || '').trim(),
        createdBy: memberId,
        createdAt: now,
        settledProposalId: '',
        settledDate: '',
        settledAt: '',
        note: String(ev.note || '').trim(),
      });
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'addCandidateToEvent': {
      const ev = db.events.find((x) => x.id === body.eventId);
      if (!ev) throw new Error('找不到該活動');
      if (ev.status !== 'open') throw new Error('活動已定案');
      if (!ev.candidateIds.includes(body.proposalId)) {
        ev.candidateIds.push(body.proposalId);
      }
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'submitVote': {
      const ev = db.events.find((x) => x.id === body.eventId);
      if (!ev || ev.status !== 'open') throw new Error('此活動已截止定案');
      const voteId = `${body.eventId}__${memberId}`;
      const existing = db.votes.find((v) => v.id === voteId);
      const record = {
        id: voteId,
        eventId: body.eventId,
        memberId,
        rankedIds: (Array.isArray(body.rankedIds) ? body.rankedIds : []).slice(0, 3),
        availableDates: Array.isArray(body.availableDates) ? body.availableDates : [],
        updatedAt: now,
      };
      if (existing) Object.assign(existing, record);
      else db.votes.push(record);
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'settleEvent': {
      const ev = db.events.find((x) => x.id === body.eventId);
      if (!ev) throw new Error('找不到該活動');
      if (ev.createdBy !== memberId && !isDemoAdmin(db, memberId)) {
        throw new Error('只有活動發起人或管理員可以結算定案');
      }
      ev.status = 'closed';
      ev.settledProposalId = body.settledProposalId || '';
      ev.settledDate = body.settledDate || ev.fixedDate || '';
      ev.settledAt = now;
      const prop = db.proposals.find((p) => p.id === ev.settledProposalId);
      if (prop) prop.lastVisitedDate = ev.settledDate || now.slice(0, 10);
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'reopenEvent': {
      const ev = db.events.find((x) => x.id === body.eventId);
      if (!ev) throw new Error('找不到該活動');
      if (ev.createdBy !== memberId && !isDemoAdmin(db, memberId)) {
        throw new Error('只有活動發起人或管理員可以重開投票');
      }
      ev.status = 'open';
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'deleteEvent': {
      const idx = db.events.findIndex((x) => x.id === body.eventId);
      if (idx >= 0) {
        if (db.events[idx].createdBy !== memberId && !isDemoAdmin(db, memberId)) {
          throw new Error('只有活動發起人或管理員可以刪除活動');
        }
        db.events.splice(idx, 1);
      }
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'saveRsvp': {
      const rsvpId = `${body.eventId}__${body.familyId}`;
      const existing = db.rsvps.find((r) => r.id === rsvpId);
      const record = {
        id: rsvpId,
        eventId: body.eventId,
        familyId: body.familyId,
        adults: Math.max(0, Number(body.adults) || 0),
        kids: Math.max(0, Number(body.kids) || 0),
        note: String(body.note || '').trim(),
        updatedBy: memberId,
        updatedAt: now,
      };
      if (existing) Object.assign(existing, record);
      else db.rsvps.push(record);
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'upsertMemory': {
      const m = body.memory;
      const id = m.id || newId('mem');
      const existing = db.memories.find((x) => x.id === id);
      if (existing) {
        Object.assign(existing, {
          title: String(m.title || '').trim(),
          type: m.type === 'dining' ? 'dining' : 'outing',
          date: String(m.date || '').trim(),
          location: String(m.location || '').trim(),
          eventId: String(m.eventId || ''),
          pcloudAlbumUrl: String(m.pcloudAlbumUrl || '').trim(),
          familyIds: Array.isArray(m.familyIds) ? m.familyIds : [],
          note: String(m.note || '').trim(),
        });
      } else {
        db.memories.unshift({
          id,
          title: String(m.title || '').trim(),
          type: m.type === 'dining' ? 'dining' : 'outing',
          date: String(m.date || now.slice(0, 10)).trim(),
          location: String(m.location || '').trim(),
          eventId: String(m.eventId || ''),
          pcloudAlbumUrl: String(m.pcloudAlbumUrl || '').trim(),
          familyIds: Array.isArray(m.familyIds) ? m.familyIds : [],
          note: String(m.note || '').trim(),
          likes: [],
          createdBy: memberId,
          createdAt: now,
        });
      }
      (body.initialPhotos || []).forEach((ph) => {
        const url = String(ph.url || '').trim();
        if (!url) return;
        db.memoryPhotos.push({
          id: newId('pho'),
          memoryId: id,
          url,
          caption: String(ph.caption || '').trim(),
          likes: [],
          addedBy: memberId,
          createdAt: now,
        });
      });
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'deleteMemory': {
      const idx = db.memories.findIndex((x) => x.id === body.memoryId);
      if (idx >= 0) {
        if (db.memories[idx].createdBy !== memberId && !isDemoAdmin(db, memberId)) {
          throw new Error('只有建立者或管理員可以刪除回憶');
        }
        db.memories.splice(idx, 1);
      }
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'addMemoryPhotos': {
      (body.photos || []).forEach((ph) => {
        const url = String(ph.url || '').trim();
        if (!url) return;
        db.memoryPhotos.push({
          id: newId('pho'),
          memoryId: body.memoryId,
          url,
          caption: String(ph.caption || '').trim(),
          likes: [],
          addedBy: memberId,
          createdAt: now,
        });
      });
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'deleteMemoryPhoto': {
      const idx = db.memoryPhotos.findIndex((x) => x.id === body.photoId);
      if (idx >= 0) {
        if (db.memoryPhotos[idx].addedBy !== memberId && !isDemoAdmin(db, memberId)) {
          throw new Error('只有上傳者或管理員可以刪除照片');
        }
        db.memoryPhotos.splice(idx, 1);
      }
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'toggleMemoryLike': {
      const mem = db.memories.find((x) => x.id === body.memoryId);
      if (!mem) throw new Error('找不到回憶');
      mem.likes = mem.likes || [];
      const idx = mem.likes.indexOf(memberId);
      if (idx >= 0) mem.likes.splice(idx, 1);
      else mem.likes.push(memberId);
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'togglePhotoLike': {
      const ph = db.memoryPhotos.find((x) => x.id === body.photoId);
      if (!ph) throw new Error('找不到照片');
      ph.likes = ph.likes || [];
      const idx = ph.likes.indexOf(memberId);
      if (idx >= 0) ph.likes.splice(idx, 1);
      else ph.likes.push(memberId);
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'addMemoryComment': {
      const clean = String(body.text || '').trim();
      if (!clean) throw new Error('留言內容不可空白');
      db.memoryComments.push({
        id: newId('mc'),
        memoryId: body.memoryId,
        photoId: body.photoId || '',
        memberId,
        text: clean,
        createdAt: now,
      });
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'deleteMemoryComment': {
      const idx = db.memoryComments.findIndex((x) => x.id === body.commentId);
      if (idx >= 0) {
        if (db.memoryComments[idx].memberId !== memberId && !isDemoAdmin(db, memberId)) {
          throw new Error('只有留言者或管理員可以刪除留言');
        }
        db.memoryComments.splice(idx, 1);
      }
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'saveFamily': {
      const admin = isDemoAdmin(db, memberId);
      const myFamilyId = String(memberId || '').replace(/_(dad|mom)$/, '');
      const fam = body.family;
      const existing = db.families.find((f) => f.id === fam.id);
      if (!admin && (!existing || fam.id !== myFamilyId)) {
        throw new Error('一般成員僅可修改自己家庭的名稱與稱呼');
      }
      if (existing) {
        Object.assign(existing, {
          name: String(fam.name || '').trim(),
          color: fam.color || '#D96B43',
          dadName: String(fam.dadName || '爸爸').trim(),
          momName: String(fam.momName || '媽媽').trim(),
          dadIsAdmin: admin ? Boolean(fam.dadIsAdmin) : Boolean(existing.dadIsAdmin),
          momIsAdmin: admin ? Boolean(fam.momIsAdmin) : Boolean(existing.momIsAdmin),
        });
      } else {
        db.families.push({
          id: newId('fam'),
          name: String(fam.name || '').trim(),
          color: fam.color || '#D96B43',
          dadName: String(fam.dadName || '爸爸').trim(),
          momName: String(fam.momName || '媽媽').trim(),
          dadIsAdmin: Boolean(fam.dadIsAdmin),
          momIsAdmin: Boolean(fam.momIsAdmin),
          order: db.families.length + 1,
        });
      }
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'deleteFamily': {
      if (!isDemoAdmin(db, memberId)) throw new Error('僅限管理員操作');
      db.families = db.families.filter((f) => f.id !== body.familyId);
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    case 'updatePasscode': {
      if (!isDemoAdmin(db, memberId)) throw new Error('僅限管理員操作');
      const clean = String(body.newPasscode || '').trim();
      if (clean.length < 4) throw new Error('群組暗號請至少 4 個字元');
      db.passcode = clean;
      return sanitizeDemoSnapshot(saveDemoDb(db));
    }

    default:
      throw new Error(`不支援的操作：${action}`);
  }
}

function sanitizeDemoSnapshot(db) {
  const { passcode: _hidden, ...rest } = db;
  return JSON.parse(JSON.stringify(rest));
}
