/* ============================================================
   THE CIRCLE — app controller
   Routing, auth, every click handler, the floating MSN-style
   messenger dock, toasts, modals, polls, music player and admin.
   Templates live in pages.js / components.js.
   ============================================================ */

const UIState = {
  feedFilter: 'all',
  feedLimit: 4,
  memberQuery: '',
  memberFilter: 'all',
  musicFilter: 'all',
  activeConv: 'c1',
  openChats: [],
  minimized: {},
  typing: {},
  drafts: {},
  composerPhoto: null,
  memoryPhoto: null,
  lightbox: null,
  picker: null,
  reactionFor: null,
  crop: null,
  storyCreate: null,
  storyViewer: null,
  storyTimer: null
};

const Player = { currentId: null, playing: false, progress: 0 };

let confirmCb = null;

function hasSession(){
  try { return !!localStorage.getItem(SESSION_KEY); } catch(e){ return false; }
}
function parseRoute(){
  let h = String(location.hash || '').replace(/^#\/?/, '');
  if (!h) h = 'home';
  const parts = h.split('/');
  return { name: parts[0] || 'home', param: parts[1] || null };
}
function $(sel){ return document.querySelector(sel); }

const ROUTE_TITLES = {
  home:'Home', profile:'Profile', friends:'Friends', members:'Classmates', messages:'Messages',
  notifications:'Notifications', memories:'Memories', stories:'Stories', settings:'Settings', about:'About Afterclass'
};
const NAV_KEY = { settings:'profile' };

function render(preserve){
  if (!hasSession()) return;
  const view = $('#view');
  if (!view) return;
  const scrollY = preserve ? window.scrollY : 0;
  const route = parseRoute();
  let html = '';
  switch (route.name){
    case 'profile':     html = Pages.profile(route.param || 'me'); break;
    case 'friends':     html = Pages.friends(); break;
    case 'members':     html = Pages.members(); break;
    case 'messages':    html = Pages.messages(route.param); break;
    case 'notifications': html = Pages.notifications(); break;
    case 'memories':    html = Pages.memories(route.param); break;
    case 'stories':     html = Pages.stories(); break;
    case 'about':       html = Pages.about(); break;
    case 'settings':    html = Pages.settings(); break;
    case 'polls': case 'fame': case 'music': case 'achievements': case 'admin':
      if (location.hash !== '#/home') location.hash = '#/home';
      html = Pages.home(); break;
    default:            html = Pages.home();
  }
  view.innerHTML = html;
  document.title = (ROUTE_TITLES[route.name] || 'afterclass.') + ' — afterclass.';
  const navKey = NAV_KEY[route.name] || route.name;
  document.querySelectorAll('[data-nav]').forEach(function(a){
    a.classList.toggle('active', a.getAttribute('data-nav') === navKey);
  });
  refreshHeader();
  updateBadges();
  renderDock();
  if (preserve) window.scrollTo(0, scrollY); else window.scrollTo(0, 0);
  setTimeout(scrollChatSurfaces, 0);
}

function rerender(preserve){ render(preserve !== false); }

function refreshHeader(){
  const u = me();
  const ha = $('#headerAvatar'); if (ha) ha.innerHTML = avatarHTML(u, 'av-32', true);
  const hn = $('#headerName'); if (hn) hn.textContent = u.name;
  const os = $('#ownStatus'); if (os) os.value = u.status;
  const sa = $('#startAvatar'); if (sa) sa.innerHTML = avatarHTML(u, 'av-32');
  const sn = $('#startName'); if (sn) sn.textContent = u.name;
  const fs = $('#footerStatus'); if (fs) fs.textContent = 'You appear ' + (STATUS_LABEL[u.status] || 'Offline') + ' • ' + friendUsers().length + ' friends';
}

function setBadge(id, count){
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = count > 0 ? count : '';
  el.classList.toggle('hidden', count <= 0);
}
function updateBadges(){
  setBadge('notifBadge', unreadNotifications());
  setBadge('msgBadge', unreadMessages());
  setBadge('friendBadge', incomingRequests().length);
  setBadge('mMsgBadge', unreadMessages());
  setBadge('mFriendBadge', incomingRequests().length);
}

function scrollChatSurfaces(){
  document.querySelectorAll('.chat-messages, .dock-messages').forEach(function(el){
    el.scrollTop = el.scrollHeight;
  });
}

function refreshChatSurfaces(){
  if (parseRoute().name === 'messages') render(true);
  else renderDock();
}

/* ---------- tiny UI feedback: MSN status popups ---------- */
function blip(freq){
  if (!DB.settings || !DB.settings.sounds) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = blip._ctx || (blip._ctx = new Ctx());
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq || 880;
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.18);
  } catch(e){ /* sound is a garnish, never a blocker */ }
}

/* ---------- messenger dock ---------- */
function dockMessagesHTML(conv){
  let html = conv.messages.map(function(m){ return messageBubbleHTML(conv, m, true); }).join('');
  if (UIState.typing[conv.id]){
    html += '<div class="msg other"><div class="m-bubble"><span class="typing"><i></i><i></i><i></i></span></div></div>';
  }
  return html || '<div class="msg-sys">Say hello to start chatting</div>';
}
function renderDock(){
  const dock = document.getElementById('dock');
  if (!dock) return;
  if (!hasSession()){ dock.innerHTML = ''; return; }
  dock.innerHTML = UIState.openChats.map(function(convId){
    const conv = getConv(convId);
    if (!conv) return '';
    const isGroup = conv.type === 'group';
    const other = isGroup ? null : getUser(conv.userIds[0]);
    const min = UIState.minimized[convId];
    const sub = other ? ' • ' + esc(STATUS_LABEL[other.status] || '') : ' • ' + conv.userIds.length + ' members';
    const draft = UIState.drafts['dock-' + convId] || '';
    return '<div class="dock-window' + (min ? ' min' : '') + '" id="dock-' + esc(convId) + '" data-chat="' + esc(convId) + '">' +
      '<div class="dock-hd">' +
        (other ? avatarHTML(other, 'av-24', true) : '<span class="avatar av-24 theme-gold">' + esc(initialsFor(convTitle(conv)).slice(0,1)) + '</span>') +
        '<span class="dh-name" title="' + esc(convTitle(conv) + sub) + '" onclick="App.toggleMinChat(\'' + convId + '\')">' + esc(convTitle(conv)) + sub + '</span>' +
        '<button type="button" title="Minimize" onclick="App.toggleMinChat(\'' + convId + '\',event)">_</button>' +
        '<button type="button" class="dh-close" title="Close" onclick="App.closeChat(\'' + convId + '\',event)">×</button>' +
      '</div>' +
      '<div class="dock-messages">' + dockMessagesHTML(conv) + '</div>' +
      '<div id="picker-dock-' + esc(convId) + '">' + Pages.pickerHTML(convId, 'dock') + '</div>' +
      '<form class="dock-inputbar" onsubmit="return App.dockSend(event,\'' + convId + '\')">' +
        '<button class="icon-btn" type="button" title="Emojis" onclick="App.togglePicker(\'' + convId + '\',\'emoji\',\'dock\')">☺</button>' +
        '<button class="btn btn-small" type="button" title="Send a GIF" onclick="App.togglePicker(\'' + convId + '\',\'gif\',\'dock\')">GIF</button>' +
        '<label class="icon-btn" for="dockFile-' + esc(convId) + '" title="Send a photo" style="cursor:pointer">❏</label>' +
        '<input type="file" hidden id="dockFile-' + esc(convId) + '" accept="image/*" onchange="App.sendImageFile(\'' + convId + '\',\'dock\',this)">' +
        '<input class="input" id="dockInput-' + esc(convId) + '" type="text" placeholder="Type a message…" autocomplete="off" value="' + esc(draft) + '" oninput="App.setDraft(\'dock-' + convId + '\',this.value)">' +
        '<button class="btn btn-primary btn-small" type="submit">Send</button>' +
      '</form></div>';
  }).join('');
  setTimeout(scrollChatSurfaces, 0);
}
function focusDock(convId){
  setTimeout(function(){
    const el = document.getElementById('dockInput-' + convId);
    if (el) el.focus();
  }, 40);
}

/* ================= App object (inline handlers call these) ================= */
function downscaleImageData(dataUrl, maxDim, cb){
  const img = new Image();
  img.onload = function(){
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    if (scale >= 1 && dataUrl.length < 450000){ cb(dataUrl); return; }
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(img.width * scale));
    cv.height = Math.max(1, Math.round(img.height * scale));
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    cb(cv.toDataURL('image/jpeg', 0.82));
  };
  img.onerror = function(){ cb(dataUrl); };
  img.src = dataUrl;
}

const App = {

  /* ---------- navigation ---------- */
  go: function(route){
    App.closeStart();
    const target = '#/' + route;
    if (location.hash === target) render(false);
    else location.hash = target;
  },
  toggleStart: function(e){
    if (e) e.stopPropagation();
    const m = document.getElementById('startMenu');
    if (m) m.classList.toggle('hidden');
  },
  closeStart: function(){
    const m = document.getElementById('startMenu');
    if (m) m.classList.add('hidden');
  },

  /* ---------- auth ---------- */
  showAuthTab: function(tab){
    const login = tab === 'login';
    document.getElementById('loginForm').classList.toggle('hidden', !login);
    document.getElementById('registerForm').classList.toggle('hidden', login);
    document.getElementById('tabLogin').classList.toggle('active', login);
    document.getElementById('tabRegister').classList.toggle('active', !login);
    ['forgotBox','resetBox'].forEach(function(id){ const el = document.getElementById(id); if (el) el.classList.add('hidden'); });
  },
  enterApp: function(){
    try { localStorage.setItem(SESSION_KEY, '1'); } catch(e){}
    document.getElementById('authRoot').style.display = 'none';
    document.getElementById('appRoot').style.display = '';
    document.body.classList.remove('auth-mode');
    document.body.classList.add('app-mode');
    if (!location.hash || location.hash === '#') location.hash = '#/home';
    render(false);
  },
  quickDemo: function(){
    const err = document.getElementById('loginError');
    if (err) err.textContent = '';
    App.hideNotice('loginSuccess');
    if (App.sb()){
      App.sb().auth.signInWithPassword({ email:'demo@afterclass.school', password:'password123' })
        .then(function(r){ if (r.error) throw r.error; return App.sbFetchAndApply(r.data.user); })
        .then(function(){ App.enterApp(); App.toast('Welcome back, ' + me().name.split(' ')[0] + '!', 'Everyone is right where you left it.', DB.meId, { route:'home', sound:true }); })
        .catch(function(e){ if (err) err.textContent = 'Demo account unavailable right now. (' + ((e && e.message) || 'error') + ')'; });
      return false;
    }
    App.api('/api/auth/login', { method:'POST', body:{ email:'demo@afterclass.school', password:'password123' } })
      .then(function(data){
        App.applyServerProfile(data);
        App.enterApp();
        App.toast('Welcome back, ' + me().name.split(' ')[0] + '!', 'Everyone is right where you left it.', DB.meId, { route:'home', sound:true });
      })
      .catch(function(e){
        if (err) err.textContent = e.network
          ? 'Cannot reach the server — is the backend running?'
          : 'Demo account unavailable right now. Run: npm run seed:demo';
      });
    return false;
  },
  doLogin: function(e){
    if (e) e.preventDefault();
    const emailEl = document.getElementById('loginEmail');
    const passEl = document.getElementById('loginPassword');
    const err = document.getElementById('loginError');
    const btn = document.querySelector('#loginForm button[type="submit"]');
    const email = emailEl.value.trim();
    const pass = passEl.value;
    err.textContent = '';
    App.hideNotice('loginSuccess');
    if (!email || !pass){ err.textContent = 'Enter your email and password.'; return false; }
    App.setBusy(btn, true, 'Logging in…');
    if (App.sb()){
      App.sb().auth.signInWithPassword({ email:email, password:pass })
        .then(function(r){ if (r.error) throw r.error; return App.sbFetchAndApply(r.data.user); })
        .then(function(){ App.enterApp(); App.toast('Welcome back!', 'Signed in as ' + me().name + '. Your feed missed you.', DB.meId, { route:'home', sound:true }); })
        .catch(function(e2){
          err.textContent = (e2 && e2.message && e2.message.indexOf('Email not confirmed') > -1)
            ? 'Please verify your email first — open the verification link we sent you, or resend it below.'
            : ((e2 && e2.message) || 'Sign-in failed. Please try again.');
        })
        .then(function(){ App.setBusy(btn, false); });
      return false;
    }
    App.api('/api/auth/login', { method:'POST', body:{ email:email, password:pass } })
      .then(function(data){
        App.applyServerProfile(data);
        App.enterApp();
        App.toast('Welcome back!', 'Signed in as ' + me().name + '. Your feed missed you.', DB.meId, { route:'home', sound:true });
      })
      .catch(function(e2){ err.textContent = e2.message || 'Sign-in failed. Please try again.'; })
      .then(function(){ App.setBusy(btn, false); });
    return false;
  },
  doRegister: function(e){
    if (e) e.preventDefault();
    const err = document.getElementById('regError');
    const btn = document.querySelector('#registerForm button[type="submit"]');
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const pass = document.getElementById('regPassword').value;
    const school = document.getElementById('regSchool').value.trim();
    const grade = document.getElementById('regGrade').value.trim();
    const year = document.getElementById('regYear').value.trim();
    const city = document.getElementById('regCity').value.trim();
    err.textContent = '';
    if (name.length < 2){ err.textContent = 'Please enter your full name.'; return false; }
    if (!email){ err.textContent = 'Please enter your email address.'; return false; }
    if (pass.length < 8){ err.textContent = 'Password needs at least 8 characters.'; return false; }
    App.setBusy(btn, true, 'Creating account…');
    if (App.sb()){
      App.sb().auth.signUp({ email:email, password:pass, options:{
        data:{ display_name:name, school:school, current_grade:grade, graduation_year:year, city:city, edu_visibility:'friends' },
        emailRedirectTo: location.origin + '/?auth_msg=verified'
      }}).then(function(r){
        if (r.error) throw r.error;
        if (r.data && r.data.session && r.data.user){
          return App.sbFetchAndApply(r.data.user, { display_name:name, school:school, current_grade:grade, graduation_year:year, city:city })
            .then(function(){
              App.enterApp();
              App.toast('Welcome to afterclass., ' + name.split(' ')[0] + '!', 'Your profile is ready. Go on — say hello.', null, { icon:'★', route:'profile/me', sound:true });
            });
        }
        document.getElementById('registerForm').reset();
        App.showAuthTab('login');
        const le = document.getElementById('loginEmail'); if (le) le.value = email;
        const lp = document.getElementById('loginPassword'); if (lp) lp.value = '';
        App.showNotice('loginSuccess', 'Account created! Check your email to verify your account, then sign in.');
      }).catch(function(e2){
        err.textContent = (e2 && e2.message && e2.message.indexOf('already registered') > -1)
          ? 'An account with this email already exists. Try signing in instead.'
          : ((e2 && e2.message) || 'Registration failed. Please try again.');
      }).then(function(){ App.setBusy(btn, false); });
      return false;
    }
    App.api('/api/auth/register', { method:'POST', body:{
      name:name, email:email, password:pass,
      school:school, currentGrade:grade, graduationYear:year, city:city,
      eduVisibility: (me() && me().eduVisibility) || 'friends'
    }})
      .then(function(){
        document.getElementById('registerForm').reset();
        App.showAuthTab('login');
        const loginEmail = document.getElementById('loginEmail');
        if (loginEmail) loginEmail.value = email;
        const loginPass = document.getElementById('loginPassword');
        if (loginPass) loginPass.value = '';
        App.showNotice('loginSuccess', 'Account created! Check your email to verify your account, then sign in.');
      })
      .catch(function(e2){ err.textContent = e2.message || 'Registration failed. Please try again.'; })
      .then(function(){ App.setBusy(btn, false); });
    return false;
  },
  logout: function(){
    const finish = function(){
      try { localStorage.removeItem(SESSION_KEY); } catch(e){}
      UIState.openChats = [];
      App.closeModal();
      App.closeStart();
      const dock = document.getElementById('dock'); if (dock) dock.innerHTML = '';
      const toasts = document.getElementById('toasts'); if (toasts) toasts.innerHTML = '';
      document.getElementById('appRoot').style.display = 'none';
      document.getElementById('authRoot').style.display = '';
      document.body.classList.add('auth-mode');
      document.body.classList.remove('app-mode');
      App.showAuthTab('login');
    };
    if (App.sb()){
      App.sb().auth.signOut().then(finish, finish);
      return false;
    }
    App.api('/api/auth/logout', { method:'POST', body:{} }).then(finish, finish);
    return false;
  },

  /* ---------- header ---------- */
  headerSearch: function(e){
    e.preventDefault();
    const q = document.getElementById('globalSearch').value.trim();
    UIState.memberQuery = q;
    UIState.memberFilter = 'all';
    if (parseRoute().name === 'members') render(false);
    else location.hash = '#/members';
    return false;
  },
  setOwnStatus: function(v){
    me().status = v;
    saveDB();
    refreshHeader();
    App.toast('Status updated', 'You now appear as ' + (STATUS_LABEL[v] || v) + ' to afterclass..', null, { icon:'●', route:'messages' });
    if (parseRoute().name === 'settings'){
      const sel = document.getElementById('setStatus'); if (sel) sel.value = v;
    }
  },

  /* ---------- toast & modal ---------- */
  toast: function(title, body, actorId, opts){
    opts = opts || {};
    const box = document.getElementById('toasts');
    if (!box) return;
    while (box.children.length >= 4) box.removeChild(box.firstElementChild);
    const actor = actorId ? getUser(actorId) : null;
    const avatar = actor
      ? '<span class="' + (opts.poke ? 'poke-anim' : '') + '" style="display:inline-flex">' + avatarHTML(actor, 'av-40') + '</span>'
      : '<span class="avatar av-40 theme-gold">' + esc(opts.icon || '★') + '</span>';
    const click = opts.route ? ' onclick="App.toastGo(\'' + esc(opts.route) + '\',this)"' : '';
    box.insertAdjacentHTML('beforeend',
      '<div class="toast ' + (opts.cls || '') + '"' + click + '>' +
        '<div class="toast-hd"><span>◉ afterclass. Messenger</span>' +
        '<button type="button" title="Dismiss" onclick="event.stopPropagation();App.dismissToast(this)">×</button></div>' +
        '<div class="toast-bd">' + avatar + '<div style="min-width:0">' +
          '<div class="t-title">' + esc(title) + '</div><div class="t-body">' + esc(body) + '</div>' +
        '</div></div></div>');
    const el = box.lastElementChild;
    if (opts.sound) blip(opts.cls === 'toast-achv' ? 1175 : 880);
    setTimeout(function(){ if (el && el.parentNode) App.dismissToast(el); }, 5200);
  },
  dismissToast: function(el){
    const t = el && el.closest ? el.closest('.toast') : el;
    if (!t || t.classList.contains('leaving')) return;
    t.classList.add('leaving');
    setTimeout(function(){ if (t.parentNode) t.parentNode.removeChild(t); }, 300);
  },
  toastGo: function(route, el){
    if (el) App.dismissToast(el);
    const target = '#/' + route;
    if (location.hash === target) render(false);
    else location.hash = target;
  },
  xpHead: function(title){
    return '<div class="xp-titlebar"><span class="xp-title-left"><span class="xp-app-icon">◉</span>' + esc(title) + '</span>' +
      '<span class="xp-title-btns"><span>_</span><span>□</span><span class="xp-close" style="cursor:pointer" onclick="App.closeModal()">×</span></span></div>';
  },
  openModal: function(html){
    document.getElementById('modalRoot').innerHTML =
      '<div class="modal-overlay" onclick="if(event.target===this)App.closeModal()"><div class="modal">' + html + '</div></div>';
  },
  closeModal: function(){
    const r = document.getElementById('modalRoot');
    if (r) r.innerHTML = '';
    UIState.lightbox = null;
    if (UIState.storyTimer){ clearInterval(UIState.storyTimer); UIState.storyTimer = null; }
    UIState.storyViewer = null;
  },
  confirmAction: function(title, body, cb, label){
    confirmCb = cb;
    App.openModal(App.xpHead(title) +
      '<div class="modal-bd"><p style="font-size:13px">' + esc(body) + '</p></div>' +
      '<div class="modal-ft"><button class="btn" onclick="App.closeModal()">Cancel</button>' +
      '<button class="btn btn-primary" onclick="App.doConfirm()">' + esc(label || 'Yes, do it') + '</button></div>');
  },
  doConfirm: function(){
    const cb = confirmCb; confirmCb = null;
    App.closeModal();
    if (cb) cb();
  },

  /* ---------- posts ---------- */
  setFeedFilter: function(f){
    UIState.feedFilter = f;
    UIState.feedLimit = 4;
    render(true);
  },
  loadMorePosts: function(){
    UIState.feedLimit = (UIState.feedLimit || 4) + 4;
    render(true);
  },
  focusComment: function(postId){
    const el = document.getElementById('comment-' + postId);
    if (el){ el.scrollIntoView({ block:'center', behavior:'smooth' }); setTimeout(function(){ el.focus(); }, 250); }
  },
  toggleLike: function(postId){
    const post = DB.posts.find(function(p){ return p.id === postId; });
    if (!post || post.removed) return;
    post.likedByMe = !post.likedByMe;
    post.likes += post.likedByMe ? 1 : -1;
    if (post.likedByMe){ DB.stats.likesGiven++; addPoints(5); }
    saveDB();
    if (post.likedByMe) App.checkAchievements();
    render(true);
  },
  submitComment: function(e, postId){
    e.preventDefault();
    const input = document.getElementById('comment-' + postId);
    const text = input ? input.value.trim() : '';
    if (!text) return false;
    const post = DB.posts.find(function(p){ return p.id === postId; });
    if (!post) return false;
    post.comments.push({ id: nextId('cm'), userId: DB.meId, text: text, time: 'Just now' });
    addPoints(8);
    saveDB();
    render(true);
    return false;
  },
  createPost: function(e){
    e.preventDefault();
    const textEl = document.getElementById('composerText');
    const sceneEl = document.getElementById('composerScene');
    const text = textEl ? textEl.value.trim() : '';
    const scene = sceneEl && sceneEl.value ? sceneEl.value : null;
    const photo = UIState.composerPhoto;
    if (!text && !photo){
      App.toast('Nothing to post yet', 'Write a line or two, pick a photo — then hit Post.', null, { icon:'✎' });
      const panel = document.getElementById('composerPanel');
      if (panel){ panel.classList.add('nudge-shake'); setTimeout(function(){ panel.classList.remove('nudge-shake'); }, 550); }
      return false;
    }
    DB.posts.unshift({
      id: nextId('p'), userId: DB.meId, time: 'Just now', pinned: false,
      text: text || 'Shared a photo with afterclass..',
      scene: photo ? null : scene, imageData: photo,
      likes: 0, likedByMe: false, shares: 0, comments: []
    });
    DB.stats.postsCreated++;
    if (photo || scene) DB.stats.photosUploaded++;
    addPoints(30 + ((photo || scene) ? 20 : 0));
    UIState.composerPhoto = null;
    UIState.feedFilter = 'all';
    saveDB();
    App.checkAchievements();
    render(false);
    App.toast('Posted!', 'Your post is live on afterclass. wall.', DB.meId, { route:'home', sound:true });
    return false;
  },
  composerPhoto: function(input){
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev){
      UIState.composerPhoto = ev.target.result;
      const prev = document.getElementById('composerPreview');
      if (prev){
        prev.innerHTML = '<div class="post-preview-img" style="display:flex;gap:8px;align-items:center">' +
          '<img src="' + UIState.composerPhoto + '" alt="Your photo">' +
          '<button type="button" class="btn btn-small" onclick="App.clearComposerPhoto()">✕ Remove photo</button></div>';
      }
    };
    reader.readAsDataURL(file);
  },
  clearComposerPhoto: function(){
    UIState.composerPhoto = null;
    const prev = document.getElementById('composerPreview');
    if (prev) prev.innerHTML = '';
    const f = document.getElementById('composerFile');
    if (f) f.value = '';
  },
  deletePost: function(postId){
    App.confirmAction('Delete this post?', 'This post and its comments will wander off into the 2005 archives forever. afterclass. will miss it.', function(){
      DB.posts = DB.posts.filter(function(p){ return p.id !== postId; });
      saveDB();
      render(true);
      App.toast('Post deleted', 'Gone, but not forgotten. Mostly gone.', null, { icon:'✎' });
    }, 'Yes, delete');
  },
  sharePost: function(postId){
    const orig = DB.posts.find(function(p){ return p.id === postId; });
    if (!orig) return;
    const author = getUser(orig.userId);
    orig.shares = (orig.shares || 0) + 1;
    DB.posts.unshift({
      id: nextId('p'), userId: DB.meId, time: 'Just now', pinned: false,
      text: 'Shared ' + author.name + '\u2019s post: \u201C' + orig.text.slice(0, 180) + (orig.text.length > 180 ? '…' : '') + '\u201D',
      scene: orig.scene, imageData: orig.imageData, trackId: orig.trackId || null,
      likes: 0, likedByMe: false, shares: 0, comments: []
    });
    addPoints(10);
    saveDB();
    render(false);
    App.toast('Shared to your wall', 'Your classmates will see it at the top of the feed.', DB.meId, { route:'home' });
  },
  removePost: function(postId){
    const post = DB.posts.find(function(p){ return p.id === postId; });
    if (!post) return;
    post.removed = true;
    saveDB();
    render(true);
    App.toast('Post removed', 'Moderated. The class has been spared.', null, { icon:'🛡' });
  },
  restorePost: function(postId){
    const post = DB.posts.find(function(p){ return p.id === postId; });
    if (!post) return;
    post.removed = false;
    saveDB();
    render(true);
    App.toast('Post restored', 'Back on the wall, warts and all.', null, { icon:'🛡' });
  },

  /* ---------- pokes & guestbook ---------- */
  poke: function(userId){
    const target = getUser(userId);
    if (!target || target.id === DB.meId) return;
    if (target.banned){ App.toast('Cannot poke', target.name + ' is currently banned from afterclass..', null, { icon:'☞' }); return; }
    target.pokesReceived = (target.pokesReceived || 0) + 1;
    DB.stats.pokesSent++;
    addPoints(10);
    addNotification(DB.meId, 'poked ' + target.name.split(' ')[0] + '.', 'poke', 'profile/' + target.id);
    saveDB();
    App.checkAchievements();
    updateBadges();
    const route = parseRoute();
    if ((route.name === 'profile' && route.param === target.id) || route.name === 'home' || route.name === 'members') render(true);
    App.toast(target.name.split(' ')[0] + ' got poked ☞', 'A gentle electronic elbow has been delivered.', target.id, { poke:true, route:'profile/' + target.id, sound:true });
    setTimeout(function(){
      target.pokesReceived = (target.pokesReceived || 0) + 1;
      addNotification(target.id, 'poked you back! ☞', 'poke', 'profile/me');
      saveDB();
      updateBadges();
      App.toast(target.name.split(' ')[0] + ' poked you back', 'The afterclass.\u2019s oldest rivalry continues.', target.id, { poke:true, route:'profile/me', sound:true });
      const r = parseRoute();
      if (r.name === 'profile' && (r.param === 'me' || !r.param)) render(true);
    }, 2300);
  },
  signGuestbook: function(e, userId){
    e.preventDefault();
    const input = document.getElementById('guestbookText-' + userId);
    const text = input ? input.value.trim() : '';
    if (!text) return false;
    const target = getUser(userId);
    DB.guestbook[userId] = DB.guestbook[userId] || [];
    DB.guestbook[userId].unshift({ id: nextId('g'), userId: DB.meId, text: text, time: 'Just now' });
    DB.stats.guestbookSigned++;
    addPoints(15);
    addNotification(DB.meId, 'signed ' + target.name.split(' ')[0] + '\u2019s guestbook.', 'comment', 'profile/' + target.id);
    saveDB();
    App.checkAchievements();
    render(true);
    App.toast('Signed!', 'Your words now live permanently (ish) on ' + target.name.split(' ')[0] + '\u2019s guestbook.', target.id, { route:'profile/' + target.id, sound:true });
    return false;
  },

  /* ---------- friends ---------- */
  sendFriendRequest: function(userId){
    const u = getUser(userId);
    if (u.relation !== 'none') return;
    u.relation = 'outgoing';
    addNotification(DB.meId, 'sent a friend request to ' + u.name.split(' ')[0] + '.', 'friend', 'friends');
    saveDB();
    render(true);
    App.toast('Request sent', u.name + ' will see it in their Friends tab.', userId, { route:'friends' });
  },
  cancelRequest: function(userId){
    const u = getUser(userId);
    u.relation = 'none';
    saveDB();
    render(true);
    App.toast('Request cancelled', 'No hard feelings. The internet forgets.', userId, {});
  },
  acceptFriend: function(userId){
    const u = getUser(userId);
    u.relation = 'friend';
    DB.stats.friendsAdded++;
    addPoints(50);
    addNotification(userId, 'is now your friend! Say hello.', 'friend', 'friends');
    saveDB();
    updateBadges();
    App.checkAchievements();
    render(true);
    App.toast('You\u2019re friends now ☺', u.name + ' joined your afterclass.. Reconnect responsibly.', userId, { route:'friends', sound:true });
  },
  declineFriend: function(userId){
    const u = getUser(userId);
    u.relation = 'none';
    saveDB();
    updateBadges();
    render(true);
    App.toast('Request declined', 'Awkward silence, the 2005 way. Moving on.', userId, {});
  },
  unfriend: function(userId){
    const u = getUser(userId);
    App.confirmAction('Remove ' + u.name + '?', 'They will leave your friends list. Your guestbook memories, however, are eternal.', function(){
      u.relation = 'none';
      saveDB();
      render(true);
      App.toast('Friend removed', u.name.split(' ')[0] + ' has been removed from your afterclass..', userId, {});
    }, 'Yes, remove');
  },
  filterFriends: function(q){
    const wrap = document.getElementById('friendGridWrap');
    if (wrap) wrap.innerHTML = Pages.friendsGrid(q);
  },

  /* ---------- members ---------- */
  memberSearch: function(v){
    UIState.memberQuery = v;
    const wrap = document.getElementById('membersWrap');
    if (wrap) wrap.innerHTML = Pages.membersGrid();
  },
  setMemberFilter: function(f){
    UIState.memberFilter = f;
    render(true);
  },

  /* ---------- messaging ---------- */
  setDraft: function(key, val){ UIState.drafts[key] = val; },
  openConversation: function(convId){
    const conv = getConv(convId);
    if (!conv) return;
    conv.unread = 0;
    UIState.activeConv = convId;
    saveDB();
    updateBadges();
    if (parseRoute().name === 'messages' && parseRoute().param === convId) render(true);
    else location.hash = '#/messages/' + convId;
    if (UIState.openChats.indexOf(convId) !== -1) renderDock();
  },
  openChatByUser: function(userId){
    if (userId === DB.meId) return;
    let conv = DB.conversations.find(function(c){ return c.type === 'dm' && c.userIds.indexOf(userId) !== -1; });
    if (!conv){
      conv = { id: nextId('c'), type:'dm', userIds:[userId], unread:0, messages:[] };
      DB.conversations.unshift(conv);
      saveDB();
    }
    conv.unread = 0; saveDB(); updateBadges();
    UIState.activeConv = conv.id;
    App.addOpenChat(conv.id);
    if (parseRoute().name === 'messages') location.hash = '#/messages/' + conv.id;
    else { renderDock(); focusDock(conv.id); }
  },
  openChatByConv: function(convId){
    const conv = getConv(convId);
    if (!conv) return;
    conv.unread = 0; saveDB(); updateBadges();
    App.addOpenChat(convId);
    renderDock();
    focusDock(convId);
  },
  addOpenChat: function(convId){
    if (UIState.openChats.indexOf(convId) === -1) UIState.openChats.push(convId);
    while (UIState.openChats.length > 3) UIState.openChats.shift();
  },
  closeChat: function(convId, e){
    if (e) e.stopPropagation();
    UIState.openChats = UIState.openChats.filter(function(id){ return id !== convId; });
    renderDock();
  },
  toggleMinChat: function(convId, e){
    if (e) e.stopPropagation();
    UIState.minimized[convId] = !UIState.minimized[convId];
    renderDock();
  },
  sendChatForm: function(e, convId, source){
    e.preventDefault();
    App.sendMessage(convId, (document.getElementById('chatInput-' + source + '-' + convId) || {}).value || '');
    setTimeout(function(){
      const el = document.getElementById('chatInput-' + source + '-' + convId);
      if (el) el.focus();
    }, 30);
    return false;
  },
  dockSend: function(e, convId){
    e.preventDefault();
    App.sendMessage(convId, (document.getElementById('dockInput-' + convId) || {}).value || '');
    focusDock(convId);
    return false;
  },
  sendMessage: function(convId, rawText, opts){
    opts = opts || {};
    const conv = getConv(convId);
    if (!conv) return false;
    const kind = opts.kind || 'text';
    const text = kind === 'text' ? String(rawText || '').trim() : '';
    if (kind === 'text' && !text) return false;
    const msg = { id: nextId('m'), from: DB.meId, text: text, time: timeNowLabel(), kind: kind, reactions: [], readBy: [DB.meId] };
    if (kind === 'image') msg.imageData = opts.imageData;
    if (kind === 'gif') msg.gifId = opts.gifId;
    if (kind === 'scene'){ msg.scene = opts.scene; msg.sceneLabel = opts.sceneLabel || sceneLabel(opts.scene); }
    if (opts.storyRef) msg.storyRef = opts.storyRef;
    conv.messages.push(msg);
    conv.unread = 0;
    DB.stats.messagesSent++;
    if (kind === 'image' || kind === 'scene') DB.stats.photosUploaded++;
    addPoints(kind === 'text' ? 2 : 6);
    UIState.drafts['page-' + convId] = '';
    UIState.drafts['dock-' + convId] = '';
    saveDB();
    App.checkAchievements();
    refreshChatSurfaces();
    const mediaReply = kind === 'image' ? 'Love that photo! 📷'
      : kind === 'gif' ? '😂 that GIF just made my day'
      : kind === 'scene' ? 'A classic! That one deserves Memory Lane.'
      : null;
    App.scheduleReply(convId, mediaReply || undefined);
    return true;
  },
  insertSmiley: function(source, convId){
    const id = source === 'dock' ? 'dockInput-' + convId : 'chatInput-page-' + (convId || UIState.activeConv);
    const key = source === 'dock' ? 'dock-' + convId : 'page-' + (convId || UIState.activeConv);
    const el = document.getElementById(id);
    if (el){
      el.value = (el.value ? el.value + ' ' : '') + ':)';
      UIState.drafts[key] = el.value;
      el.focus();
    }
  },
  nudge: function(convId){
    const conv = getConv(convId);
    if (!conv) return;
    conv.messages.push({ id: nextId('m'), from: DB.meId, text: '☞ You sent a nudge', system: true, time: timeNowLabel() });
    saveDB();
    refreshChatSurfaces();
    setTimeout(function(){
      document.querySelectorAll('[data-chat="' + convId + '"]').forEach(function(el){
        el.classList.add('nudge-shake');
        setTimeout(function(){ el.classList.remove('nudge-shake'); }, 550);
      });
    }, 20);
    App.scheduleReply(convId, 'Hey! I felt that nudge all the way down the corridor. ☺ What\u2019s up?');
  },
  scheduleReply: function(convId, customText){
    if (UIState.typing[convId]) return;
    const conv = getConv(convId);
    if (!conv || !conv.userIds.length) return;
    UIState.typing[convId] = true;
    refreshChatSurfaces();
    setTimeout(function(){
      UIState.typing[convId] = false;
      const c = getConv(convId);
      if (!c) return;
      let senderId;
      if (c.type === 'group'){
        senderId = c.userIds[c.messages.length % c.userIds.length];
      } else {
        senderId = c.userIds[0];
      }
      const sender = getUser(senderId);
      const pool = [
        'Haha, yes! Tell me everything.',
        'That\u2019s exactly what the reunion group chat was just debating.',
        'Agreed. Also — have you voted in today\u2019s poll yet? Democracy calls.',
        'Okay, that deserves a proper catch-up. Chai slot this week?',
        'Noted, framed, and colour-coded. Ananya would be proud.',
        'Classic afterclass. I\u2019m signing your guestbook after this.'
      ];
      c.messages.forEach(function(mm){
        if (mm.from === DB.meId){
          mm.readBy = mm.readBy || [];
          if (mm.readBy.indexOf(senderId) === -1) mm.readBy.push(senderId);
        }
      });
      const text = customText || pool[c.messages.length % pool.length];
      c.messages.push({ id: nextId('m'), from: senderId, text: text, time: timeNowLabel() });
      const route = parseRoute();
      const viewingThis = route.name === 'messages' && ((route.param || UIState.activeConv) === convId);
      const dockOpen = UIState.openChats.indexOf(convId) !== -1;
      if (!viewingThis && !dockOpen){
        c.unread = (c.unread || 0) + 1;
        if (DB.settings.notifications){
          App.toast(sender.name + ' sent a message', '\u201C' + text.slice(0, 70) + (text.length > 70 ? '…' : '') + '\u201D', senderId, { route:'messages/' + convId, sound:true });
        }
      }
      saveDB();
      updateBadges();
      refreshChatSurfaces();
    }, 1400 + Math.floor(Math.random() * 700));
  },
  filterConversations: function(q){
    const wrap = document.getElementById('convListWrap');
    if (wrap) wrap.innerHTML = Pages.conversationList(q);
  },
  openGroupModal: function(){
    const people = friendUsers().map(function(u){
      return '<label><input type="checkbox" name="groupMember" value="' + esc(u.id) + '">' +
        avatarHTML(u, 'av-28', true) + '<span>' + esc(u.name) + '</span><span class="mini-meta">' + esc(STATUS_LABEL[u.status] || '') + '</span></label>';
    }).join('');
    App.openModal(App.xpHead('New group conversation') +
      '<form onsubmit="return App.createGroup(event)"><div class="modal-bd">' +
        '<div class="form-row"><label>Group name</label><input class="input" id="groupName" type="text" placeholder="e.g. Farewell Day Legends" required></div>' +
        '<p style="font-weight:bold;margin:4px 0 6px;color:#33496e">Invite classmates:</p>' +
        '<div class="check-list">' + people + '</div>' +
        '<p class="mini-meta" style="margin-top:8px">Groups are perfect for reunion planning (and sandwich investigations).</p>' +
      '</div><div class="modal-ft"><button type="button" class="btn" onclick="App.closeModal()">Cancel</button>' +
      '<button type="submit" class="btn btn-primary">✉ Create group</button></div></form>');
  },
  createGroup: function(e){
    e.preventDefault();
    const name = document.getElementById('groupName').value.trim();
    const members = Array.prototype.slice.call(document.querySelectorAll('input[name="groupMember"]:checked'))
      .map(function(i){ return i.value; });
    if (!members.length){
      App.toast('Pick at least one person', 'A group chat needs a group. Ish.', null, { icon:'✉' });
      return false;
    }
    const conv = {
      id: nextId('c'), type:'group', name: name || 'New group',
      userIds: members, unread: 0,
      messages: [{ id: nextId('m'), from: DB.meId, text: '\u2605 ' + me().name.split(' ')[0] + ' created this group', system: true, time: timeNowLabel() }]
    };
    DB.conversations.unshift(conv);
    UIState.activeConv = conv.id;
    saveDB();
    App.closeModal();
    App.addOpenChat(conv.id);
    location.hash = '#/messages/' + conv.id;
    App.toast('Group created', '\u201C' + conv.name + '\u201D is ready for its first message.', null, { icon:'✉', route:'messages/' + conv.id, sound:true });
    return false;
  },

  /* ---------- notifications ---------- */
  openNotification: function(id){
    const n = DB.notifications.find(function(x){ return x.id === id; });
    if (!n) return;
    n.read = true;
    saveDB();
    updateBadges();
    const target = '#/' + (n.route || 'home');
    if (location.hash === target) render(false);
    else location.hash = target;
  },
  markAllRead: function(){
    DB.notifications.forEach(function(n){ n.read = true; });
    saveDB();
    updateBadges();
    render(true);
    App.toast('All caught up ✓', 'Inbox zero, just the way we like it. afterclass. approves.', null, { icon:'🔔', route:'notifications' });
  },

  /* ---------- polls ---------- */
  votePoll: function(pollId, idx){
    const poll = DB.polls.find(function(p){ return p.id === pollId; });
    if (!poll) return;
    if (poll.votedIndex !== null && poll.votedIndex !== undefined){
      App.toast('Already voted', 'Democracy has recorded your voice. No double-dipping.', null, { icon:'✓' });
      return;
    }
    poll.votedIndex = idx;
    poll.options[idx].votes++;
    DB.stats.pollsVoted++;
    addPoints(15);
    saveDB();
    App.checkAchievements();
    render(true);
    App.toast('Vote counted ✓', 'You picked: ' + poll.options[idx].text, null, { icon:'✓', route:'polls', sound:true });
  },
  createPoll: function(e){
    e.preventDefault();
    const q = document.getElementById('pollQuestion').value.trim();
    const opts = ['pollOpt1','pollOpt2','pollOpt3','pollOpt4']
      .map(function(id){ const el = document.getElementById(id); return el ? el.value.trim() : ''; })
      .filter(function(v){ return !!v; });
    if (!q || opts.length < 2){
      App.toast('Almost there', 'A poll needs a question and at least two options.', null, { icon:'✓' });
      return false;
    }
    DB.polls.unshift({
      id: nextId('poll'), tag:'New Poll', question: q, ends:'Ends in 24 hours', votedIndex: null,
      options: opts.map(function(t){ return { text: t, votes: 0 }; })
    });
    addPoints(20);
    saveDB();
    render(false);
    App.toast('Poll published ✓', 'The class can vote now. Brace for democracy.', null, { icon:'✓', route:'polls' });
    return false;
  },

  /* ---------- music player ---------- */
  playTrack: function(id){
    const track = trackById(id);
    if (!track) return;
    if (Player.currentId === id){ App.togglePlay(); return; }
    Player.currentId = id;
    Player.progress = 0;
    Player.playing = true;
    track.plays = (track.plays || 0) + 1;
    saveDB();
    App.refreshMusicUI();
    if (parseRoute().name !== 'music'){
      App.toast('Now playing ♫', track.title + ' — ' + track.artist, track.sharedBy, { route:'music' });
    }
  },
  togglePlay: function(){
    const track = trackById(Player.currentId) || DB.tracks[0];
    if (!track) return;
    if (Player.currentId !== track.id){ Player.currentId = track.id; Player.progress = 0; }
    if (Player.progress >= track.duration) Player.progress = 0;
    Player.playing = !Player.playing;
    if (Player.playing){ track.plays = (track.plays || 0) + 1; saveDB(); }
    App.refreshMusicUI();
    if (parseRoute().name !== 'music'){
      App.toast(Player.playing ? 'Now playing ♫' : 'Paused ❚❚', Player.playing ? track.title + ' — ' + track.artist : 'The mixtape waits patiently.', track.sharedBy, { route:'music' });
    }
  },
  playerNext: function(){ App.stepTrack(1); },
  playerPrev: function(){ App.stepTrack(-1); },
  stepTrack: function(dir){
    const idx = DB.tracks.findIndex(function(t){ return t.id === Player.currentId; });
    const next = DB.tracks[(idx + dir + DB.tracks.length) % DB.tracks.length];
    if (!next) return;
    Player.currentId = next.id;
    Player.progress = 0;
    Player.playing = true;
    next.plays = (next.plays || 0) + 1;
    saveDB();
    App.refreshMusicUI();
  },
  refreshMusicUI: function(){
    if (parseRoute().name === 'music') render(true);
  },
  setMusicFilter: function(f){
    UIState.musicFilter = f;
    render(true);
  },
  likeTrack: function(id){
    const track = trackById(id);
    if (!track) return;
    track.liked = !track.liked;
    track.likes += track.liked ? 1 : -1;
    if (track.liked){ DB.stats.musicLikes++; addPoints(5); }
    saveDB();
    if (track.liked) App.checkAchievements();
    render(true);
  },
  shareTrack: function(id){
    const track = trackById(id);
    if (!track) return;
    DB.posts.unshift({
      id: nextId('p'), userId: DB.meId, time: 'Just now', pinned: false,
      text: 'Shared a song with afterclass.: \u201C' + track.title + '\u201D by ' + track.artist + '. Turn it up like it\u2019s the school bus in 2010.',
      scene: track.scene, imageData: null, trackId: track.id,
      likes: 0, likedByMe: false, shares: 0, comments: []
    });
    addPoints(10);
    saveDB();
    if (parseRoute().name !== 'home') location.hash = '#/home';
    else render(false);
    App.toast('Song shared ♫', '\u201C' + track.title + '\u201D is now on your wall for the class.', track.sharedBy, { route:'home', sound:true });
  },
  addTrack: function(e){
    e.preventDefault();
    const title = document.getElementById('trackTitle').value.trim();
    const artist = document.getElementById('trackArtist').value.trim();
    const genre = document.getElementById('trackGenre').value;
    const scene = document.getElementById('trackScene').value;
    if (!title || !artist) return false;
    const track = {
      id: nextId('t'), title: title, artist: artist, genre: genre, scene: scene,
      sharedBy: DB.meId, year: String(new Date().getFullYear()),
      duration: 180 + Math.floor(Math.random() * 70), plays: 0, likes: 0, liked: false
    };
    DB.tracks.unshift(track);
    Player.currentId = track.id;
    Player.progress = 0;
    Player.playing = true;
    addPoints(20);
    saveDB();
    render(true);
    App.toast('Added to the playlist ♫', '\u201C' + title + '\u201D by ' + artist + ' is now playing.', DB.meId, { route:'music', sound:true });
    return false;
  },

  /* ---------- memory lane ---------- */
  likePhoto: function(albumId, idx){
    const album = DB.albums.find(function(a){ return a.id === albumId; });
    if (!album || !album.photos[idx]) return;
    const ph = album.photos[idx];
    ph.liked = !ph.liked;
    ph.likes += ph.liked ? 1 : -1;
    if (ph.liked){ DB.stats.photosLiked++; addPoints(8); }
    saveDB();
    const lb = UIState.lightbox;
    render(true);
    if (lb && lb.albumId === albumId) App.openLightbox(albumId, lb.index);
    if (ph.liked) App.checkAchievements();
  },
  openLightbox: function(albumId, idx){
    const album = DB.albums.find(function(a){ return a.id === albumId; });
    if (!album || !album.photos[idx]) return;
    UIState.lightbox = { albumId: albumId, index: idx };
    const ph = album.photos[idx];
    const adder = getUser(ph.addedBy);
    App.openModal(App.xpHead('Memory Lane — ' + ph.label) +
      '<div class="modal-bd">' +
        photoHTML(ph, 'lightbox-scene') +
        '<div style="display:flex;gap:10px;align-items:center;margin-top:11px;flex-wrap:wrap">' +
          '<div style="flex:1;min-width:180px"><strong>' + esc(ph.label) + '</strong>' +
          '<div class="mini-meta">from “' + esc(album.name) + '” (' + esc(album.year) + ') • added by ' + esc(adder.name) + '</div></div>' +
          '<button class="btn btn-small" onclick="App.lightboxNav(-1)">← Prev</button>' +
          '<button class="btn btn-small" onclick="App.lightboxNav(1)">Next →</button>' +
          '<button class="btn btn-small' + (ph.liked ? ' btn-danger' : '') + '" onclick="App.likePhoto(\'' + esc(albumId) + '\',' + idx + ')">' + (ph.liked ? '♥' : '♡') + ' ' + ph.likes + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="modal-ft"><span class="mini-meta" style="margin-right:auto">' + (idx + 1) + ' of ' + album.photos.length + ' photos</span>' +
      '<button class="btn btn-primary" onclick="App.closeModal()">Close</button></div>');
  },
  lightboxNav: function(dir){
    const lb = UIState.lightbox;
    if (!lb) return;
    const album = DB.albums.find(function(a){ return a.id === lb.albumId; });
    if (!album || !album.photos.length) return;
    const next = (lb.index + dir + album.photos.length) % album.photos.length;
    App.openLightbox(lb.albumId, next);
  },
  memoryPhoto: function(input){
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev){
      UIState.memoryPhoto = ev.target.result;
      const prev = document.getElementById('memoryPreview');
      if (prev) prev.innerHTML = '<img src="' + UIState.memoryPhoto + '" alt="Your upload" style="max-height:130px;border:1px solid var(--line);border-radius:3px">';
    };
    reader.readAsDataURL(file);
  },
  addPhotoForm: function(e, albumId){
    e.preventDefault();
    const label = document.getElementById('photoLabel').value.trim();
    const scene = document.getElementById('photoScene').value;
    if (!label) return false;
    const album = DB.albums.find(function(a){ return a.id === albumId; });
    if (!album) return false;
    album.photos.push({
      scene: UIState.memoryPhoto ? null : scene,
      imageData: UIState.memoryPhoto || null,
      label: label, likes: 0, liked: false, addedBy: DB.meId
    });
    DB.stats.photosUploaded++;
    addPoints(20);
    UIState.memoryPhoto = null;
    saveDB();
    App.checkAchievements();
    render(true);
    App.toast('Photo added ❏', '\u201C' + label + '\u201D joined “' + album.name + '”.', DB.meId, { route:'memories/' + albumId, sound:true });
    return false;
  },
  openAlbumModal: function(){
    const sceneOpts = Object.keys(SCENES).map(function(k){
      return '<option value="' + k + '">' + esc(SCENES[k].label) + '</option>';
    }).join('');
    App.openModal(App.xpHead('New Memory Lane album') +
      '<form onsubmit="return App.createAlbum(event)"><div class="modal-bd">' +
        '<div class="form-row"><label>Album name</label><input class="input" id="albName" type="text" placeholder="e.g. The 2011 Science Fair" required></div>' +
        '<div class="form-row"><label>Year</label><select class="input" id="albYear">' +
          '<option>2012</option><option>2011</option><option>2010</option><option>2009</option><option>2026</option></select></div>' +
        '<div class="form-row" style="align-items:flex-start"><label style="padding-top:6px">Description</label><textarea class="input" id="albDesc" rows="2" placeholder="The story behind the album…"></textarea></div>' +
        '<div class="form-row"><label>Cover scene</label><select class="input" id="albScene">' + sceneOpts + '</select></div>' +
      '</div><div class="modal-ft"><button type="button" class="btn" onclick="App.closeModal()">Cancel</button>' +
      '<button type="submit" class="btn btn-primary">❏ Create album</button></div></form>');
  },
  createAlbum: function(e){
    e.preventDefault();
    const name = document.getElementById('albName').value.trim();
    const year = document.getElementById('albYear').value;
    const desc = document.getElementById('albDesc').value.trim() || 'A new album from afterclass..';
    const scene = document.getElementById('albScene').value;
    if (!name) return false;
    const album = {
      id: nextId('a'), name: name, year: year, scene: scene, desc: desc,
      contributors: [DB.meId],
      photos: [{ scene: scene, imageData: null, label: 'Cover photo', likes: 0, liked: false, addedBy: DB.meId }]
    };
    DB.albums.unshift(album);
    DB.stats.photosUploaded++;
    addPoints(20);
    saveDB();
    App.closeModal();
    location.hash = '#/memories/' + album.id;
    App.toast('Album created ❏', '\u201C' + name + '\u201D is open for nostalgia donations.', DB.meId, { route:'memories/' + album.id, sound:true });
    return false;
  },

  /* ---------- settings ---------- */
  previewSettings: function(){
    const val = function(id){ const el = document.getElementById(id); return el ? el.value : ''; };
    const radio = function(name){
      const el = document.querySelector('input[name="' + name + '"]:checked');
      return el ? el.value : null;
    };
    const temp = clone(me());
    temp.name = val('setName') || temp.name;
    temp.headline = val('setHeadline');
    temp.mood = val('setMood') || temp.mood;
    temp.status = val('setStatus') || temp.status;
    temp.city = val('setCity');
    temp.school = val('setSchool');
    temp.grade = val('setGrade');
    temp.classYear = val('setYear');
    temp.favSong = val('setFavSong');
    temp.bio = val('setBio');
    temp.hobbies = val('setHobbies').split(',').map(function(h){ return h.trim(); }).filter(Boolean);
    temp.theme = radio('avatarTheme') || temp.theme;
    temp.coverTheme = radio('coverTheme') || temp.coverTheme;
    temp.coverScene = val('setCoverScene') || temp.coverScene;
    const wrap = document.getElementById('settingsPreview');
    if (wrap) wrap.innerHTML = Pages.previewCard(temp);
  },
  saveSettings: function(e){
    e.preventDefault();
    const val = function(id){ const el = document.getElementById(id); return el ? el.value : ''; };
    const radio = function(name){
      const el = document.querySelector('input[name="' + name + '"]:checked');
      return el ? el.value : null;
    };
    const u = me();
    u.name = val('setName').trim() || u.name;
    u.headline = val('setHeadline');
    u.mood = val('setMood');
    u.status = val('setStatus') || u.status;
    u.city = val('setCity');
    u.school = val('setSchool');
    u.grade = val('setGrade');
    u.classYear = val('setYear');
    u.favSong = val('setFavSong');
    u.bio = val('setBio');
    u.hobbies = val('setHobbies').split(',').map(function(h){ return h.trim(); }).filter(Boolean);
    u.theme = radio('avatarTheme') || u.theme;
    u.coverTheme = radio('coverTheme') || u.coverTheme;
    u.coverScene = val('setCoverScene') || u.coverScene;
    saveDB();
    refreshHeader();
    render(true);
    const syncBody = {
      displayName:u.name, headline:u.headline, mood:u.mood, bio:u.bio,
      school:u.school, currentGrade:u.grade, graduationYear:u.classYear,
      city:u.city, eduVisibility:u.eduVisibility || 'friends'
    };
    if (App.sb()){
      App.sbSyncProfile(syncBody)
        .then(function(){ App.toast('Profile saved ✓', 'Looking sharp, ' + u.name.split(' ')[0] + '. The preview approves.', DB.meId, { route:'profile/me', sound:true }); })
        .catch(function(e2){ App.toast('Saved on this device', 'Your changes are saved here, but syncing to your account failed (' + ((e2 && e2.message) || 'network') + '). They will sync on your next save.', DB.meId, { icon:'⚠' }); });
      return false;
    }
    App.api('/api/me/profile', { method:'PATCH', body:syncBody })
      .then(function(){
        App.toast('Profile saved ✓', 'Looking sharp, ' + u.name.split(' ')[0] + '. The preview approves.', DB.meId, { route:'profile/me', sound:true });
      })
      .catch(function(e2){
        App.toast('Saved on this device', 'Your changes are saved here, but syncing to your account failed (' + (e2.message || 'network') + '). They will sync on your next save.', DB.meId, { icon:'⚠' });
      });
    return false;
  },
  setEduVisibility: function(v){
    me().eduVisibility = v;
    saveDB();
    if (App.sb()){ App.sbSyncProfile({ eduVisibility:v }).catch(function(){}); }
    else { App.api('/api/me/profile', { method:'PATCH', body:{ eduVisibility:v } }).catch(function(){}); }
    App.toast('Privacy updated 🔒', 'Your Education & Background section is now visible to: ' + ({ everyone:'Everyone', friends:'Friends only', onlyme:'Only you' }[v] || v) + '.', DB.meId, { route:'profile/me', icon:'🔒' });
  },
  saveToggle: function(key, val){
    DB.settings[key] = !!val;
    saveDB();
    App.toast('Preferences saved', 'Toggle noted by the afterclass.\u2019s very serious settings department.', null, { icon:'⚙' });
  },
  confirmReset: function(){
    App.confirmAction('Reset afterclass.?', 'All posts, messages and photos return to the factory-fresh state. This cannot be undone (unlike that haircut).', function(){
      try { localStorage.removeItem(DB_KEY); localStorage.removeItem(SESSION_KEY); } catch(e){}
      location.hash = '';
      location.reload();
    }, 'Yes, reset everything');
  },

  /* ---------- admin ---------- */
  toggleBan: function(userId){
    const u = getUser(userId);
    u.banned = !u.banned;
    if (u.banned) u.status = 'offline';
    saveDB();
    render(true);
    App.toast(u.banned ? 'Member banned' : 'Member unbanned',
      u.name + (u.banned ? ' can no longer post. Harsh but fair.' : ' is welcome back to afterclass..'), userId, { icon:'🛡' });
  },
  toggleAdminRole: function(userId){
    const u = getUser(userId);
    u.role = u.role === 'Admin' ? 'Member' : 'Admin';
    saveDB();
    render(true);
    App.toast('Role updated', u.name + ' is now ' + (u.role === 'Admin' ? 'an admin ⚙' : 'a regular member.'), userId, { icon:'⚙' });
  },
  announcement: function(e){
    e.preventDefault();
    const title = document.getElementById('annTitle').value.trim();
    const body = document.getElementById('annBody').value.trim();
    if (!title || !body) return false;
    DB.posts.unshift({
      id: nextId('p'), userId: DB.meId, time: 'Just now', pinned: true,
      text: '📢 ' + title + '\n\n' + body,
      scene: null, imageData: null, likes: 0, likedByMe: false, shares: 0, comments: []
    });
    addNotification(DB.meId, 'Announcement: ' + title, 'system', 'home');
    addPoints(25);
    saveDB();
    if (parseRoute().name !== 'home') location.hash = '#/home';
    else render(false);
    App.toast('Announcement published', 'The whole class just got the news.', DB.meId, { route:'home', sound:true });
    return false;
  },
  siteToggle: function(key, val){
    DB.admin[key] = !!val;
    saveDB();
    render(true);
    if (key === 'maintenance'){
      App.toast(val ? 'Maintenance mode ON' : 'Maintenance mode OFF',
        val ? 'A notice banner now shows on the home feed.' : 'afterclass. is back to full vintage operation.', null, { icon:'⚙' });
    } else {
      App.toast('Registrations ' + (val ? 'open ✓' : 'paused'),
        val ? 'New classmates can join afterclass. again.' : 'New sign-ups are paused (the demo account still works).', null, { icon:'⚙' });
    }
  },


  /* ---------- profile pictures: upload + square crop ---------- */
  openAvatarModal: function(){
    UIState.crop = null;
    App.openModal(App.xpHead('📷 Change profile picture') +
      '<div class="modal-bd"><div class="crop-wrap">' +
        '<div id="cropStage" class="crop-stage" onpointerdown="App.cropDown(event)" onpointermove="App.cropMove(event)" onpointerup="App.cropUp(event)" onpointercancel="App.cropUp(event)">' +
          '<img id="cropImg" class="crop-img" alt="Crop preview">' +
          '<div id="cropEmpty" class="crop-empty">📷<br>Choose a photo to begin</div>' +
        '</div>' +
        '<div class="crop-tools">' +
          '<label class="btn btn-primary btn-small" for="avatarFile" style="cursor:pointer">Choose photo</label>' +
          '<input type="file" hidden id="avatarFile" accept="image/*" onchange="App.cropFile(this)">' +
          '<label class="crop-zoom-label">Zoom <input type="range" id="cropZoom" min="100" max="260" value="100" disabled oninput="App.cropZoom(this)"></label>' +
        '</div>' +
        '<p class="mini-meta">Drag the photo to reposition, then hit “Use photo”. It is cropped square and appears across posts, comments, friends and chats.</p>' +
      '</div></div>' +
      '<div class="modal-ft">' +
        (me().avatarUrl ? '<button type="button" class="btn btn-danger" style="margin-right:auto" onclick="App.removeAvatar()">Remove photo</button>' : '') +
        '<button type="button" class="btn" onclick="App.closeModal()">Cancel</button>' +
        '<button type="button" class="btn btn-primary" id="cropApplyBtn" disabled onclick="App.cropApply()">✓ Use photo</button>' +
      '</div>');
  },
  cropDims: function(){
    const st = document.getElementById('cropStage');
    const c = UIState.crop;
    const W = st ? Math.max(160, st.clientWidth) : 300;
    const scale = c.base * c.zoom;
    return { W: W, H: W, scale: scale, dispW: c.img.naturalWidth * scale, dispH: c.img.naturalHeight * scale };
  },
  cropStyle: function(){
    const c = UIState.crop; if (!c || !c.img) return;
    const d = App.cropDims();
    c.x = d.dispW >= d.W ? Math.min(0, Math.max(d.W - d.dispW, c.x)) : (d.W - d.dispW) / 2;
    c.y = d.dispH >= d.H ? Math.min(0, Math.max(d.H - d.dispH, c.y)) : (d.H - d.dispH) / 2;
    const el = document.getElementById('cropImg');
    if (el){ el.style.width = d.dispW + 'px'; el.style.height = d.dispH + 'px'; el.style.left = c.x + 'px'; el.style.top = c.y + 'px'; }
  },
  cropFile: function(input){
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev){
      const img = new Image();
      img.onload = function(){
        UIState.crop = { img: img, dataUrl: ev.target.result, x: 0, y: 0, zoom: 1, base: 1, drag: null };
        const el = document.getElementById('cropImg');
        const st = document.getElementById('cropStage');
        const empty = document.getElementById('cropEmpty');
        if (!el || !st) return;
        el.src = img.src;
        el.style.display = 'block';
        if (empty) empty.style.display = 'none';
        const W = Math.max(160, st.clientWidth);
        UIState.crop.base = Math.max(W / img.naturalWidth, W / img.naturalHeight);
        const d = App.cropDims();
        UIState.crop.x = (d.W - d.dispW) / 2;
        UIState.crop.y = (d.H - d.dispH) / 2;
        App.cropStyle();
        const z = document.getElementById('cropZoom'); if (z) z.disabled = false;
        const b = document.getElementById('cropApplyBtn'); if (b) b.disabled = false;
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  },
  cropDown: function(e){
    const c = UIState.crop;
    if (!c || !c.img) return;
    c.drag = { px: e.clientX, py: e.clientY, x: c.x, y: c.y };
    const st = document.getElementById('cropStage');
    if (st && st.setPointerCapture) { try { st.setPointerCapture(e.pointerId); } catch(err){} }
  },
  cropMove: function(e){
    const c = UIState.crop;
    if (!c || !c.drag) return;
    c.x = c.drag.x + (e.clientX - c.drag.px);
    c.y = c.drag.y + (e.clientY - c.drag.py);
    App.cropStyle();
  },
  cropUp: function(){ if (UIState.crop) UIState.crop.drag = null; },
  cropZoom: function(el){
    const c = UIState.crop;
    if (!c || !c.img) return;
    const before = App.cropDims();
    const cx = (before.W / 2 - c.x) / before.dispW;
    const cy = (before.H / 2 - c.y) / before.dispH;
    c.zoom = parseInt(el.value, 10) / 100;
    const after = App.cropDims();
    c.x = after.W / 2 - cx * after.dispW;
    c.y = after.H / 2 - cy * after.dispH;
    App.cropStyle();
  },
  cropApply: function(){
    const c = UIState.crop;
    if (!c || !c.img){ App.toast('Pick a photo first', 'Choose an image, drag it into place, then hit “Use photo”.', null, { icon:'📷' }); return; }
    const d = App.cropDims();
    const cv = document.createElement('canvas');
    cv.width = 360; cv.height = 360;
    const sx = -c.x / d.scale, sy = -c.y / d.scale, sw = d.W / d.scale;
    cv.getContext('2d').drawImage(c.img, sx, sy, sw, sw, 0, 0, 360, 360);
    me().avatarUrl = cv.toDataURL('image/jpeg', 0.87);
    saveDB();
    App.closeModal();
    refreshHeader();
    render(true);
    App.toast('Profile picture updated 📷', 'Looking sharp — your new photo is live across afterclass..', me().id, { route:'profile/me', sound:true });
  },
  removeAvatar: function(){
    me().avatarUrl = null;
    saveDB();
    App.closeModal();
    refreshHeader();
    render(true);
    App.toast('Photo removed', 'Back to the initials avatar — still iconic.', me().id, { route:'profile/me' });
  },

  /* ---------- DM picker: emojis, GIFs, photos ---------- */
  togglePicker: function(convId, tab, source){
    const cur = UIState.picker;
    if (cur && cur.convId === convId && cur.tab === tab) UIState.picker = null;
    else UIState.picker = { convId: convId, tab: tab, source: source };
    refreshChatSurfaces();
    setTimeout(function(){
      const el = document.getElementById((source === 'dock' ? 'dockInput-' : 'chatInput-page-') + convId);
      if (el) el.focus();
    }, 40);
  },
  insertEmoji: function(convId, source, emoji){
    const id = (source === 'dock' ? 'dockInput-' : 'chatInput-page-') + convId;
    const key = (source === 'dock' ? 'dock-' : 'page-') + convId;
    const el = document.getElementById(id);
    if (el){
      el.value = (el.value ? el.value + ' ' : '') + emoji;
      UIState.drafts[key] = el.value;
      el.focus();
    }
  },
  sendGif: function(convId, source, gifId){
    UIState.picker = null;
    App.sendMessage(convId, '', { kind:'gif', gifId: gifId });
  },
  sendSceneImage: function(convId, source, scene){
    UIState.picker = null;
    App.sendMessage(convId, '', { kind:'scene', scene: scene });
  },
  sendImageFile: function(convId, source, input){
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev){
      downscaleImageData(ev.target.result, 900, function(url){
        UIState.picker = null;
        App.sendMessage(convId, '', { kind:'image', imageData: url });
      });
    };
    reader.readAsDataURL(file);
    input.value = '';
  },

  /* ---------- message reactions ---------- */
  toggleReactionBar: function(msgId){
    UIState.reactionFor = (UIState.reactionFor === msgId) ? null : msgId;
    refreshChatSurfaces();
  },
  reactToMsg: function(convId, msgId, emoji){
    const conv = getConv(convId);
    if (!conv) return;
    const m = conv.messages.find(function(x){ return x.id === msgId; });
    if (!m) return;
    m.reactions = m.reactions || [];
    const mineR = m.reactions.find(function(r){ return r.userId === DB.meId; });
    if (mineR && mineR.emoji === emoji){
      m.reactions = m.reactions.filter(function(r){ return r.userId !== DB.meId; });
    } else if (mineR){
      mineR.emoji = emoji;
    } else {
      m.reactions.push({ userId: DB.meId, emoji: emoji });
    }
    UIState.reactionFor = null;
    saveDB();
    refreshChatSurfaces();
  },

  /* ---------- stories: create ---------- */
  openStoryCreate: function(){
    UIState.storyCreate = { imageData: null, videoUrl: null, type: 'photo', scene: 'classroom' };
    const sceneOpts = Object.keys(SCENES).map(function(k){
      return '<option value="' + k + '"' + (k === 'classroom' ? ' selected' : '') + '>' + esc(SCENES[k].label) + '</option>';
    }).join('');
    const defPriv = DB.storySettings.whoCanView === 'close' ? 'close' : 'friends';
    App.openModal(App.xpHead('◎ Create story') +
      '<form onsubmit="return App.submitStory(event)"><div class="modal-bd">' +
        '<div id="storyPreview" class="story-create-preview">' + sceneHTML('classroom', 'Room 12, Class of 2012', 'story-preview-media') + '</div>' +
        '<div class="form-row"><label>Photo</label><input type="file" id="storyPhotoFile" accept="image/*" onchange="App.storyPhoto(this)"></div>' +
        '<div class="form-row"><label>Video clip</label><input type="file" id="storyVideoFile" accept="video/*" onchange="App.storyVideo(this)"></div>' +
        '<div class="form-row"><label>Or pick a scene</label><select class="input" id="storySceneSel" onchange="App.storyScene(this.value)">' + sceneOpts + '</select></div>' +
        '<div class="form-row"><label>Caption</label><input class="input" id="storyCaption" type="text" placeholder="Say something about this moment…" maxlength="120"></div>' +
        '<div class="form-row"><label>Visible to</label><select class="input" id="storyPrivacy">' +
          '<option value="friends"' + (defPriv === 'friends' ? ' selected' : '') + '>Friends</option>' +
          '<option value="close"' + (defPriv === 'close' ? ' selected' : '') + '>Close friends only</option>' +
          '<option value="private">Only me</option></select></div>' +
        '<p class="mini-meta">Stories disappear after 24 hours, then retire to your private archive.</p>' +
      '</div><div class="modal-ft"><button type="button" class="btn" onclick="App.closeModal()">Cancel</button>' +
      '<button type="submit" class="btn btn-primary">◎ Post story</button></div></form>');
  },
  storyPhoto: function(input){
    const file = input.files && input.files[0];
    if (!file || !UIState.storyCreate) return;
    const reader = new FileReader();
    reader.onload = function(ev){
      downscaleImageData(ev.target.result, 1000, function(url){
        const st = UIState.storyCreate;
        st.imageData = url; st.videoUrl = null; st.type = 'photo';
        const prev = document.getElementById('storyPreview');
        if (prev) prev.innerHTML = '<img class="story-preview-media" src="' + url + '" alt="Story photo">';
      });
    };
    reader.readAsDataURL(file);
  },
  storyVideo: function(input){
    const file = input.files && input.files[0];
    if (!file || !UIState.storyCreate) return;
    const st = UIState.storyCreate;
    st.videoUrl = URL.createObjectURL(file);
    st.imageData = null; st.type = 'video';
    const prev = document.getElementById('storyPreview');
    if (prev) prev.innerHTML = '<video class="story-preview-media" src="' + st.videoUrl + '" controls muted playsinline></video>';
  },
  storyScene: function(v){
    const st = UIState.storyCreate;
    if (!st) return;
    st.scene = v;
    if (!st.imageData && !st.videoUrl){
      const prev = document.getElementById('storyPreview');
      if (prev) prev.innerHTML = sceneHTML(v, null, 'story-preview-media');
    }
  },
  submitStory: function(e){
    e.preventDefault();
    const st = UIState.storyCreate || { scene: 'classroom', type: 'photo' };
    const caption = (document.getElementById('storyCaption') || {}).value || '';
    const privacy = (document.getElementById('storyPrivacy') || {}).value || 'friends';
    DB.stories = DB.stories || [];
    DB.stories.unshift({
      id: nextId('st'), userId: DB.meId, type: st.type || 'photo',
      scene: st.scene || 'classroom', imageData: st.imageData || null, videoUrl: st.videoUrl || null,
      duration: st.type === 'video' ? 10 : 5,
      caption: caption.trim(), privacy: privacy,
      closeFriends: privacy === 'close' ? (DB.storySettings.closeFriends || []).slice() : [],
      createdAt: Date.now(), expiresAt: Date.now() + 24 * 3600e3,
      viewedBy: [], likedBy: []
    });
    DB.stats.photosUploaded += (st.type === 'photo' ? 1 : 0);
    addPoints(20);
    saveDB();
    App.closeModal();
    const r = parseRoute();
    if (r.name === 'stories' || r.name === 'home') render(true);
    else location.hash = '#/stories';
    App.toast('Story posted ◎', 'Visible for 24 hours — then it retires to your archive.', DB.meId, { route:'stories', sound:true });
    App.checkAchievements();
    return false;
  },

  /* ---------- stories: viewer ---------- */
  openStoryViewer: function(userId){
    const list = activeStoriesFor(userId);
    if (!list.length){ App.toast('Story expired', 'That story has floated away into the archive.', null, { icon:'◎' }); return; }
    if (UIState.storyTimer){ clearInterval(UIState.storyTimer); UIState.storyTimer = null; }
    UIState.storyViewer = { userId: userId, ids: list.map(function(x){ return x.id; }), index: 0, startedAt: Date.now() };
    App.renderStoryViewer();
    App.startStoryTimer();
  },
  startStoryTimer: function(){
    if (UIState.storyTimer) clearInterval(UIState.storyTimer);
    UIState.storyTimer = setInterval(function(){
      const sv = UIState.storyViewer;
      if (!sv) return;
      const story = storyById(sv.ids[sv.index]);
      if (!story) return;
      const dur = (story.type === 'video' ? (story.duration || 9) : 5) * 1000;
      const pct = Math.min(100, (Date.now() - sv.startedAt) / dur * 100);
      const fill = document.getElementById('storyProgressFill');
      if (fill) fill.style.width = pct + '%';
      if (pct >= 100) App.storyNav(1);
    }, 100);
  },
  renderStoryViewer: function(){
    const sv = UIState.storyViewer;
    if (!sv) return;
    const story = storyById(sv.ids[sv.index]);
    if (!story){ App.closeStoryViewer(); return; }
    const owner = getUser(story.userId);
    const own = story.userId === DB.meId;
    if (!own && story.viewedBy.indexOf(DB.meId) === -1){ story.viewedBy.push(DB.meId); saveDB(); }
    const privLabel = { friends:'Friends', close:'Close friends', private:'Only me' };
    const segments = sv.ids.map(function(id, i){
      const fill = i < sv.index ? 'width:100%' : 'width:0%';
      return '<span class="story-seg"><i ' + (i === sv.index ? 'id="storyProgressFill"' : '') + ' style="' + fill + '"></i></span>';
    }).join('');
    let media;
    if (story.type === 'video' && story.videoUrl){
      media = '<video class="story-media-el" src="' + story.videoUrl + '" autoplay muted loop playsinline></video>';
    } else {
      media = storyThumbHTML(story, 'story-viewer-media');
    }
    const liked = story.likedBy.indexOf(DB.meId) !== -1;
    const footer = own
      ? '<div class="story-viewer-foot own"><span class="story-foot-note">👁 ' + story.viewedBy.length + ' viewed your story</span>' +
        '<button type="button" class="btn btn-small" onclick="App.openStoryViewers(\'' + story.id + '\')">View viewers</button></div>'
      : '<form class="story-reply-form" onsubmit="return App.replyToStory(event)">' +
          '<input class="input" id="storyReplyText" type="text" placeholder="Reply to ' + esc(owner.name.split(' ')[0]) + '\u2019s story…" autocomplete="off">' +
          '<button class="btn btn-primary btn-small" type="submit">Reply</button></form>' +
        '<button type="button" class="story-like-btn' + (liked ? ' liked' : '') + '" onclick="App.toggleStoryLike()" title="Like story">' + (liked ? '♥' : '♡') + '</button>';
    document.getElementById('modalRoot').innerHTML =
      '<div class="story-overlay" onclick="if(event.target===this)App.closeStoryViewer()">' +
        '<div class="story-viewer">' +
          '<div class="story-segments">' + segments + '</div>' +
          '<div class="story-viewer-hd">' + avatarHTML(owner, 'av-40', true) +
            '<span class="sv-main"><strong>' + esc(owner.name) + '</strong>' +
            '<span class="mini-meta" style="color:#dbe7fa">' + storyTimeLabel(story.createdAt) + ' ago • ' + esc(privLabel[story.privacy] || 'Friends') + '</span></span>' +
            (own ? '<button type="button" class="story-hd-btn" onclick="App.openStoryViewers(\'' + story.id + '\')" title="Viewers">👁 ' + story.viewedBy.length + '</button>' : '') +
            '<button type="button" class="story-hd-btn" onclick="App.closeStoryViewer()" title="Close">×</button>' +
          '</div>' +
          '<div class="story-viewer-media-wrap">' + media +
            '<button type="button" class="story-zone prev" onclick="App.storyNav(-1)" aria-label="Previous story">‹</button>' +
            '<button type="button" class="story-zone next" onclick="App.storyNav(1)" aria-label="Next story">›</button>' +
            (story.caption ? '<div class="story-caption">' + esc(story.caption) + '</div>' : '') +
          '</div>' +
          '<div class="story-viewer-ft">' + footer + '</div>' +
        '</div></div>';
  },
  storyNav: function(dir){
    const sv = UIState.storyViewer;
    if (!sv) return;
    const next = sv.index + dir;
    if (next < 0){ sv.startedAt = Date.now(); App.renderStoryViewer(); return; }
    if (next >= sv.ids.length){ App.closeStoryViewer(); return; }
    sv.index = next;
    sv.startedAt = Date.now();
    App.renderStoryViewer();
  },
  closeStoryViewer: function(){
    if (UIState.storyTimer){ clearInterval(UIState.storyTimer); UIState.storyTimer = null; }
    UIState.storyViewer = null;
    App.closeModal();
    render(true);
  },
  toggleStoryLike: function(){
    const sv = UIState.storyViewer;
    if (!sv) return;
    const story = storyById(sv.ids[sv.index]);
    if (!story) return;
    const elapsed = Date.now() - sv.startedAt;
    const i = story.likedBy.indexOf(DB.meId);
    if (i === -1){ story.likedBy.push(DB.meId); addPoints(3); } else story.likedBy.splice(i, 1);
    saveDB();
    App.renderStoryViewer();
    sv.startedAt = Date.now() - elapsed;
  },
  replyToStory: function(e){
    e.preventDefault();
    const sv = UIState.storyViewer;
    if (!sv) return false;
    const story = storyById(sv.ids[sv.index]);
    const input = document.getElementById('storyReplyText');
    const text = input ? input.value.trim() : '';
    if (!story || !text) return false;
    const ownerId = story.userId;
    App.closeStoryViewer();
    App.openChatByUser(ownerId);
    App.sendMessage(UIState.activeConv, text, { storyRef: { label: story.caption || sceneLabel(story.scene) } });
    App.toast('Story reply sent', 'Your reply landed in your DM with ' + getUser(ownerId).name.split(' ')[0] + '.', ownerId, { route:'messages', sound:true });
    return false;
  },
  openStoryViewers: function(storyId){
    const story = storyById(storyId);
    if (!story) return;
    const elapsed = UIState.storyViewer ? Date.now() - UIState.storyViewer.startedAt : 0;
    const rows = story.viewedBy.length ? story.viewedBy.map(function(uid){
      const u = getUser(uid);
      return '<div class="user-row">' + avatarLink(u, 'av-40', true) +
        '<div class="u-main"><div class="u-name"><a href="#/profile/' + esc(u.id) + '">' + esc(u.name) + '</a></div>' +
        '<div class="u-sub">' + esc(u.city || '') + ' • viewed your story</div></div>' +
        (story.likedBy.indexOf(uid) !== -1 ? '<span class="pill pill-red">♥ liked</span>' : '') + '</div>';
    }).join('') : '<div class="panel-bd">' + emptyState('👁', 'No viewers yet', 'When classmates watch, their names will show up here — only you can see this list.') + '</div>';
    App.openModal(App.xpHead('👁 Story viewers') +
      '<div class="modal-bd flush" style="padding:4px 0">' + rows + '</div>' +
      '<div class="modal-ft">' +
        (UIState.storyViewer ? '<button type="button" class="btn" style="margin-right:auto" onclick="App.backToStoryViewer()">← Back to story</button>' : '') +
        '<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button></div>');
    void elapsed;
  },
  backToStoryViewer: function(){
    App.renderStoryViewer();
  },
  archiveStory: function(storyId){
    const story = storyById(storyId);
    if (!story) return;
    story.expiresAt = Date.now() - 1000;
    saveDB();
    render(true);
    App.toast('Story ended 🗄', 'It has retired to your private archive.', DB.meId, { route:'stories' });
  },
  deleteStory: function(storyId){
    App.confirmAction('Delete this story?', 'It will be removed from your archive and viewer lists forever. The moment, however, lives on in your heart.', function(){
      DB.stories = DB.stories.filter(function(x){ return x.id !== storyId; });
      saveDB();
      render(true);
      App.toast('Story deleted', 'Gone from the archive. Poof.', null, { icon:'◎' });
    }, 'Yes, delete');
  },
  saveStorySettings: function(e){
    e.preventDefault();
    const val = function(id){ const el = document.getElementById(id); return el ? el.value : ''; };
    const chk = function(id){ const el = document.getElementById(id); return el ? !!el.checked : false; };
    DB.storySettings = {
      whoCanView: val('ssView') || 'friends',
      allowReplies: chk('ssReplies'),
      autoArchive: chk('ssArchive'),
      closeFriends: Array.prototype.slice.call(document.querySelectorAll('input[name="ssClose"]:checked')).map(function(i){ return i.value; })
    };
    saveDB();
    render(true);
    App.toast('Privacy saved 🔒', 'Your story settings are updated across afterclass..', null, { icon:'🔒', route:'stories', sound:true });
    return false;
  },

  /* ---------- achievements ---------- */
  checkAchievements: function(){
    const newly = [];
    ACHIEVEMENTS.forEach(function(def){
      if (!isEarned(def.id) && statValue(def.stat) >= def.target){
        DB.earned.push(def.id);
        addPoints(50);
        newly.push(def);
      }
    });
    if (!newly.length) return newly;
    saveDB();
    return newly;
  }
};

/* Expose for inline handlers & tinkering in the console */
App.mobileCreate = function(){
  const focusComposer = function(){
    const t = document.getElementById('composerText');
    if (!t) return;
    t.scrollIntoView({ behavior:'smooth', block:'center' });
    setTimeout(function(){ try { t.focus({ preventScroll:true }); } catch(e){ t.focus(); } }, 380);
  };
  if (location.hash !== '#/home' && location.hash !== '#' && location.hash !== ''){
    location.hash = '#/home';
    setTimeout(focusComposer, 520);
  } else {
    focusComposer();
  }
};
App.openAuthAbout = function(e){
  if (e) e.preventDefault();
  const wrap = document.querySelector('.auth-wrap');
  const box = document.getElementById('authAbout');
  if (wrap) wrap.style.display = 'none';
  if (box){ box.innerHTML = Pages.about(true); box.classList.remove('hidden'); }
  window.scrollTo(0, 0);
  return false;
};
App.closeAuthAbout = function(e){
  if (e) e.preventDefault();
  const wrap = document.querySelector('.auth-wrap');
  const box = document.getElementById('authAbout');
  if (wrap) wrap.style.display = '';
  if (box){ box.classList.add('hidden'); box.innerHTML = ''; }
  window.scrollTo(0, 0);
  return false;
};
App.authHome = function(e){
  if (e) e.preventDefault();
  App.closeAuthAbout();
  return false;
};
App.focusLogin = function(e){
  if (e) e.preventDefault();
  App.closeAuthAbout();
  App.showAuthTab('login');
  setTimeout(function(){
    const w = document.querySelector('.auth-window');
    if (w) w.scrollIntoView({ behavior:'smooth', block:'center' });
    const em = document.getElementById('loginEmail');
    if (em){ em.focus(); em.select && em.select(); }
  }, 60);
  return false;
};
/* ---------- 2004 masthead / about helpers ---------- */
App.focusRegister = function(e){
  if (e) e.preventDefault();
  App.closeAuthAbout();
  App.showAuthTab('register');
  setTimeout(function(){
    const w = document.querySelector('.auth-window');
    if (w) w.scrollIntoView({ behavior:'smooth', block:'center' });
    const n = document.getElementById('regName');
    if (n) n.focus();
  }, 60);
  return false;
};
App.doAboutLogin = function(e){
  if (e) e.preventDefault();
  const em = document.getElementById('aboutLoginEmail');
  const pw = document.getElementById('aboutLoginPassword');
  const err = document.getElementById('aboutLoginError');
  const mainEm = document.getElementById('loginEmail');
  const mainPw = document.getElementById('loginPassword');
  if (mainEm && em) mainEm.value = em.value;
  if (mainPw && pw) mainPw.value = pw.value;
  if (pw && pw.value.length < 8){ if (err) err.textContent = 'Password must be at least 8 characters.'; return false; }
  if (err) err.textContent = '';
  return App.doLogin(e);
};
App.tfAboutTop = function(e){
  if (e) e.preventDefault();
  window.scrollTo(0, 0);
  return false;
};
App.tfInfoClose = function(){
  const o = document.getElementById('tfInfoOverlay');
  if (o) o.remove();
};
App.tfInfo = function(kind, e){
  if (e) e.preventDefault();
  const old = document.getElementById('tfInfoOverlay');
  if (old) old.remove();
  const isPrivacy = kind === 'privacy';
  const title = isPrivacy ? 'Privacy' : 'Terms of Use';
  const body = isPrivacy
    ? '<p>Your profile is yours. Education details (school, class/grade, graduation year and city) are optional and are only shown according to the visibility you choose in Settings: everyone, friends only, or only me.</p>' +
      '<p>Stories disappear after 24 hours and your story archive is private — only you can see it.</p>' +
      '<p>Questions about your privacy? Write to <a href="mailto:hello@afterclass.school">hello@afterclass.school</a>.</p>'
    : '<p>afterclass. is a private community for old classmates. Accounts are only for verified classmates, and by joining you agree to keep it that way.</p>' +
      '<p>Be kind. Assume good faith, tease gently, and never punch down. Only share posts and photos you are happy for the class to see.</p>' +
      '<p>The founder may remove content or access that harms the community. When in doubt, write to <a href="mailto:hello@afterclass.school">hello@afterclass.school</a>.</p>';
  const wrap = document.createElement('div');
  wrap.id = 'tfInfoOverlay';
  wrap.className = 'tf-info-overlay';
  wrap.innerHTML = '<div class="tf-info-box"><div class="tf-info-hd"><span>' + title + '</span>' +
    '<button type="button" class="tf-info-close" onclick="App.tfInfoClose()">&times;</button></div>' +
    '<div class="tf-info-bd">' + body + '</div></div>';
  document.body.appendChild(wrap);
  return false;
};
/* ---------- backend auth client (Phase 1) ----------
   The real session lives in an HttpOnly cookie set by the server;
   the localStorage flag only remembers that a session existed so a
   reload can re-validate it against /api/auth/me. */
App.api = function(path, opts){
  opts = opts || {};
  return fetch(path, {
    method: opts.method || 'GET',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
  }).then(function(res){
    return res.json().catch(function(){ return {}; }).then(function(data){
      if (!res.ok){
        const err = new Error(data.error || ('Request failed (' + res.status + ')'));
        err.status = res.status;
        err.code = data.code;
        throw err;
      }
      return data;
    });
  }).catch(function(err){
    if (err && err.status) throw err;
    const net = new Error('Cannot reach the server. Check your connection and try again.');
    net.network = true;
    throw net;
  });
};
App.applyServerProfile = function(data){
  if (!data) return;
  const u = me();
  if (data.user && data.user.email) u.email = data.user.email;
  const prof = data.profile;
  if (prof){
    if (prof.displayName) u.name = prof.displayName;
    if (prof.headline !== undefined) u.headline = prof.headline;
    if (prof.mood) u.mood = prof.mood;
    if (prof.bio !== undefined) u.bio = prof.bio;
    u.school = prof.school || '';
    u.grade = prof.currentGrade || '';
    u.classYear = prof.graduationYear || '';
    u.city = prof.city || '';
    if (prof.eduVisibility) u.eduVisibility = prof.eduVisibility;
  }
  saveDB();
};
App.setBusy = function(btn, busy, label){
  if (!btn) return;
  if (busy){
    btn.dataset.label = btn.textContent;
    btn.disabled = true;
    btn.classList.add('is-busy');
    if (label) btn.textContent = label;
  } else {
    btn.disabled = false;
    btn.classList.remove('is-busy');
    if (btn.dataset.label) btn.textContent = btn.dataset.label;
    delete btn.dataset.label;
  }
};
App.showNotice = function(id, text){
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.classList.remove('hidden');
};
App.hideNotice = function(id){
  const el = document.getElementById(id);
  if (el) el.classList.add('hidden');
};
App.toggleForgot = function(show, e){
  if (e) e.preventDefault();
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const box = document.getElementById('forgotBox');
  if (!box) return false;
  if (show){
    loginForm.classList.add('hidden');
    registerForm.classList.add('hidden');
    document.getElementById('tabLogin').classList.remove('active');
    document.getElementById('tabRegister').classList.remove('active');
    box.classList.remove('hidden');
    const em = document.getElementById('forgotEmail');
    const loginEmail = document.getElementById('loginEmail');
    if (em && loginEmail && !em.value) em.value = loginEmail.value;
    if (em) em.focus();
  } else {
    App.showAuthTab('login');
  }
  return false;
};
App.doForgot = function(e){
  if (e) e.preventDefault();
  const em = document.getElementById('forgotEmail');
  const err = document.getElementById('forgotError');
  const btn = document.getElementById('forgotBtn');
  err.textContent = '';
  App.hideNotice('forgotSuccess');
  const email = em ? em.value.trim() : '';
  if (!email){ err.textContent = 'Enter your account email first.'; return false; }
  App.setBusy(btn, true, 'Sending…');
  if (App.sb()){
    App.sb().auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/?reset=1' })
      .then(function(r){ if (r.error) throw r.error; App.showNotice('forgotSuccess', 'If an account exists for that email, a password reset link is on its way.'); })
      .catch(function(e2){ err.textContent = 'Could not send the reset email. Try again.'; })
      .then(function(){ App.setBusy(btn, false); });
    return false;
  }
  App.api('/api/auth/forgot-password', { method:'POST', body:{ email:email } })
    .then(function(data){ App.showNotice('forgotSuccess', data.message || 'If an account exists for that email, a password reset link is on its way.'); })
    .catch(function(e2){ err.textContent = e2.message || 'Could not send the reset email. Try again.'; })
    .then(function(){ App.setBusy(btn, false); });
  return false;
};
App.requestVerification = function(e){
  if (e) e.preventDefault();
  const em = document.getElementById('loginEmail');
  const err = document.getElementById('loginError');
  const email = em ? em.value.trim() : '';
  if (!email){ err.textContent = 'Enter your account email above first, then request a new verification link.'; return false; }
  if (App.sb()){
    App.sb().auth.resend({ type:'signup', email:email, options:{ emailRedirectTo: location.origin + '/?auth_msg=verified' } })
      .then(function(r){ if (r.error) throw r.error; App.showNotice('loginSuccess', 'If that account still needs verifying, a new link is on its way.'); })
      .catch(function(e2){ err.textContent = (e2 && e2.message) || 'Could not send the verification email.'; });
    return false;
  }
  App.api('/api/auth/resend-verification', { method:'POST', body:{ email:email } })
    .then(function(data){ App.showNotice('loginSuccess', data.message || 'If that account still needs verifying, a new link is on its way.'); })
    .catch(function(e2){ err.textContent = e2.message || 'Could not send the verification email.'; });
  return false;
};
App.showResetBox = function(){
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const box = document.getElementById('resetBox');
  const forgotBox = document.getElementById('forgotBox');
  if (loginForm) loginForm.classList.add('hidden');
  if (registerForm) registerForm.classList.add('hidden');
  if (forgotBox) forgotBox.classList.add('hidden');
  const t1 = document.getElementById('tabLogin');
  const t2 = document.getElementById('tabRegister');
  if (t1) t1.classList.remove('active');
  if (t2) t2.classList.remove('active');
  if (box){
    box.classList.remove('hidden');
    const pw = document.getElementById('resetPassword');
    if (pw) pw.focus();
  }
};
App.doReset = function(e){
  if (e) e.preventDefault();
  const err = document.getElementById('resetError');
  const btn = document.getElementById('resetBtn');
  const pwEl = document.getElementById('resetPassword');
  const pass = pwEl ? pwEl.value : '';
  err.textContent = '';
  if (pass.length < 8){ err.textContent = 'Password must be at least 8 characters.'; return false; }
  if (App.sb()){
    App.setBusy(btn, true, 'Setting password…');
    App.sb().auth.updateUser({ password:pass })
      .then(function(r){ if (r.error) throw r.error; return App.sb().auth.signOut(); })
      .then(function(){
        window.__resetToken = '';
        App.showAuthTab('login');
        App.showNotice('loginSuccess', 'Password changed — sign in with your new password.');
      })
      .catch(function(e2){ err.textContent = (e2 && e2.message) || 'Could not reset your password. Open the reset link from your email again.'; })
      .then(function(){ App.setBusy(btn, false); });
    return false;
  }
  const token = window.__resetToken || new URLSearchParams(location.search).get('reset_token') || '';
  if (!token){ err.textContent = 'This reset link is missing its token. Open the link from your email again.'; return false; }
  App.setBusy(btn, true, 'Setting password…');
  App.api('/api/auth/reset-password', { method:'POST', body:{ token:token, password:pass } })
    .then(function(){
      window.__resetToken = '';
      App.showAuthTab('login');
      App.showNotice('loginSuccess', 'Password changed — sign in with your new password.');
    })
    .catch(function(e2){ err.textContent = e2.message || 'This reset link is invalid or has expired. Request a new one from the login screen.'; })
    .then(function(){ App.setBusy(btn, false); });
  return false;
};
App.checkAuthLanding = function(){
  const params = new URLSearchParams(location.search || '');
  const msg = params.get('auth_msg');
  const resetToken = params.get('reset_token');
  const resetParam = params.get('reset');
  if (resetToken){
    window.__resetToken = resetToken;
    App.showResetBox();
  } else if (resetParam === '1' && App.sb()){
    App.showResetBox();
  } else if (msg === 'verified'){
    App.showAuthTab('login');
    App.showNotice('loginSuccess', 'Email verified — you can sign in now.');
  } else if (msg === 'invalid'){
    App.showAuthTab('login');
    const err = document.getElementById('loginError');
    if (err) err.textContent = 'That verification link is invalid or expired. Sign in with an unverified account to request a new one.';
  }
  if (msg || resetToken || resetParam){
    params.delete('auth_msg');
    params.delete('reset_token');
    params.delete('reset');
    const qs = params.toString();
    history.replaceState({}, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  }
};
/* ---------- Supabase provider (active when authProvider === 'supabase') ----------
   The UI handlers above branch through App.sb(): when it returns a client,
   Supabase Auth/Postgres is used; otherwise the Phase-1 custom API runs.
   Authorization always comes from the Supabase session + RLS — the
   frontend never decides access on its own. */
App.sb = function(){
  return (window.AFTERCLASS_CONFIG && window.AFTERCLASS_CONFIG.authProvider === 'supabase')
    ? window.supabaseClient
    : null;
};
App.sbFetchAndApply = function(user, meta){
  const u = me();
  if (user && user.id) App._sbUserId = user.id;
  if (user && user.email) u.email = user.email;
  const sb = App.sb();
  if (!sb || !user){ saveDB(); return Promise.resolve(); }
  const done = function(prof, edu){
    const data = { user:{ id:user.id, email:user.email }, profile:null };
    if (prof || edu || meta){
      data.profile = {
        displayName: (prof && prof.display_name) || (meta && meta.display_name) || '',
        headline: (prof && prof.headline) || '',
        mood: (prof && prof.mood) || '',
        bio: (prof && prof.bio) || '',
        school: (edu && edu.school) || (meta && meta.school) || '',
        currentGrade: (edu && edu.current_grade) || (meta && meta.current_grade) || '',
        graduationYear: (edu && edu.graduation_year) || (meta && meta.graduation_year) || '',
        city: (edu && edu.city) || (meta && meta.city) || '',
        eduVisibility: (edu && edu.edu_visibility) || 'friends'
      };
    }
    App.applyServerProfile(data);
    return data;
  };
  return sb.from('profiles').select('*').eq('id', user.id).maybeSingle()
    .then(function(r){
      return sb.from('profile_education').select('*').eq('user_id', user.id).maybeSingle()
        .then(function(r2){ return done(r && r.data, r2 && r2.data); });
    })
    .catch(function(){ return done(null, null); })
    .then(function(data){
      /* Safety net: if the signup trigger has not created rows yet
         (e.g. account created before the migration), backfill them. */
      if (data && data.profile && App._sbUserId){
        App.sbSyncProfile({
          displayName:data.profile.displayName, headline:data.profile.headline,
          mood:data.profile.mood, bio:data.profile.bio,
          school:data.profile.school, currentGrade:data.profile.currentGrade,
          graduationYear:data.profile.graduationYear, city:data.profile.city,
          eduVisibility:data.profile.eduVisibility
        }).catch(function(){});
      }
    });
};
App.sbSyncProfile = function(body){
  const sb = App.sb();
  const uid = App._sbUserId;
  if (!sb || !uid || !body) return Promise.reject(new Error('Not signed in'));
  const profMap = { displayName:'display_name', headline:'headline', mood:'mood', bio:'bio' };
  const eduMap = { school:'school', currentGrade:'current_grade', graduationYear:'graduation_year', city:'city', eduVisibility:'edu_visibility' };
  const prof = {};
  Object.keys(profMap).forEach(function(k){ if (body[k] !== undefined) prof[profMap[k]] = body[k]; });
  const edu = { user_id: uid };
  let hasEdu = false;
  Object.keys(eduMap).forEach(function(k){ if (body[k] !== undefined){ edu[eduMap[k]] = body[k]; hasEdu = true; } });
  let chain = Promise.resolve();
  if (Object.keys(prof).length){
    prof.id = uid;
    chain = chain.then(function(){
      return sb.from('profiles').upsert(prof).then(function(r){ if (r.error) throw r.error; });
    });
  }
  if (hasEdu){
    chain = chain.then(function(){
      return sb.from('profile_education').upsert(edu).then(function(r){ if (r.error) throw r.error; });
    });
  }
  return chain;
};
App.sbRestore = function(){
  const sb = App.sb();
  if (!sb) return;
  sb.auth.getSession().then(function(r){
    App.checkAuthLanding();
    const session = r && r.data && r.data.session;
    if (session && session.user){
      return App.sbFetchAndApply(session.user).then(function(){ App.enterApp(); });
    }
    try { localStorage.removeItem(SESSION_KEY); } catch(e){}
  }).catch(function(){ App.checkAuthLanding(); });
  if (sb.auth.onAuthStateChange){
    sb.auth.onAuthStateChange(function(event){
      if (event === 'PASSWORD_RECOVERY') App.showResetBox();
      if (event === 'SIGNED_OUT'){ try { localStorage.removeItem(SESSION_KEY); } catch(e){} }
    });
  }
};
window.App = App;
window.Player = Player;
window.UIState = UIState;

/* ---------- player & clock heartbeat ---------- */
function tickAll(){
  const clock = document.getElementById('taskClock');
  if (clock){
    try { clock.textContent = new Date().toLocaleTimeString([], { hour:'numeric', minute:'2-digit' }); }
    catch(e){ clock.textContent = ''; }
  }
  if (!Player.playing) return;
  const track = trackById(Player.currentId);
  if (!track) return;
  Player.progress++;
  if (Player.progress >= track.duration){ App.stepTrack(1); return; }
  const bar = document.getElementById('npProgress');
  if (bar) bar.style.width = (Player.progress / track.duration * 100) + '%';
  const cur = document.getElementById('npCurrent');
  if (cur) cur.textContent = fmtTime(Player.progress);
}

/* ---------- init ---------- */
loadDB();
Player.currentId = DB.tracks && DB.tracks[0] ? DB.tracks[0].id : null;
Player.progress = 18;

window.addEventListener('hashchange', function(){
  if (hasSession()){ App.closeModal(); render(false); }
});
document.addEventListener('click', function(e){
  const wrap = e.target.closest ? e.target.closest('.start-wrap') : null;
  if (!wrap) App.closeStart();
});
tickAll();
setInterval(tickAll, 1000);
document.addEventListener('keydown', function(e){
  if (!UIState.storyViewer) return;
  if (e.key === 'ArrowRight') App.storyNav(1);
  else if (e.key === 'ArrowLeft') App.storyNav(-1);
  else if (e.key === 'Escape') App.closeStoryViewer();
});

if (App.sb()){
  App.sbRestore();
} else if (hasSession()){
  /* Re-validate the HttpOnly session cookie with the server before
     showing the app — the localStorage flag alone no longer opens
     protected pages. */
  App.api('/api/auth/me')
    .then(function(data){
      App.applyServerProfile(data);
      App.enterApp();
    })
    .catch(function(){
      try { localStorage.removeItem(SESSION_KEY); } catch(e){}
    });
} else {
  App.checkAuthLanding();
}
