// 內建溫暖插畫 SVG 範例圖（離線示範模式也能完美顯示，正式環境請貼入你的 pCloud 圖片直連網址）
function makeSamplePhoto(bg1, bg2, emoji, title, subtitle) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 540">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="540" fill="url(#g)"/>
    <circle cx="680" cy="110" r="85" fill="rgba(255,255,255,0.22)"/>
    <circle cx="130" cy="440" r="120" fill="rgba(255,255,255,0.14)"/>
    <text x="400" y="235" text-anchor="middle" font-size="112">${emoji}</text>
    <text x="400" y="335" text-anchor="middle" font-family="sans-serif" font-size="40" font-weight="700" fill="#FFFFFF">${title}</text>
    <text x="400" y="388" text-anchor="middle" font-family="sans-serif" font-size="24" fill="rgba(255,255,255,0.92)">${subtitle}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

export function createInitialDemoState() {
  return {
    appName: '我們這幾家',
    passcode: '8888',
    families: [
      { id: 'fam_1', name: '竣承家', color: '#D96B43', dadName: 'NELSON', momName: 'SUMMER', dadIsAdmin: true, momIsAdmin: false, order: 1 },
      { id: 'fam_2', name: '鯨魚家', color: '#4B7D59', dadName: '境余', momName: 'PEGGY', dadIsAdmin: false, momIsAdmin: false, order: 2 },
      { id: 'fam_3', name: '家祥家', color: '#DF9A2D', dadName: 'JUSTIN', momName: 'QUEENA', dadIsAdmin: false, momIsAdmin: false, order: 3 },
      { id: 'fam_4', name: '博仁家', color: '#5A7FA6', dadName: '博仁', momName: '待定', dadIsAdmin: false, momIsAdmin: false, order: 4 },
      { id: 'fam_5', name: '秉豪家', color: '#9C6B9E', dadName: '待定', momName: '待定', dadIsAdmin: false, momIsAdmin: false, order: 5 },
      { id: 'fam_6', name: '嘉毅家', color: '#C85C6E', dadName: '爸爸', momName: '媽媽', dadIsAdmin: false, momIsAdmin: false, order: 6 },
      { id: 'fam_7', name: '聖域家', color: '#3E8E8E', dadName: '爸爸', momName: '媽媽', dadIsAdmin: false, momIsAdmin: false, order: 7 },
      { id: 'fam_8', name: '芸綺家', color: '#B97A45', dadName: '爸爸', momName: '媽媽', dadIsAdmin: false, momIsAdmin: false, order: 8 },
      { id: 'fam_9', name: '志哲家', color: '#6E7F52', dadName: '爸爸', momName: '媽媽', dadIsAdmin: false, momIsAdmin: false, order: 9 },
    ],
    proposals: [
      {
        id: 'prop_1',
        title: '宜蘭礁溪・山林溫泉親子民宿包棟',
        type: 'outing',
        region: '宜蘭礁溪',
        mapUrl: 'https://maps.google.com/?q=宜蘭礁溪溫泉',
        budget: '$$$',
        tags: ['親子友善', '好停車', '室內雨備', '有包廂'],
        note: '有超大草皮、戲水池跟兒童遊戲室，我們這幾家剛好包棟，晚上可以一起烤肉聊天！',
        imageUrl: makeSamplePhoto('#588B68', '#3B6649', '🏡', '礁溪溫泉包棟', '草皮戲水池・三家剛剛好'),
        createdBy: 'fam_1_mom',
        createdAt: '2026-12-10T10:00:00Z',
        lastVisitedDate: '',
        ratings: [],
      },
      {
        id: 'prop_2',
        title: '苗栗飛牛牧場 + 大湖採草莓一日遊',
        type: 'outing',
        region: '苗栗通霄／大湖',
        mapUrl: 'https://maps.google.com/?q=飛牛牧場',
        budget: '$$',
        tags: ['親子友善', '戶外踏青', '好停車'],
        note: '小朋友可以餵小羊喝奶跟做牛奶冰淇淋，回程順路採草莓，車程約 1.5 小時。',
        imageUrl: makeSamplePhoto('#6BA165', '#477B4A', '🍓', '飛牛牧場＆採草莓', '餵小羊・冬季限定草莓季'),
        createdBy: 'fam_2_dad',
        createdAt: '2026-12-12T14:20:00Z',
        lastVisitedDate: '',
        ratings: [],
      },
      {
        id: 'prop_3',
        title: '大直典華・粵式港點大圓桌包廂',
        type: 'dining',
        region: '台北中山',
        mapUrl: 'https://maps.google.com/?q=台北大直港點',
        budget: '$$',
        tags: ['有包廂', '長輩友善', '室內雨備', '好停車'],
        note: '地下室好停車、包廂隔音好，小孩跑動不尷尬，烤鴨跟流沙包評價都很高！',
        imageUrl: makeSamplePhoto('#D97848', '#B8542D', '🥟', '大直港點大包廂', '烤鴨三吃・小孩友善好停車'),
        createdBy: 'fam_3_mom',
        createdAt: '2026-12-15T09:15:00Z',
        lastVisitedDate: '',
        ratings: [],
      },
      {
        id: 'prop_4',
        title: '新竹綠世界生態農場',
        type: 'outing',
        region: '新竹北埔',
        mapUrl: 'https://maps.google.com/?q=綠世界生態農場',
        budget: '$$',
        tags: ['親子友善', '戶外踏青', '好停車'],
        note: '看草泥馬散步超療癒，園區有接駁車長輩也不會走太累。',
        imageUrl: makeSamplePhoto('#4E8E76', '#336755', '🦙', '綠世界生態農場', '草泥馬散步・北埔老街順遊'),
        createdBy: 'fam_2_mom',
        createdAt: '2026-10-05T08:30:00Z',
        lastVisitedDate: '2026-11-15',
        ratings: [
          { memberId: 'fam_1_dad', stars: 5, note: '草泥馬超可愛，中午在北埔老街吃客家菜很讚！', eventId: 'evt_past_1', createdAt: '2026-11-16T10:00:00Z' },
          { memberId: 'fam_2_mom', stars: 4, note: '園區大很放電，但建議早點出門避開塞車。', eventId: 'evt_past_1', createdAt: '2026-11-16T11:20:00Z' },
        ],
      },
    ],
    proposalComments: [
      { id: 'pc_1', proposalId: 'prop_1', memberId: 'fam_2_mom', text: '這間我有看過！房間都有湯屋，下雨也不怕沒地方玩～', createdAt: '2026-12-11T09:00:00Z' },
      { id: 'pc_2', proposalId: 'prop_2', memberId: 'fam_3_dad', text: '一月剛好是草莓盛產季，小朋友一定超開心！', createdAt: '2026-12-13T12:10:00Z' },
    ],
    events: [
      {
        id: 'evt_active_1',
        title: '2027 一月寒假前家族聚會',
        type: 'outing',
        status: 'open',
        fixedDate: '',
        dateOptions: ['1/16 (六) 全天', '1/17 (日) 全天', '1/23 (六) 全天'],
        candidateIds: ['prop_1', 'prop_2', 'prop_3'],
        deadline: '2027-01-03 21:00',
        createdBy: 'fam_1_dad',
        createdAt: '2026-12-20T08:00:00Z',
        settledProposalId: '',
        settledDate: '',
        settledAt: '',
        note: '大家先選有空的週末，再點選最想去的「前 3 志願」喔！投完就能看到目前分數～',
      },
      {
        id: 'evt_past_1',
        title: '2026 十一月秋遊小旅行',
        type: 'outing',
        status: 'closed',
        fixedDate: '2026-11-15',
        dateOptions: [],
        candidateIds: ['prop_4', 'prop_3'],
        deadline: '2026-11-01',
        createdBy: 'fam_2_dad',
        createdAt: '2026-10-20T09:00:00Z',
        settledProposalId: 'prop_4',
        settledDate: '2026-11-15 (日)',
        settledAt: '2026-11-02T12:00:00Z',
        note: '秋高氣爽帶小孩去放電，中午順遊北埔老街！',
      },
    ],
    votes: [
      // 目前有 3 位爸媽已投票（王媽、林爸、陳媽）；若用王爸登入可體驗「投完才看戰況」！
      {
        id: 'evt_active_1__fam_1_mom',
        eventId: 'evt_active_1',
        memberId: 'fam_1_mom',
        rankedIds: ['prop_1', 'prop_2', 'prop_3'],
        availableDates: ['1/16 (六) 全天', '1/23 (六) 全天'],
        updatedAt: '2026-12-21T10:30:00Z',
      },
      {
        id: 'evt_active_1__fam_2_dad',
        eventId: 'evt_active_1',
        memberId: 'fam_2_dad',
        rankedIds: ['prop_2', 'prop_1', 'prop_3'],
        availableDates: ['1/16 (六) 全天', '1/17 (日) 全天'],
        updatedAt: '2026-12-22T09:15:00Z',
      },
      {
        id: 'evt_active_1__fam_3_mom',
        eventId: 'evt_active_1',
        memberId: 'fam_3_mom',
        rankedIds: ['prop_3', 'prop_1'],
        availableDates: ['1/16 (六) 全天', '1/23 (六) 全天'],
        updatedAt: '2026-12-23T14:00:00Z',
      },
      // 已結束活動票數
      {
        id: 'evt_past_1__fam_1_dad',
        eventId: 'evt_past_1',
        memberId: 'fam_1_dad',
        rankedIds: ['prop_4', 'prop_3'],
        availableDates: [],
        updatedAt: '2026-10-25T10:00:00Z',
      },
      {
        id: 'evt_past_1__fam_2_mom',
        eventId: 'evt_past_1',
        memberId: 'fam_2_mom',
        rankedIds: ['prop_4'],
        availableDates: [],
        updatedAt: '2026-10-26T11:00:00Z',
      },
    ],
    rsvps: [
      { id: 'evt_past_1__fam_1', eventId: 'evt_past_1', familyId: 'fam_1', adults: 2, kids: 2, note: '需要兒童座椅 1 張', updatedBy: 'fam_1_dad', updatedAt: '2026-11-05T08:00:00Z' },
      { id: 'evt_past_1__fam_2', eventId: 'evt_past_1', familyId: 'fam_2', adults: 2, kids: 1, note: '', updatedBy: 'fam_2_mom', updatedAt: '2026-11-05T09:00:00Z' },
      { id: 'evt_past_1__fam_3', eventId: 'evt_past_1', familyId: 'fam_3', adults: 2, kids: 2, note: '我們開休旅車可順便載推車', updatedBy: 'fam_3_dad', updatedAt: '2026-11-06T08:30:00Z' },
    ],
    memories: [
      {
        id: 'mem_1',
        title: '新竹綠世界草泥馬＆北埔老街秋遊',
        type: 'outing',
        date: '2026-11-15',
        location: '新竹北埔・綠世界生態農場',
        eventId: 'evt_past_1',
        pcloudAlbumUrl: 'https://u.pcloud.link/',
        familyIds: ['fam_1', 'fam_2', 'fam_3'],
        note: '天氣超好！五個小朋友追著草泥馬笑翻天，中午在北埔老街吃的客家小炒跟擂茶大受好評，完整高畫質原圖都放在 pCloud 相簿囉！',
        likes: ['fam_1_mom', 'fam_2_dad', 'fam_3_mom'],
        createdBy: 'fam_1_dad',
        createdAt: '2026-11-17T13:00:00Z',
      },
    ],
    memoryPhotos: [
      {
        id: 'pho_1',
        memoryId: 'mem_1',
        url: makeSamplePhoto('#589477', '#386A53', '🦙', '草泥馬大遊行', '點開可以對這張照片按讚＆留言！'),
        caption: '下午 1 點草泥馬放風時間，小朋友全都看呆了！',
        likes: ['fam_1_mom', 'fam_2_mom', 'fam_3_dad'],
        addedBy: 'fam_1_dad',
        createdAt: '2026-11-17T13:01:00Z',
      },
      {
        id: 'pho_2',
        memoryId: 'mem_1',
        url: makeSamplePhoto('#DE8A4C', '#BA6231', '🍵', '北埔老街客家擂茶', '三家大合照・滿滿一桌菜'),
        caption: '大家輪流磨擂茶磨到手痠但超香～',
        likes: ['fam_2_dad', 'fam_3_mom'],
        addedBy: 'fam_2_mom',
        createdAt: '2026-11-17T13:05:00Z',
      },
      {
        id: 'pho_3',
        memoryId: 'mem_1',
        url: makeSamplePhoto('#E5A645', '#C27E24', '👨‍👩‍👧‍👦', '大草皮夕陽合照', '這張超適合洗出來！'),
        caption: '回程前在入口大草皮的大合照，夕陽光線剛剛好。',
        likes: ['fam_1_dad', 'fam_1_mom', 'fam_2_dad', 'fam_3_mom'],
        addedBy: 'fam_1_dad',
        createdAt: '2026-11-17T13:10:00Z',
      },
    ],
    memoryComments: [
      { id: 'mc_1', memoryId: 'mem_1', photoId: '', memberId: 'fam_2_mom', text: '感謝 NELSON 整理 pCloud 原圖，下載超方便！下次再約！', createdAt: '2026-11-17T14:20:00Z' },
      { id: 'mc_2', memoryId: 'mem_1', photoId: 'pho_1', memberId: 'fam_3_mom', text: '這張弟弟的表情太經典了哈哈哈哈哈😂', createdAt: '2026-11-17T14:25:00Z' },
      { id: 'mc_3', memoryId: 'mem_1', photoId: 'pho_3', memberId: 'fam_2_dad', text: '這張構圖超美，已存手機桌布！', createdAt: '2026-11-17T15:00:00Z' },
    ],
    syncedAt: new Date().toISOString(),
  };
}
