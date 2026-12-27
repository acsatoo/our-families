import { callApi } from './api.js';
import { getMemberById, showToast } from './utils.js';

const SESSION_KEY = 'our_families_session_v1';

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null') || { passcode: '', memberId: '' };
  } catch (_) {
    return { passcode: '', memberId: '' };
  }
}

export function saveSession(passcode, memberId) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ passcode, memberId }));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

const initialSession = loadSession();

export const store = {
  passcode: initialSession.passcode || '',
  memberId: initialSession.memberId || '',
  data: null,
  activeTab: 'events', // events (活動提案) | proposals (許願池) | memories | settings
  eventFilter: 'discussing', // proposing | discussing | confirmed (also accepts legacy open/closed)
  selectedEventId: '', // 空字串 = 精簡活動列表；有值 = 單一活動詳細頁
  manualBackToList: false, // 當只有 1 場進行中投票時預設自動展開，按返回列表後則維持收合
  proposalFilter: 'all', // all | dining | outing | unvisited
  proposalTag: '',
  syncing: false,
  // 每個活動尚未送出前的草稿選取狀態：{ [eventId]: { rsvpChoice: ''|'join'|'decline', rankedIds: [], availableDates: [], editing: false } }
  voteDrafts: {},
  // 目前開啟的燈箱：{ memoryId, photoIndex } | null
  lightbox: null,
  // 目前開啟的 Modal 名稱與資料
  modal: null,
  listeners: new Set(),

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  },

  notify() {
    this.listeners.forEach((fn) => fn());
  },

  getCurrentMember() {
    if (!this.data || !this.memberId) return null;
    return getMemberById(this.data.families, this.memberId);
  },

  isAdmin() {
    const m = this.getCurrentMember();
    return Boolean(m && m.isAdmin);
  },

  setTab(tab) {
    this.activeTab = tab;
    this.notify();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  openModal(type, props = {}) {
    this.modal = { type, ...props };
    this.notify();
  },

  closeModal() {
    this.modal = null;
    this.notify();
  },

  openLightbox(memoryId, photoIndex = 0) {
    this.lightbox = { memoryId, photoIndex };
    this.notify();
  },

  closeLightbox() {
    this.lightbox = null;
    this.notify();
  },

  async authenticate(passcode) {
    this.syncing = true;
    this.notify();
    try {
      const data = await callApi('auth', { passcode });
      this.passcode = passcode;
      this.data = data;
      // 檢查先前記憶的 memberId 是否仍在家庭名單內
      if (this.memberId && !getMemberById(data.families, this.memberId)) {
        this.memberId = '';
      }
      saveSession(this.passcode, this.memberId);
      return data;
    } finally {
      this.syncing = false;
      this.notify();
    }
  },

  selectMember(memberId) {
    this.memberId = memberId;
    saveSession(this.passcode, this.memberId);
    this.voteDrafts = {};
    this.notify();
  },

  logout() {
    this.passcode = '';
    this.memberId = '';
    this.data = null;
    this.voteDrafts = {};
    this.modal = null;
    this.lightbox = null;
    clearSession();
    this.notify();
  },

  async runAction(action, payload = {}, successMessage = '') {
    this.syncing = true;
    this.notify();
    try {
      const data = await callApi(action, {
        passcode: this.passcode,
        memberId: this.memberId,
        ...payload,
      });
      this.data = data;
      if (action === 'updatePasscode' && payload.newPasscode) {
        this.passcode = payload.newPasscode;
        saveSession(this.passcode, this.memberId);
      }
      if (successMessage) showToast(successMessage, 'success');
      return data;
    } catch (err) {
      showToast(err.message || '操作失敗，請稍後再試', 'error');
      throw err;
    } finally {
      this.syncing = false;
      this.notify();
    }
  },
};
