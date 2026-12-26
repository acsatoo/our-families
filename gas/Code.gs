/**
 * 我們這幾家 — Google Apps Script 後端 API
 *
 * 使用方式：
 * 1. 開啟一個新的 Google 試算表，點選上方選單「擴充功能」→「Apps Script」
 * 2. 將此檔案全部內容貼上並儲存
 * 3. 在上方函式下拉選單選擇 `initSheets` 並點選「執行」（首次執行請允許權限），會自動建立全部工作表與初始資料
 * 4. 點選右上角「部署」→「新增部署作業」→ 類型選「網頁應用程式」
 *    - 執行身分：我
 *    - 誰可以存取：所有人
 * 5. 複製產生的網頁應用程式網址（結尾為 /exec），貼到前端的 config.js 或 App「家庭與設定」頁即可！
 */

const SHEET_SCHEMAS = {
  Settings: ['key', 'value'],
  Families: ['id', 'name', 'color', 'dadName', 'momName', 'dadIsAdmin', 'momIsAdmin', 'order'],
  Proposals: [
    'id', 'title', 'type', 'region', 'mapUrl', 'budget', 'tagsJson',
    'note', 'imageUrl', 'createdBy', 'createdAt', 'lastVisitedDate', 'ratingsJson'
  ],
  ProposalComments: ['id', 'proposalId', 'memberId', 'text', 'createdAt'],
  Events: [
    'id', 'title', 'type', 'status', 'fixedDate', 'dateOptionsJson', 'candidateIdsJson',
    'deadline', 'createdBy', 'createdAt', 'settledProposalId', 'settledDate', 'settledAt', 'note'
  ],
  Votes: ['id', 'eventId', 'memberId', 'rankedIdsJson', 'availableDatesJson', 'updatedAt'],
  Rsvps: ['id', 'eventId', 'familyId', 'adults', 'kids', 'note', 'updatedBy', 'updatedAt'],
  Memories: [
    'id', 'title', 'type', 'date', 'location', 'eventId', 'pcloudAlbumUrl',
    'familyIdsJson', 'note', 'likesJson', 'createdBy', 'createdAt'
  ],
  MemoryPhotos: ['id', 'memoryId', 'url', 'caption', 'likesJson', 'addedBy', 'createdAt'],
  MemoryComments: ['id', 'memoryId', 'photoId', 'memberId', 'text', 'createdAt'],
};

/**
 * 一鍵初始化所有 Google Sheet 工作表與預設範例家庭
 */
function initSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEET_SCHEMAS).forEach((name) => {
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    const headers = SHEET_SCHEMAS[name];
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#F4ECE0');
    }
  });

  // 初始化預設設定
  const settingsSheet = ss.getSheetByName('Settings');
  if (settingsSheet.getLastRow() <= 1) {
    settingsSheet.appendRow(['appName', '我們這幾家']);
    settingsSheet.appendRow(['passcode', '8888']);
  }

  // 初始化預設家庭名單（之後每位大人皆可在 App 內修改自家名稱與爸媽稱呼）
  const familiesSheet = ss.getSheetByName('Families');
  if (familiesSheet.getLastRow() <= 1) {
    familiesSheet.appendRow(['fam_1', '竣承家', '#D96B43', 'NELSON', 'SUMMER', true, false, 1]);
    familiesSheet.appendRow(['fam_2', '鯨魚家', '#4B7D59', '境余', 'PEGGY', false, false, 2]);
    familiesSheet.appendRow(['fam_3', '家祥家', '#DF9A2D', 'JUSTIN', 'QUEENA', false, false, 3]);
    familiesSheet.appendRow(['fam_4', '博仁家', '#5A7FA6', '博仁', '待定', false, false, 4]);
    familiesSheet.appendRow(['fam_5', '秉豪家', '#9C6B9E', '待定', '待定', false, false, 5]);
    familiesSheet.appendRow(['fam_6', '嘉毅家', '#C85C6E', '爸爸', '媽媽', false, false, 6]);
    familiesSheet.appendRow(['fam_7', '聖域家', '#3E8E8E', '爸爸', '媽媽', false, false, 7]);
    familiesSheet.appendRow(['fam_8', '芸綺家', '#B97A45', '爸爸', '媽媽', false, false, 8]);
    familiesSheet.appendRow(['fam_9', '志哲家', '#6E7F52', '爸爸', '媽媽', false, false, 9]);
  }

  Logger.log('「我們這幾家」試算表初始化完成！預設群組暗號為 8888，請於 App 內管理員設定中修改。');
}

function doGet() {
  return jsonResponse_({
    ok: true,
    service: '我們這幾家 Google Sheets API',
    timestamp: new Date().toISOString(),
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = JSON.parse(raw);
    const action = body.action || '';
    const passcode = String(body.passcode || '').trim();

    ensureAllSheets_();
    const expectedPasscode = getSetting_('passcode') || '8888';

    if (passcode !== String(expectedPasscode).trim()) {
      return jsonResponse_({ ok: false, error: '群組暗號不正確，請重新確認！' });
    }

    const memberId = body.memberId || '';

    switch (action) {
      case 'auth':
      case 'sync':
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'upsertProposal':
        handleUpsertProposal_(body.proposal, memberId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'deleteProposal':
        handleDeleteProposal_(body.proposalId, memberId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'addProposalComment':
        handleAddProposalComment_(body.proposalId, memberId, body.text);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'rateProposal':
        handleRateProposal_(body.proposalId, memberId, body.stars, body.note, body.eventId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'createEvent':
        handleCreateEvent_(body.event, memberId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'addCandidateToEvent':
        handleAddCandidateToEvent_(body.eventId, body.proposalId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'submitVote':
        handleSubmitVote_(body.eventId, memberId, body.rankedIds, body.availableDates);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'settleEvent':
        handleSettleEvent_(body.eventId, memberId, body.settledProposalId, body.settledDate);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'reopenEvent':
        handleReopenEvent_(body.eventId, memberId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'deleteEvent':
        handleDeleteEvent_(body.eventId, memberId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'saveRsvp':
        handleSaveRsvp_(body.eventId, body.familyId, body.adults, body.kids, body.note, memberId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'upsertMemory':
        handleUpsertMemory_(body.memory, body.initialPhotos || [], memberId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'deleteMemory':
        handleDeleteMemory_(body.memoryId, memberId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'addMemoryPhotos':
        handleAddMemoryPhotos_(body.memoryId, body.photos || [], memberId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'deleteMemoryPhoto':
        handleDeleteMemoryPhoto_(body.photoId, memberId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'toggleMemoryLike':
        handleToggleMemoryLike_(body.memoryId, memberId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'togglePhotoLike':
        handleTogglePhotoLike_(body.photoId, memberId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'addMemoryComment':
        handleAddMemoryComment_(body.memoryId, body.photoId || '', memberId, body.text);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'deleteMemoryComment':
        handleDeleteMemoryComment_(body.commentId, memberId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'saveFamily':
        handleSaveFamily_(body.family, memberId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'deleteFamily':
        requireAdmin_(memberId);
        handleDeleteFamily_(body.familyId);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      case 'updatePasscode':
        requireAdmin_(memberId);
        handleUpdatePasscode_(body.newPasscode);
        return jsonResponse_({ ok: true, data: getSnapshot_() });

      default:
        return jsonResponse_({ ok: false, error: '不支援的操作：' + action });
    }
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

/* ==================== Handlers ==================== */

function handleUpsertProposal_(p, memberId) {
  const now = new Date().toISOString();
  const id = p.id || newId_('prop');
  const existing = findRowById_('Proposals', id);
  if (existing) {
    if (existing.data.createdBy && existing.data.createdBy !== memberId && !isAdmin_(memberId)) {
      throw new Error('只有提案者或管理員可以編輯這個提案');
    }
    const updated = {
      ...existing.data,
      title: String(p.title || '').trim(),
      type: p.type === 'outing' ? 'outing' : 'dining',
      region: String(p.region || '').trim(),
      mapUrl: String(p.mapUrl || '').trim(),
      budget: String(p.budget || '').trim(),
      tagsJson: JSON.stringify(Array.isArray(p.tags) ? p.tags : []),
      note: String(p.note || '').trim(),
      imageUrl: String(p.imageUrl || '').trim(),
    };
    updateRowByIndex_('Proposals', existing.rowIndex, updated);
  } else {
    appendObject_('Proposals', {
      id: id,
      title: String(p.title || '').trim(),
      type: p.type === 'outing' ? 'outing' : 'dining',
      region: String(p.region || '').trim(),
      mapUrl: String(p.mapUrl || '').trim(),
      budget: String(p.budget || '').trim(),
      tagsJson: JSON.stringify(Array.isArray(p.tags) ? p.tags : []),
      note: String(p.note || '').trim(),
      imageUrl: String(p.imageUrl || '').trim(),
      createdBy: memberId,
      createdAt: now,
      lastVisitedDate: '',
      ratingsJson: '[]',
    });
  }
}

function handleDeleteProposal_(proposalId, memberId) {
  const existing = findRowById_('Proposals', proposalId);
  if (!existing) return;
  if (existing.data.createdBy !== memberId && !isAdmin_(memberId)) {
    throw new Error('只有提案者或管理員可以刪除這個提案');
  }
  deleteRowByIndex_('Proposals', existing.rowIndex);
}

function handleAddProposalComment_(proposalId, memberId, text) {
  const clean = String(text || '').trim();
  if (!clean) throw new Error('留言內容不可空白');
  appendObject_('ProposalComments', {
    id: newId_('pc'),
    proposalId: proposalId,
    memberId: memberId,
    text: clean,
    createdAt: new Date().toISOString(),
  });
}

function handleRateProposal_(proposalId, memberId, stars, note, eventId) {
  const existing = findRowById_('Proposals', proposalId);
  if (!existing) throw new Error('找不到該地點');
  const ratings = parseJson_(existing.data.ratingsJson, []);
  const filtered = ratings.filter((r) => !(r.memberId === memberId && (r.eventId || '') === (eventId || '')));
  filtered.push({
    memberId: memberId,
    stars: Math.max(1, Math.min(5, Number(stars) || 5)),
    note: String(note || '').trim(),
    eventId: eventId || '',
    createdAt: new Date().toISOString(),
  });
  existing.data.ratingsJson = JSON.stringify(filtered);
  updateRowByIndex_('Proposals', existing.rowIndex, existing.data);
}

function handleCreateEvent_(ev, memberId) {
  const id = newId_('evt');
  appendObject_('Events', {
    id: id,
    title: String(ev.title || '').trim(),
    type: ev.type === 'outing' ? 'outing' : 'dining',
    status: 'open',
    fixedDate: String(ev.fixedDate || '').trim(),
    dateOptionsJson: JSON.stringify(Array.isArray(ev.dateOptions) ? ev.dateOptions : []),
    candidateIdsJson: JSON.stringify(Array.isArray(ev.candidateIds) ? ev.candidateIds : []),
    deadline: String(ev.deadline || '').trim(),
    createdBy: memberId,
    createdAt: new Date().toISOString(),
    settledProposalId: '',
    settledDate: '',
    settledAt: '',
    note: String(ev.note || '').trim(),
  });
}

function handleAddCandidateToEvent_(eventId, proposalId) {
  const existing = findRowById_('Events', eventId);
  if (!existing) throw new Error('找不到該活動');
  if (existing.data.status !== 'open') throw new Error('此活動已定案，無法新增候選地點');
  const ids = parseJson_(existing.data.candidateIdsJson, []);
  if (ids.indexOf(proposalId) === -1) {
    ids.push(proposalId);
    existing.data.candidateIdsJson = JSON.stringify(ids);
    updateRowByIndex_('Events', existing.rowIndex, existing.data);
  }
}

function handleSubmitVote_(eventId, memberId, rankedIds, availableDates) {
  const ev = findRowById_('Events', eventId);
  if (!ev) throw new Error('找不到該活動');
  if (ev.data.status !== 'open') throw new Error('此活動已截止定案');

  const voteId = eventId + '__' + memberId;
  const record = {
    id: voteId,
    eventId: eventId,
    memberId: memberId,
    rankedIdsJson: JSON.stringify((Array.isArray(rankedIds) ? rankedIds : []).slice(0, 3)),
    availableDatesJson: JSON.stringify(Array.isArray(availableDates) ? availableDates : []),
    updatedAt: new Date().toISOString(),
  };
  const existing = findRowById_('Votes', voteId);
  if (existing) {
    updateRowByIndex_('Votes', existing.rowIndex, record);
  } else {
    appendObject_('Votes', record);
  }
}

function handleSettleEvent_(eventId, memberId, settledProposalId, settledDate) {
  const ev = findRowById_('Events', eventId);
  if (!ev) throw new Error('找不到該活動');
  if (ev.data.createdBy !== memberId && !isAdmin_(memberId)) {
    throw new Error('只有活動發起人或管理員可以結算定案');
  }
  const now = new Date().toISOString();
  ev.data.status = 'closed';
  ev.data.settledProposalId = String(settledProposalId || '');
  ev.data.settledDate = String(settledDate || ev.data.fixedDate || '');
  ev.data.settledAt = now;
  updateRowByIndex_('Events', ev.rowIndex, ev.data);

  // 更新該地點「上次去過日期」
  if (settledProposalId) {
    const prop = findRowById_('Proposals', settledProposalId);
    if (prop) {
      prop.data.lastVisitedDate = ev.data.settledDate || now.slice(0, 10);
      updateRowByIndex_('Proposals', prop.rowIndex, prop.data);
    }
  }
}

function handleReopenEvent_(eventId, memberId) {
  const ev = findRowById_('Events', eventId);
  if (!ev) throw new Error('找不到該活動');
  if (ev.data.createdBy !== memberId && !isAdmin_(memberId)) {
    throw new Error('只有活動發起人或管理員可以重開投票');
  }
  ev.data.status = 'open';
  updateRowByIndex_('Events', ev.rowIndex, ev.data);
}

function handleDeleteEvent_(eventId, memberId) {
  const ev = findRowById_('Events', eventId);
  if (!ev) return;
  if (ev.data.createdBy !== memberId && !isAdmin_(memberId)) {
    throw new Error('只有活動發起人或管理員可以刪除活動');
  }
  deleteRowByIndex_('Events', ev.rowIndex);
}

function handleSaveRsvp_(eventId, familyId, adults, kids, note, memberId) {
  const rsvpId = eventId + '__' + familyId;
  const record = {
    id: rsvpId,
    eventId: eventId,
    familyId: familyId,
    adults: Math.max(0, Number(adults) || 0),
    kids: Math.max(0, Number(kids) || 0),
    note: String(note || '').trim(),
    updatedBy: memberId,
    updatedAt: new Date().toISOString(),
  };
  const existing = findRowById_('Rsvps', rsvpId);
  if (existing) {
    updateRowByIndex_('Rsvps', existing.rowIndex, record);
  } else {
    appendObject_('Rsvps', record);
  }
}

function handleUpsertMemory_(mem, initialPhotos, memberId) {
  const now = new Date().toISOString();
  const id = mem.id || newId_('mem');
  const existing = findRowById_('Memories', id);
  if (existing) {
    const updated = {
      ...existing.data,
      title: String(mem.title || '').trim(),
      type: mem.type === 'dining' ? 'dining' : 'outing',
      date: String(mem.date || '').trim(),
      location: String(mem.location || '').trim(),
      eventId: String(mem.eventId || ''),
      pcloudAlbumUrl: String(mem.pcloudAlbumUrl || '').trim(),
      familyIdsJson: JSON.stringify(Array.isArray(mem.familyIds) ? mem.familyIds : []),
      note: String(mem.note || '').trim(),
    };
    updateRowByIndex_('Memories', existing.rowIndex, updated);
  } else {
    appendObject_('Memories', {
      id: id,
      title: String(mem.title || '').trim(),
      type: mem.type === 'dining' ? 'dining' : 'outing',
      date: String(mem.date || now.slice(0, 10)).trim(),
      location: String(mem.location || '').trim(),
      eventId: String(mem.eventId || ''),
      pcloudAlbumUrl: String(mem.pcloudAlbumUrl || '').trim(),
      familyIdsJson: JSON.stringify(Array.isArray(mem.familyIds) ? mem.familyIds : []),
      note: String(mem.note || '').trim(),
      likesJson: '[]',
      createdBy: memberId,
      createdAt: now,
    });
  }

  if (Array.isArray(initialPhotos) && initialPhotos.length > 0) {
    handleAddMemoryPhotos_(id, initialPhotos, memberId);
  }
}

function handleDeleteMemory_(memoryId, memberId) {
  const existing = findRowById_('Memories', memoryId);
  if (!existing) return;
  if (existing.data.createdBy !== memberId && !isAdmin_(memberId)) {
    throw new Error('只有建立者或管理員可以刪除回憶');
  }
  deleteRowByIndex_('Memories', existing.rowIndex);
}

function handleAddMemoryPhotos_(memoryId, photos, memberId) {
  const now = new Date().toISOString();
  photos.forEach((ph) => {
    const url = String(ph.url || '').trim();
    if (!url) return;
    appendObject_('MemoryPhotos', {
      id: newId_('pho'),
      memoryId: memoryId,
      url: url,
      caption: String(ph.caption || '').trim(),
      likesJson: '[]',
      addedBy: memberId,
      createdAt: now,
    });
  });
}

function handleDeleteMemoryPhoto_(photoId, memberId) {
  const existing = findRowById_('MemoryPhotos', photoId);
  if (!existing) return;
  if (existing.data.addedBy !== memberId && !isAdmin_(memberId)) {
    throw new Error('只有上傳者或管理員可以刪除照片');
  }
  deleteRowByIndex_('MemoryPhotos', existing.rowIndex);
}

function handleToggleMemoryLike_(memoryId, memberId) {
  const existing = findRowById_('Memories', memoryId);
  if (!existing) throw new Error('找不到該篇回憶');
  const likes = parseJson_(existing.data.likesJson, []);
  const idx = likes.indexOf(memberId);
  if (idx >= 0) likes.splice(idx, 1);
  else likes.push(memberId);
  existing.data.likesJson = JSON.stringify(likes);
  updateRowByIndex_('Memories', existing.rowIndex, existing.data);
}

function handleTogglePhotoLike_(photoId, memberId) {
  const existing = findRowById_('MemoryPhotos', photoId);
  if (!existing) throw new Error('找不到該張照片');
  const likes = parseJson_(existing.data.likesJson, []);
  const idx = likes.indexOf(memberId);
  if (idx >= 0) likes.splice(idx, 1);
  else likes.push(memberId);
  existing.data.likesJson = JSON.stringify(likes);
  updateRowByIndex_('MemoryPhotos', existing.rowIndex, existing.data);
}

function handleAddMemoryComment_(memoryId, photoId, memberId, text) {
  const clean = String(text || '').trim();
  if (!clean) throw new Error('留言內容不可空白');
  appendObject_('MemoryComments', {
    id: newId_('mc'),
    memoryId: memoryId,
    photoId: photoId || '',
    memberId: memberId,
    text: clean,
    createdAt: new Date().toISOString(),
  });
}

function handleDeleteMemoryComment_(commentId, memberId) {
  const existing = findRowById_('MemoryComments', commentId);
  if (!existing) return;
  if (existing.data.memberId !== memberId && !isAdmin_(memberId)) {
    throw new Error('只有留言者或管理員可以刪除留言');
  }
  deleteRowByIndex_('MemoryComments', existing.rowIndex);
}

function handleSaveFamily_(fam, memberId) {
  const admin = isAdmin_(memberId);
  const myFamilyId = String(memberId || '').replace(/_(dad|mom)$/, '');
  const id = fam.id || newId_('fam');
  const existing = findRowById_('Families', id);

  // 非管理員僅可編輯自己所屬家庭的名稱、爸媽稱呼與代表色，不能新增其他家庭或修改管理員權限
  if (!admin) {
    if (!existing || id !== myFamilyId) {
      throw new Error('一般成員僅可修改自己家庭的名稱與稱呼，新增或其他家庭設定請由管理員操作');
    }
  }

  const record = {
    id: id,
    name: String(fam.name || '').trim(),
    color: String(fam.color || '#D96B43').trim(),
    dadName: String(fam.dadName || '爸爸').trim(),
    momName: String(fam.momName || '媽媽').trim(),
    dadIsAdmin: admin
      ? Boolean(fam.dadIsAdmin)
      : (String(existing.data.dadIsAdmin).toLowerCase() === 'true' || existing.data.dadIsAdmin === true),
    momIsAdmin: admin
      ? Boolean(fam.momIsAdmin)
      : (String(existing.data.momIsAdmin).toLowerCase() === 'true' || existing.data.momIsAdmin === true),
    order: Number(fam.order) || (existing ? Number(existing.data.order) : readSheetObjects_('Families').length + 1),
  };
  if (existing) {
    updateRowByIndex_('Families', existing.rowIndex, record);
  } else {
    appendObject_('Families', record);
  }
}

function handleDeleteFamily_(familyId) {
  const existing = findRowById_('Families', familyId);
  if (existing) deleteRowByIndex_('Families', existing.rowIndex);
}

function handleUpdatePasscode_(newPasscode) {
  const clean = String(newPasscode || '').trim();
  if (clean.length < 4) throw new Error('群組暗號請至少設定 4 個字元');
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Settings');
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === 'passcode') {
      sheet.getRange(i + 1, 2).setValue(clean);
      return;
    }
  }
  sheet.appendRow(['passcode', clean]);
}

/* ==================== Snapshot & Helpers ==================== */

function getSnapshot_() {
  const families = readSheetObjects_('Families')
    .map((f) => ({
      id: f.id,
      name: f.name,
      color: f.color || '#D96B43',
      dadName: f.dadName || '爸爸',
      momName: f.momName || '媽媽',
      dadIsAdmin: String(f.dadIsAdmin).toLowerCase() === 'true' || f.dadIsAdmin === true,
      momIsAdmin: String(f.momIsAdmin).toLowerCase() === 'true' || f.momIsAdmin === true,
      order: Number(f.order) || 0,
    }))
    .sort((a, b) => a.order - b.order);

  const proposals = readSheetObjects_('Proposals').map((p) => ({
    id: p.id,
    title: p.title,
    type: p.type || 'dining',
    region: p.region || '',
    mapUrl: p.mapUrl || '',
    budget: p.budget || '',
    tags: parseJson_(p.tagsJson, []),
    note: p.note || '',
    imageUrl: p.imageUrl || '',
    createdBy: p.createdBy || '',
    createdAt: p.createdAt || '',
    lastVisitedDate: p.lastVisitedDate || '',
    ratings: parseJson_(p.ratingsJson, []),
  }));

  const proposalComments = readSheetObjects_('ProposalComments');

  const events = readSheetObjects_('Events').map((ev) => ({
    id: ev.id,
    title: ev.title,
    type: ev.type || 'dining',
    status: ev.status || 'open',
    fixedDate: ev.fixedDate || '',
    dateOptions: parseJson_(ev.dateOptionsJson, []),
    candidateIds: parseJson_(ev.candidateIdsJson, []),
    deadline: ev.deadline || '',
    createdBy: ev.createdBy || '',
    createdAt: ev.createdAt || '',
    settledProposalId: ev.settledProposalId || '',
    settledDate: ev.settledDate || '',
    settledAt: ev.settledAt || '',
    note: ev.note || '',
  }));

  const votes = readSheetObjects_('Votes').map((v) => ({
    id: v.id,
    eventId: v.eventId,
    memberId: v.memberId,
    rankedIds: parseJson_(v.rankedIdsJson, []),
    availableDates: parseJson_(v.availableDatesJson, []),
    updatedAt: v.updatedAt || '',
  }));

  const rsvps = readSheetObjects_('Rsvps').map((r) => ({
    id: r.id,
    eventId: r.eventId,
    familyId: r.familyId,
    adults: Number(r.adults) || 0,
    kids: Number(r.kids) || 0,
    note: r.note || '',
    updatedBy: r.updatedBy || '',
    updatedAt: r.updatedAt || '',
  }));

  const memories = readSheetObjects_('Memories').map((m) => ({
    id: m.id,
    title: m.title,
    type: m.type || 'outing',
    date: m.date || '',
    location: m.location || '',
    eventId: m.eventId || '',
    pcloudAlbumUrl: m.pcloudAlbumUrl || '',
    familyIds: parseJson_(m.familyIdsJson, []),
    note: m.note || '',
    likes: parseJson_(m.likesJson, []),
    createdBy: m.createdBy || '',
    createdAt: m.createdAt || '',
  }));

  const memoryPhotos = readSheetObjects_('MemoryPhotos').map((ph) => ({
    id: ph.id,
    memoryId: ph.memoryId,
    url: ph.url,
    caption: ph.caption || '',
    likes: parseJson_(ph.likesJson, []),
    addedBy: ph.addedBy || '',
    createdAt: ph.createdAt || '',
  }));

  const memoryComments = readSheetObjects_('MemoryComments');

  return {
    appName: getSetting_('appName') || '我們這幾家',
    families,
    proposals,
    proposalComments,
    events,
    votes,
    rsvps,
    memories,
    memoryPhotos,
    memoryComments,
    syncedAt: new Date().toISOString(),
  };
}

function ensureAllSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName('Settings') || !ss.getSheetByName('Families')) {
    initSheets();
  }
}

function getSetting_(key) {
  const rows = readSheetObjects_('Settings');
  const found = rows.find((r) => String(r.key) === String(key));
  return found ? String(found.value) : '';
}

function isAdmin_(memberId) {
  if (!memberId) return false;
  const families = readSheetObjects_('Families');
  for (let i = 0; i < families.length; i++) {
    const f = families[i];
    if (memberId === f.id + '_dad') return String(f.dadIsAdmin).toLowerCase() === 'true' || f.dadIsAdmin === true;
    if (memberId === f.id + '_mom') return String(f.momIsAdmin).toLowerCase() === 'true' || f.momIsAdmin === true;
  }
  return false;
}

function requireAdmin_(memberId) {
  if (!isAdmin_(memberId)) {
    throw new Error('此操作僅限管理員執行');
  }
}

function readSheetObjects_(sheetName) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  const headers = SHEET_SCHEMAS[sheetName];
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues();
  return values
    .filter((row) => row.some((cell) => cell !== '' && cell !== null))
    .map((row) => {
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = row[idx];
      });
      return obj;
    });
}

function findRowById_(sheetName, id) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return null;
  const headers = SHEET_SCHEMAS[sheetName];
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0]) === String(id)) {
      const data = {};
      headers.forEach((h, idx) => { data[h] = values[i][idx]; });
      return { rowIndex: i + 2, data };
    }
  }
  return null;
}

function appendObject_(sheetName, obj) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  const headers = SHEET_SCHEMAS[sheetName];
  const row = headers.map((h) => (obj[h] !== undefined && obj[h] !== null ? obj[h] : ''));
  sheet.appendRow(row);
}

function updateRowByIndex_(sheetName, rowIndex, obj) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  const headers = SHEET_SCHEMAS[sheetName];
  const row = headers.map((h) => (obj[h] !== undefined && obj[h] !== null ? obj[h] : ''));
  sheet.getRange(rowIndex, 1, 1, headers.length).setValues([row]);
}

function deleteRowByIndex_(sheetName, rowIndex) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  sheet.deleteRow(rowIndex);
}

function parseJson_(raw, fallback) {
  if (typeof raw !== 'string') return Array.isArray(raw) ? raw : fallback;
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function newId_(prefix) {
  return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
