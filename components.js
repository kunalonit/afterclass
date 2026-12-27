/* ============================================================
   THE CIRCLE — reusable components
   Pure functions returning HTML strings. Pages compose these;
   App (app.js) owns the click handlers they reference.
   ============================================================ */

const SCENES = {
  cricket:  { bg:'linear-gradient(135deg,#8bc34a,#2e7d32)', icon:'🏏', label:'Cricket at Lodhi Gardens' },
  train:    { bg:'linear-gradient(135deg,#7aa7d9,#315f91)', icon:'🚂', label:'The Great Train Trip' },
  birthday: { bg:'linear-gradient(135deg,#f6a8c1,#d6336c)', icon:'🎂', label:'Birthday celebrations' },
  classroom:{ bg:'linear-gradient(135deg,#f2c879,#c77414)', icon:'🎓', label:'Room 12, Class of 2012' },
  mountains:{ bg:'linear-gradient(135deg,#9db8dd,#3f6496)', icon:'🏔️', label:'Above the clouds' },
  rain:     { bg:'linear-gradient(135deg,#8fa9c9,#33526e)', icon:'🌧️', label:'Monsoon season' },
  beach:    { bg:'linear-gradient(135deg,#7fd4e6,#247bb5)', icon:'🏖️', label:'Beach day' },
  concert:  { bg:'linear-gradient(135deg,#b388ff,#5e35b1)', icon:'🎸', label:'Farewell performance' },
  library:  { bg:'linear-gradient(135deg,#c9a87a,#7d5a33)', icon:'📚', label:'The library window seat' },
  picnic:   { bg:'linear-gradient(135deg,#a5d66d,#4e8a38)', icon:'🧺', label:'Gardens picnic' },
  cycle:    { bg:'linear-gradient(135deg,#ffb74d,#d35400)', icon:'🚲', label:'The great bicycle race' },
  festival: { bg:'linear-gradient(135deg,#ff8a80,#b71c1c)', icon:'🎉', label:'Celebrations' },
  night:    { bg:'linear-gradient(135deg,#7986cb,#283593)', icon:'🌙', label:'Late-night adda' },
  garden:   { bg:'linear-gradient(135deg,#aed581,#557f2a)', icon:'🌷', label:'The garden club' }
};
function sceneLabel(key){
  const sc = SCENES[key];
  return sc ? sc.label : 'A memory from the class';
}

const STATUS_LABEL = { online:'Online', away:'Away', busy:'Busy', offline:'Offline' };

function statusDot(status){
  return '<span class="status-dot st-' + esc(status || 'offline') + '" title="' + esc(STATUS_LABEL[status] || 'Offline') + '"></span>';
}
function avatarHTML(user, size, showDot){
  if (!user) return '';
  const sz = size || 'av-40';
  let inner;
  if (user.avatarUrl){
    inner = '<span class="avatar ' + sz + ' theme-' + esc(user.theme || 'blue') + '"><img class="avatar-img" src="' + user.avatarUrl + '" alt="' + esc(user.name) + '"></span>';
  } else {
    inner = '<span class="avatar ' + sz + ' theme-' + esc(user.theme || 'blue') + '">' + esc(initialsFor(user.name)) + '</span>';
  }
  let wrapCls = 'avatar-wrap';
  try {
    if (DB && !user.banned && hasActiveStory(user.id)){
      wrapCls += hasUnseenStory(user.id) ? ' story-unseen' : ' story-seen';
    }
  } catch(e){}
  return '<span class="' + wrapCls + '">' + inner + (showDot ? statusDot(user.status) : '') + '</span>';
}
function avatarLink(user, size, showDot){
  return '<a href="#/profile/' + esc(user.id) + '" title="' + esc(user.name) + '">' + avatarHTML(user, size, showDot) + '</a>';
}
function statusPill(user){
  const map = { online:'pill-green', away:'pill-amber', busy:'pill-red', offline:'' };
  return '<span class="pill ' + (map[user.status] || '') + '">' + esc(STATUS_LABEL[user.status] || 'Offline') + '</span>';
}
function eduLineText(u){
  if (!u) return '';
  const parts = [];
  if (u.school) parts.push(u.school);
  if (u.grade) parts.push(u.grade);
  if (u.classYear) parts.push('Batch of ' + u.classYear);
  if (u.city) parts.push(u.city);
  return parts.join(' • ');
}
function sceneHTML(key, label, cls){
  const sc = SCENES[key] || SCENES.classroom;
  return '<div class="scene-photo ' + (cls || '') + '" style="background:' + sc.bg + '" role="img" aria-label="' +
         esc(label || sc.label) + '"><div class="scene-icon">' + sc.icon + '</div>' +
         '<div class="scene-label">' + esc(label || sc.label) + '</div></div>';
}
function photoHTML(photo, cls){
  if (photo.imageData){
    return '<div class="scene-photo has-img ' + (cls || '') + '"><img src="' + photo.imageData + '" alt="' +
           esc(photo.label || 'Photo') + '"><div class="scene-label">' + esc(photo.label || 'Photo') + '</div></div>';
  }
  return sceneHTML(photo.scene, photo.label, cls);
}
function panel(title, body, hdRight, extraCls){
  return '<section class="panel ' + (extraCls || '') + '"><div class="panel-hd"><span>' + title + '</span>' +
         (hdRight ? '<span class="hd-right">' + hdRight + '</span>' : '') + '</div>' +
         '<div class="panel-bd">' + body + '</div></section>';
}
function emptyState(icon, title, text, action){
  return '<div class="empty"><span class="e-icon">' + icon + '</span><div class="e-title">' + esc(title) + '</div>' +
         '<p>' + esc(text) + '</p>' + (action || '') + '</div>';
}
function badgeIcon(name){
  const n = String(name || '').toLowerCase();
  if (n.indexOf('founder') > -1) return '♛';
  if (n.indexOf('captain') > -1 || n.indexOf('cricket') > -1) return '🏏';
  if (n.indexOf('shutter') > -1 || n.indexOf('photo') > -1) return '❏';
  if (n.indexOf('book') > -1) return '📚';
  if (n.indexOf('music') > -1 || n.indexOf('mixtape') > -1) return '♫';
  if (n.indexOf('trek') > -1 || n.indexOf('globe') > -1) return '✈';
  if (n.indexOf('organi') > -1) return '✓';
  if (n.indexOf('food') > -1) return '☕';
  if (n.indexOf('poet') > -1) return '✍';
  if (n.indexOf('eco') > -1 || n.indexOf('green') > -1) return '🌷';
  if (n.indexOf('sport') > -1) return '★';
  if (n.indexOf('theat') > -1) return '🎭';
  if (n.indexOf('scien') > -1) return '⚗';
  if (n.indexOf('night') > -1) return '🌙';
  if (n.indexOf('new') > -1) return '✦';
  return '★';
}
function badgeChip(name){
  return '<span class="badge-chip"><span class="bic">' + badgeIcon(name) + '</span>' + esc(name) + '</span>';
}
function progressBar(pct, colorCls){
  return '<div class="mini-progress"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%' + (colorCls ? ';' + colorCls : '') + '"></i></div>';
}

/* ---------- friendship actions for a user row/card ---------- */
function relationActions(user, size){
  if (!user || user.id === DB.meId) return '';
  const small = size === 'small' ? ' btn-small' : '';
  if (user.banned) return '<span class="pill pill-red">Banned</span>';
  if (user.relation === 'friend'){
    return '<button class="btn btn-primary' + small + '" onclick="App.openChatByUser(\'' + user.id + '\')">✉ Message</button>';
  }
  if (user.relation === 'incoming'){
    return '<button class="btn btn-green' + small + '" onclick="App.acceptFriend(\'' + user.id + '\')">✓ Accept</button>' +
           '<button class="btn' + small + '" onclick="App.declineFriend(\'' + user.id + '\')">Decline</button>';
  }
  if (user.relation === 'outgoing'){
    return '<button class="btn' + small + '" disabled>Request sent</button>' +
           '<button class="btn' + small + '" onclick="App.cancelRequest(\'' + user.id + '\')">Cancel</button>';
  }
  return '<button class="btn btn-primary' + small + '" onclick="App.sendFriendRequest(\'' + user.id + '\')">+ Add Friend</button>';
}

/* ---------- user row & card ---------- */
function userRow(user, withActions){
  const sub = [user.headline, user.city].filter(Boolean).join(' • ');
  return '<div class="user-row">' + avatarLink(user, 'av-40', true) +
    '<div class="u-main"><div class="u-name"><a href="#/profile/' + esc(user.id) + '">' + esc(user.name) + '</a> ' +
      (user.banned ? '<span class="pill pill-red">Banned</span>' : statusPill(user)) + '</div>' +
      '<div class="u-sub">' + esc(sub) + '</div></div>' +
    (withActions === false ? '' : '<div class="row-actions">' + relationActions(user, 'small') + '</div>') +
    '</div>';
}
function userCard(user){
  const mutual = friendUsers().length;
  return '<div class="friend-card">' + avatarLink(user, 'av-64', true) +
    '<div class="fc-name"><a href="#/profile/' + esc(user.id) + '">' + esc(user.name) + '</a></div>' +
    (eduLineText(user) ? '<div class="mini-meta">' + esc(eduLineText(user)) + '</div>' : '') +
    '<div style="margin-top:3px">' + statusPill(user) + '</div>' +
    '<div class="fc-btns">' + relationActions(user, 'small') +
    '<a class="btn btn-small" href="#/profile/' + esc(user.id) + '">View</a></div></div>';
}

/* ---------- posts ---------- */
function trackById(id){ return DB.tracks.find(function(t){ return t.id === id; }); }

function postCard(post){
  const author = getUser(post.userId);
  const mine = post.userId === DB.meId;
  const removed = post.removed;
  let media = '';
  if (post.imageData){
    media = '<img class="post-image" src="' + post.imageData + '" alt="' + esc(sceneLabel(post.scene)) + '">';
  } else if (post.scene){
    media = sceneHTML(post.scene, null, 'scene-md');
  }
  const trackHtml = '';
  const comments = (post.comments || []).map(function(c){
    const cu = getUser(c.userId);
    return '<div class="comment">' + avatarLink(cu, 'av-28') +
      '<div class="c-body"><span class="c-name"><a href="#/profile/' + esc(cu.id) + '">' + esc(cu.name) + '</a></span> ' +
      '<span class="c-time">' + esc(c.time) + '</span><div>' + esc(c.text) + '</div></div></div>';
  }).join('');

  let adminBtn = '';
  if (me().role === 'Admin'){
    adminBtn = removed
      ? '<button class="btn btn-small btn-green" onclick="App.restorePost(\'' + post.id + '\')">Restore</button>'
      : '<button class="btn btn-small" onclick="App.removePost(\'' + post.id + '\')">Remove</button>';
  }
  const ownerBtn = mine
    ? '<button class="act-btn" onclick="App.deletePost(\'' + post.id + '\')" title="Delete post">🗑 Delete</button>'
    : '';

  return '<article class="panel post" id="post-' + esc(post.id) + '">' +
    '<div class="panel-bd">' +
      '<div class="post-hd">' + avatarLink(author, 'av-48', true) +
        '<div class="p-main"><div class="p-name"><a href="#/profile/' + esc(author.id) + '">' + esc(author.name) + '</a>' +
          (post.pinned ? ' <span class="pill pill-gold">📌 Pinned</span>' : '') +
          (removed ? ' <span class="pill pill-red">Removed by admin</span>' : '') + '</div>' +
          '<div class="p-time">' + esc(post.time) + ' • ' + esc(author.city || '') + ' • ' + esc(STATUS_LABEL[author.status] || '') + '</div></div>' +
        '<div class="row-actions">' + adminBtn + '</div>' +
      '</div>' +
      (post.text ? '<div class="post-text">' + esc(post.text) + '</div>' : '') +
      trackHtml +
    '</div>' +
    media +
    '<div class="post-actions">' +
      '<button class="act-btn' + (post.likedByMe ? ' liked' : '') + '" onclick="App.toggleLike(\'' + post.id + '\')">' +
        (post.likedByMe ? '♥' : '♡') + ' Like (' + post.likes + ')</button>' +
      '<button class="act-btn" onclick="App.focusComment(\'' + post.id + '\')">💬 Comment (' + post.comments.length + ')</button>' +
      '<button class="act-btn" onclick="App.sharePost(\'' + post.id + '\')">↗ Share (' + (post.shares || 0) + ')</button>' +
      ownerBtn +
    '</div>' +
    '<div class="comments">' +
      (comments || '<div class="no-comments">No comments yet — start the conversation.</div>') +
      '<form class="comment-form" onsubmit="return App.submitComment(event,\'' + post.id + '\')">' +
        avatarHTML(me(), 'av-28') +
        '<input class="input" id="comment-' + esc(post.id) + '" type="text" placeholder="Write a comment… (Enter to post)" autocomplete="off">' +
        '<button class="btn btn-primary btn-small" type="submit">Post</button>' +
      '</form>' +
    '</div></article>';
}

/* ---------- polls ---------- */
function pollHTML(poll, big){
  const total = totalPollVotes(poll);
  let inner = '<div class="poll-q">' + esc(poll.question) + '</div>';
  if (poll.votedIndex !== null && poll.votedIndex !== undefined){
    inner += '<div class="poll-options">' + poll.options.map(function(o, i){
      const pct = total ? Math.round(o.votes / total * 100) : 0;
      return '<div class="poll-result-row"><div class="poll-result-top"><span>' +
        esc(o.text) + (i === poll.votedIndex ? ' <span class="pill pill-green">your vote</span>' : '') +
        '</span><strong>' + pct + '%</strong></div>' +
        '<div class="poll-bar"><div class="poll-fill' + (i === poll.votedIndex ? ' mine' : '') + '" style="width:' + pct + '%"></div></div></div>';
    }).join('') + '</div>';
  } else {
    inner += '<div class="poll-options">' + poll.options.map(function(o, i){
      return '<button class="poll-option-btn" onclick="App.votePoll(\'' + esc(poll.id) + '\',' + i + ')">○ &nbsp;' + esc(o.text) + '</button>';
    }).join('') + '</div>';
  }
  inner += '<div class="poll-meta">' + esc(poll.ends) + ' • ' + total + ' votes' +
    (poll.votedIndex != null ? ' • Thanks for voting!' : ' • Tap an option to vote') + '</div>';
  if (big){
    inner = '<div class="pill pill-blue" style="margin-bottom:8px">' + esc(poll.tag || 'Poll') + '</div>' + inner;
  }
  return inner;
}

/* ---------- notifications ---------- */
const NOTIF_ICONS = { like:'♥', comment:'💬', poke:'☞', friend:'☺', system:'★', music:'♫', achievement:'♛' };
const NOTIF_CLS = { like:'ni-like', comment:'ni-comment', poke:'ni-poke', friend:'ni-friend', system:'ni-system', music:'ni-music', achievement:'ni-system' };

/* ---------- music rows ---------- */
function trackRow(track, index){
  const playing = (typeof Player !== 'undefined' && Player.currentId === track.id && Player.playing);
  const isCurrent = (typeof Player !== 'undefined' && Player.currentId === track.id);
  const sharer = getUser(track.sharedBy);
  return '<div class="track-row' + (isCurrent ? ' playing' : '') + '">' +
    '<button class="track-play" onclick="App.playTrack(\'' + track.id + '\')" title="Play">' + (playing ? '❚❚' : '▶') + '</button>' +
    '<div style="min-width:0"><div class="tr-title">' + esc(track.title) + '</div>' +
      '<div class="tr-sub">' + esc(track.artist) + ' • ' + esc(track.genre) + ' • ' + esc(track.year) + '</div></div>' +
    '<div class="tr-artist mini-meta">shared by <a href="#/profile/' + esc(sharer.id) + '">' + esc(sharer.name) + '</a></div>' +
    '<span class="mini-meta">' + fmtTime(track.duration) + '</span>' +
    '<span style="display:flex;gap:5px;align-items:center">' +
      '<button class="icon-btn like-btn' + (track.liked ? ' liked' : '') + '" onclick="App.likeTrack(\'' + track.id + '\')" title="Like this song">' + (track.liked ? '♥' : '♡') + '</button>' +
      '<span class="mini-meta">' + track.likes + '</span>' +
      '<button class="btn btn-small" onclick="App.shareTrack(\'' + track.id + '\')">Share</button>' +
    '</span></div>';
}

/* ---------- achievements ---------- */
function achievementCard(def){
  const earned = isEarned(def.id);
  const cur = Math.min(statValue(def.stat), def.target);
  const pct = Math.round(cur / def.target * 100);
  return '<div class="ach-card' + (earned ? '' : ' locked') + '">' +
    '<div class="ach-icon">' + def.icon + '</div>' +
    '<h3>' + esc(def.name) + '</h3><p>' + esc(def.desc) + '</p>' +
    (earned
      ? '<div class="ach-state ach-earned">★ Earned</div>'
      : '<div class="ach-state ach-locked-txt">' + cur + ' / ' + def.target + '</div>' + progressBar(pct)) +
    '</div>';
}

/* ---------- stories & DM components ---------- */
function storyThumbHTML(story, cls){
  const label = story.caption || sceneLabel(story.scene);
  if (story.imageData){
    return '<div class="scene-photo has-img story-media ' + (cls || '') + '"><img src="' + story.imageData + '" alt="' + esc(label) + '"><div class="scene-label">' + esc(label) + '</div></div>';
  }
  let v = sceneHTML(story.scene, label, cls || '');
  if (story.type === 'video') v = v.replace('scene-label', 'scene-label') + '<span class="story-video-badge">▶ ' + fmtTime(story.duration || 9) + '</span>';
  return v;
}
function gifTileHTML(gifId, cls){
  const g = gifById(gifId) || GIF_DEFS[0];
  return '<div class="gif-tile ' + (cls || '') + '" style="background:' + g.bg + '">' +
    '<span class="gif-icon" data-anim="' + esc(g.anim) + '">' + g.icon + '</span>' +
    '<span class="gif-label">' + esc(g.label) + '</span></div>';
}
function receiptHTML(conv, m){
  const readers = (m.readBy || []).filter(function(id){ return id !== DB.meId; });
  if (conv.type === 'group'){
    if (!readers.length) return '<span class="receipt">✓ Sent</span>';
    const names = readers.slice(0, 3).map(function(id){ return getUser(id).name.split(' ')[0]; }).join(', ');
    return '<span class="receipt seen">✓✓ Seen by ' + esc(names) + (readers.length > 3 ? ' +' + (readers.length - 3) : '') + '</span>';
  }
  const seen = readers.length > 0;
  return '<span class="receipt' + (seen ? ' seen' : '') + '">' + (seen ? '✓✓ Seen' : '✓ Sent') + '</span>';
}
function reactionSummaryHTML(m){
  if (!m.reactions || !m.reactions.length) return '';
  const byEmoji = {};
  m.reactions.forEach(function(r){ (byEmoji[r.emoji] = byEmoji[r.emoji] || []).push(r.userId); });
  return '<div class="reaction-summary">' + Object.keys(byEmoji).map(function(em){
    const mineR = byEmoji[em].indexOf(DB.meId) !== -1;
    return '<button type="button" class="reaction-pill' + (mineR ? ' mine' : '') + '" onclick="App.reactToMsg(\'' + esc(m._convId || '') + '\',\'' + esc(m.id) + '\',\'' + em + '\')" title="React">' + em + ' ' + byEmoji[em].length + '</button>';
  }).join('') + '</div>';
}
const REACTION_EMOJIS = ['♥', '👍', '😂', '😮', '😢'];
function reactionBarHTML(conv, m){
  const open = (typeof UIState !== 'undefined' && UIState.reactionFor === m.id);
  if (!open) return '';
  return '<div class="reaction-bar">' + REACTION_EMOJIS.map(function(em){
    return '<button type="button" onclick="App.reactToMsg(\'' + esc(conv.id) + '\',\'' + esc(m.id) + '\',\'' + em + '\')">' + em + '</button>';
  }).join('') + '</div>';
}
function messageBubbleHTML(conv, m, compact){
  m._convId = conv.id;
  if (m.system) return '<div class="msg-sys">' + esc(m.text) + '</div>';
  const sender = getUser(m.from);
  const mineMsg = m.from === DB.meId;
  const isGroup = conv.type === 'group';
  let body = '';
  if (m.kind === 'image' && m.imageData){
    body = '<img class="msg-img" src="' + m.imageData + '" alt="Shared photo">';
  } else if (m.kind === 'gif' && m.gifId){
    body = gifTileHTML(m.gifId, 'gif-sm');
  } else if (m.kind === 'scene' && m.scene){
    body = sceneHTML(m.scene, m.sceneLabel || null, 'scene-sm msg-scene');
  } else {
    body = esc(m.text || '');
  }
  const storyRef = m.storyRef
    ? '<div class="bubble-storyref">↩ Story reply · ' + esc(m.storyRef.label || 'Story') + '</div>' : '';
  const receipt = (!compact && mineMsg) ? ' • ' + receiptHTML(conv, m) : '';
  return '<div class="msg ' + (mineMsg ? 'me' : 'other') + '">' +
    (isGroup && !mineMsg ? '<span class="m-meta"><a href="#/profile/' + esc(sender.id) + '">' + esc(sender.name) + '</a></span>' : '') +
    '<div class="msg-bubble-wrap"><div class="m-bubble">' + body + storyRef + '</div>' +
      '<button type="button" class="react-btn" title="React to this message" onclick="App.toggleReactionBar(\'' + esc(m.id) + '\')">☺+</button>' +
    '</div>' +
    reactionBarHTML(conv, m) +
    reactionSummaryHTML(m) +
    '<span class="m-meta">' + esc(sender.name.split(' ')[0]) + ' • ' + esc(m.time) + receipt + '</span></div>';
}
