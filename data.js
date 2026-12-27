/* ============================================================
   THE CIRCLE — seed data
   A private community for old classmates. Everything lives in
   one DB object (see store.js) and persists to localStorage.
   ============================================================ */

const ACHIEVEMENTS = [
  { id:'first-post',  name:'First Steps',     icon:'✎', desc:'Publish your first post to the feed.',            stat:'postsCreated',    target:1  },
  { id:'friendly',    name:'Friendly Face',   icon:'☺', desc:'Accept or send a friend request that lands.',       stat:'friendsAdded',    target:1  },
  { id:'poker',       name:'Poke Pro',        icon:'☞', desc:'Send 3 pokes. Use your power wisely.',              stat:'pokesSent',       target:3  },
  { id:'social',      name:'Social Spark',    icon:'♥', desc:'Like 5 posts from your classmates.',                 stat:'likesGiven',      target:5  },
  { id:'chatter',     name:'Chatterbox',      icon:'✉', desc:'Send 10 messenger messages.',                        stat:'messagesSent',    target:10 },
  { id:'pollstar',    name:'Poll Star',       icon:'✓', desc:'Vote in 3 different polls.',                         stat:'pollsVoted',      target:3  },
  { id:'photog',      name:'Memory Keeper',   icon:'❏', desc:'Share 2 photos with afterclass..',                    stat:'photosUploaded',  target:2  },
  { id:'guest',       name:'Good Host',       icon:'✍', desc:'Sign a friend\u2019s guestbook.',                      stat:'guestbookSigned', target:1  },
  { id:'dj',          name:'Mixtape Maker',   icon:'♫', desc:'Like 3 songs in the Music Room.',                    stat:'musicLikes',      target:3  },
  { id:'explorer',    name:'Time Traveller',  icon:'★', desc:'Like a photo down Memory Lane.',                     stat:'photosLiked',     target:1  },
  { id:'wallstar',    name:'Wall of Fame',    icon:'♛', desc:'Earn 3,000 afterclass. points.',                          stat:'points',          target:3000 }
];


/* Animated sticker-GIFs for DMs (offline-friendly, no external calls) */
const GIF_DEFS = [
  { id:'party',  label:'Party!',   icon:'🎉', bg:'linear-gradient(135deg,#f9a8d4,#c084fc)', anim:'bounce' },
  { id:'wave',   label:'Helllooo', icon:'👋', bg:'linear-gradient(135deg,#93c5fd,#6ee7b7)', anim:'wave' },
  { id:'love',   label:'Love it',  icon:'💙', bg:'linear-gradient(135deg,#60a5fa,#3b5998)', anim:'pulse' },
  { id:'laugh',  label:'HAHA',     icon:'😂', bg:'linear-gradient(135deg,#fde68a,#f59e0b)', anim:'bounce' },
  { id:'wow',    label:'Woah',     icon:'😮', bg:'linear-gradient(135deg,#a5b4fc,#818cf8)', anim:'zoom' },
  { id:'dance',  label:'Dance break', icon:'💃', bg:'linear-gradient(135deg,#f9a8d4,#fb7185)', anim:'wiggle' },
  { id:'star',   label:'Legend',   icon:'⭐', bg:'linear-gradient(135deg,#93c5fd,#a78bfa)', anim:'spin' },
  { id:'thumbs', label:'Approved', icon:'👍', bg:'linear-gradient(135deg,#6ee7b7,#34d399)', anim:'bounce' }
];

function createSeedData(){
  const users = [
    { id:'me', name:'Aarav Mehta', email:'demo@afterclass.school', role:'Admin', theme:'blue', coverTheme:'blue', coverScene:'classroom',
      status:'online', mood:'Nostalgic', headline:'Class of 2012 reunion committee, president (self-appointed)',
      city:'New Delhi', school:'Springdales School', classYear:'2012', joined:'Mar 2005',
      bio:'I built afterclass. so our class never fully scatters. Cricket captain, chai enthusiast, keeper of embarrassing photos.',
      favSong:'Purani Jeans — Ali Zafar', hobbies:['Cricket','Old Hindi songs','Photography','Chai'], relation:'self',
      badges:['Founder','Class Captain'], points:2740, friendsTotal:248, pokesReceived:17, trend:'▲ 2', birthday:'' },

    { id:'priya', name:'Priya Sharma', role:'Member', theme:'pink', coverTheme:'pink', coverScene:'cricket',
      status:'online', mood:'Cheerful', headline:'Documenting the reunion, one photo at a time',
      city:'Gurugram', school:'Springdales School', classYear:'2012', joined:'Apr 2005',
      bio:'Plant-waterer, cricket scorer, part-time photographer. If it happened in 2011, I probably have a blurred photo of it.',
      favSong:'Tum Mile — Neeraj Shridhar', hobbies:['Photography','Poetry','Baking'], relation:'friend',
      badges:[' shutterbug'.trim(),'Cricket Club'], points:2965, friendsTotal:231, pokesReceived:29, trend:'▲ 1', birthday:'' },

    { id:'rohan', name:'Rohan Kapoor', role:'Member', theme:'teal', coverTheme:'teal', coverScene:'train',
      status:'online', mood:'Wandering', headline:'Currently planning: the great train trip, pt. 2',
      city:'Mumbai', school:'Springdales School', classYear:'2012', joined:'May 2005',
      bio:'Backpacker by choice, engineer by accident. Collects train tickets and railway-station chai recipes.',
      favSong:'Ik Junoon — Amit Trivedi', hobbies:['Travel','Films','Food walks'], relation:'friend',
      badges:['Globetrotter'], points:2410, friendsTotal:198, pokesReceived:41, trend:'▲ 4', birthday:'' },

    { id:'sneha', name:'Sneha Iyer', role:'Member', theme:'purple', coverTheme:'purple', coverScene:'birthday',
      status:'away', mood:'Bookish', headline:'Librarian energy, birthday today!',
      city:'Bengaluru', school:'Springdales School', classYear:'2012', joined:'Jun 2005',
      bio:'Reads too much, laughs too loud. Organiser of the annual book swap that nobody asked for and everybody loves.',
      favSong:'Yeh Dosti — Kishore Kumar, Mohammed Rafi', hobbies:['Reading','Classical music','Book swaps'], relation:'friend',
      badges:['Bookworm'], points:2288, friendsTotal:176, pokesReceived:22, trend:'—', birthday:'Today' },

    { id:'kabir', name:'Kabir Singh', role:'Member', theme:'orange', coverTheme:'orange', coverScene:'concert',
      status:'online', mood:'Loud', headline:'Mixtapes were my love language',
      city:'New Delhi', school:'Springdales School', classYear:'2012', joined:'Apr 2005',
      bio:'Once burnt 400 CDs for the farewell party. Still has the playlist. Refuses to delete it on principle.',
      favSong:'Papa Kehte Hain — Anil Kapoor', hobbies:['Music','DJ nights','Football'], relation:'friend',
      badges:['Mixtape Maker'], points:2150, friendsTotal:204, pokesReceived:36, trend:'▲ 3', birthday:'' },

    { id:'ananya', name:'Ananya Gupta', role:'Member', theme:'green', coverTheme:'green', coverScene:'mountains',
      status:'busy', mood:'Focused', headline:'Reunion plan lead — spreadsheets fear me',
      city:'Pune', school:'Springdales School', classYear:'2012', joined:'Jul 2005',
      bio:'Turns every group chat into a project plan within 4 minutes. Colour-coded, obviously.',
      favSong:'Lakdi Ki Kaathi — Gaata Rahe Mera Dil', hobbies:['Planning','Trekking','Excel'], relation:'friend',
      badges:['Organiser'], points:2522, friendsTotal:189, pokesReceived:12, trend:'▲ 1', birthday:'' },

    { id:'vikram', name:'Vikram Malhotra', role:'Member', theme:'red', coverTheme:'red', coverScene:'mountains',
      status:'online', mood:'Adventurous', headline:'32 treks and counting',
      city:'Dehradun', school:'Springdales School', classYear:'2012', joined:'Aug 2005',
      bio:'If there is a mountain within 300 km, I have been annoying it. School trip veteran of the famous 2010 snow fort.',
      favSong:'Yun Hi Chala Chal — A.R. Rahman', hobbies:['Trekking','Camping','Maps'], relation:'friend',
      badges:['Trekker'], points:1998, friendsTotal:167, pokesReceived:18, trend:'▼ 1', birthday:'' },

    { id:'ishita', name:'Ishita Rao', role:'Member', theme:'gold', coverTheme:'gold', coverScene:'rain',
      status:'online', mood:'Dreamy', headline:'Monsoon poet, window-seat philosopher',
      city:'Chennai', school:'Springdales School', classYear:'2012', joined:'Sep 2005',
      bio:'Writes poems about rain and the school bus. My 2011 notebook is in a museum somewhere (my mother\u2019s cupboard).',
      favSong:'Barish — Kis Choron Ne', hobbies:['Poetry','Rain','Old films'], relation:'friend',
      badges:['Poet'], points:1875, friendsTotal:154, pokesReceived:9, trend:'▲ 2', birthday:'' },

    { id:'rahul', name:'Rahul Verma', role:'Member', theme:'blue', coverTheme:'blue', coverScene:'picnic',
      status:'away', mood:'Hungry', headline:'Canteen committee forever',
      city:'Jaipur', school:'Springdales School', classYear:'2012', joined:'Oct 2005',
      bio:'I maintain a ranked list of the 40 best school canteen snacks. Yes, it has been peer-reviewed (by me).',
      favSong:'Aaj Kal Tere Mere Pyar Ke — Mohammed Rafi', hobbies:['Food','Cricket','Lists'], relation:'friend',
      badges:['Foodie'], points:1760, friendsTotal:171, pokesReceived:25, trend:'—', birthday:'Tomorrow' },

    { id:'meera', name:'Meera Nair', role:'Member', theme:'teal', coverTheme:'teal', coverScene:'beach',
      status:'offline', mood:'Sunny', headline:'Beach cleanup captain, Kochi crew',
      city:'Kochi', school:'Springdales School', classYear:'2012', joined:'Nov 2005',
      bio:'Sea lover and serial beach-cleanup organiser. The 2011 class trip photos of me are 90% wind-blown hair.',
      favSong:'Chaiyya Chaiyya — A.R. Rahman', hobbies:['Beach walks','Photography','Environment'], relation:'friend',
      badges:['Eco Warrior'], points:1690, friendsTotal:142, pokesReceived:7, trend:'▼ 2', birthday:'' },

    { id:'arjun', name:'Arjun Patel', role:'Member', theme:'green', coverTheme:'green', coverScene:'cycle',
      status:'offline', mood:'Cycling', headline:'Still racing everyone to the bus stop',
      city:'Indore', school:'Springdales School', classYear:'2012', joined:'Dec 2005',
      bio:'Has not lost a bicycle race since 2009. Undefeated record, witnesses available on request.',
      favSong:'Apaar Shaktio Ke — Shaan', hobbies:['Cycling','Running','Sports day'], relation:'friend',
      badges:['Sports Star'], points:1644, friendsTotal:138, pokesReceived:14, trend:'▲ 1', birthday:'' },

    { id:'dev', name:'Dev Chauhan', role:'Member', theme:'purple', coverTheme:'purple', coverScene:'festival',
      status:'online', mood:'Party', headline:'Wants in on the reunion crew!',
      city:'Lucknow', school:'Springdales School', classYear:'2012', joined:'Jan 2006',
      bio:'Found afterclass. through the old class WhatsApp… er, carrier pigeon. Happy to be back.',
      favSong:'Mundian To Bach Ke — Panjabi MC', hobbies:['Music','Dancing','Dorm parties'], relation:'incoming',
      badges:['Newcomer'], points:920, friendsTotal:64, pokesReceived:3, trend:'▲ 6', birthday:'' },

    { id:'zarah', name:'Zara Khan', role:'Member', theme:'pink', coverTheme:'pink', coverScene:'library',
      status:'busy', mood:'Studying', headline:'Library window seat, reserved since 2010',
      city:'Hyderabad', school:'Springdales School', classYear:'2012', joined:'Feb 2006',
      bio:'Coeconst auditorium drama society. I would like to apologise, publicly, for the 2011 Greek tragedy set design.',
      favSong:'Roop Tera Mastana — Kishore Kumar', hobbies:['Theatre','Reading'], relation:'friend',
      badges:['Thespian'], points:1580, friendsTotal:129, pokesReceived:11, trend:'—', birthday:'' },

    { id:'kavya', name:'Kavya Reddy', role:'Member', theme:'orange', coverTheme:'orange', coverScene:'garden',
      status:'away', mood:'Blossoming', headline:'Gardening club founder (window-box division)',
      city:'Visakhapatnam', school:'Springdales School', classYear:'2012', joined:'Mar 2006',
      bio:'Turned a forgotten school windowsill into a jungle. Still emotionally attached to that one marigold.',
      favSong:'Phoolon Ka Taron Ka — Kishore Kumar', hobbies:['Gardening','Cooking','Herbarium'], relation:'outgoing',
      badges:['Green Thumb'], points:1490, friendsTotal:117, pokesReceived:6, trend:'▲ 2', birthday:'' },

    { id:'aditi', name:'Aditi Bose', role:'Member', theme:'red', coverTheme:'red', coverScene:'classroom',
      status:'offline', mood:'Curious', headline:'Science fair champion, still undefeated',
      city:'Kolkata', school:'Springdales School', classYear:'2012', joined:'Apr 2006',
      bio:'Built a volcano that actually erupted. Twice. The second time was on purpose, I swear.',
      favSong:'Abhi Na Jao Chhod Kar — Mohammed Rafi', hobbies:['Science','Astrophotography'], relation:'none',
      badges:['Scientist'], points:1420, friendsTotal:105, pokesReceived:5, trend:'—', birthday:'' },

    { id:'nikhil', name:'Nikhil Sharma', role:'Member', theme:'gold', coverTheme:'gold', coverScene:'night',
      status:'offline', mood:'Sleepy', headline:'Night-owl row, last bench, best bench',
      city:'Chandigarh', school:'Springdales School', classYear:'2012', joined:'May 2006',
      bio:'Professional napper. If afterclass. ever holds a sleeping competition, I accept the trophy in advance.',
      favSong:'Neend Na Aaye — Hemant Kumar', hobbies:['Astronomy','Napping','Chess'], relation:'none',
      badges:['Night Owl'], points:1310, friendsTotal:98, pokesReceived:8, trend:'▼ 1', birthday:'' }
  ];

  const posts = [
    { id:'p1', userId:'me', time:'9:41 AM', pinned:true,
      text:'Welcome back to afterclass.! This little corner of the internet is just for the Class of 2012 \u2014 old classmates, older jokes, and at least one person who still owes me canteen money.\n\nPost a hello, catch up on stories, and make yourself at home.',
      scene:null, imageData:null, likes:24, likedByMe:false, shares:3,
      comments:[
        { id:'cm1', userId:'priya', text:'FINALLY. The internet is fixed, everyone.', time:'9:44 AM' },
        { id:'cm2', userId:'rohan', text:'I brought the train photos. You have been warned.', time:'9:52 AM' },
        { id:'cm3', userId:'sneha', text:'Book swap announcement coming this week. Prepare your shelves.', time:'10:03 AM' }
      ] },
    { id:'p2', userId:'priya', time:'1 hr ago',
      text:'Found this from the Lodhi Gardens cricket final, 2011. We won by 2 runs and Kabir cried into his trophy. I have the photos to prove it.',
      scene:'cricket', imageData:null, likes:18, likedByMe:false, shares:2,
      comments:[
        { id:'cm4', userId:'kabir', text:'That was sweat. Trophy sweat. Different thing.', time:'58 min ago' },
        { id:'cm5', userId:'me', text:'Frame this. Put it in the staff room.', time:'41 min ago' }
      ] },
    { id:'p3', userId:'rohan', time:'3 hrs ago',
      text:'The Great Train Trip, 2010. 36 hours, 14 classmates, 1 harmonium, and a window seat economy that collapsed by Nagpur. Would do it all again tomorrow.',
      scene:'train', imageData:null, likes:31, likedByMe:true, shares:5,
      comments:[
        { id:'cm6', userId:'ananya', text:'I still have the spreadsheet for train seats. It is colour-coded by snoring risk.', time:'2 hrs ago' }
      ] },
    { id:'p4', userId:'sneha', time:'5 hrs ago',
      text:'It is my birthday and my gift to afterclass. is the official Book Swap Thread. Drop one beloved book you are willing to lend (not lose!) to a classmate below.',
      scene:'birthday', imageData:null, likes:22, likedByMe:false, shares:1,
      comments:[
        { id:'cm7', userId:'ishita', text:'Happy birthday! I\u2019m lending my battered copy of the poems. It comes with marginalia. No refunds.', time:'4 hrs ago' },
        { id:'cm8', userId:'rahul', text:'Happy birthday! I will contribute snacks to the book swap. Balance has been restored.', time:'3 hrs ago' }
      ] },
    { id:'p5', userId:'kabir', time:'Yesterday',
      text:'New playlist drop for the class: eight tracks, zero skips, and enough nostalgia to fill the school bus. Press play and enjoy the ride.',
      scene:'concert', imageData:null, likes:14, likedByMe:false, shares:2, trackId:'t1',
      comments:[
        { id:'cm9', userId:'priya', text:'Track 3 ended a friendship in 2011 and started another. Legendary.', time:'Yesterday' }
      ] },
    { id:'p6', userId:'ananya', time:'Yesterday',
      text:'Reunion planning officially begins. Venue shortlist is in today\u2019s poll \u2014 vote now, because democracy. Also: whoever ate the sandwiches at the last meeting, we need to talk.',
      scene:'classroom', imageData:null, likes:19, likedByMe:false, shares:4,
      comments:[
        { id:'cm10', userId:'me', text:'In my defence, the sandwiches were right there.', time:'Yesterday' }
      ] },
    { id:'p7', userId:'vikram', time:'2 days ago',
      text:'Sunrise above the clouds on the Rudraprayag trek. Same view I promised the class in 2010 when I said \u201Ctrust me, it will stop raining.\u201D It did not stop raining. Worth it anyway.',
      scene:'mountains', imageData:null, likes:27, likedByMe:false, shares:3,
      comments:[
        { id:'cm11', userId:'arjun', text:'I was so cold I bicycled in my dreams that night. Beautiful photo though.', time:'2 days ago' }
      ] },
    { id:'p8', userId:'ishita', time:'3 days ago',
      text:'Monsoon arrived on schedule and so did the annual window-seat poetry session. Today\u2019s draft is about bus windows, wet notebooks, and the exact shade of grey the school corridor turns in July.',
      scene:'rain', imageData:null, likes:16, likedByMe:false, shares:1,
      comments:[] }
  ];

  const conversations = [
    { id:'c1', type:'dm', userIds:['priya'], unread:1, messages:[
      { id:'m1', from:'priya', text:'I scanned the whole cricket final album. 214 photos. You are all in danger.', time:'9:15 AM' },
      { id:'m2', from:'me', text:'Only 214? The 2011 final deserved at least 300.', time:'9:17 AM' },
      { id:'m3', from:'priya', text:'The other 86 are just Kabir\u2019s trophy-crying close-ups. I\u2019m saving those for the reunion slideshow.', time:'9:18 AM' },
      { id:'m4', from:'me', text:'You are a menace and afterclass. loves you for it.', time:'9:20 AM' },
      { id:'m5', from:'priya', text:'Also \u2014 did you see my story yet? I WILL check.', time:'9:22 AM' }
    ]},
    { id:'c2', type:'dm', userIds:['rohan'], unread:0, messages:[
      { id:'m6', from:'rohan', text:'Train trip pt. 2 route is ready. Mumbai to Kochi, halts at every possible chai stall.', time:'Yesterday' },
      { id:'m7', from:'me', text:'Perfect. Nerdy question: do we get a spreadsheet this time?', time:'Yesterday' },
      { id:'m8', from:'rohan', text:'Ananya already made one. Columns include \u201Cchai quality (1\u201310)\u201D.', time:'Yesterday' }
    ]},
    { id:'c3', type:'group', name:'Class of 2012 \u2014 Reunion Crew', userIds:['priya','rohan','sneha','kabir','ananya'], unread:2, messages:[
      { id:'m9', from:'ananya', text:'Reunion venue poll is live. Vote before Friday or I choose for everyone.', time:'8:02 AM' },
      { id:'m10', from:'kabir', text:'She will choose a spreadsheet convention. Vote. Vote now.', time:'8:05 AM' },
      { id:'m11', from:'sneha', text:'I booked nothing yet. This is pure peer pressure and I support it.', time:'8:11 AM' },
      { id:'m12', from:'priya', text:'Slideshow committee reporting for duty. Send me your worst photos.', time:'8:14 AM' }
    ]},
    { id:'c4', type:'dm', userIds:['sneha'], unread:0, messages:[
      { id:'m13', from:'me', text:'Happy birthday! afterclass. officially celebrates you today.', time:'7:58 AM' },
      { id:'m14', from:'sneha', text:'Thank you! Book swap thread is the real gift. Bring a book, leave with three, emotionally.', time:'8:01 AM' }
    ]},
    { id:'c5', type:'group', name:'Cricket Club XI', userIds:['kabir','rahul','arjun','vikram'], unread:0, messages:[
      { id:'m15', from:'kabir', text:'Sunday match at Lodhi Gardens. Same teams. Same arguments about the LBW rule.', time:'Mon' },
      { id:'m16', from:'rahul', text:'I\u2019m bringing canteen snacks so morale stays high.', time:'Mon' },
      { id:'m17', from:'me', text:'I\u2019ll keep score. Badly, but with confidence.', time:'Mon' }
    ]},
    { id:'c6', type:'dm', userIds:['kabir'], unread:0, messages:[
      { id:'m18', from:'kabir', text:'Mixtape v9 is READY. This one has the farewell bus song on it.', time:'Sun' },
      { id:'m19', from:'me', text:'Put it in the Music Room before I start levitating.', time:'Sun' }
    ]}
  ];

  const notifications = [
    { id:'n1', actorId:'priya', text:'liked your welcome post.', type:'like', route:'home', time:'12 min ago', read:false },
    { id:'n2', actorId:'rohan', text:'commented on your welcome post.', type:'comment', route:'home', time:'48 min ago', read:false },
    { id:'n3', actorId:'sneha', text:'commented: \u201CBook swap announcement coming this week.\u201D', type:'comment', route:'home', time:'2 hrs ago', read:false },
    { id:'n4', actorId:'dev', text:'sent you a friend request.', type:'friend', route:'friends', time:'Yesterday', read:false },
    { id:'n5', actorId:'me', text:'Welcome back to afterclass., Aarav! The Class of 2012 missed you.', type:'system', route:'home', time:'Yesterday', read:true }
  ];

  const polls = [
    { id:'poll-daily', tag:'Daily Poll', question:'Best school-trip destination for our 2026 reunion?',
      ends:'Ends tonight at 11:59 PM', votedIndex:null,
      options:[ {text:'Goa \u2014 beach houses & shacks', votes:18}, {text:'Manali \u2014 mountains & bonfires', votes:14},
                {text:'Jaipur \u2014 forts & pink-city food', votes:9}, {text:'Udaipur \u2014 lakes & palaces', votes:6} ] },
    { id:'poll-p1', tag:'Yesterday\u2019s Poll', question:'Greatest school canteen snack of all time?',
      ends:'Closed \u00B7 47 votes', votedIndex:null,
      options:[ {text:'Aloo samosa', votes:21}, {text:'Masala maggi', votes:12}, {text:'Cold coffee', votes:9}, {text:'Veg momos (Friday only)', votes:5} ] },
    { id:'poll-p2', tag:'Last Week', question:'Which assembly song still lives rent-free in your head?',
      ends:'Closed \u00B7 39 votes', votedIndex:null,
      options:[ {text:'Mile Sur Mera Tumhara', votes:17}, {text:'Hum Honge Kamyab', votes:11}, {text:'Sare Jahan Se Achha', votes:7}, {text:'The one we made up ourselves', votes:4} ] },
    { id:'poll-p3', tag:'Last Week', question:'Best seat on the school bus?',
      ends:'Closed \u00B7 52 votes', votedIndex:null,
      options:[ {text:'Back bench (chaos corridor)', votes:24}, {text:'Window seat, front half', votes:16}, {text:'Next to the driver\u2019s cabin', votes:7}, {text:'Aisle seat for a quick exit', votes:5} ] }
  ];

  const tracks = [
    { id:'t1', title:'Purani Jeans', artist:'Ali Zafar', sharedBy:'kabir', scene:'concert', genre:'Retro Pop', year:'2005', duration:215, plays:342, likes:48, liked:false },
    { id:'t2', title:'Yeh Dosti', artist:'Kishore Kumar & Mohammed Rafi', sharedBy:'sneha', scene:'picnic', genre:'Old Hindi', year:'1972', duration:248, plays:287, likes:39, liked:false },
    { id:'t3', title:'Ik Junoon (Junoon)', artist:'Amit Trivedi', sharedBy:'rohan', scene:'train', genre:'Indie', year:'2010', duration:262, plays:231, likes:31, liked:false },
    { id:'t4', title:'Barish', artist:'Kishore Kumar', sharedBy:'ishita', scene:'rain', genre:'Old Hindi', year:'1970', duration:196, plays:198, likes:27, liked:false },
    { id:'t5', title:'Mundian To Bach Ke', artist:'Panjabi MC', sharedBy:'dev', scene:'festival', genre:'Dance', year:'2003', duration:203, plays:176, likes:22, liked:false },
    { id:'t6', title:'Chaiyya Chaiyya', artist:'A.R. Rahman', sharedBy:'meera', scene:'train', genre:'Bollywood', year:'1998', duration:234, plays:165, likes:19, liked:false }
  ];

  const albums = [
    { id:'a1', name:'The Lodhi Gardens Cricket Final', year:'2011', scene:'cricket',
      desc:'Two runs. One trophy. Zero remaining dignity for Kabir.',
      contributors:['priya','kabir','me'],
      photos:[
        { scene:'cricket', label:'The winning shot', likes:23, liked:false, addedBy:'priya' },
        { scene:'picnic', label:'Victory lap (snacks)', likes:15, liked:false, addedBy:'priya' },
        { scene:'cycle', label:'Escaping with the trophy', likes:11, liked:false, addedBy:'kabir' },
        { scene:'festival', label:'Celebration chaos', likes:19, liked:false, addedBy:'me' }
      ]},
    { id:'a2', name:'The Great Train Trip', year:'2010', scene:'train',
      desc:'36 hours, 14 classmates, 1 harmonium. Scenic AND loud.',
      contributors:['rohan','ananya','me'],
      photos:[
        { scene:'train', label:'Departure, platform 4', likes:27, liked:false, addedBy:'rohan' },
        { scene:'night', label:'3 AM ticket-collector summit', likes:14, liked:false, addedBy:'ananya' },
        { scene:'mountains', label:'First window-sighting', likes:18, liked:false, addedBy:'rohan' }
      ]},
    { id:'a3', name:'Monsoon Madness', year:'2011', scene:'rain',
      desc:'Wet notebooks, borrowed umbrellas, and Ishita\u2019s poetry corner.',
      contributors:['ishita','sneha','priya'],
      photos:[
        { scene:'rain', label:'The corridor monsoon', likes:16, liked:false, addedBy:'ishita' },
        { scene:'beach', label:'Post-rain beach run', likes:13, liked:false, addedBy:'sneha' },
        { scene:'library', label:'Rain-day reading club', likes:9, liked:false, addedBy:'ishita' }
      ]},
    { id:'a4', name:'Farewell Day \u2019 2012', year:'2012', scene:'classroom',
      desc:'Sarees, suits, speeches, and the great sandwich incident.',
      contributors:['ananya','priya','me','sneha'],
      photos:[
        { scene:'classroom', label:'Room 12, last bell', likes:29, liked:false, addedBy:'ananya' },
        { scene:'birthday', label:'Cake politics', likes:12, liked:false, addedBy:'priya' },
        { scene:'concert', label:'Farewell performance', likes:21, liked:false, addedBy:'me' },
        { scene:'garden', label:'The garden group photo', likes:17, liked:false, addedBy:'sneha' }
      ]}
  ];

  // Guestbooks: a couple of warm entries for the well-known profiles,
  // plus friendly generated entries for everyone else.
  const guestbook = {};
  const guestLines = [
    'Signing the guestbook like it\u2019s 2005 and the dial-up is humming.',
    'Visited afterclass., stayed for the nostalgia. 10/10, would sign again.',
    'Your profile is a time machine and I am here for it.',
    'Left a poke in spirit. Also left here, in writing. Hi!',
    'Still the best corner of the internet. Class of 2012 forever.'
  ];
  users.forEach(function(u, i){
    if (u.id === 'me'){
      guestbook[u.id] = [
        { id:'g-me-1', userId:'priya', text:'The founder\u2019s guestbook deserves a gold frame. Also: the cricket photos are coming. Prepare Kabir.', time:'Yesterday' },
        { id:'g-me-2', userId:'rahul', text:'Signing as the third witness to the sandwich incident. Justice demands snacks.', time:'2 days ago' }
      ];
    } else if (u.id === 'priya'){
      guestbook[u.id] = [
        { id:'g-pr-1', userId:'me', text:'Official afterclass. photographer. Every album owes you a debt of honour (and snacks).', time:'3 days ago' },
        { id:'g-pr-2', userId:'kabir', text:'Your photos got me through assembly speeches for years. Legend.', time:'4 days ago' }
      ];
    } else {
      guestbook[u.id] = [
        { id:'g-' + u.id + '-1', userId: users[(i + 3) % users.length].id === u.id ? 'priya' : users[(i + 3) % users.length].id,
          text: guestLines[i % guestLines.length], time: (i % 5) + 1 + ' days ago' }
      ];
    }
  });

  const _now = Date.now(), _H = 3600e3;
  const stories = [
    { id:'st1', userId:'me', type:'photo', scene:'classroom', imageData:null, videoUrl:null, duration:5,
      caption:'Room 12 forever — day one of afterclass. revival.', privacy:'friends', closeFriends:[],
      createdAt:_now - 2*_H, expiresAt:_now + 22*_H, viewedBy:['priya','rohan','sneha'], likedBy:['priya'] },
    { id:'st2', userId:'priya', type:'photo', scene:'cricket', imageData:null, videoUrl:null, duration:5,
      caption:'Final day throwback. We won by TWO runs.', privacy:'friends', closeFriends:[],
      createdAt:_now - 1*_H, expiresAt:_now + 23*_H, viewedBy:[], likedBy:[] },
    { id:'st3', userId:'priya', type:'photo', scene:'picnic', imageData:null, videoUrl:null, duration:5,
      caption:'Victory lap snacks, as is tradition.', privacy:'friends', closeFriends:[],
      createdAt:_now - 45*60e3, expiresAt:_now + 23*_H, viewedBy:[], likedBy:[] },
    { id:'st4', userId:'rohan', type:'video', scene:'train', imageData:null, videoUrl:null, duration:9,
      caption:'Platform 4, departure. The harmonium is already out.', privacy:'friends', closeFriends:[],
      createdAt:_now - 3*_H, expiresAt:_now + 21*_H, viewedBy:[], likedBy:[] },
    { id:'st5', userId:'sneha', type:'photo', scene:'birthday', imageData:null, videoUrl:null, duration:5,
      caption:'Birthday book-swap edition. Bring a book, leave with three.', privacy:'close', closeFriends:['me','priya'],
      createdAt:_now - 5*_H, expiresAt:_now + 19*_H, viewedBy:['me','priya'], likedBy:['priya'] },
    { id:'st6', userId:'kabir', type:'video', scene:'concert', imageData:null, videoUrl:null, duration:8,
      caption:'Mixtape v9 listening session. Zero skips, promise.', privacy:'friends', closeFriends:[],
      createdAt:_now - 30*60e3, expiresAt:_now + 23*_H, viewedBy:[], likedBy:[] },
    { id:'st7', userId:'ananya', type:'photo', scene:'mountains', imageData:null, videoUrl:null, duration:5,
      caption:'Reunion venue scouting: the mountains are showing off again.', privacy:'friends', closeFriends:[],
      createdAt:_now - 8*_H, expiresAt:_now + 16*_H, viewedBy:['me','rohan'], likedBy:[] }
  ];

  return {
    version: 3,
    meId: 'me',
    users, posts, conversations, notifications, polls, tracks, albums, guestbook, stories,
    stats: { postsCreated:1, likesGiven:3, pokesSent:0, friendsAdded:0, messagesSent:6, pollsVoted:1, photosUploaded:1, photosLiked:0, guestbookSigned:0, musicLikes:0 },
    earned: ['first-post'],
    settings: { notifications:true, sounds:true, showOnline:true },
    storySettings: { whoCanView:'friends', allowReplies:true, autoArchive:true, closeFriends:['priya','sneha'] },
    admin: { registrationOpen:true, maintenance:false },
    counters: { p:100, cm:100, c:100, m:100, n:100, poll:100, t:100, a:100, g:100 }
  };
}
