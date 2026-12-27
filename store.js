/* ============================================================
   THE CIRCLE — store & shared helpers
   DB is persisted to localStorage so the Circle remembers you
   between visits (very 2005: \u201Ckeep me logged in\u201D).
   ============================================================ */

const DB_KEY = 'circle_db_v2';
const SESSION_KEY = 'circle_session_v2';
let DB = null;

function clone(obj){ return JSON.parse(JSON.stringify(obj)); }

function loadDB(){
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw){
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.version === 2 || parsed.version === 3) && parsed.users && parsed.users.length){
        DB = enrichDB(parsed);
        saveDB();
        return DB;
      }
    }
  } catch(e){ /* corrupted storage falls through to a fresh seed */ }
  DB = createSeedData();
  saveDB();
  return DB;
}

function enrichDB(db){
  const defaults = { postsCreated:0, likesGiven:0, pokesSent:0, friendsAdded:0, messagesSent:0,
                     pollsVoted:0, photosUploaded:0, photosLiked:0, guestbookSigned:0, musicLikes:0 };
  db.stats = Object.assign({}, defaults, db.stats || {});
  db.earned = db.earned || [];
  db.settings = Object.assign({ notifications:true, sounds:true, showOnline:true }, db.settings || {});
  db.admin = Object.assign({ registrationOpen:true, maintenance:false }, db.admin || {});
  db.guestbook = db.guestbook || {};
  db.users.forEach(function(u){
    u.badges = u.badges || [];
    u.pokesReceived = u.pokesReceived || 0;
    if (!db.guestbook[u.id]) db.guestbook[u.id] = [];
  });
  db.posts.forEach(function(p){ p.comments = p.comments || []; p.likes = p.likes || 0; p.shares = p.shares || 0; });
  db.version = 3;
  db.stories = db.stories || [];
  db.storySettings = Object.assign({ whoCanView:'friends', allowReplies:true, autoArchive:true, closeFriends:[] }, db.storySettings || {});
  db.users.forEach(function(u){
    if (u.avatarUrl === undefined) u.avatarUrl = null;
    u.closeFriends = u.closeFriends || [];
    if (u.grade === undefined) u.grade = '';
    if (!u.eduVisibility) u.eduVisibility = 'friends';
  });
  db.stories.forEach(function(st){
    st.viewedBy = st.viewedBy || [];
    st.likedBy = st.likedBy || [];
    st.closeFriends = st.closeFriends || [];
    st.privacy = st.privacy || 'friends';
    st.type = st.type || 'photo';
    st.duration = st.duration || (st.type === 'video' ? 9 : 5);
    if (!st.createdAt) st.createdAt = Date.now();
    if (!st.expiresAt) st.expiresAt = st.createdAt + 24 * 3600e3;
  });
  db.conversations.forEach(function(c){
    (c.messages || []).forEach(function(m){
      m.kind = m.kind || 'text';
      m.reactions = m.reactions || [];
      if (!m.readBy){
        if (c.type === 'group') m.readBy = [m.from];
        else if (m.from === db.meId) m.readBy = [db.meId];
        else m.readBy = [db.meId]; // incoming seed messages have been seen in the list view
      }
    });
  });
  return db;
}

function saveDB(){
  try { localStorage.setItem(DB_KEY, JSON.stringify(DB)); }
  catch(e){ console.warn('The Circle could not save (storage full?)', e); }
}

/* ---------- lookups ---------- */
function getUser(id){ return DB.users.find(function(u){ return u.id === id; }) || DB.users[0]; }
function me(){ return getUser(DB.meId); }
function friendUsers(){ return DB.users.filter(function(u){ return u.id !== DB.meId && u.relation === 'friend'; }); }
function incomingRequests(){ return DB.users.filter(function(u){ return u.relation === 'incoming'; }); }
function onlineUsers(){
  return DB.users.filter(function(u){ return u.id !== DB.meId && u.status === 'online' && !u.banned; });
}
function getConv(id){ return DB.conversations.find(function(c){ return c.id === id; }); }
function convTitle(conv){
  if (!conv) return '';
  if (conv.type === 'group') return conv.name || 'Group chat';
  const other = conv.userIds.map(getUser)[0];
  return other ? other.name : 'Unknown';
}
function convMemberNames(conv){
  return (conv.userIds || []).map(function(id){ return getUser(id).name; }).join(', ');
}
function lastMessage(conv){
  return conv.messages && conv.messages.length ? conv.messages[conv.messages.length - 1] : null;
}
function totalPollVotes(poll){
  return poll.options.reduce(function(s, o){ return s + o.votes; }, 0);
}
function effectivePoints(user){
  return user.id === DB.meId ? (user.points || 0) : (user.points || 0);
}
function unreadNotifications(){ return DB.notifications.filter(function(n){ return !n.read; }).length; }
function unreadMessages(){
  return DB.conversations.reduce(function(s, c){ return s + (c.unread || 0); }, 0);
}
function messageCountTotal(){
  return DB.conversations.reduce(function(s, c){ return s + c.messages.length; }, 0);
}

/* ---------- points & achievements ---------- */
function calcPoints(){
  const s = DB.stats;
  return 950 + s.postsCreated*30 + s.likesGiven*5 + s.pokesSent*10 + s.friendsAdded*50 +
         s.messagesSent*2 + s.pollsVoted*15 + s.photosUploaded*20 + s.photosLiked*8 +
         s.guestbookSigned*15 + s.musicLikes*5 + DB.earned.length*50;
}
function addPoints(n){ me().points = (me().points || 0) + n; }

/* ---------- ids, notifications ---------- */
function nextId(prefix){
  DB.counters = DB.counters || {};
  DB.counters[prefix] = (DB.counters[prefix] || 100) + 1;
  return prefix + '_' + DB.counters[prefix];
}
function addNotification(actorId, text, type, route){
  DB.notifications.unshift({
    id: nextId('n'), actorId: actorId, text: text, type: type || 'system',
    route: route || 'home', time: 'Just now', read: false
  });
}

/* ---------- text helpers ---------- */
function esc(s){
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function initialsFor(name){
  return String(name || '?').trim().split(/\s+/).map(function(w){ return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
}
function fmtTime(totalSeconds){
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const m = Math.floor(s / 60), r = s % 60;
  return m + ':' + (r < 10 ? '0' : '') + r;
}
function timeNowLabel(){
  try { return new Date().toLocaleTimeString([], { hour:'numeric', minute:'2-digit' }); }
  catch(e){ return 'Just now'; }
}
function statValue(key){
  if (key === 'points') return calcPoints();
  return DB.stats[key] || 0;
}
function isEarned(id){ return DB.earned.indexOf(id) !== -1; }

/* ---------- stories & DM helpers (added with Stories/DM features) ---------- */
function isStoryExpired(st){ return Date.now() >= (st.expiresAt || 0); }
function storyById(id){ return (DB.stories || []).find(function(x){ return x.id === id; }); }
function canViewStory(st, viewerId){
  if (!st || isStoryExpired(st)) return false;
  if (st.userId === viewerId) return true;
  const p = st.privacy || 'friends';
  if (p === 'private') return false;
  if (p === 'close') return (st.closeFriends || []).indexOf(viewerId) !== -1;
  const owner = getUser(st.userId);
  if (st.userId === DB.meId){
    const w = DB.storySettings.whoCanView || 'friends';
    if (w === 'everyone') return true;
    if (w === 'close') return (DB.storySettings.closeFriends || []).indexOf(viewerId) !== -1;
    return true; // friends (single-account app: viewer is a classmate friend)
  }
  return owner && owner.relation === 'friend';
}
function activeStoriesFor(userId){
  return (DB.stories || []).filter(function(st){
    return st.userId === userId && !isStoryExpired(st) && canViewStory(st, DB.meId === userId ? userId : DB.meId);
  }).sort(function(a,b){ return a.createdAt - b.createdAt; });
}
function myActiveStories(){
  return (DB.stories || []).filter(function(st){ return st.userId === DB.meId && !isStoryExpired(st); })
    .sort(function(a,b){ return a.createdAt - b.createdAt; });
}
function hasActiveStory(userId){
  if (userId === DB.meId) return myActiveStories().length > 0;
  return (DB.stories || []).some(function(st){ return st.userId === userId && !isStoryExpired(st) && canViewStory(st, DB.meId); });
}
function hasUnseenStory(userId){
  if (userId === DB.meId) return false;
  return (DB.stories || []).some(function(st){
    return st.userId === userId && !isStoryExpired(st) && canViewStory(st, DB.meId) && st.viewedBy.indexOf(DB.meId) === -1;
  });
}
function storyGroups(){
  // Groups of visible active stories, newest group first; own stories first.
  const byUser = {};
  (DB.stories || []).forEach(function(st){
    if (isStoryExpired(st)) return;
    if (st.userId !== DB.meId && !canViewStory(st, DB.meId)) return;
    (byUser[st.userId] = byUser[st.userId] || []).push(st);
  });
  return Object.keys(byUser).map(function(uid){
    const list = byUser[uid].sort(function(a,b){ return a.createdAt - b.createdAt; });
    return { userId: uid, stories: list, latest: list[list.length - 1],
             unseen: uid !== DB.meId && list.some(function(x){ return x.viewedBy.indexOf(DB.meId) === -1; }) };
  }).sort(function(a,b){
    if (a.userId === DB.meId) return -1;
    if (b.userId === DB.meId) return 1;
    return b.latest.createdAt - a.latest.createdAt;
  });
}
function storyTimeLabel(ts){
  const diff = Math.max(0, Date.now() - ts);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return mins + 'm';
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + 'h';
  return Math.floor(hrs / 24) + 'd';
}
function archivedMyStories(){
  return (DB.stories || []).filter(function(st){ return st.userId === DB.meId && isStoryExpired(st); })
    .sort(function(a,b){ return b.createdAt - a.createdAt; });
}
function convPreviewText(conv){
  const last = lastMessage(conv);
  if (!last) return 'Say hello!';
  let t = '';
  if (last.kind === 'image') t = '📷 Photo';
  else if (last.kind === 'gif'){ const g = (typeof GIF_DEFS !== 'undefined' ? GIF_DEFS : []).find(function(x){ return x.id === last.gifId; }); t = 'GIF · ' + (g ? g.label : 'GIF'); }
  else if (last.kind === 'scene') t = '📷 ' + (last.sceneLabel || 'Photo');
  else t = last.text || '';
  return (last.from === DB.meId ? 'You: ' : '') + t;
}
function gifById(id){
  return (typeof GIF_DEFS !== 'undefined' ? GIF_DEFS : []).find(function(g){ return g.id === id; }) || null;
}
