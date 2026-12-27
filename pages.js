/* ============================================================
   THE CIRCLE — page templates
   Each function returns an HTML string for #view.
   Partials (conversation list, member grid, chat panel…) are
   separate so App can refresh just that slice without losing
   whatever the user is typing elsewhere.
   ============================================================ */

const Pages = {

  /* ---------------- HOME ---------------- */
  home: function(){
    const u = me();
    const dailyPoll = DB.polls[0];
    const online = onlineUsers().slice(0, 6);
    const birthdayUsers = DB.users.filter(function(x){ return x.birthday; });
    const fameTop = DB.users.slice().sort(function(a,b){ return effectivePoints(b) - effectivePoints(a); }).slice(0, 3);
    const filter = UIState.feedFilter || 'all';

    let posts = DB.posts.filter(function(p){ return !p.removed; });
    if (filter === 'photos') posts = posts.filter(function(p){ return p.scene || p.imageData; });
    if (filter === 'discussed') posts = posts.filter(function(p){ return p.comments.length >= 2; });
    const visible = posts.slice(0, UIState.feedLimit || 4);
    const hasMore = posts.length > visible.length;

    const leftNav = [
      ['home','⌂','Home','#/home'],
      ['profile','☺','My Profile','#/profile/me'],
      ['friends','👥','Friends','#/friends'],
      ['messages','✉','Messages','#/messages'],
      ['groups','🎓','Groups','#/messages'],
      ['stories','◎','Stories','#/stories'],
      ['memories','⟲','Memories','#/memories'],
      ['settings','⚙','Settings','#/settings']
    ].map(function(n){
      return '<a href="' + n[3] + '" data-nav="' + n[0] + '"><span style="width:17px;text-align:center">' + n[1] + '</span>' + n[2] +
        (n[0] === 'messages' && unreadMessages() ? '<span class="unread-pill cnt">' + unreadMessages() + '</span>' : '') +
        (n[0] === 'friends' && incomingRequests().length ? '<span class="unread-pill cnt">' + incomingRequests().length + '</span>' : '') +
        '</a>';
    }).join('');

    const maintenance = DB.admin.maintenance
      ? '<div class="notice-bar">⚠ <span><strong>Maintenance mode is on.</strong> afterclass. is being polished — a few things may look delightfully vintage for a moment.</span></div>' : '';

    const composerSceneOpts = '<option value="">No photo</option>' + Object.keys(SCENES).map(function(k){
      return '<option value="' + k + '">' + esc(SCENES[k].label) + '</option>';
    }).join('');

    const left = '<div class="stack">' +
      '<section class="panel side-profile">' +
        '<div class="side-profile-top">' + avatarLink(u, 'av-64', true) +
          '<div class="side-profile-meta"><div class="name"><a href="#/profile/me">' + esc(u.name) + '</a></div>' +
          '<div class="side-status">' + statusDot(u.status) + '<span>' + esc(STATUS_LABEL[u.status] || 'Online') + '</span></div>' +
          '<div class="side-mood">“' + esc(u.mood || 'Good vibes') + '”</div></div>' +
        '</div>' +
        '<a class="side-view-profile" href="#/profile/me">View Profile →</a>' +
        '<div class="menu-list side-nav">' + leftNav + '</div>' +
      '</section>' +
      panel('The Lounge',
        '<div class="menu-list" style="margin:-11px">' +
        '<a href="#/messages/c3"><span style="width:17px;text-align:center">🎓</span>Class of 2012 — Reunion Crew <span class="pill cnt">5</span></a>' +
        '<a href="#/messages/c5"><span style="width:17px;text-align:center">🏏</span>Cricket Club XI <span class="pill cnt">5</span></a>' +
        '<a href="#/memories"><span style="width:17px;text-align:center">❏</span>Photo Society <span class="pill cnt">9</span></a>' +
        '<button type="button" class="lounge-create" onclick="App.openGroupModal()">Create Room +</button>' +
        '</div>') +
      '<div class="vibe-card"><div class="vibe-sky">☁ <span class="vibe-cat">🐈</span> ☁</div><div class="vibe-text">Good vibes only. :)</div></div>' +
      '</div>';

    const center = '<div class="stack col-feed">' + Pages.storiesStrip() +
      '<section class="panel composer" id="composerPanel"><div class="panel-bd composer-bd">' +
          '<form onsubmit="return App.createPost(event)">' +
            '<div class="composer-top">' + avatarHTML(u, 'av-40', true) +
            '<textarea class="input composer-input" id="composerText" rows="1" placeholder="What\u2019s happening?"></textarea></div>' +
            '<div class="composer-actions">' +
              '<label class="composer-tool" for="composerFile" title="Add a photo">🖼 <span>Photo</span></label>' +
              '<input type="file" id="composerFile" accept="image/*" class="hidden" onchange="App.composerPhoto(this)">' +
              '<button type="button" class="composer-tool" onclick="App.openStoryCreate()" title="Make a video story">📹 <span>Video</span></button>' +
              '<button type="button" class="composer-tool" onclick="var t=document.getElementById(\'composerText\'); if(t && t.value.indexOf(\'feeling\')===-1){ t.value += (t.value?\' \':\'\') + \'\u2014 feeling nostalgic \u263a\'; t.focus(); }" title="Add a feeling">😊 <span>Feeling</span></button>' +
              '<span class="spacer"></span>' +
              '<button class="btn btn-primary composer-post" type="submit">Post</button>' +
            '</div>' +
            '<div id="composerPreview"></div>' +
          '</form>' +
        '</div></section>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
        '<div class="feed-tabs">' +
          '<button class="chip' + (filter === 'all' ? ' active' : '') + '" onclick="App.setFeedFilter(\'all\')">All Posts</button>' +
          '<button class="chip' + (filter === 'photos' ? ' active' : '') + '" onclick="App.setFeedFilter(\'photos\')">Photos</button>' +
          '<button class="chip' + (filter === 'discussed' ? ' active' : '') + '" onclick="App.setFeedFilter(\'discussed\')">Most Discussed</button>' +
        '</div><span class="mini-meta" style="margin-left:auto">' + posts.length + ' posts from the class</span>' +
      '</div>' +
      visible.map(postCard).join('') +
      (hasMore
        ? '<button class="btn" style="align-self:center;padding:8px 22px" onclick="App.loadMorePosts()">▼ &nbsp;Load older posts</button>'
        : '<div class="mini-meta" style="text-align:center;padding:4px">You\u2019ve reached the bottom of the feed — good vibes only. ☺</div>') +
      '</div>';

    const onlineList = online.length
      ? online.map(function(o){
          return '<div class="user-row" style="padding-left:2px;padding-right:2px">' + avatarLink(o, 'av-32', true) +
            '<div class="u-main"><div class="u-name"><a href="#/profile/' + esc(o.id) + '">' + esc(o.name) + '</a></div>' +
            '<div class="u-sub">' + esc(o.status === 'online' ? (o.mood || 'Online') : (STATUS_LABEL[o.status] || 'Online')) + '</div></div>' +
            '<button class="icon-btn" onclick="App.openChatByUser(\'' + o.id + '\')" title="Chat with ' + esc(o.name) + '">✉</button></div>';
        }).join('')
      : '<p class="mini-meta">Nobody is online right now. afterclass. is quiet — eerily quiet.</p>';

    const notifPreview = DB.notifications.slice(0, 3).map(function(n){
      const actor = getUser(n.actorId);
      return '<div class="user-row" style="padding-left:2px;padding-right:2px">' + avatarLink(actor, 'av-32') +
        '<div class="u-main"><div style="font-size:12px"><a href="#/profile/' + esc(actor.id) + '"><strong>' + esc(actor.name) + '</strong></a> ' + esc(n.text) + '</div>' +
        '<div class="u-sub">' + esc(n.time) + '</div></div></div>';
    }).join('');

    const fameMini = fameTop.map(function(x, i){
      return '<div class="user-row" style="padding-left:2px;padding-right:2px"><span class="medal">' + (i + 1) + '</span>' +
        avatarLink(x, 'av-32') +
        '<div class="u-main"><div class="u-name"><a href="#/profile/' + esc(x.id) + '">' + esc(x.name) + '</a></div>' +
        '<div class="u-sub">' + effectivePoints(x) + ' pts</div></div></div>';
    }).join('');

    const right = '<div class="stack">' +
      panel('Online Friends', onlineList +
        '<div style="margin-top:7px"><a href="#/friends">See all friends →</a></div>', '<span class="online-count">● ' + onlineUsers().length + ' online</span>') +
      panel('Latest Notifications', notifPreview +
        '<div style="margin-top:7px"><a href="#/notifications">View all notifications →</a></div>') +
      '</div>';

    return maintenance + '<div class="layout-3">' + left + center + right + '</div>';
  },

  /* ---------------- PROFILE ---------------- */
  profile: function(id){
    const user = getUser(id || 'me');
    const isSelf = user.id === DB.meId;
    const userPosts = DB.posts.filter(function(p){ return p.userId === user.id && !p.removed; });
    const friends = isSelf ? friendUsers() : friendUsers().slice(0, 4);

    // photo strip: their post photos + album photos they added
    let stripPhotos = [];
    userPosts.forEach(function(p){ if (p.scene || p.imageData) stripPhotos.push({ scene:p.scene, imageData:p.imageData, label:sceneLabel(p.scene) }); });
    DB.albums.forEach(function(al){ al.photos.forEach(function(ph){ if (ph.addedBy === user.id) stripPhotos.push(ph); }); });
    stripPhotos = stripPhotos.slice(0, 6);

    const tabBase = '#/profile/' + user.id;
    const tabs = '<div class="profile-tabs">' +
      '<a href="' + tabBase + '" class="active">Wall</a>' +
      '<a href="#/memories">Photos</a>' +
      '<a href="#/friends">Friends (' + (isSelf ? friendUsers().length : user.friendsTotal) + ')</a></div>';

    let actions = '';
    if (isSelf){
      actions = '<button class="btn" onclick="App.openAvatarModal()">📷 Change Photo</button>' +
                '<a class="btn" href="#/settings">⚙ Edit Profile</a>' +
                '<a class="btn btn-primary" href="#/home">✎ Write a Post</a>';
    } else {
      actions = relationActions(user) +
        (user.relation === 'friend'
          ? '<button class="btn" onclick="App.unfriend(\'' + user.id + '\')">Remove friend</button>'
          : '');
    }

    const about = panel('☺ About ' + esc(user.name.split(' ')[0]),
      '<dl class="detail-grid">' +
        '<dt>Name</dt><dd>' + esc(user.name) + '</dd>' +
        '<dt>Headline</dt><dd>' + esc(user.headline || '') + '</dd>' +
        '<dt>Mood</dt><dd><span class="pill mood-pill">“' + esc(user.mood || '') + '”</span> ' + statusPill(user) + '</dd>' +
        '<dt>Joined</dt><dd>' + esc(user.joined || '') + '</dd>' +
        '<dt>Bio</dt><dd>' + esc(user.bio || '') + '</dd>' +
        '<dt>Loves</dt><dd><div class="hobbies">' + (user.hobbies || []).map(function(h){ return '<span class="pill">' + esc(h) + '</span>'; }).join('') + '</div></dd>' +
      '</dl>');

    const friendsPanel = panel('👥 Friends ' + (isSelf ? '(' + friendUsers().length + ')' : '— mutual preview'),
      '<div class="friend-grid" style="grid-template-columns:repeat(auto-fill,minmax(104px,1fr))">' +
      friends.map(function(f){
        return '<div class="friend-card" style="padding:10px 6px 8px">' + avatarLink(f, 'av-48', true) +
          '<div class="fc-name" style="font-size:11.5px"><a href="#/profile/' + esc(f.id) + '">' + esc(f.name) + '</a></div>' +
          '<div class="mini-meta">' + esc(STATUS_LABEL[f.status] || '') + '</div></div>';
      }).join('') + '</div>' +
      '<div style="margin-top:8px"><a href="#/friends">See all friends →</a></div>');

    const photosPanel = panel('❏ Photo Wall',
      stripPhotos.length
        ? '<div class="photo-strip">' + stripPhotos.map(function(ph){
            return '<a href="#/memories" title="' + esc(ph.label || '') + '">' + photoHTML(ph, 'scene-sm') + '</a>';
          }).join('') + '</div><div style="margin-top:8px"><a href="#/memories">Open Memory Lane →</a></div>'
        : '<p class="mini-meta">No photos on this wall yet. Memory Lane awaits donations.</p>');

    const wallPosts = userPosts.length
      ? userPosts.map(postCard).join('')
      : panel('✎ Wall', emptyState('✎', 'Nothing on this wall yet',
          isSelf ? 'Write your first post from the News Feed and it will live here proudly.'
                 : user.name.split(' ')[0] + ' hasn\u2019t posted yet. Say hello from Messages instead.', ''));

    const eduVis = user.eduVisibility || 'friends';
    const eduVisible = isSelf || eduVis === 'everyone' || (eduVis === 'friends' && user.relation === 'friend');
    const eduRows = [];
    if (user.school) eduRows.push(['School', user.school]);
    if (user.grade) eduRows.push(['Current class/grade', user.grade]);
    if (user.classYear) eduRows.push(['Graduation year / batch', user.classYear]);
    if (user.city) eduRows.push(['City', user.city]);
    const educationPanel = (eduVisible && (eduRows.length || isSelf))
      ? panel('🎓 Education & Background',
          eduRows.length
            ? '<dl class="detail-grid">' + eduRows.map(function(r){ return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>' +
              (isSelf && eduVis === 'onlyme' ? '<p class="mini-meta" style="margin-top:6px">🔒 Only you can see this section.</p>' : '')
            : '<p class="mini-meta">No education details yet.</p><div style="margin-top:7px"><a class="btn btn-small" href="#/settings">Add in Settings</a></div>')
      : '';

    const leftCol = '<div class="stack">' + about + educationPanel + friendsPanel + photosPanel + '</div>';
    const rightCol = '<div class="stack">' + wallPosts + '</div>';

    const head = '<section class="panel" style="margin-bottom:14px">' +
      '<div class="profile-cover cover-' + esc(user.coverTheme || user.theme || 'blue') + '">' +
        sceneHTML(user.coverScene || 'classroom', null, '') +
      '</div>' +
      '<div class="profile-head-card"><div class="profile-head">' +
        avatarHTML(user, 'av-96', true) +
        '<div><div class="p-name">' + esc(user.name) + (user.banned ? ' <span class="pill pill-red">Banned</span>' : '') + '</div>' +
          '<div class="p-headline">' + esc(user.headline || '') + '</div>' +
          '<div style="margin-top:4px"><span class="pill mood-pill">Mood: “' + esc(user.mood || '') + '”</span> ' + statusPill(user) +
          (eduVisible && user.classYear ? ' <span class="pill">Batch of ' + esc(user.classYear) + '</span>' : '') +
          (user.role === 'Admin' ? ' <span class="pill pill-gold">⚙ Admin</span>' : '') + '</div></div>' +
        '<div class="profile-actions">' + actions + '</div>' +
      '</div>' +
      '<div class="profile-stats">' +
        '<div class="ps"><div class="num">' + (isSelf ? friendUsers().length : user.friendsTotal) + '</div><div class="lbl">Friends</div></div>' +
        '<div class="ps"><div class="num">' + userPosts.length + '</div><div class="lbl">Posts</div></div>' +
        '<div class="ps"><div class="num">' + stripPhotos.length + '</div><div class="lbl">Photos</div></div>' +
      '</div></div></section>';

    return head + tabs + '<div class="layout-2">' + leftCol + rightCol + '</div>';
  },

  /* ---------------- FRIENDS ---------------- */
  friends: function(){
    const incoming = incomingRequests();
    const outgoing = DB.users.filter(function(u){ return u.relation === 'outgoing'; });
    const none = DB.users.filter(function(u){ return u.id !== DB.meId && u.relation === 'none'; });

    const reqPanel = panel('☺ Friend Requests (' + incoming.length + ')',
      incoming.length
        ? incoming.map(function(u){ return userRow(u, true); }).join('')
        : emptyState('☺', 'No pending requests', 'When a classmate asks to reconnect, their request will appear here with a polite little fanfare.'));

    const outPanel = outgoing.length
      ? panel('✈ Requests You Sent',
          '<div class="panel-bd flush">' + outgoing.map(function(u){ return userRow(u, true); }).join('') + '</div>')
      : '';

    const suggested = panel('👥 Classmates of 2012 — say hello',
      '<div class="search-bar" style="margin-bottom:10px"><input class="input" id="friendSearch" type="search" placeholder="Search friends & classmates…" oninput="App.filterFriends(this.value)"></div>' +
      '<div id="friendGridWrap">' + Pages.friendsGrid('') + '</div>');

    return '<div class="page-head"><h1>☺ Friends</h1><span class="page-sub">' + friendUsers().length + ' friends • ' +
      incoming.length + ' waiting for your verdict • The whole class, conveniently reassembled.</span></div>' +
      '<div class="stack">' + reqPanel + outPanel + suggested + '</div>';
  },

  friendsGrid: function(query){
    const q = String(query || '').toLowerCase();
    const list = DB.users.filter(function(u){
      return u.id !== DB.meId && ['friend','none','outgoing'].indexOf(u.relation) !== -1 &&
             u.name.toLowerCase().indexOf(q) !== -1;
    });
    if (!list.length) return emptyState('🔍', 'No matches', 'No classmates match that search. The class photo may need a re-take.');
    return '<div class="friend-grid">' + list.map(userCard).join('') + '</div>';
  },

  /* ---------------- MESSAGES ---------------- */
  conversationList: function(query){
    const q = String(query || '').toLowerCase();
    const list = DB.conversations.filter(function(c){
      return convTitle(c).toLowerCase().indexOf(q) !== -1;
    });
    if (!list.length) return '<div class="panel-bd">' + emptyState('🔍', 'No conversations', 'Nobody matches that name. Try “Priya” — she\u2019s always around.') + '</div>';
    const activeId = UIState.activeConv;
    return list.map(function(c){
      const last = lastMessage(c);
      let av;
      if (c.type === 'group'){
        av = '<span class="avatar-wrap"><span class="avatar av-40 theme-gold">' + esc(initialsFor(convTitle(c)).slice(0,1) || 'G') + '</span></span>';
      } else {
        av = avatarHTML(getUser(c.userIds[0]), 'av-40', true);
      }
      const lastText = convPreviewText(c);
      return '<div class="conv-item' + (c.id === activeId ? ' active' : '') + (c.unread ? ' unread' : '') + '" onclick="App.openConversation(\'' + c.id + '\')">' +
        av + '<div class="cv-main"><div class="cv-name">' + esc(convTitle(c)) +
          (c.unread ? '<span class="unread-pill">' + c.unread + '</span>' : '') + '</div>' +
          '<div class="cv-last">' + esc(lastText) + '</div></div>' +
        '<span class="mini-meta">' + esc(last ? last.time : '') + '</span></div>';
    }).join('');
  },

  chatPanel: function(conv){
    if (!conv) return panel('✉ Messenger', emptyState('✉', 'No conversation selected', 'Pick someone from the list, or start a brand-new group chat.'));
    const isGroup = conv.type === 'group';
    const other = isGroup ? null : getUser(conv.userIds[0]);
    const subtitle = isGroup
      ? convMemberNames(conv)
      : (other ? esc(other.city || '') + ' • ' + esc(STATUS_LABEL[other.status] || '') + ' • ' + esc(other.mood || '') : '');
    const headRight = '<a class="btn btn-small chat-back" href="#/messages">← Chats</a> ' +
    (other ? '<a class="btn btn-small" href="#/profile/' + esc(other.id) + '">☺ Profile</a> ' : '') +
      '<button class="btn btn-small" type="button" onclick="App.nudge(\'' + conv.id + '\')">👋 Nudge</button>';

    const msgs = conv.messages.map(function(m){
      if (m.system) return '<div class="msg-sys">' + esc(m.text) + '</div>';
      const sender = getUser(m.from);
      const mineMsg = m.from === DB.meId;
      return '<div class="msg ' + (mineMsg ? 'me' : 'other') + '">' +
        (isGroup && !mineMsg ? '<span class="m-meta"><a href="#/profile/' + esc(sender.id) + '">' + esc(sender.name) + '</a></span>' : '') +
        '<div class="m-bubble">' + esc(m.text) + '</div>' +
        '<span class="m-meta">' + esc(sender.name.split(' ')[0]) + ' • ' + esc(m.time) + '</span></div>';
    }).join('');

    const typing = UIState.typing[conv.id]
      ? '<div class="msg other"><div class="m-bubble"><span class="typing"><i></i><i></i><i></i></span> <span class="mini-meta">typing…</span></div></div>'
      : '';

    const draftKey = 'page-' + conv.id;
    const draft = UIState.drafts[draftKey] || '';

    return '<section class="panel chat-panel" data-chat="' + esc(conv.id) + '">' +
      '<div class="panel-hd">' +
        (other ? avatarLink(other, 'av-32', true) : '<span class="avatar av-32 theme-gold">' + esc(initialsFor(convTitle(conv)).slice(0,1)) + '</span>') +
        '<span style="min-width:0"><strong>' + esc(convTitle(conv)) + '</strong>' +
        '<div class="mini-meta" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:340px">' + subtitle + '</div></span>' +
        '<span class="hd-right">' + headRight + '</span></div>' +
      '<div class="chat-messages" id="chatScroll-' + esc(conv.id) + '">' + msgs + typing + '</div>' +
      '<form class="chat-inputbar" onsubmit="return App.sendChatForm(event,\'' + conv.id + '\',\'page\')">' +
        '<button class="icon-btn" type="button" title="Insert a smiley" onclick="App.insertSmiley(\'page\')">☺</button>' +
        '<input class="input" id="chatInput-page-' + esc(conv.id) + '" type="text" placeholder="Type a message… (Enter to send)" autocomplete="off" value="' + esc(draft) + '" oninput="App.setDraft(\'' + draftKey + '\',this.value)">' +
        '<button class="btn btn-primary" type="submit">Send</button>' +
      '</form></section>';
  },

  messages: function(convId){
    let active = (convId && getConv(convId)) || getConv(UIState.activeConv) || DB.conversations[0];
    if (active) UIState.activeConv = active.id;

    const left = '<section class="panel">' +
      '<div class="panel-hd"><span>✉ Conversations</span>' +
      '<span class="hd-right"><button class="btn btn-small btn-primary" onclick="App.openGroupModal()">+ New Group</button></span></div>' +
      '<div class="panel-bd" style="padding-bottom:0"><input class="input" id="convSearch" type="search" placeholder="Search conversations…" style="width:100%" oninput="App.filterConversations(this.value)"></div>' +
      '<div id="convListWrap">' + Pages.conversationList('') + '</div></section>' +
      panel('💡 Messenger Tips',
        '<ul class="messenger-tip" style="margin:0;padding-left:17px">' +
        '<li>Press <strong>Nudge</strong> to wiggle someone\u2019s chat window, MSN-style.</li>' +
        '<li>Click the ☺ button for an instant classic smiley.</li>' +
        '<li>Click a friend\u2019s name anywhere to open a floating chat window.</li>' +
        '<li>Green dot = online. Amber = away making chai.</li></ul>');

    return '<div class="page-head"><h1>✉ Messages</h1><span class="page-sub">Private chats and group threads with your classmates. Floating messenger windows live at the bottom-right of every page.</span></div>' +
      '<div class="layout-2-narrow chat-wrap' + (convId ? ' conv-open' : '') + '"><div class="stack conv-list-side">' + left + '</div>' +
      '<div id="chatPanelWrap">' + Pages.chatPanel(active) + '</div></div>';
  },

  /* ---------------- NOTIFICATIONS ---------------- */
  notifications: function(){
    const items = DB.notifications.map(function(n){
      const actor = getUser(n.actorId);
      return '<div class="notif-item' + (n.read ? '' : ' unread') + '">' +
        '<span class="notif-icon ' + (NOTIF_CLS[n.type] || 'ni-system') + '">' + (NOTIF_ICONS[n.type] || '★') + '</span>' +
        '<div style="flex:1;min-width:0"><a href="#/profile/' + esc(actor.id) + '"><strong>' + esc(actor.name) + '</strong></a> ' + esc(n.text) +
        '<div class="mini-meta">' + esc(n.time) + (n.read ? '' : ' • New') + '</div></div>' +
        '<button class="btn btn-small" onclick="App.openNotification(\'' + n.id + '\')">View →</button></div>';
    }).join('');

    return '<div class="page-head"><h1>🔔 Notifications</h1>' +
      '<span class="page-sub">Likes, comments and plot twists from the class.</span>' +
      '<span class="head-actions"><button class="btn btn-primary" onclick="App.markAllRead()">✓ Mark all as read</button></span></div>' +
      '<section class="panel"><div class="panel-bd flush">' +
      (DB.notifications.length ? items : emptyState('🔔', 'All quiet', 'No notifications yet. When something happens, afterclass. will politely tap your shoulder.')) +
      '</div></section>';
  },

  /* ---------------- POLLS ---------------- */
  polls: function(){
    const daily = DB.polls[0];
    const past = DB.polls.slice(1);
    return '<div class="page-head"><h1>✓ Daily Polls</h1><span class="page-sub">One question a day, democratically settled by the class. Results update live when you vote.</span></div>' +
      '<div class="layout-2"><div class="stack">' +
        '<section class="panel"><div class="panel-titlebar"><span>🗳 Today\u2019s Question</span><span style="margin-left:auto" class="pill pill-gold">Live</span></div>' +
          '<div class="panel-bd">' + pollHTML(daily, true) + '</div></section>' +
        '<div style="display:flex;flex-direction:column;gap:14px">' +
          past.map(function(p){
            return '<section class="panel"><div class="panel-hd"><span>' + esc(p.tag) + '</span><span class="hd-right mini-meta">' + esc(p.ends) + '</span></div>' +
              '<div class="panel-bd">' + pollHTML(p) + '</div></section>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="stack">' +
        '<section class="panel"><div class="panel-hd"><span>✎ Ask afterclass.</span></div><div class="panel-bd">' +
          '<form onsubmit="return App.createPoll(event)">' +
            '<div class="form-row" style="align-items:flex-start"><label style="padding-top:6px">Question</label><input class="input" id="pollQuestion" type="text" placeholder="e.g. Best farewell-day song?" required></div>' +
            '<div class="form-row"><label>Option 1</label><input class="input" id="pollOpt1" type="text" placeholder="First option" required></div>' +
            '<div class="form-row"><label>Option 2</label><input class="input" id="pollOpt2" type="text" placeholder="Second option" required></div>' +
            '<div class="form-row"><label>Option 3</label><input class="input" id="pollOpt3" type="text" placeholder="Optional third option"></div>' +
            '<div class="form-row"><label>Option 4</label><input class="input" id="pollOpt4" type="text" placeholder="Optional fourth option"></div>' +
            '<button class="btn btn-primary" type="submit" style="margin-left:128px">+ Publish poll</button>' +
          '</form></div></section>' +
        panel('🗳 Poll etiquette',
          '<ul class="messenger-tip" style="margin:0;padding-left:17px">' +
          '<li>Vote once per poll — afterclass. has a long memory.</li>' +
          '<li>Yesterday\u2019s winner: <strong>Aloo samosa</strong>, by a landslide of nostalgia.</li>' +
          '<li>Winning options get framed in the (metaphorical) staff room.</li></ul>') +
      '</div></div>';
  },

  /* ---------------- WALL OF FAME ---------------- */
  fame: function(){
    const ranked = DB.users.slice().sort(function(a,b){ return effectivePoints(b) - effectivePoints(a); });
    const top = ranked.slice(0, 3);
    const order = [top[1], top[0], top[2]].filter(Boolean);
    const podiumCls = {}; podiumCls[top[0].id] = 'podium-1'; podiumCls[top[1].id] = 'podium-2'; podiumCls[top[2].id] = 'podium-3';

    const podium = '<div class="podium">' + order.map(function(x){
      const rank = ranked.indexOf(x) + 1;
      return '<div class="podium-col ' + podiumCls[x.id] + '">' +
        '<span class="medal">' + rank + '</span><br>' + avatarLink(x, 'av-64', true) +
        '<div style="font-weight:bold;margin-top:4px"><a href="#/profile/' + esc(x.id) + '">' + esc(x.name) + '</a></div>' +
        '<div class="mini-meta">' + effectivePoints(x) + ' pts</div>' +
        '<div class="podium-bar">' + rank + '</div></div>';
    }).join('') + '</div>';

    const rows = ranked.map(function(x, i){
      const trend = x.trend || '—';
      const trendCls = trend.indexOf('▲') === 0 ? 'trend-up' : (trend.indexOf('▼') === 0 ? 'trend-down' : '');
      return '<div class="rank-row"><span class="medal">' + (i + 1) + '</span>' + avatarLink(x, 'av-40', true) +
        '<div style="flex:1;min-width:0"><a href="#/profile/' + esc(x.id) + '"><strong>' + esc(x.name) + '</strong></a>' +
        '<div class="mini-meta">' + esc((x.badges || [])[0] || 'afterclass. Member') + ' • ' + esc(x.city || '') + '</div></div>' +
        '<span class="' + trendCls + '">' + esc(trend) + '</span>' +
        '<span class="r-points">' + effectivePoints(x) + ' pts</span></div>';
    }).join('');

    return '<div class="page-head"><h1>♛ Wall of Fame</h1><span class="page-sub">The Class of 2012 leaderboard. Points are earned by posting, poking, voting, chatting and generally being excellent.</span></div>' +
      '<div class="layout-2"><div class="stack">' +
        '<section class="panel"><div class="panel-titlebar"><span>🏆 This Week\u2019s Podium</span></div><div class="panel-bd" style="padding-bottom:0">' + podium + '</div></section>' +
        '<section class="panel"><div class="panel-hd"><span>Full Rankings</span></div><div class="panel-bd flush">' + rows + '</div></section>' +
      '</div>' +
      '<div class="stack">' +
        panel('★ How points work',
          '<ul class="messenger-tip" style="margin:0;padding-left:17px">' +
          '<li>Post: <strong>+30</strong> &nbsp;•&nbsp; Photo: <strong>+20</strong></li>' +
          '<li>Friend added: <strong>+50</strong> &nbsp;•&nbsp; Poll vote: <strong>+15</strong></li>' +
          '<li>Guestbook signature: <strong>+15</strong> &nbsp;•&nbsp; Poke: <strong>+10</strong></li>' +
          '<li>Like: <strong>+5</strong> &nbsp;•&nbsp; Message: <strong>+2</strong></li>' +
          '<li>Achievement unlocked: <strong>+50</strong></li></ul>') +
        panel('▲ Biggest Climber',
          '<div class="user-row" style="padding:0;border:none">' + avatarLink(getUser('dev'), 'av-48', true) +
          '<div class="u-main"><div class="u-name"><a href="#/profile/dev">Dev Chauhan</a></div>' +
          '<div class="u-sub">Up 6 places this week — the comeback arc is real.</div></div><span class="trend-up">▲ 6</span></div>' +
          '<p class="mini-meta" style="margin-top:6px">Priya Sharma holds a narrow lead over Aarav. The rivalry is friendly. Mostly.</p>') +
      '</div></div>';
  },

  /* ---------------- MUSIC ---------------- */
  music: function(){
    const current = (typeof Player !== 'undefined' && trackById(Player.currentId)) || DB.tracks[0];
    const playing = typeof Player !== 'undefined' && Player.playing;
    const filter = UIState.musicFilter || 'all';
    let list = DB.tracks.slice();
    if (filter === 'liked') list = list.filter(function(t){ return t.liked; });
    const progress = current ? (Player.progress / current.duration * 100) : 0;

    const eq = '<span class="eq' + (playing ? ' playing' : '') + '"><i></i><i></i><i></i><i></i><i></i></span>';

    const nowPlaying = current
      ? '<section class="now-playing" style="margin-bottom:14px"><div class="now-playing-in">' +
          '<div class="now-art">' + sceneHTML(current.scene, current.title, '') + '</div>' +
          '<div class="now-meta"><div class="mini-meta" style="color:#9fc2f5;font-weight:bold;text-transform:uppercase;letter-spacing:.5px">' +
            (playing ? '♪ Now playing in the Music Room' : 'Paused — afterclass. waits') + '</div>' +
            '<div class="np-title">' + esc(current.title) + '</div>' +
            '<div class="np-artist">' + esc(current.artist) + ' • ' + esc(current.genre) + ' • ' + esc(current.year) + '</div>' +
            '<div class="mini-meta" style="color:#cfe0fa">Shared by ' + esc(getUser(current.sharedBy).name) + ' • ' + current.plays + ' plays</div>' + eq +
            '<div class="player-controls">' +
              '<button class="ctrl-btn" onclick="App.playerPrev()" title="Previous">⏮</button>' +
              '<button class="play-btn" onclick="App.togglePlay()" title="Play / pause">' + (playing ? '❚❚' : '▶') + '</button>' +
              '<button class="ctrl-btn" onclick="App.playerNext()" title="Next">⏭</button>' +
              '<div class="np-progress"><div class="np-bar"><div class="np-fill" id="npProgress" style="width:' + progress + '%"></div></div>' +
              '<div class="np-times"><span id="npCurrent">' + fmtTime(Player.progress) + '</span><span>' + fmtTime(current.duration) + '</span></div></div>' +
            '</div></div></div></section>'
      : '';

    const sceneOpts = Object.keys(SCENES).map(function(k){
      return '<option value="' + k + '">' + esc(SCENES[k].label) + '</option>';
    }).join('');

    return '<div class="page-head"><h1>♫ Music Room</h1><span class="page-sub">Mixtapes, bus-song anthems and 2005 classics — shared by the class, for the class.</span></div>' +
      nowPlaying +
      '<div class="layout-2"><div class="stack">' +
        '<section class="panel"><div class="panel-hd"><span>🎵 afterclass. Playlist</span>' +
          '<span class="hd-right"><button class="chip' + (filter === 'all' ? ' active' : '') + '" onclick="App.setMusicFilter(\'all\')">All songs</button> ' +
          '<button class="chip' + (filter === 'liked' ? ' active' : '') + '" onclick="App.setMusicFilter(\'liked\')">♥ My likes</button></span></div>' +
          '<div class="panel-bd flush">' +
          (list.length ? list.map(function(t, i){ return trackRow(t, i); }).join('')
                       : emptyState('♫', 'No liked songs yet', 'Tap the ♥ on any track and it will move in here, rent-free.')) +
          '</div></section>' +
      '</div>' +
      '<div class="stack">' +
        '<section class="panel"><div class="panel-hd"><span>✎ Share a song</span></div><div class="panel-bd">' +
          '<form onsubmit="return App.addTrack(event)">' +
            '<div class="form-row"><label>Song title</label><input class="input" id="trackTitle" type="text" placeholder="e.g. Lag Ja Gale" required></div>' +
            '<div class="form-row"><label>Artist</label><input class="input" id="trackArtist" type="text" placeholder="e.g. Lata Mangeshkar" required></div>' +
            '<div class="form-row"><label>Genre</label><select class="input" id="trackGenre">' +
              '<option>Old Hindi</option><option>Retro Pop</option><option>Bollywood</option><option>Indie</option><option>Dance</option><option>Classical</option></select></div>' +
            '<div class="form-row"><label>Cover mood</label><select class="input" id="trackScene">' + sceneOpts + '</select></div>' +
            '<button class="btn btn-primary" type="submit" style="margin-left:128px">♫ Add to playlist</button>' +
          '</form></div></section>' +
        panel('💿 Mixtape etiquette',
          '<ul class="messenger-tip" style="margin:0;padding-left:17px">' +
          '<li>Every playlist needs one farewell-bus anthem. Non-negotiable.</li>' +
          '<li>Sharing a song also posts it to your wall candy.</li>' +
          '<li>Top-liked track this month: <strong>Purani Jeans</strong>.</li></ul>') +
      '</div></div>';
  },

  /* ---------------- MEMORY LANE ---------------- */
  memories: function(albumId){
    if (albumId){
      const album = DB.albums.find(function(a){ return a.id === albumId; });
      if (album) return Pages.albumDetail(album);
    }
    const cards = DB.albums.map(function(al){
      return '<div class="panel album-card" onclick="App.go(\'memories/' + esc(al.id) + '\')">' +
        sceneHTML(al.scene, null, 'scene-sm') +
        '<div class="album-meta"><div class="a-name">' + esc(al.name) + '</div>' +
        '<div class="mini-meta">' + esc(al.year) + ' • ' + al.photos.length + ' photos • ' +
        al.contributors.map(function(cid){ return esc(getUser(cid).name.split(' ')[0]); }).join(', ') + '</div>' +
        '<p style="font-size:12px;margin-top:4px">' + esc(al.desc) + '</p></div></div>';
    }).join('');

    return '<div class="page-head"><h1>❏ Memory Lane</h1>' +
      '<span class="page-sub">Photo albums from the Springdales years — digitised by Priya, treasured by everyone.</span>' +
      '<span class="head-actions"><button class="btn btn-primary" onclick="App.openAlbumModal()">+ New Album</button></span></div>' +
      '<div class="album-grid">' + cards + '</div>';
  },

  albumDetail: function(album){
    const sceneOpts = Object.keys(SCENES).map(function(k){
      return '<option value="' + k + '">' + esc(SCENES[k].label) + '</option>';
    }).join('');

    const photos = album.photos.map(function(ph, idx){
      const adder = getUser(ph.addedBy);
      return '<div class="photo-tile">' +
        '<div onclick="App.openLightbox(\'' + esc(album.id) + '\',' + idx + ')">' + photoHTML(ph, 'scene-sm') + '</div>' +
        '<div class="photo-tile-ft"><div class="pt-label" title="' + esc(ph.label) + '">' + esc(ph.label) + '<div class="mini-meta" style="font-weight:normal">by ' + esc(adder.name.split(' ')[0]) + '</div></div>' +
        '<button class="icon-btn like-btn' + (ph.liked ? ' liked' : '') + '" onclick="App.likePhoto(\'' + esc(album.id) + '\',' + idx + ')" title="Like photo">' + (ph.liked ? '♥' : '♡') + '</button>' +
        '<span class="mini-meta">' + ph.likes + '</span></div></div>';
    }).join('');

    return '<div class="page-head"><h1>❏ ' + esc(album.name) + '</h1>' +
      '<span class="page-sub">' + esc(album.year) + ' • ' + album.photos.length + ' photos • ' + esc(album.desc) + '</span>' +
      '<span class="head-actions"><a class="btn" href="#/memories">← All albums</a></span></div>' +
      '<div class="layout-2"><div class="stack">' +
        (album.photos.length
          ? '<div class="photo-grid">' + photos + '</div>'
          : '<section class="panel"><div class="panel-bd">' + emptyState('❏', 'No photos yet', 'This album is a beautiful empty frame. Add the first photograph below.') + '</div></section>') +
      '</div>' +
      '<div class="stack">' +
        '<section class="panel"><div class="panel-hd"><span>+ Add a photo</span></div><div class="panel-bd">' +
          '<form onsubmit="return App.addPhotoForm(event,\'' + esc(album.id) + '\')">' +
            '<div class="form-row"><label>Caption</label><input class="input" id="photoLabel" type="text" placeholder="e.g. The winning run, zoomed" required></div>' +
            '<div class="form-row"><label>Memory scene</label><select class="input" id="photoScene">' + sceneOpts + '</select></div>' +
            '<div class="form-row"><label>Or upload</label><input type="file" id="photoFile" accept="image/*" onchange="App.memoryPhoto(this)"></div>' +
            '<div id="memoryPreview" style="margin:0 0 9px 128px"></div>' +
            '<button class="btn btn-primary" type="submit" style="margin-left:128px">❏ Add to album</button>' +
            '<p class="form-hint" style="margin-left:128px">Uploads a real photo from your device, or picks a scenic stand-in.</p>' +
          '</form></div></section>' +
        panel('👥 Contributors',
          album.contributors.map(function(cid){
            const cu = getUser(cid);
            return '<div class="user-row" style="padding-left:0;padding-right:0">' + avatarLink(cu, 'av-32', true) +
              '<div class="u-main"><div class="u-name"><a href="#/profile/' + esc(cu.id) + '">' + esc(cu.name) + '</a></div>' +
              '<div class="u-sub">' + album.photos.filter(function(p){ return p.addedBy === cid; }).length + ' photos added</div></div></div>';
          }).join('')) +
      '</div></div>';
  },

  /* ---------------- ACHIEVEMENTS ---------------- */
  achievements: function(){
    const pts = calcPoints();
    const level = Math.floor(pts / 500) + 1;
    const inLevel = pts % 500;
    const pct = Math.round(inLevel / 500 * 100);
    const earnedCount = DB.earned.length;
    const s = DB.stats;

    const statCards =
      '<div class="stat-grid" style="margin-bottom:0">' +
      [['✎', s.postsCreated, 'Posts'], ['♥', s.likesGiven, 'Likes given'], ['☞', s.pokesSent, 'Pokes sent'],
       ['✉', s.messagesSent, 'Messages'], ['✓', s.pollsVoted, 'Poll votes'], ['❏', s.photosUploaded, 'Photos shared']]
      .map(function(x){ return '<div class="stat-card"><div class="num" style="font-size:19px">' + x[0] + ' ' + x[1] + '</div><div class="lbl">' + x[2] + '</div></div>'; }).join('') +
      '</div>';

    return '<div class="page-head"><h1>★ Achievements</h1><span class="page-sub">Shiny proof that you are, officially, an afterclass. person. ' + earnedCount + ' of ' + ACHIEVEMENTS.length + ' unlocked.</span></div>' +
      '<section class="panel" style="margin-bottom:14px"><div class="panel-bd" style="display:flex;gap:18px;flex-wrap:wrap;align-items:center">' +
        '<div style="text-align:center;min-width:110px"><span class="medal" style="width:58px;height:58px;font-size:21px">' + level + '</span>' +
          '<div style="font-weight:bold;margin-top:5px">Level ' + level + '</div><div class="mini-meta">afterclass. Citizen</div></div>' +
        '<div style="flex:1;min-width:230px"><div style="display:flex;justify-content:space-between;font-size:12px"><strong>' + pts + ' points</strong><span class="mini-meta">' + (500 - inLevel) + ' pts to Level ' + (level + 1) + '</span></div>' +
          '<div class="level-bar"><div class="level-fill" style="width:' + pct + '%"></div></div>' +
          '<p class="mini-meta" style="margin-top:6px">Earn points by posting, poking, voting, chatting and sharing photos. Yes, poking counts. This is a serious platform.</p></div>' +
      '</div></section>' +
      '<div style="margin-bottom:14px">' + statCards + '</div>' +
      '<div class="ach-grid">' + ACHIEVEMENTS.map(achievementCard).join('') + '</div>';
  },

  /* ---------------- MEMBERS ---------------- */
  members: function(){
    const filter = UIState.memberFilter || 'all';
    const chip = function(key, label){
      return '<button class="chip' + (filter === key ? ' active' : '') + '" onclick="App.setMemberFilter(\'' + key + '\')">' + label + '</button>';
    };
    return '<div class="page-head"><h1>🎓 Classmates</h1><span class="page-sub">The whole class, minus the attendance register. Search and find anyone from the class.</span></div>' +
      '<section class="panel" style="margin-bottom:14px"><div class="panel-bd">' +
        '<div class="search-bar"><input class="input" id="memberSearch" type="search" placeholder="Search by name, city, hobby…" value="' + esc(UIState.memberQuery || '') + '" oninput="App.memberSearch(this.value)">' +
        '<span class="kbd-hint">Tip: try “cricket” or “Delhi”</span></div>' +
        '<div class="filter-chips">' + chip('all','Everyone') + chip('friends','My friends') + chip('online','Online now') + chip('incoming','Requests') + chip('new','New to afterclass.') + '</div>' +
      '</div></section>' +
      '<div id="membersWrap">' + Pages.membersGrid() + '</div>';
  },

  membersGrid: function(){
    const q = String(UIState.memberQuery || '').toLowerCase();
    const f = UIState.memberFilter || 'all';
    const list = DB.users.filter(function(u){
      if (u.id === DB.meId) return false;
      if (f === 'friends' && u.relation !== 'friend') return false;
      if (f === 'online' && u.status !== 'online') return false;
      if (f === 'incoming' && u.relation !== 'incoming') return false;
      if (f === 'new' && !(u.friendsTotal < 120)) return false;
      if (!q) return true;
      const hay = (u.name + ' ' + (u.city || '') + ' ' + (u.headline || '') + ' ' + (u.hobbies || []).join(' ') + ' ' + (u.favSong || '')).toLowerCase();
      return hay.indexOf(q) !== -1;
    });
    if (!list.length) return '<section class="panel"><div class="panel-bd">' + emptyState('🔍', 'Nobody by that name', 'Try a first name, a city, or a hobby. The class is small — someone will match.') + '</div></section>';
    return '<div class="friend-grid">' + list.map(userCard).join('') + '</div>';
  },

  /* ---------------- SETTINGS / CUSTOMIZE ---------------- */
  previewCard: function(user){
    return '<section class="panel" style="overflow:hidden">' +
      '<div class="profile-cover cover-' + esc(user.coverTheme || user.theme || 'blue') + '" style="height:104px;border-radius:0">' +
        sceneHTML(user.coverScene || 'classroom', null, 'scene-sm') + '</div>' +
      '<div style="padding:12px;text-align:center">' +
        avatarHTML(user, 'av-80', true) +
        '<div style="font-family:Verdana,sans-serif;font-weight:bold;font-size:17px;color:var(--fb-deep);margin-top:7px">' + esc(user.name) + '</div>' +
        '<div class="mini-meta">' + esc(user.headline || '') + '</div>' +
        '<div style="margin-top:5px"><span class="pill mood-pill">“' + esc(user.mood || '') + '”</span> ' + statusPill(user) + '</div>' +
        (eduLineText(user) ? '<div class="mini-meta" style="margin-top:6px">' + esc(eduLineText(user)) + '</div>' : '') +
        '<div class="mini-meta">♫ ' + esc(user.favSong || '') + '</div>' +
        '<div class="hobbies" style="justify-content:center;margin-top:7px">' + (user.hobbies || []).map(function(h){ return '<span class="pill">' + esc(h) + '</span>'; }).join('') + '</div>' +
      '</div></section>';
  },

  settings: function(){
    const u = me();
    const themes = ['blue','purple','teal','orange','pink','green','red','gold'];
    const avatarSwatches = themes.map(function(t){
      return '<label title="' + t + '"><input type="radio" name="avatarTheme" value="' + t + '"' + (u.theme === t ? ' checked' : '') + ' onchange="App.previewSettings()"><span class="sw theme-' + t + '"></span></label>';
    }).join('');
    const coverSwatches = themes.map(function(t){
      return '<label title="' + t + '"><input type="radio" name="coverTheme" value="' + t + '"' + ((u.coverTheme || u.theme) === t ? ' checked' : '') + ' onchange="App.previewSettings()"><span class="sw cover-' + t + '"></span></label>';
    }).join('');
    const sceneOpts = Object.keys(SCENES).map(function(k){
      return '<option value="' + k + '"' + (u.coverScene === k ? ' selected' : '') + '>' + esc(SCENES[k].label) + '</option>';
    }).join('');
    const moods = ['Cheerful','Nostalgic','Dreamy','Focused','Hungry','Adventurous','Sleepy','Loud','Bookish','Wandering'];

    const toggle = function(key, name, desc){
      return '<div class="toggle-row"><div class="t-main"><div class="t-name">' + name + '</div><div class="t-desc">' + desc + '</div></div>' +
        '<label class="switch"><input type="checkbox"' + (DB.settings[key] ? ' checked' : '') + ' onchange="App.saveToggle(\'' + key + '\',this.checked)"><span class="slider"></span></label></div>';
    };

    return '<div class="page-head"><h1>⚙ Customize Profile</h1><span class="page-sub">Make this corner of afterclass. unmistakably yours. Changes preview live on the right.</span></div>' +
      '<div class="layout-2"><div class="stack">' +
        '<section class="panel"><div class="panel-hd"><span>☺ Profile Details</span></div><div class="panel-bd">' +
          '<form onsubmit="return App.saveSettings(event)">' +
            '<div class="form-row"><label>Full name</label><input class="input" id="setName" type="text" value="' + esc(u.name) + '" required oninput="App.previewSettings()"></div>' +
            '<div class="form-row"><label>Headline</label><input class="input" id="setHeadline" type="text" value="' + esc(u.headline || '') + '" oninput="App.previewSettings()"></div>' +
            '<div class="form-row"><label>Mood</label><select class="input" id="setMood" onchange="App.previewSettings()">' +
              moods.concat([u.mood]).filter(function(v, i, a){ return v && a.indexOf(v) === i; }).map(function(m){
                return '<option' + (u.mood === m ? ' selected' : '') + '>' + esc(m) + '</option>';
              }).join('') + '</select></div>' +
            '<div class="form-row"><label>Appear as</label><select class="input" id="setStatus" onchange="App.previewSettings()">' +
              ['online','away','busy','offline'].map(function(st){
                return '<option value="' + st + '"' + (u.status === st ? ' selected' : '') + '>' + STATUS_LABEL[st] + (st === 'offline' ? ' (Invisible)' : '') + '</option>';
              }).join('') + '</select></div>' +
            '<div class="form-row"><label>City</label><input class="input" id="setCity" type="text" value="' + esc(u.city || '') + '" oninput="App.previewSettings()"></div>' +
            '<div class="form-row"><label>School</label><input class="input" id="setSchool" type="text" value="' + esc(u.school || '') + '" placeholder="Your school (optional)" oninput="App.previewSettings()"></div>' +
            '<div class="form-row"><label>Current class/grade</label><input class="input" id="setGrade" type="text" value="' + esc(u.grade || '') + '" placeholder="e.g. Grade 10 (optional)" oninput="App.previewSettings()"></div>' +
            '<div class="form-row"><label>Graduation year/batch</label><input class="input" id="setYear" type="text" inputmode="numeric" value="' + esc(u.classYear || '') + '" placeholder="e.g. 2012 (optional)" oninput="App.previewSettings()"></div>' +
            '<div class="form-row"><label>Favourite song</label><input class="input" id="setFavSong" type="text" value="' + esc(u.favSong || '') + '" oninput="App.previewSettings()"></div>' +
            '<div class="form-row" style="align-items:flex-start"><label style="padding-top:6px">Bio</label><textarea class="input" id="setBio" rows="3" oninput="App.previewSettings()">' + esc(u.bio || '') + '</textarea></div>' +
            '<div class="form-row"><label>Hobbies</label><input class="input" id="setHobbies" type="text" value="' + esc((u.hobbies || []).join(', ')) + '" oninput="App.previewSettings()"></div>' +
            '<p class="form-hint">Separate hobbies with commas — chips appear in your preview.</p>' +
            '<div class="form-row" style="align-items:flex-start"><label style="padding-top:6px">Avatar colour</label><div class="theme-swatches">' + avatarSwatches + '</div></div>' +
            '<div class="form-row" style="align-items:flex-start"><label style="padding-top:6px">Cover colour</label><div class="theme-swatches">' + coverSwatches + '</div></div>' +
            '<div class="form-row"><label>Cover scene</label><select class="input" id="setCoverScene" onchange="App.previewSettings()">' + sceneOpts + '</select></div>' +
            '<button class="btn btn-primary" type="submit" style="margin-left:128px;padding:7px 18px">✓ Save profile</button>' +
          '</form></div></section>' +
        '<section class="panel"><div class="panel-hd"><span>📷 Profile Picture</span></div><div class="panel-bd">' +
          '<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">' + avatarHTML(me(), 'av-96', true) +
          '<div style="flex:1;min-width:210px"><p style="margin-bottom:4px">' +
          (me().avatarUrl ? 'You have a profile photo — looking sharp.' : 'No photo yet — your initials are doing the heavy lifting.') +
          '</p><p class="mini-meta" style="margin-bottom:8px">Upload a picture and crop it square; it appears across posts, comments, friends and chats.</p>' +
          '<button type="button" class="btn btn-primary btn-small" onclick="App.openAvatarModal()">📷 ' + (me().avatarUrl ? 'Change photo' : 'Upload photo') + '</button> ' +
          (me().avatarUrl ? '<button type="button" class="btn btn-small" onclick="App.removeAvatar()">Remove</button>' : '') +
          '</div></div></div></section>' +
        '<section class="panel"><div class="panel-hd"><span>✉ Account &amp; Preferences</span></div><div class="panel-bd">' +
          '<dl class="detail-grid" style="margin-bottom:6px"><dt>Email</dt><dd>' + esc(u.email || 'demo@afterclass.school') + '</dd>' +
          '<dt>Role</dt><dd>' + esc(u.role) + ' • Member since ' + esc(u.joined || '2005') + '</dd></dl><hr class="sep">' +
          toggle('notifications', 'Notifications', 'Get a tap on the shoulder for likes and comments.') +
          toggle('sounds', 'Messenger sounds', 'Play a little pop when a new message arrives.') +
          toggle('showOnline', 'Show me as online', 'Let classmates see your green dot (or amber chai dot).') +
          '<div class="toggle-row"><div class="t-main"><div class="t-name">Education visibility</div><div class="t-desc">Who can see your Education &amp; Background section on your profile.</div></div>' +
          '<select class="input edu-vis-select" id="setEduVisibility" onchange="App.setEduVisibility(this.value)">' +
            [['everyone','Everyone'],['friends','Friends only'],['onlyme','Only me']].map(function(o){ return '<option value="' + o[0] + '"' + ((u.eduVisibility || 'friends') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
          '</select></div>' +
          '<hr class="sep"><div class="toggle-row"><div class="t-main"><div class="t-name" style="color:#b3261a">Reset demo data</div>' +
          '<div class="t-desc">Restore afterclass. to its factory-fresh 2005 state.</div></div>' +
          '<button class="btn btn-danger btn-small" onclick="App.confirmReset()">Reset…</button></div>' +
        '</div></section>' +
      '</div>' +
      '<div class="stack">' +
        '<div id="settingsPreview">' + Pages.previewCard(u) + '</div>' +
        panel('💡 Profile tips',
          '<ul class="messenger-tip" style="margin:0;padding-left:17px">' +
          '<li>A specific headline (“Canteen committee forever”) beats a generic one.</li>' +
          '<li>Your mood shows up in chat lists — choose wisely.</li>' +
          '<li>Classmates search by hobby, so list the good stuff.</li></ul>') +
      '</div></div>';
  },

  /* ---------------- ADMIN ---------------- */
  admin: function(){
    if (me().role !== 'Admin'){
      return '<section class="panel"><div class="panel-bd">' +
        emptyState('🔒', 'Admins only', 'The dashboard is for afterclass. admins. Your class captain has been notified with a raised eyebrow.') +
        '</div></section>';
    }
    const activePosts = DB.posts.filter(function(p){ return !p.removed; });
    const removedPosts = DB.posts.filter(function(p){ return p.removed; });
    const onlineNow = DB.users.filter(function(x){ return x.status === 'online'; }).length;

    const statCards = [
      ['🎓', DB.users.length, 'Classmates', 'whole class, reassembled'],
      ['✎', activePosts.length, 'Live posts', removedPosts.length + ' moderated'],
      ['✉', messageCountTotal(), 'Messages exchanged', 'and counting'],
      ['●', onlineNow, 'Online right now', 'green dots everywhere'],
      ['☺', incomingRequests().length, 'Friend requests', 'awaiting verdicts'],
      ['🔔', unreadNotifications(), 'Unread notifications', 'for you, boss']
    ].map(function(c){
      return '<div class="stat-card"><div class="num">' + c[0] + ' ' + c[1] + '</div><div class="lbl">' + c[2] + '</div><div class="delta">' + c[3] + '</div></div>';
    }).join('');

    const chartData = [['Mon',42],['Tue',68],['Wed',55],['Thu',90],['Fri',74],['Sat',126],['Sun',98]];
    const max = 140;
    const chart = '<div class="chart-bars">' + chartData.map(function(d){
      const h = Math.max(6, Math.round(d[1] / max * 130));
      return '<div class="bar-col"><div class="bar-val">' + d[1] + '</div><div class="bar" style="height:' + h + 'px"></div></div>';
    }).join('') + '</div><div class="bar-labels">' +
      chartData.map(function(d){ return '<span>' + d[0] + '</span>'; }).join('') + '</div>' +
      '<p class="mini-meta" style="margin-top:8px">Weekly visits — weekends are when the nostalgia hits hardest.</p>';

    const modList = function(list, emptyMsg){
      if (!list.length) return '<p class="mini-meta">' + emptyMsg + '</p>';
      return list.map(function(p){
        const author = getUser(p.userId);
        return '<div class="mod-row">' + avatarLink(author, 'av-32') +
          '<div class="m-main"><a href="#/profile/' + esc(author.id) + '"><strong>' + esc(author.name) + '</strong></a> ' +
          '<span class="mini-meta">' + esc(p.time) + ' • ♥ ' + p.likes + ' • 💬 ' + p.comments.length + '</span>' +
          '<div style="font-size:12px">' + esc(p.text.slice(0, 110)) + (p.text.length > 110 ? '…' : '') + '</div></div>' +
          (p.removed
            ? '<button class="btn btn-small btn-green" onclick="App.restorePost(\'' + p.id + '\')">Restore</button>'
            : '<button class="btn btn-small" onclick="App.removePost(\'' + p.id + '\')">Remove</button>') +
          '</div>';
      }).join('');
    };

    const userRows = DB.users.map(function(x){
      const isMe = x.id === DB.meId;
      return '<tr><td><div style="display:flex;gap:8px;align-items:center">' + avatarLink(x, 'av-32', true) +
        '<span><a href="#/profile/' + esc(x.id) + '"><strong>' + esc(x.name) + '</strong></a>' +
        '<div class="mini-meta">' + esc(x.city || '') + '</div></span></div></td>' +
        '<td>' + esc(x.role) + (x.banned ? ' <span class="pill pill-red">Banned</span>' : '') + '</td>' +
        '<td>' + statusPill(x) + '</td><td>' + effectivePoints(x) + '</td>' +
        '<td style="white-space:nowrap;text-align:right">' +
          (isMe ? '<span class="mini-meta">(you)</span>'
            : '<button class="btn btn-small" onclick="App.toggleAdminRole(\'' + x.id + '\')">' + (x.role === 'Admin' ? 'Remove admin' : 'Make admin') + '</button> ' +
              '<button class="btn btn-small' + (x.banned ? ' btn-green' : ' btn-danger') + '" onclick="App.toggleBan(\'' + x.id + '\')">' + (x.banned ? 'Unban' : 'Ban') + '</button>') +
        '</td></tr>';
    }).join('');

    const siteToggle = function(key, name, desc){
      return '<div class="toggle-row"><div class="t-main"><div class="t-name">' + name + '</div><div class="t-desc">' + desc + '</div></div>' +
        '<label class="switch"><input type="checkbox"' + (DB.admin[key] ? ' checked' : '') + ' onchange="App.siteToggle(\'' + key + '\',this.checked)"><span class="slider"></span></label></div>';
    };

    const activity = DB.notifications.slice(0, 6).map(function(n){
      const actor = getUser(n.actorId);
      return '<div class="activity-item">' + avatarLink(actor, 'av-28') +
        '<div><strong>' + esc(actor.name) + '</strong> ' + esc(n.text) + '<div class="mini-meta">' + esc(n.time) + '</div></div></div>';
    }).join('');

    return '<div class="page-head"><h1>⚙ Admin Dashboard</h1>' +
      '<span class="page-sub">Moderation, members and announcements for the afterclass.\u2019s one and only admin (that\u2019s you).</span>' +
      '<span class="head-actions"><a class="btn" href="#/home">← Back to feed</a></span></div>' +
      '<div class="stat-grid">' + statCards + '</div>' +
      '<div class="layout-2"><div class="stack">' +
        '<section class="panel chart-panel"><div class="panel-hd"><span>📊 Weekly Activity</span></div><div class="panel-bd">' + chart + '</div></section>' +
        '<section class="panel"><div class="panel-hd"><span>🛡 Moderation Queue — Recent Posts</span></div><div class="panel-bd">' +
          modList(activePosts.slice(0, 5), 'Nothing to moderate. Suspiciously peaceful.') +
          (removedPosts.length ? '<hr class="sep"><div style="font-weight:bold;margin-bottom:4px">Removed posts</div>' + modList(removedPosts, '') : '') +
        '</div></section>' +
        '<section class="panel"><div class="panel-hd"><span>📢 Post an Announcement</span></div><div class="panel-bd">' +
          '<form onsubmit="return App.announcement(event)">' +
            '<div class="form-row"><label>Title</label><input class="input" id="annTitle" type="text" placeholder="e.g. Reunion venue decided!" required></div>' +
            '<div class="form-row" style="align-items:flex-start"><label style="padding-top:6px">Message</label><textarea class="input" id="annBody" rows="3" placeholder="Tell the class…" required></textarea></div>' +
            '<button class="btn btn-primary" type="submit" style="margin-left:128px">📢 Publish announcement</button>' +
          '</form></div></section>' +
      '</div>' +
      '<div class="stack">' +
        '<section class="panel"><div class="panel-hd"><span>🎛 Site Controls</span></div><div class="panel-bd">' +
          siteToggle('registrationOpen', 'Registrations open', 'Allow new classmates to join afterclass..') +
          siteToggle('maintenance', 'Maintenance mode', 'Shows a notice banner on the home feed.') +
        '</div></section>' +
        panel('🕘 Recent Activity', activity || '<p class="mini-meta">Nothing yet.</p>') +
      '</div></div>' +
      '<section class="panel" style="margin-top:14px"><div class="panel-hd"><span>🎓 Member Management</span><span class="hd-right mini-meta">' + DB.users.length + ' members</span></div>' +
        '<div class="table-wrap"><table class="xp-table"><thead><tr><th>Member</th><th>Role</th><th>Status</th><th>Points</th><th style="text-align:right">Actions</th></tr></thead>' +
        '<tbody>' + userRows + '</tbody></table></div></section>';
  }
};

/* ============================================================
   Stories + upgraded DM panel (feature extension)
   ============================================================ */
Pages.storiesStrip = function(){
  const groups = storyGroups();
  const mine = myActiveStories();
  let items = '';
  if (mine.length){
    items += '<button type="button" class="ring-item" onclick="App.openStoryViewer(\'' + DB.meId + '\')" title="Your story — tap to watch">' +
      avatarHTML(me(), 'av-64', true) +
      '<span class="ring-name">Your story</span></button>';
  } else {
    items += '<button type="button" class="ring-item ring-create" onclick="App.openStoryCreate()" title="Create a story">' +
      '<span class="ring-add">+</span><span class="ring-name">Create Story</span></button>';
  }
  groups.filter(function(g){ return g.userId !== DB.meId; }).forEach(function(g){
    const u = getUser(g.userId);
    items += '<button type="button" class="ring-item" onclick="App.openStoryViewer(\'' + g.userId + '\')" title="' + esc(u.name) + '\u2019s story">' +
      avatarHTML(u, 'av-64', true) +
      '<span class="ring-name">' + esc(u.name.split(' ')[0]) + '</span></button>';
  });
  return '<section class="panel stories-panel"><div class="stories-head"><span>Stories</span>' +
    '<a href="#/stories">View All →</a></div>' +
    '<div class="stories-ring-row">' + items + '</div></section>';
};

Pages.pickerHTML = function(convId, source){
  const pk = UIState.picker;
  if (!pk || pk.convId !== convId) return '';
  const tab = pk.tab || 'emoji';
  const tabBtn = function(k, label){
    return '<button type="button" class="chip picker-tab' + (tab === k ? ' active' : '') + '" onclick="App.togglePicker(\'' + convId + '\',\'' + k + '\',\'' + source + '\')">' + label + '</button>';
  };
  let body = '';
  if (tab === 'emoji'){
    const EMOTIS = ['😀','😂','😍','😮','😢','😡','👍','👎','❤️','💙','🎉','🔥','✨','☀️','🌙','🎂','🏏','🚂','♫','☕','🍕','🐱','🌸','💯'];
    body = '<div class="emoji-grid">' + EMOTIS.map(function(em){
      return '<button type="button" class="emoji-cell" onclick="App.insertEmoji(\'' + convId + '\',\'' + source + '\',\'' + em + '\')">' + em + '</button>';
    }).join('') + '</div>';
  } else if (tab === 'gif'){
    body = '<div class="gif-grid">' + GIF_DEFS.map(function(g){
      return '<button type="button" class="gif-pick" onclick="App.sendGif(\'' + convId + '\',\'' + source + '\',\'' + g.id + '\')">' + gifTileHTML(g.id, 'gif-xs') + '</button>';
    }).join('') + '</div>';
  } else {
    body = '<div class="photo-pick-grid">' + Object.keys(SCENES).map(function(k){
      return '<button type="button" class="scene-pick" onclick="App.sendSceneImage(\'' + convId + '\',\'' + source + '\',\'' + k + '\')">' + sceneHTML(k, null, 'scene-sm') + '</button>';
    }).join('') +
    '<label class="scene-pick photo-upload-tile" for="pickerFile-' + source + '-' + convId + '">📷<br>Upload photo</label>' +
    '<input type="file" hidden id="pickerFile-' + source + '-' + convId + '" accept="image/*" onchange="App.sendImageFile(\'' + convId + '\',\'' + source + '\',this)"></div>';
  }
  return '<div class="chat-picker"><div class="picker-tabs">' + tabBtn('emoji', '☺ Emojis') + tabBtn('gif', 'GIFs') + tabBtn('photos', '❏ Photos') +
    '<button type="button" class="icon-btn picker-close" title="Close picker" onclick="App.togglePicker(\'' + convId + '\',\'' + tab + '\',\'' + source + '\')">×</button></div>' + body + '</div>';
};

/* Upgraded chat panel: bubbles via components, picker, attachments, receipts */
Pages.chatPanel = function(conv){
  if (!conv) return panel('✉ Messenger', emptyState('✉', 'No conversation selected', 'Pick someone from the list, or start a brand-new group chat.'));
  const isGroup = conv.type === 'group';
  const other = isGroup ? null : getUser(conv.userIds[0]);
  const subtitle = isGroup
    ? esc(convMemberNames(conv))
    : (other ? '<span class="presence-dot p-' + esc(other.status) + '"></span>' + esc(STATUS_LABEL[other.status] || '') + ' • ' + esc(other.city || '') + ' • ' + esc(other.mood || '') : '');
  const headRight = '<a class="btn btn-small chat-back" href="#/messages">← Chats</a> ' +
    (other ? '<a class="btn btn-small" href="#/profile/' + esc(other.id) + '">☺ Profile</a> ' : '') +
    '<button class="btn btn-small" type="button" onclick="App.nudge(\'' + conv.id + '\')">👋 Nudge</button>';
  const msgs = conv.messages.map(function(m){ return messageBubbleHTML(conv, m, false); }).join('');
  const typing = UIState.typing[conv.id]
    ? '<div class="msg other"><div class="m-bubble"><span class="typing"><i></i><i></i><i></i></span> <span class="mini-meta">typing…</span></div></div>' : '';
  const draftKey = 'page-' + conv.id;
  const draft = UIState.drafts[draftKey] || '';
  return '<section class="panel chat-panel" data-chat="' + esc(conv.id) + '">' +
    '<div class="panel-hd">' +
      (other ? avatarLink(other, 'av-32', true) : '<span class="avatar av-32 theme-gold">' + esc(initialsFor(convTitle(conv)).slice(0,1)) + '</span>') +
      '<span style="min-width:0"><strong>' + esc(convTitle(conv)) + '</strong>' +
      '<div class="mini-meta" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:340px">' + subtitle + '</div></span>' +
      '<span class="hd-right">' + headRight + '</span></div>' +
    '<div class="chat-messages" id="chatScroll-' + esc(conv.id) + '">' + msgs + typing + '</div>' +
    '<div id="picker-page-' + esc(conv.id) + '">' + Pages.pickerHTML(conv.id, 'page') + '</div>' +
    '<form class="chat-inputbar" onsubmit="return App.sendChatForm(event,\'' + conv.id + '\',\'page\')">' +
      '<button class="icon-btn" type="button" title="Emojis" onclick="App.togglePicker(\'' + conv.id + '\',\'emoji\',\'page\')">☺</button>' +
      '<button class="btn btn-small" type="button" title="Send a GIF" onclick="App.togglePicker(\'' + conv.id + '\',\'gif\',\'page\')">GIF</button>' +
      '<label class="icon-btn" for="chatFile-page-' + esc(conv.id) + '" title="Send a photo" style="cursor:pointer">❏</label>' +
      '<input type="file" hidden id="chatFile-page-' + esc(conv.id) + '" accept="image/*" onchange="App.sendImageFile(\'' + conv.id + '\',\'page\',this)">' +
      '<input class="input" id="chatInput-page-' + esc(conv.id) + '" type="text" placeholder="Type a message… (Enter to send)" autocomplete="off" value="' + esc(draft) + '" oninput="App.setDraft(\'' + draftKey + '\',this.value)">' +
      '<button class="btn btn-primary" type="submit">Send</button>' +
    '</form></section>';
};

Pages.stories = function(){
  const groups = storyGroups();
  const ss = DB.storySettings;
  const archived = ss.autoArchive === false ? [] : archivedMyStories();
  const privLabel = { friends:'Friends', close:'Close friends', private:'Only me' };

  const activeCards = groups.length ? groups.map(function(g){
    const u = getUser(g.userId), st = g.latest;
    return '<button type="button" class="story-card story-grid-card' + (g.unseen ? ' unseen' : ' seen') + '" onclick="App.openStoryViewer(\'' + g.userId + '\')">' +
      storyThumbHTML(st, 'story-card-media') +
      '<span class="story-card-avatar">' + avatarHTML(u, 'av-40', true) + '</span>' +
      '<span class="story-card-name">' + esc(u.name) + '</span>' +
      '<span class="story-card-sub">' + g.stories.length + (g.stories.length === 1 ? ' story' : ' stories') + ' • ' + storyTimeLabel(st.createdAt) + ' ago</span></button>';
  }).join('') : '';

  const archiveRows = archived.length ? archived.map(function(st){
    return '<div class="archive-row">' + storyThumbHTML(st, 'archive-thumb') +
      '<div class="a-main"><div><strong>' + esc(st.caption || sceneLabel(st.scene)) + '</strong> ' +
      '<span class="pill">' + esc(privLabel[st.privacy] || 'Friends') + '</span></div>' +
      '<div class="mini-meta">' + storyTimeLabel(st.createdAt) + ' ago • expired after 24 hours</div></div>' +
      '<button class="btn btn-small" onclick="App.openStoryViewers(\'' + st.id + '\')">👁 Viewers (' + st.viewedBy.length + ')</button>' +
      '<button class="icon-btn" title="Delete story" onclick="App.deleteStory(\'' + st.id + '\')">🗑</button></div>';
  }).join('') : '';

  const closeChecks = friendUsers().map(function(u){
    return '<label><input type="checkbox" name="ssClose" value="' + esc(u.id) + '"' + (ss.closeFriends.indexOf(u.id) !== -1 ? ' checked' : '') + '> ' +
      avatarHTML(u, 'av-24') + ' ' + esc(u.name) + '</label>';
  }).join('');

  const main = '<div class="stack">' +
    '<section class="panel"><div class="panel-hd"><span>◎ Active Stories</span><span class="hd-right mini-meta">Last 24 hours</span></div><div class="panel-bd">' +
      (activeCards ? '<div class="story-grid">' + activeCards + '</div>'
                   : emptyState('◎', 'No active stories', 'When classmates post a story it lives here for 24 hours. Be the first — tap “New Story”.')) +
    '</div></section>' +
    '<section class="panel"><div class="panel-hd"><span>🗄 Story Archive</span><span class="hd-right mini-meta">Only you can see this</span></div><div class="panel-bd">' +
      (ss.autoArchive === false
        ? '<p class="mini-meta">Auto-archive is off, so expired stories are not kept. Turn it on in Privacy Controls to revisit them here.</p>'
        : (archiveRows || emptyState('🗄', 'Nothing archived yet', 'Stories you post will retire here after 24 hours — your own private time capsule.'))) +
    '</div></section></div>';

  const side = '<div class="stack">' +
    '<section class="panel"><div class="panel-hd"><span>🔒 Privacy Controls</span></div><div class="panel-bd">' +
      '<form onsubmit="return App.saveStorySettings(event)">' +
        '<div class="form-row"><label>Who can view</label><select class="input" id="ssView">' +
          '<option value="friends"' + (ss.whoCanView === 'friends' ? ' selected' : '') + '>All friends</option>' +
          '<option value="close"' + (ss.whoCanView === 'close' ? ' selected' : '') + '>Close friends only</option>' +
          '<option value="everyone"' + (ss.whoCanView === 'everyone' ? ' selected' : '') + '>Everyone in afterclass.</option></select></div>' +
        '<div class="toggle-row"><div class="t-main"><div class="t-name">Allow story replies</div><div class="t-desc">Replies arrive as DMs in your Messenger.</div></div>' +
          '<label class="switch"><input type="checkbox" id="ssReplies"' + (ss.allowReplies ? ' checked' : '') + '><span class="slider"></span></label></div>' +
        '<div class="toggle-row"><div class="t-main"><div class="t-name">Auto-archive</div><div class="t-desc">Keep expired stories in your private archive.</div></div>' +
          '<label class="switch"><input type="checkbox" id="ssArchive"' + (ss.autoArchive ? ' checked' : '') + '><span class="slider"></span></label></div>' +
        '<p style="font-weight:bold;margin:10px 0 6px;color:#33496e">★ Close friends</p>' +
        '<div class="check-list">' + closeChecks + '</div>' +
        '<button class="btn btn-primary" type="submit" style="margin-top:11px">✓ Save privacy settings</button>' +
      '</form></div></section>' +
    panel('◎ How stories work',
      '<ul class="messenger-tip" style="margin:0;padding-left:17px">' +
      '<li>Stories live for <strong>24 hours</strong>, then retire to your archive.</li>' +
      '<li>A <strong>blue ring</strong> means someone has an unseen story — tap their avatar anywhere.</li>' +
      '<li>Replies land in Messenger as DMs. React with ♥ while watching.</li>' +
      '<li>Only you can see who viewed your story.</li></ul>') +
    '</div>';

  return '<div class="page-head"><h1>◎ Stories</h1>' +
    '<span class="page-sub">24-hour photos &amp; clips from the class — tap a story ring anywhere to watch.</span>' +
    '<span class="head-actions"><button class="btn btn-primary" onclick="App.openStoryCreate()">+ New Story</button></span></div>' +
    '<div class="layout-2">' + main + side + '</div>';
};

/* ============================================================
   ABOUT — 2004-style info page: narrow login panel on the left,
   main content on the right with bordered sections (also shown
   on the login screen via App.openAuthAbout with authMode=true)
   ============================================================ */
Pages.about = function(authMode){
  const back = authMode
    ? '<p class="tf-back"><a href="#" onclick="return App.closeAuthAbout(event)">&larr; Back to login</a></p>'
    : '<p class="tf-back"><a href="#/home">&larr; Back to the feed</a></p>';
  const founder = { id:'kunal', name:'Kunal', theme:'blue', status:'online' };
  let side;
  if (authMode){
    side = '<aside class="tf-login-panel"><div class="tf-box">' +
      '<div class="tf-box-hd">Login</div><div class="tf-box-bd">' +
      '<form id="aboutLoginForm" onsubmit="return App.doAboutLogin(event)">' +
      '<label class="tf-field">Email<br><input class="tf-input" id="aboutLoginEmail" type="email" value="demo@afterclass.school" required></label>' +
      '<label class="tf-field">Password<br><input class="tf-input" id="aboutLoginPassword" type="password" value="password123" required></label>' +
      '<div class="tf-error" id="aboutLoginError"></div>' +
      '<div class="tf-login-actions"><button class="tf-btn" type="submit">Log In</button> <button class="tf-btn" type="button" onclick="App.quickDemo()">Demo</button></div>' +
      '</form>' +
      '<p class="tf-mini">New to afterclass.? <a href="#" onclick="return App.focusRegister(event)">Register</a> — it takes ten seconds.</p>' +
      '<p class="tf-mini">A private community for verified classmates.</p>' +
      '</div></div></aside>';
  } else {
    const u = me();
    side = '<aside class="tf-login-panel"><div class="tf-box">' +
      '<div class="tf-box-hd">Account</div><div class="tf-box-bd tf-account-bd">' +
      avatarHTML(u, 'av-40', true) +
      '<p>Logged in as<br><strong>' + esc(u.name) + '</strong></p>' +
      '<p class="tf-mini"><a href="#/profile/me">My Profile</a><br><a href="#/home">Home</a><br><a href="#/settings">Settings</a></p>' +
      '<button class="tf-btn" type="button" onclick="App.logout()">Log Out</button>' +
      '</div></div></aside>';
  }
  const footer = '<footer class="tf-footer">' +
    '<a href="#" onclick="return App.tfAboutTop(event)">About</a> &bull; ' +
    '<a href="mailto:hello@afterclass.school">Contact</a> &bull; ' +
    '<a href="#" onclick="return App.tfInfo(\'terms\', event)">Terms</a> &bull; ' +
    '<a href="#" onclick="return App.tfInfo(\'privacy\', event)">Privacy</a><br>' +
    '<span>afterclass. &copy; 2026. All rights reserved. Made with friendship by Kunal.</span></footer>';
  return '<div class="about-page tf-about">' + back +
    '<div class="tf-about-grid">' + side +
    '<div class="tf-about-main">' +
      '<h1 class="tf-about-title">[ About ]</h1>' +
      '<p class="tf-about-sub">No rules of the classroom. Just us.</p>' +

      '<section class="tf-section"><h2 class="tf-section-hd">The Project</h2><div class="tf-section-bd">' +
        '<p><strong>afterclass.</strong> is a private website where old classmates stay in touch — a small corner of the internet for catching up after school ends.</p>' +
        '<p>People change cities, change numbers, and drift apart in the noise of giant social networks where nobody knows their name. afterclass. brings the class back into one room: see what classmates are up to, share stories and photos, keep memories in albums, and say hello — the way it always felt when you walked back into the classroom.</p>' +
        '<ul class="tf-list">' +
        '<li><strong>Small, not viral.</strong> Only verified classmates can join. It is a reunion with a door, not a stage.</li>' +
        '<li><strong>Real names, real history.</strong> Everyone here sat in the same rooms, survived the same exams, and owes someone canteen money.</li>' +
        '<li><strong>Memories over metrics.</strong> Photos, stories and conversations matter more than counts. There is nothing to win here except catching up.</li>' +
        '<li><strong>Kind by default.</strong> Good vibes only. Assume good faith, tease gently, and never punch down.</li>' +
        '<li><strong>Your memories stay yours.</strong> Stories expire in 24 hours, your archive is private, and your education details are only shown to the audience you choose.</li>' +
        '</ul>' +
        '<p>No ads. No algorithms deciding who you see. No audience of strangers. Just the class.</p>' +
      '</div></section>' +

      '<section class="tf-section"><h2 class="tf-section-hd">The People</h2><div class="tf-section-bd">' +
        '<div class="tf-founder">' + avatarHTML(founder, 'av-64', false) +
        '<div class="tf-founder-main">' +
          '<div class="tf-founder-name">Kunal</div>' +
          '<div class="tf-founder-role">Founder &amp; Creator</div>' +
          '<p>afterclass. was founded and created by <strong>Kunal</strong>. He built it because a class group chat was never the same as actually being in the room together.</p>' +
          '<p class="tf-founder-quote">“People move away and drift — but they don’t stop being classmates. I wanted one quiet place where old classmates could always find each other again: see a story, share a photo, say hello. If opening afterclass. ever feels like opening the classroom door and hearing everyone look up — then it did its job.”</p>' +
          '<p class="tf-founder-sign">— Kunal, Founder &amp; Creator</p>' +
        '</div></div>' +
      '</div></section>' +

      '<section class="tf-section"><h2 class="tf-section-hd">Contact Us</h2><div class="tf-section-bd">' +
        '<p>Questions, corrections, or just saying hello? Write to us at <a href="mailto:hello@afterclass.school">hello@afterclass.school</a>.</p>' +
        '<p>If you are a classmate who has lost access to your account, mention your name and school in your message and we will help you get back in.</p>' +
      '</div></section>' +
    '</div></div>' + footer +
  '</div>';
};
