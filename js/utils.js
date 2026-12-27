export const PRESET_TAGS = [
  '親子友善',
  '好停車',
  '室內雨備',
  '有包廂',
  '戶外踏青',
  '長輩友善',
  '毛孩友善',
  '需提早訂位',
];

export const TAIWAN_CITIES = [
  '台北市',
  '新北市',
  '基隆市',
  '桃園市',
  '新竹市',
  '新竹縣',
  '苗栗縣',
  '台中市',
  '彰化縣',
  '南投縣',
  '雲林縣',
  '嘉義市',
  '嘉義縣',
  '台南市',
  '高雄市',
  '屏東縣',
  '宜蘭縣',
  '花蓮縣',
  '台東縣',
  '澎湖縣',
  '金門縣',
  '連江縣',
];

export const FAMILY_COLORS = [
  '#D96B43',
  '#4B7D59',
  '#DF9A2D',
  '#5A7FA6',
  '#9C6B9E',
  '#C85C6E',
  '#3E8E8E',
  '#B97A45',
  '#6E7F52',
];

export const RANK_POINTS = [3, 2, 1];
export const RANK_MEDALS = ['🥇', '🥈', '🥉'];
export const DECLINE_MARKER = '__DECLINE__';
export const INTEREST_EVENT_ID = '__interest__';

export function getReviewRatings(ratings) {
  return (Array.isArray(ratings) ? ratings : []).filter((r) => r.eventId !== INTEREST_EVENT_ID);
}

export function getProposalStatus(proposal, events = []) {
  const closedEvent = (events || []).find(
    (e) => e.status === 'closed' && e.settledProposalId === proposal.id
  );
  if (closedEvent) {
    return {
      key: 'confirmed',
      label: '出團',
      step: 3,
      badgeClass: 'badge-open',
      eventId: closedEvent.id,
    };
  }
  const openEvent = (events || []).find(
    (e) => e.status === 'open' && Array.isArray(e.candidateIds) && e.candidateIds.includes(proposal.id)
  );
  if (openEvent) {
    return {
      key: 'discussing',
      label: '討論時間與地點',
      step: 2,
      badgeClass: 'badge-visited',
      eventId: openEvent.id,
    };
  }
  return {
    key: 'proposing',
    label: '提案中',
    step: 1,
    badgeClass: 'badge-closed',
    eventId: '',
  };
}

export function getProposalMemberInterest(proposal, memberId) {
  const rec = (Array.isArray(proposal?.ratings) ? proposal.ratings : []).find(
    (r) => r.eventId === INTEREST_EVENT_ID && r.memberId === memberId
  );
  if (!rec) return '';
  return Number(rec.stars) >= 3 ? 'interested' : 'not_interested';
}

export function getProposalInterestSummary(proposal, families) {
  const members = getAllMembers(families);
  const interestedMembers = [];
  const notInterestedMembers = [];
  const interestedFamilyIds = new Set();

  members.forEach((m) => {
    const st = getProposalMemberInterest(proposal, m.id);
    if (st === 'interested') {
      interestedMembers.push(m);
      interestedFamilyIds.add(m.familyId);
    } else if (st === 'not_interested') {
      notInterestedMembers.push(m);
    }
  });

  const interestedFamilies = (families || []).filter((f) => interestedFamilyIds.has(f.id));
  return {
    interestedMembers,
    notInterestedMembers,
    interestedFamilies,
    interestedFamilyIds: Array.from(interestedFamilyIds),
  };
}

export function getMemberVoteStatus(eventId, votes, memberId) {
  const v = (votes || []).find((x) => x.eventId === eventId && x.memberId === memberId);
  if (!v) return 'pending';
  const ranked = Array.isArray(v.rankedIds) ? v.rankedIds : [];
  if (ranked.length === 1 && ranked[0] === DECLINE_MARKER) return 'declined';
  if (ranked.length > 0 || (Array.isArray(v.availableDates) && v.availableDates.length > 0)) return 'joined';
  return 'pending';
}

export function getEventParticipationCounts(eventId, families, votes, allowedFamilyIds = []) {
  const eligibleFamilies = allowedFamilyIds && allowedFamilyIds.length > 0
    ? (families || []).filter((f) => allowedFamilyIds.includes(f.id))
    : (families || []);
  const members = getAllMembers(eligibleFamilies);
  let joined = 0;
  let declined = 0;
  members.forEach((m) => {
    const st = getMemberVoteStatus(eventId, votes, m.id);
    if (st === 'joined') joined += 1;
    else if (st === 'declined') declined += 1;
  });
  return {
    total: members.length,
    joined,
    declined,
    responded: joined + declined,
    pending: members.length - joined - declined,
    eligibleFamilies,
  };
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeUrl(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s) || /^data:image\//i.test(s)) return s;
  return 'https://' + s;
}

export function formatShortTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${m}/${day} ${hh}:${mm}`;
}

export function typeLabel(type) {
  return type === 'outing' ? '出遊' : '聚餐';
}

export function typeEmoji(type) {
  return type === 'outing' ? '🏕️' : '🍽️';
}

const PARENT_MARKER_RE = /\[\[parent:([^\]]+)\]\]\r?\n?/g;
const ALLOWED_MARKER_RE = /\[\[allowed:([^\]]+)\]\]\r?\n?/g;
const MODE_MARKER_RE = /\[\[mode:([^\]]+)\]\]\r?\n?/g;

export function parseEventNote(rawNote) {
  let str = String(rawNote || '');
  let parentEventId = '';
  let allowedFamilyIds = [];
  let voteMode = 'checkbox'; // 預設直覺複選（勾選都可以）；選填 'rank' 為前 3 志願計分
  str = str.replace(PARENT_MARKER_RE, (_, val) => {
    parentEventId = val.trim();
    return '';
  });
  str = str.replace(ALLOWED_MARKER_RE, (_, val) => {
    allowedFamilyIds = val.split(',').map((s) => s.trim()).filter(Boolean);
    return '';
  });
  str = str.replace(MODE_MARKER_RE, (_, val) => {
    if (val.trim() === 'rank') voteMode = 'rank';
    return '';
  });
  return { parentEventId, allowedFamilyIds, voteMode, note: str.trim() };
}

export function encodeEventNote(parentEventId, cleanNote, allowedFamilyIds = [], voteMode = 'checkbox') {
  const parts = [];
  const pid = String(parentEventId || '').trim();
  if (pid) parts.push(`[[parent:${pid}]]`);
  const allowed = Array.isArray(allowedFamilyIds) ? allowedFamilyIds.filter(Boolean) : [];
  if (allowed.length > 0) parts.push(`[[allowed:${allowed.join(',')}]]`);
  if (voteMode === 'rank') parts.push('[[mode:rank]]');
  const note = String(cleanNote || '').trim();
  if (note) parts.push(note);
  return parts.join('\n');
}

const WHEN_MARKER_RE = /\[\[when:([^\]]+)\]\]\r?\n?/g;
const ACTIVE_PROPOSAL_MARKER_RE = /\[\[proposal\]\]\r?\n?/g;

export function parseProposalNote(rawNote) {
  let str = String(rawNote || '');
  let whenText = '';
  let isActiveProposal = false;
  str = str.replace(ACTIVE_PROPOSAL_MARKER_RE, () => {
    isActiveProposal = true;
    return '';
  });
  str = str.replace(WHEN_MARKER_RE, (_, val) => {
    whenText = val.trim();
    return '';
  });
  return { whenText, isActiveProposal, note: str.trim() };
}

export function encodeProposalNote(whenText, cleanNote, isActiveProposal = false) {
  const parts = [];
  if (isActiveProposal) parts.push('[[proposal]]');
  const when = String(whenText || '').trim();
  if (when) parts.push(`[[when:${when}]]`);
  const note = String(cleanNote || '').trim();
  if (note) parts.push(note);
  return parts.join('\n');
}

const UPLOAD_MARKER_RE = /^\[\[upload:([^\]]+)\]\]\r?\n?/;

export function parseMemoryNote(rawNote) {
  const str = String(rawNote || '');
  const match = str.match(UPLOAD_MARKER_RE);
  if (!match) return { pcloudUploadUrl: '', note: str };
  return {
    pcloudUploadUrl: match[1].trim(),
    note: str.replace(UPLOAD_MARKER_RE, ''),
  };
}

export function encodeMemoryNote(pcloudUploadUrl, cleanNote) {
  const note = String(cleanNote || '').trim();
  const url = String(pcloudUploadUrl || '').trim();
  if (!url) return note;
  return note ? `[[upload:${url}]]\n${note}` : `[[upload:${url}]]`;
}

export function getAllMembers(families) {
  const list = [];
  (families || []).forEach((f) => {
    list.push({
      id: `${f.id}_dad`,
      familyId: f.id,
      familyName: f.name,
      color: f.color,
      role: 'dad',
      name: f.dadName || `${f.name}爸`,
      isAdmin: Boolean(f.dadIsAdmin),
    });
    list.push({
      id: `${f.id}_mom`,
      familyId: f.id,
      familyName: f.name,
      color: f.color,
      role: 'mom',
      name: f.momName || `${f.name}媽`,
      isAdmin: Boolean(f.momIsAdmin),
    });
  });
  return list;
}

export function getMemberById(families, memberId) {
  return getAllMembers(families).find((m) => m.id === memberId) || null;
}

export function memberDisplayName(families, memberId) {
  const m = getMemberById(families, memberId);
  if (!m) return '家人';
  if (m.name === '待定') {
    return `${m.familyName}${m.role === 'dad' ? '爸' : '媽'}(待定)`;
  }
  if (m.name === '爸爸' || m.name === '媽媽') {
    return `${m.familyName}${m.name}`;
  }
  return m.name;
}

export function averageRating(ratings) {
  const reviews = getReviewRatings(ratings);
  if (reviews.length === 0) return null;
  const sum = reviews.reduce((acc, r) => acc + (Number(r.stars) || 0), 0);
  return (sum / reviews.length).toFixed(1);
}

/**
 * 計算前 3 志願計分結果（3/2/1 分）
 * 同分優先比「第 1 志願票數」，再比「總入榜票數」
 */
export function computeEventScores(event, votes, proposals) {
  const eventVotes = (votes || []).filter((v) => v.eventId === event.id);
  const map = new Map();
  (event.candidateIds || []).forEach((pid) => {
    const prop = (proposals || []).find((p) => p.id === pid);
    if (!prop) return;
    map.set(pid, {
      proposal: prop,
      points: 0,
      firstCount: 0,
      secondCount: 0,
      thirdCount: 0,
      voters: [], // { memberId, rank }
    });
  });

  const { voteMode } = parseEventNote(event.note);
  const isRank = voteMode === 'rank';

  eventVotes.forEach((v) => {
    const picked = (v.rankedIds || []).filter((id) => id !== DECLINE_MARKER);
    const list = isRank ? picked.slice(0, 3) : picked;
    list.forEach((pid, idx) => {
      const entry = map.get(pid);
      if (!entry) return;
      entry.points += isRank ? (RANK_POINTS[idx] || 0) : 1;
      if (isRank && idx === 0) entry.firstCount += 1;
      if (isRank && idx === 1) entry.secondCount += 1;
      if (isRank && idx === 2) entry.thirdCount += 1;
      entry.voters.push({ memberId: v.memberId, rank: isRank ? idx + 1 : 0 });
    });
  });

  return Array.from(map.values()).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.firstCount !== a.firstCount) return b.firstCount - a.firstCount;
    return b.voters.length - a.voters.length;
  });
}

export function computeDateScores(event, votes) {
  const eventVotes = (votes || []).filter((v) => v.eventId === event.id);
  return (event.dateOptions || []).map((opt) => {
    const voters = eventVotes
      .filter((v) => Array.isArray(v.availableDates) && v.availableDates.includes(opt))
      .map((v) => v.memberId);
    return { option: opt, count: voters.length, voters };
  }).sort((a, b) => b.count - a.count);
}

export function getShareUrl() {
  const url = new URL(window.location.href);
  url.hash = '';
  return url.toString();
}

export function buildLineInviteText(event, proposals) {
  const cands = (event.candidateIds || [])
    .map((id, i) => {
      const p = proposals.find((x) => x.id === id);
      return p ? `${i + 1}. ${p.title}${p.region ? `（${p.region}）` : ''}` : null;
    })
    .filter(Boolean)
    .join('\n');

  const dateInfo = event.fixedDate
    ? `📅 預計日期：${event.fixedDate}`
    : event.dateOptions?.length
      ? `📅 候選日期（一起投票）：${event.dateOptions.join('、')}`
      : '📅 日期待定';

  return [
    `📢【我們這幾家】${event.title} 投票開跑！`,
    `${typeEmoji(event.type)} 類型：${typeLabel(event.type)}`,
    dateInfo,
    event.deadline ? `⏰ 截止時間：${event.deadline}` : '',
    '',
    '📍 目前候選地點（點選前 3 志願計分）：',
    cands || '（尚未加入候選地點）',
    '',
    `👉 快來投票：${getShareUrl()}`,
  ].filter((l) => l !== '').join('\n');
}

export function buildLineNudgeText(event, families, votes) {
  const { allowedFamilyIds } = parseEventNote(event.note);
  const counts = getEventParticipationCounts(event.id, families, votes, allowedFamilyIds);
  const members = getAllMembers(counts.eligibleFamilies);
  const pending = members.filter((m) => getMemberVoteStatus(event.id, votes, m.id) === 'pending');
  if (pending.length === 0) {
    return `🎉【我們這幾家】${event.title} 全部有興趣的爸媽都完成回覆囉（參加 ${counts.joined} / 不參加 ${counts.declined}）！可以準備開票定案啦～\n👉 ${getShareUrl()}`;
  }
  const pendingNames = pending.map((m) => memberDisplayName(families, m.id)).join('、');
  return [
    `⏰【催票提醒】「${event.title}」還差以下幾位大人還沒回覆喔：`,
    `👉 ${pendingNames}`,
    `目前已回覆：${counts.responded} / ${counts.total} 人（參加 ${counts.joined}・不參加 ${counts.declined}）`,
    event.deadline ? `截止時間：${event.deadline}` : '',
    '',
    `快來選擇是否參加＆投票：${getShareUrl()}`,
  ].filter(Boolean).join('\n');
}

export function buildLineSettledText(event, proposals, families, rsvps) {
  const winner = proposals.find((p) => p.id === event.settledProposalId);
  const eventRsvps = rsvps.filter((r) => r.eventId === event.id);
  let totalAdults = 0;
  let totalKids = 0;
  const rsvpLines = families.map((f) => {
    const r = eventRsvps.find((x) => x.familyId === f.id);
    if (!r) return `・${f.name}：尚未登記`;
    totalAdults += r.adults;
    totalKids += r.kids;
    return `・${f.name}：${r.adults} 大 ${r.kids} 小${r.note ? `（${r.note}）` : ''}`;
  });

  return [
    `🎉【我們這幾家】${event.title} 定案啦！`,
    `🏆 最終地點：${winner ? winner.title : '未指定'}${winner?.region ? `（${winner.region}）` : ''}`,
    winner?.mapUrl ? `📍 地圖：${winner.mapUrl}` : '',
    `📅 日期：${event.settledDate || event.fixedDate || '待定'}`,
    '',
    `👨‍👩‍👧‍👦 出席人數統計（共 ${totalAdults} 大 ${totalKids} 小，合計 ${totalAdults + totalKids} 人）：`,
    ...rsvpLines,
    '',
    `👉 查看詳情／更新人數：${getShareUrl()}`,
  ].filter((l) => l !== '').join('\n');
}

function parseCalendarDateRange(dateStr, fallbackTitle = '') {
  const raw = String(dateStr || '').trim();
  if (!raw) return '';

  const pad2 = (n) => String(n).padStart(2, '0');
  const fmtYmd = (d) => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;

  // 支援多日行程區間（例如：2027/2/27 (六) ～ 2027/3/1 (一)（3天））
  const rangeParts = raw.split(/[～~]/);
  if (rangeParts.length === 2) {
    const startMatch = rangeParts[0].match(/(20\d{2})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
    const endMatch = rangeParts[1].match(/(20\d{2})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
    if (startMatch && endMatch) {
      const sDate = new Date(Number(startMatch[1]), Number(startMatch[2]) - 1, Number(startMatch[3]));
      const eDate = new Date(Number(endMatch[1]), Number(endMatch[2]) - 1, Number(endMatch[3]) + 1);
      if (eDate > sDate) return `${fmtYmd(sDate)}/${fmtYmd(eDate)}`;
    }
  }

  let year;
  let month;
  let day;

  // 支援 YYYY-MM-DD 或 YYYY/MM/DD
  const fullMatch = raw.match(/(20\d{2})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
  if (fullMatch) {
    year = Number(fullMatch[1]);
    month = Number(fullMatch[2]);
    day = Number(fullMatch[3]);
  } else {
    // 支援 M/D 或 M月D日（從活動標題抓年份，否則預設今年/明年）
    const mdMatch = raw.match(/(\d{1,2})[/\-月](\d{1,2})/);
    if (!mdMatch) return '';
    month = Number(mdMatch[1]);
    day = Number(mdMatch[2]);
    const titleYear = String(fallbackTitle || '').match(/(20\d{2})/);
    if (titleYear) {
      year = Number(titleYear[1]);
    } else {
      const now = new Date();
      year = now.getFullYear();
      if (month < now.getMonth() + 1) year += 1;
    }
  }

  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return '';

  const ymd = `${year}${pad2(month)}${pad2(day)}`;

  // 偵測具體時間（例如 11:30）或餐期關鍵字（午餐／晚餐／上午／下午）
  const timeMatch = raw.match(/(\d{1,2}):(\d{2})/);
  let startHour = null;
  let startMin = 0;
  let durationHours = 2.5;

  if (timeMatch) {
    startHour = Number(timeMatch[1]);
    startMin = Number(timeMatch[2]);
  } else if (/早午餐|brunch/i.test(raw)) {
    startHour = 10;
    startMin = 30;
  } else if (/午餐|中午/.test(raw)) {
    startHour = 12;
  } else if (/下午茶|下午/.test(raw)) {
    startHour = 14;
  } else if (/晚餐|晚上/.test(raw)) {
    startHour = 18;
  } else if (/上午|早上/.test(raw)) {
    startHour = 9;
    durationHours = 3;
  }

  if (startHour !== null && startHour >= 0 && startHour <= 23) {
    const startDate = new Date(year, month - 1, day, startHour, startMin, 0);
    const endDate = new Date(startDate.getTime() + durationHours * 60 * 60 * 1000);
    const fmtLocal = (d) =>
      `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}00`;
    return `${fmtLocal(startDate)}/${fmtLocal(endDate)}`;
  }

  // 未指定時段或「全天」→ 全天行程（結束日為隔天）
  const nextDay = new Date(year, month - 1, day + 1);
  const nextYmd = `${nextDay.getFullYear()}${pad2(nextDay.getMonth() + 1)}${pad2(nextDay.getDate())}`;
  return `${ymd}/${nextYmd}`;
}

export function buildGoogleCalendarUrl(event, proposals, families, rsvps) {
  const winner = (proposals || []).find((p) => p.id === event.settledProposalId);
  const title = winner
    ? `【我們這幾家】${event.title}（${winner.title}）`
    : `【我們這幾家】${event.title}`;

  const location = winner
    ? [winner.title, winner.region].filter(Boolean).join(' ')
    : '';

  const eventRsvps = (rsvps || []).filter((r) => r.eventId === event.id);
  const totalAdults = eventRsvps.reduce((s, r) => s + (r.adults || 0), 0);
  const totalKids = eventRsvps.reduce((s, r) => s + (r.kids || 0), 0);

  const { note: cleanNote } = parseEventNote(event.note);
  const detailsLines = [
    `類型：${typeLabel(event.type)}`,
    winner ? `地點：${winner.title}${winner.region ? `（${winner.region}）` : ''}` : '',
    winner?.mapUrl ? `Google 地圖：${winner.mapUrl}` : '',
    cleanNote ? `備註：${cleanNote}` : '',
    totalAdults + totalKids > 0 ? `目前登記人數：${totalAdults} 大 ${totalKids} 小（共 ${totalAdults + totalKids} 人）` : '',
    '',
    `我們這幾家連結：${getShareUrl()}`,
  ].filter((l) => l !== '');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    details: detailsLines.join('\n'),
    ctz: 'Asia/Taipei',
  });

  if (location) params.set('location', location);
  const dateRange = parseCalendarDateRange(event.settledDate || event.fixedDate, event.title);
  if (dateRange) params.set('dates', dateRange);

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {}
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(ta);
  return ok;
}

export function showToast(message, type = 'default') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 2600);
}
