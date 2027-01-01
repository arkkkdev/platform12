/* Platform 12: the illustrated guide. It opens by itself on the first visit to the city after each update, shows only what the rider
   hasn't been shown yet. The update log opens before it, on the title screen, or after it for whoever missed it there. It opens in full from Settings.

   EVERY UPDATE THAT GOES LIVE NEEDS A STEP HERE, in the same commit as its line in UPDATES (index.html):
   - something new: add a step to STEPS in the chapter where it belongs, with the update's number in `u`
   - a change to something that has a step: correct that step and add the number to its `u`, so riders are shown it again
   An update no step mentions still gets a plain page made from its line in UPDATES, so nobody misses it, but it has no picture.

   A step: {id, c: chapter, u: update numbers, h: heading, p: what it is, do: [[text, spot, text for touch screens]], go: [button, action], pic, note}
   pic is guide/{pic}.webp, 1440 x 810, taken with made-up riders. A spot is [x, y, width, height] in percent of the picture (x and y are its middle): the
   picture moves there when that line is active. [Q] in a text is drawn as a key. Actions are given by index.html.
   Never put a picture, place or hint of the hidden scares in here. Say only that they exist and how to turn them off. */
(function(){
const CH=[['day','Your day','Today, subjects and finding your way','day'],['study','Study','The study train, hours and streaks','study'],['ride','The Ride','The last train, Ghost Hour and Platform 0','ride'],['people','Together','Chat, voice, emotes and friends','emote'],['you','Make it yours','Avatar, shop, sounds and settings','avatar']];
const STEPS=[
 {id:'day',c:'day',u:[2,3,27,49],pic:'day',h:'See your day at a glance',p:'The panel on the left of the city has replaced the old study slots. To study with others, just join the study train.',do:[
  ['Studied today shows your time and what your study streak still needs. Below it are your flashcards and missions.',[17.2,60.6,29,37.6]],
  ['Carry on with brings back the station you worked on last. Press Open to go straight to it.',[17.2,86.4,28.5,15]],
  ['Progress shows every subject against your target. Exams counts down the days to each paper.',[17.2,36.8,29.3,6.9]]]},
 {id:'more',c:'day',u:[49,51],pic:'more',h:'Find everything in the new menus',p:'Every window has a new look, and the buttons you use less often have moved into one place.',do:[
  ['Press More for the shop, your avatar, study hours, flashcards, missions, rewards, badges, city events, the guide and the update log. Yellow words mean something is waiting for you.',[81.9,55.2,31.3,66.4]],
  ['Settings is sorted into groups now, with one switch for each thing you can turn on or off.',[94.7,6.6,5.3,7.9]],
  ['Leaderboard, Crews, Riders, Friends, Map and Find are where they were. Find suggests stations before you type.',[73,6.6,37,7.9]]]},
 {id:'boards',c:'day',u:[45],pic:'boards',h:'ISC or CBSE, you choose',p:'Platform 12 runs for both boards, Class 12. Each has its own subjects, chapters and exam dates.',do:[
  ['New riders press their board when they join, then pick their subjects.',[50,52.2,69.6,20.4]],
  ['On the wrong board? Open Settings, press Board and subjects, then Change board.',null],
  ['Changing board deletes nothing. Your ticks for each board are kept, and XP counts the lines you ride now.',null]],go:['Open Settings','settings']},
 {id:'missions',c:'day',u:[47],pic:'missions',h:'Finish your missions',p:'Three missions for today and three for the week, the same for every rider.',do:[
  ['Missions is in your day panel and on the title screen. Press See all to open it.',null],
  ['Each mission shows how far you are. It counts by itself, so there is nothing to press when you finish.',[50,48.8,34.9,35.7]],
  ['The button beside a mission takes you to the right place.',[64.3,61.5,6.3,6.8]],
  ['Every mission pays tickets for the shop, with 20 more for finishing all three of a day.',[64.5,34.5,6.5,4]],
  ['Daily missions change at midnight and weekly ones on Monday. Finishing them earns badges too.',[50,69.3,34.9,4]]],go:['See your missions','missions']},
 {id:'line',c:'day',u:[],pic:'line',h:'Ride a line',p:'Every subject is a metro line, and every chapter is a station on it.',do:[
  ['Press a subject at the top of the city to travel there.',[20.5,16.4,11.5,6.8]],
  ['Press a station to open its chapter. The little train marks the one you are on now.',[87.4,56,8,13]],
  ['The top of the line shows what you have cleared and how many days are left until the exam.',[73.3,42.4,45,3]]]},
 {id:'station',c:'day',u:[],pic:'station',h:'Clear stations, earn XP',p:'Inside a station is a list of everything in that chapter.',do:[
  ['Tick off a topic when you know it. Each one earns 10 XP.',[73.3,78.3,46.4,7.4]],
  ['When the whole chapter is done, mark the station complete for 50 XP more.',[61.1,49.5,20.6,6.8]],
  ['XP moves you up the ranks, from Commuter to Last Train Legend. Your rank is at the top left.',[17,27,28,7]]]},
 {id:'map',c:'day',u:[],pic:'map',h:'See everything on the map',p:'The map shows all your lines at once, with every station you have cleared.',do:[
  ['Press Map at the top right, or the [M] key.',null,'Press Map at the top right.'],
  ['Press any station to go straight to it.',[46.2,21.3,4,8]],
  ['Looking for one topic? Press Find and type a word from it.',null]],go:['Open the map','map']},
 {id:'events',c:'day',u:[37],pic:'events',h:'Watch the city events',p:'Every half hour something happens in the street, and everyone sees it at the same moment: a snowstorm, a lantern festival, fireworks or a blackout.',do:[
  ['The bar over the trains shows what is on now, or what comes next and when. Press it for the full list.',[56,58,45,8.6]],
  ['Press Watch to clear the screen and move to the best view. Press Back to the city to return.',[92.6,58,9.7,8.6]],
  ['Click in the street to join in: throw snowballs, let a lantern go or launch your own fireworks. In a blackout your mouse is a torch.',null,'Tap in the street to join in: throw snowballs, let a lantern go or launch your own fireworks. In a blackout, drag to move your torch.'],
  ['Want a quiet city? Set City events to Off in Settings.',null]],go:['See what is coming up','events']},
 {id:'study',c:'study',u:[8,17,20,24,28,56,59],pic:'study',h:'Study on the study train',p:'A live train where everyone is studying at the same time as you. Take a seat, put your books out and start.',do:[
  ['Walk with [W] [A] [S] [D] and look around with the mouse. Press [E] by a seat to sit down.',[51,92.8,15,7],'Drag on the left side to walk and on the right side to look around. Press Sit by a seat to sit down.'],
  ['The name over a rider shows how long they have been studying.',[42.5,30.5,15,9]],
  ['Your own time is at the top left. It counts as study hours by itself, so there is nothing to type in.',[12.6,28.7,21.7,52.4]],
  ['You can close your laptop and keep studying. Leave the site open on the train, and when you come back it asks if you were studying. Say yes and up to 3 hours are added. Taking a break? Pause your timer first.',null]],go:['Board the study train','study']},
 {id:'unicorn',c:'study',u:[58],pic:'unicorn',h:'Ride the rainbow unicorn',p:'A big, soft unicorn stands by the doors in every carriage of the study train.',do:[
  ['Walk up to it and press [E] to climb on.',[60.5,58.5,25,54],'Walk up to it and press Sit to climb on.'],
  ['Study from up there. Your time counts just like in any other seat, and everyone on board sees you riding.',[54,48,13,38]],
  ['Press [E] again or walk away to get down. One rider fits on each unicorn, and every train has three.',null,'Press Get down or walk away to get down. One rider fits on each unicorn, and every train has three.']],go:['Board the study train','study']},
 {id:'tmenu',c:'study',u:[55],pic:'tmenu',h:'Everything in one menu',p:'The buttons on both trains have moved into one drop-down menu, so you see more of the train.',do:[
  ['Press [M] or the Menu button. Your mouse is freed by itself, and comes back when you close the menu.',[81.9,5.9,11.4,6.8],'Press Menu at the top right.'],
  ['Emotes, flashcards, quiz battles and your ticket are in the list. The keys beside them still work.',[77.6,26.2,20.1,31.5],'Emotes, flashcards, quiz battles and your ticket are in the list.'],
  ['Settings is on the trains now, for sound, graphics and scary surprises. Turn scary surprises off and a Ghost Hour stops for you right away.',[77.6,37.3,18.9,7.1]],
  ['The arrow beside the number of riders shows or hides their names.',[12.6,13.6,19.3,6.2]]],go:['Board the study train','study']},
 {id:'break',c:'study',u:[42],pic:'break',h:'Take a break',p:'Going to eat, or need to rest your eyes? Pause your timer on the study train and come back to it later.',do:[
  ['Press Take a break under your timer, or the [B] key. The timer stops right away.',[12.6,19.9,19.3,6.8],'Press Take a break under your timer. The timer stops right away.'],
  ['Pick what the break is for, such as eating or stretching. Other riders see it above your head.',[41.3,31,11.4,8]],
  ['Press Back to studying and the timer goes on from where it stopped. Break time never counts as study time.',[12.6,19.9,19.3,6.8]]],go:['Board the study train','study']},
 {id:'focus',c:'study',u:[44],pic:'focus',h:'Focus together',p:'Everyone on the study train shares one timer: 25 minutes of focus, then a 5 minute break. A round starts at every full and half hour, so you can join at any time.',do:[
  ['The focus timer counts down to the next break. It is over the doors between the carriages too.',[12.6,30.5,19.3,10.6]],
  ['When the break starts, the lights turn warm. Press Take the break to pause your study time, or keep studying.',[50,15.7,33,26.5]],
  ['Rather study without it? Press Turn off. Only your own timer goes away.',[20.2,34.3,5.5,5.6]]],go:['Board the study train','study']},
 {id:'board',c:'study',u:[6,23],pic:'board',h:'Climb the leaderboard',p:'See who studied the most this week. It starts again every Monday.',do:[
  ['You are the highlighted row. Only time on the study train counts, so it stays fair.',[50,49.1,34.9,8.6]],
  ['Two riders with the same name? A small number after the name tells them apart.',[50,31.8,34.9,8.6]],
  ['Rather not be on it? Tick Hide me. Your hours are still saved for you.',[50,88.2,34.9,6.8]]],go:['Open the leaderboard','board']},
 {id:'crews',c:'study',u:[43],pic:'crews',h:'Race with a study crew',p:'Team up with riders you know and see which crew studies the most by Sunday night.',do:[
  ['Press Crews in the city to start one, or type in the invite code a friend gave you. You can also ask a crew to join.',null],
  ['Open your crew to see what everyone added and to copy its invite code. A crew holds up to 8 riders.',[80.3,35.6,8.1,7]],
  ['Every minute on the study train counts for your crew, from the moment you join. Yours is the highlighted row.',[50,71.6,71.6,11.7]],
  ['The hours start again every Monday, and the winner keeps this label for a week.',[38.7,58,8.6,3]]],go:['Open study crews','crews']},
 {id:'cards',c:'study',u:[48],pic:'cards',h:'Learn with flashcards',p:'Ready-made cards for most ISC subjects and the main CBSE ones, chapter by chapter. The site remembers which ones you miss and brings them back.',do:[
  ['Press Start for the cards that are due today. Look at the question, answer in your head, then show the answer.',[74,24.6,4.9,5.7]],
  ['Say honestly if you knew it. Missed cards come back in the same round and again tomorrow. Known cards wait longer each time.',null],
  ['Cards you miss again and again collect here until you know them well.',[50,35.7,55.7,9.2]],
  ['Open a subject and a chapter to study just that, or to add your own cards. Only you see those.',[50,57.7,55.7,7.2]],
  ['On the study train, press [F] to do your cards while your time counts.',null,'On the study train, press Menu, then Flashcards to do your cards while your time counts.']],go:['Open flashcards','cards']},
 {id:'battle',c:'study',u:[53],pic:'battle',h:'Win a quiz battle',p:'A live quiz against a friend, your whole train, or anyone you give the code to.',do:[
  ['In the city, press More, then Quiz battle. Pick a subject and challenge a friend, or open a battle and share its code.',null],
  ['On either train, press [K] and challenge everyone on board.',null,'On either train, press Menu, then Quiz battle and challenge everyone on board.'],
  ['Everyone gets the same question. Press an answer, or [1] to [4]. Faster right answers score more.',[50,53.9,71,23],'Everyone gets the same question. Faster right answers score more.'],
  ['A tick shows who has answered. After the last question you can ask for a rematch.',[50,77.2,71,9]],
  ['Is an answer wrong? Open See the answers at the end and report it.',null]],go:['Open Quiz battle','battle']},
 {id:'streak',c:'study',u:[7],pic:'streak',h:'Build a study streak',p:'Study 30 minutes or more on the study train in a day and that day counts.',do:[
  ['Keep going day after day and the number grows. Miss a day and it starts again.',[34,23.8,6,10]],
  ['Rewards unlock at 3, 7, 14, 21, 30 and 50 days: coloured trains, snow, cherry blossom and more.',[50,61,34.9,43]],
  ['Press Use to switch a reward on. What you unlock is yours to keep, even if the streak ends.',[63.5,45.8,6.6,6.8]]],go:['See your rewards','streak']},
 {id:'ride',c:'ride',u:[5,10,13,25],pic:'ride',h:'Take a break on The Ride',p:'The last train of the night. Sixteen passengers get on and off, and other riders are on board live.',do:[
  ['Walk through all three carriages with [W] [A] [S] [D] and the mouse. Hold [Shift] to run.',[50,60,34,50],'Drag on the left side to walk and on the right side to look around. There are three carriages.'],
  ['Walk up to somebody with a label and press [E] to talk.',[38,45.5,17,7],'Walk up to somebody with a label and press the button to talk.'],
  ['Watch the stops at the top left. People get off, so talk to them in time.',[20,10.5,36.5,16.2]]],go:['Start The Ride','ride']},
 {id:'meet',c:'ride',u:[],pic:'meet',h:'Collect stamps on your ticket',p:'Every passenger has a story, and it changes with what you say.',do:[
  ['Choose an answer with the mouse or the number keys.',[50,77.7,62.5,37.2],'Tap the answer you want to give.'],
  ['Finish a talk and that passenger stamps your ticket. There are 16 to collect. Your ticket is in the Menu.',[86,5.9,10.4,6.8]],
  ['Very rarely, somebody secret gets on. Each one gives you a badge and a new train style.',null]],go:['Start The Ride','ride']},
 {id:'hunt',c:'ride',u:[40,34,39],pic:'hunt',h:'Survive Ghost Hour',p:'About every 20 minutes the lamps on The Ride die, and everyone on board is hunted together. The creator can also start one at any moment. You are warned first, and you can sit it out.',do:[
  ['Light all six lanterns before five minutes are up. Stand next to one and hold [E]. Everyone on board shares them.',[43.6,51,9,14],'Light all six lanterns before five minutes are up. Stand next to one and tap the button. Everyone on board shares them.'],
  ['The time and the lanterns that are lit are at the top.',[45,17.8,14,4]],
  ['He has no eyes. He listens. The bar shows how much noise you make, so do not run, jump or talk when he is near.',[57,17.8,9.7,4]],
  ['When he is close, stand completely still.',null],
  ['Look after each other. If he takes one of you, it is over for everyone on board.',null]],go:['Start The Ride','ride'],note:'Very loud and very frightening. It is off when Scary surprises is off.'},
 {id:'scary',c:'ride',u:[11,14,21,33],pic:'scary',h:'You choose how scary it gets',p:'Something frightening and loud is hidden in Platform 12. Nobody will tell you where or when.',do:[
  ['To never meet it, open Settings and set Scary surprises to Off.',[80.6,64.1,30.7,7.4]],
  ['That turns off Ghost Hour too. You can turn it on again whenever you like.',[93.7,64.1,5.5,6]]],go:['Open Settings','settings']},
 {id:'zero',c:'ride',u:[38],pic:'zero',h:'Get off at Platform 0',p:"About every 40 minutes The Ride stops at a station that isn't on the map. Get off, start the station up again with your friends, and get back on the train alive.",do:[
  ['When the train stops, choose Get off or Stay on the train. If you stay, the ride just goes on.',null],
  ['Walk with [W] [A] [S] [D], hold [Shift] to run, and press or hold [E] to use things. The top of the screen says what to do next.',[13,7.8,23.5,11],'Drag on the left to walk, all the way to run. Drag on the right to look. The button uses things, and the top of the screen says what to do next.'],
  ['Somebody gets off behind you. She walks exactly where you walked and does exactly what you did, a little later. Keep moving, and never turn back into her.',null],
  ['Alone? Some jobs need two pairs of hands. She copies everything you do, so make her help.',null]],note:'It is dark and frightening, and it takes about five minutes. Turn Scary surprises off in Settings and the train never stops there.'},
 {id:'carriage',c:'people',u:[52],pic:'carriage',h:'Ride in a private carriage',p:'Your own train, only for the people you invite. It works on the study train and on The Ride.',do:[
  ['Open the study train or The Ride and press Private carriage.',[59.1,29.2,17.5,6.8]],
  ['Send the code or the invite link to your friends. Nobody can get on without it.',[50,42.8,35.8,6.8]],
  ['Got a code from a friend? Enter it here and press Use code.',[50,58.6,35.8,11.2]],
  ['On board, press Menu, then Invite to ask your friends on Platform 12. They get a message with a button that brings them to you.',null]],go:['Open the study train','study'],note:'Only share your code with people you know. If the wrong person has it, make a new one.'},
 {id:'talk',c:'people',u:[15,57],pic:'talk',h:'Chat on both trains',p:'Talk to everyone in your train while you ride.',do:[
  ['Press [T], type a message and press Enter.',[12.5,75.6,19.5,6.8],'Press Chat, type a message and press Send.'],
  ['The box stays open, so keep typing. Press [Esc] when you are done.',null,'The box stays open, so keep typing. Press Close when you are done.'],
  ['Press a name to mute or report that rider.',[4.3,59.7,5,9]],
  ['Want quiet? Turn chat off for yourself here.',[15.6,82.7,25.7,4.9]]],go:['Board the study train','study'],note:'Never share where you live, your number or your accounts.'},
 {id:'voice',c:'people',u:[16],pic:'voice',h:'Talk out loud',p:'Voice chat works by distance. Stand close to hear someone clearly, walk away and their voice fades.',do:[
  ['Press [V] or the Voice chat button. Your microphone stays off until you say yes.',[8.7,92.9,14,6.8],'Press the Voice chat button. Your microphone stays off until you say yes.'],
  ['Turn it on, then press [V] again whenever you want to mute yourself.',[8.6,81.6,10.1,6.2],'Turn it on, then tap the microphone whenever you want to mute yourself.'],
  ['The gear beside the button has the volume and Hold to talk.',[8.7,92.9,14,6.8]]],go:['Board the study train','study']},
 {id:'wheel',c:'people',u:[31],pic:'wheel',h:'Dance, wave and high five',p:'Twelve free emotes, live for everyone on board, and four more in the shop. They work on both trains.',do:[
  ['Press [Q] and pick one. The camera swings round so you can watch yourself.',[50,45.5,44,78],'Press Menu, then Emotes, and pick one. The camera swings round so you can watch yourself.'],
  ['Do a high five next to somebody who does it too, and your hands meet.',[57.8,19.5,8,15]],
  ['Dancers share one beat and one disco ball. Emote sounds can be turned off here.',[46.6,94.4,15.4,6.8]]],go:['Board the study train','study']},
 {id:'riders',c:'people',u:[19,41],pic:'riders',h:'See who else is here',p:'Riders lists everyone who uses Platform 12 and what they are doing right now.',do:[
  ['Pick what you are up to, and other riders will see it.',[53,44.6,60.9,6.2]],
  ['Say hi, send a friend request, or press Get on too to join somebody on their train.',[32.4,86.5,34.4,22]],
  ['Others see your nickname and avatar, never your progress. Hide me is at the bottom of the window.',[50,36.2,69.6,27.3]],
  ['The creator of Platform 12 can also see your progress and the exact time you were last online.',null]],go:['Open Riders','riders']},
 {id:'creator',c:'people',u:[46],pic:'creator',h:'Meet the creator',p:'See who made Platform 12, and know when they are riding with you.',do:[
  ['The yellow Creator badge is on the real creator only. A nickname can be copied, the badge can\'t.',[42.4,25.1,8,6]],
  ['Their profile shows whether they are here. Say hi, or send a friend request.',[50,78.1,41,30]],
  ['Open it from the title screen, the top of Riders, or Settings.',null],
  ['When the creator gets on your train, a small pop-up tells you.',null]],go:['See the profile','creator']},
 {id:'friends',c:'people',u:[26,32],pic:'chat',h:'Add friends and chat in private',p:'Once somebody accepts, only the two of you can open that chat on the site.',do:[
  ['Accept or decline a request here. Press Add friends to send one.',[25.2,37.2,26.8,16.7]],
  ['Pick a friend and write. Their dot is green while they are here.',[63.5,72.7,49.5,10]],
  ['Options lets you remove, block or report them.',[92.6,27.5,7,7.5]]],go:['Open Friends','friends']},
 {id:'login',c:'people',u:[30],pic:'login',h:'Keep your flame alive',p:'Open Platform 12 every day and the flame next to your name grows by one.',do:[
  ['It changes colour on days 7, 30 and 100. Miss a day and it starts again.',[38.2,29.6,12,17]],
  ['Everyone sees it: on both trains, on the leaderboard, in Riders and in Friends.',[50,30.7,34.9,15.2]],
  ['It is not your study streak. That one needs 30 minutes on the study train.',[57.8,86.7,19.3,7.5]]],go:['See your flame','login']},
 {id:'avatar',c:'you',u:[29],pic:'avatar',h:'Make your own avatar',p:'This is how everyone sees you, on both trains and in Riders.',do:[
  ['Go through the tabs: hair, clothes, shoes, hats, wings and more.',[76.6,21.2,42.6,23]],
  ['Pick any colours you like for each part.',[76.6,54.2,43,27.5]],
  ['Not sure? Surprise me makes a random one. Drag your avatar to turn it round.',[18,93.2,11,6.8]],
  ['Press Save avatar when you are happy with it.',[80.4,94.1,35.1,6.8]]],go:['Change your avatar','avatar']},
 {id:'home',c:'you',u:[54],pic:'home',h:'Decorate your own apartment',p:'Everyone has an apartment in the city now. Some furniture is free to start with.',do:[
  ['In the city, press More and then Home. Click the floor to walk, or a chair to sit down.',null,'In the city, tap More and then Home. Tap the floor to walk, or a chair to sit down.'],
  ['Press Decorate and choose a kind of furniture. Room has wallpapers, floors and lights.',[82.7,19.6,34.6,21.8]],
  ['Try anything in your room first. You only pay when you press Buy, and it stays yours for good.',[32.6,92.1,54.4,10.2]],
  ['Drag things to move them, and drag the empty floor to look around.',[32.6,50,60,60]],
  ['Under Earned are things tickets can\'t buy, for study hours, streaks and badges.',[92,18.4,6.4,6]],
  ['Visit friends takes you to their place. Only your friends can come to yours, and you can close your door there.',null]],go:['Go to your apartment','home']},
 {id:'shop',c:'you',u:[50],pic:'shop',h:'Earn tickets, spend them in the shop',p:'Every minute on the study train is a ticket. The hours you already rode there count too.',do:[
  ['In the city, press More and then Shop. It is on the title screen too. Your tickets are counted at the top of the window.',null],
  ['Choose between outfits, emotes, looks for The Ride and colours for the city trains.',[31.8,20.8,33.2,6.8]],
  ['Not sure about an outfit? Try it on first. Trying costs nothing.',[44.8,84.7,9.7,6.8]],
  ['Press the price, then press again to buy. It stays yours for good.',[55.2,84.7,9.7,6.8]],
  ['Everything you had before is still free. Only the new things in the shop cost tickets.',null]],go:['Open the shop','shop']},
 {id:'sound',c:'you',u:[4,18],pic:'sound',h:'Choose your background sound',p:'Tired of the rain? There are nine sounds to study to, or none at all.',do:[
  ['Open Settings and press Background sound.',[80.6,41,30.7,7.4]],
  ['Try them: lo-fi beats, soft piano, ocean waves, a fireplace and more.',[80.6,64.8,30.7,38.9]],
  ['Make it louder or quieter with the slider.',[80.6,89.5,30.7,7]]],go:['Open Settings','settings']},
 {id:'badges',c:'you',u:[],pic:'badges',h:'Hunt for badges and secrets',p:'Badges come from secret passengers, Ghost Hour, Platform 0, missions and study streaks.',do:[
  ['Press More, then Badges, to see which ones you have.',[50,46,70,45]],
  ['Five secrets are hidden in the city as well. Explore, click things and type things.',null]],go:['See your badges','badges']},
 {id:'help',c:'you',u:[1,9,12,35,36],pic:'help',h:'Everything else is in Settings',p:'The city runs slowly on your computer? Set Graphics to Low at the top of Settings.',do:[
  ['Send feedback tells the creator what you want changed.',[80.6,80.3,30.7,7.4]],
  ['Update log lists every change since Platform 12 opened.',[80.6,65.5,30.7,7.4]],
  ['Open the guide brings you back here. It also opens by itself after each update, with only what is new.',[80.6,58,30.7,7.4]]],go:['Open Settings','settings']}];

const css=`
.gd{position:fixed;inset:0;z-index:16;display:grid;place-items:center;padding:16px;background:rgba(4,6,9,.8);color:var(--ink)}
.gd[hidden]{display:none}
.gd-c{position:relative;display:flex;flex-direction:column;width:min(1120px,100%);height:min(660px,calc(100vh - 32px));height:min(660px,calc(100dvh - 32px));border-radius:12px;background:#101317;border:1px solid rgba(255,255,255,.14);box-shadow:0 30px 80px rgba(0,0,0,.6);overflow:hidden}
.gd-h{padding:22px 72px 16px 28px}
.gd-h .kick{font:400 12px/1.4 var(--J);color:var(--am);letter-spacing:.08em}
.gd-h h2{margin:4px 0 0;font-size:28px;font-weight:600;line-height:1.2;text-wrap:balance;outline:0}
.gd-h p{margin:6px 0 0;font-size:16px;line-height:1.45;color:#d5d7da;max-width:75ch;text-wrap:pretty}
.gd-x{position:absolute;right:14px;top:14px;width:44px;height:44px;border:0;border-radius:8px;background:none;color:var(--mut);font-size:16px;cursor:pointer}.gd-x:hover{color:var(--ink);background:rgba(255,255,255,.08)}
.gd-b{flex:1;min-height:0;overflow:auto;padding:0 28px 20px}
.gd-s{display:grid;grid-template-columns:minmax(0,1.62fr) minmax(280px,1fr);gap:24px;align-items:start}
.gd-v{position:relative;aspect-ratio:16/9;border-radius:8px;overflow:hidden;background:#07090c}
.gd-v .pl{position:absolute;inset:0;transform-origin:0 0;transition:transform .7s cubic-bezier(.3,.7,.2,1)}
.gd-v img{display:block;width:100%;height:100%}
.gd-v .sp{position:absolute;border-radius:6px;outline:3px solid var(--am);outline-offset:3px;box-shadow:0 0 0 2000px rgba(4,6,9,.42);opacity:0;transition:opacity .35s}
.gd-v .sp.on{opacity:1}
.gd-l{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.gd-l button{display:grid;grid-template-columns:28px minmax(0,1fr);gap:12px;width:100%;padding:10px 12px 11px;border:0;border-radius:8px;background:none;color:#d5d7da;font-size:15.5px;line-height:1.5;text-align:left;cursor:pointer;transition:background .2s}
.gd-l button:hover{background:rgba(255,255,255,.05)}
.gd-l button>i{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:rgba(255,255,255,.1);color:var(--ink);font:600 14px/1 var(--F)}
.gd-l button[aria-current=true]{background:rgba(255,255,255,.07);color:var(--ink)}
.gd-l button[aria-current=true]>i{background:var(--am);color:#0b0d10}
.gd kbd{display:inline-block;min-width:22px;padding:1px 6px;border-radius:5px;background:#f1f0ec;color:#0b0d10;font:600 13px/20px var(--N);text-align:center;box-shadow:0 2px 0 #96989c;vertical-align:1px}
.gd-n{margin:12px 0 0 12px;font-size:14px;line-height:1.45;color:#ffcf6e}
.gd-go{margin:14px 0 0 12px}
.gd-f{display:flex;align-items:center;gap:10px;padding:14px 28px 18px;border-top:1px solid var(--ln)}
.gd-f .pg{margin-right:auto;display:flex;align-items:center;gap:12px;font-size:14px;color:var(--mut);white-space:nowrap}
.gd-f .pg u{display:block;width:120px;height:4px;border-radius:2px;background:rgba(255,255,255,.12);overflow:hidden}.gd-f .pg u i{display:block;height:100%;background:var(--am);transition:width .3s}
.gd-f .btn.am{background:var(--am)}.gd-f .btn{min-width:88px}.gd-f .btn.link{min-width:0;min-height:44px;padding:0 10px;font-size:14px}
.gd-f .pg[hidden]~.am{margin-left:auto}.gd-p .gd-c{height:auto;max-width:720px}.gd-p .gd-f{margin-top:auto}
.gd [hidden]{display:none}
.gd-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.gd-g button{display:flex;flex-direction:column;padding:0 0 13px;border:1px solid var(--ln);border-radius:10px;background:#181c22;color:var(--ink);text-align:left;cursor:pointer;overflow:hidden}
.gd-g button:hover{border-color:rgba(255,255,255,.3);background:#1f242b}
.gd-g img{display:block;width:100%;aspect-ratio:2.35;object-fit:cover;margin-bottom:11px}
.gd-g b,.gd-g span{padding:0 14px}.gd-g b{font-size:17px;font-weight:600}.gd-g span{font-size:14px;line-height:1.4;color:#c4c7cc}
.gd-g .q{justify-content:center;padding:14px 0;gap:4px;background:none}
@media(max-width:1000px){.gd-s{grid-template-columns:minmax(0,1.3fr) minmax(260px,1fr);gap:18px}}
@media(max-width:760px){.gd{padding:0;place-items:stretch}.gd-c{height:100vh;height:100dvh;border:0;border-radius:0}
 .gd-h{padding:calc(16px + env(safe-area-inset-top,0px)) 60px 12px 18px}.gd-x{top:calc(8px + env(safe-area-inset-top,0px));right:8px}.gd-h h2{font-size:23px}.gd-h p{font-size:15px}
 .gd-b{padding:0 18px 16px}.gd-s{display:block}.gd-l{margin-top:12px}.gd-l button{padding:9px 8px}.gd-n,.gd-go{margin-left:8px}
 .gd-f{padding:12px 18px calc(12px + env(safe-area-inset-bottom,0px));gap:8px}.gd-f .pg u{display:none}
 .gd-g{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.gd-g b,.gd-g span{padding:0 11px}.gd-g b{font-size:16px}.gd-g span{font-size:13px}}
@media(max-height:520px) and (min-width:561px){.gd{padding:0;place-items:stretch}.gd-c{width:100%;height:100vh;height:100dvh;border:0;border-radius:0}.gd-h{padding:10px 64px 8px max(18px,env(safe-area-inset-left,0px))}.gd-h .kick{display:none}.gd-h h2{font-size:20px;margin:0}.gd-h p{font-size:14px;margin-top:2px}.gd-x{top:4px}
 .gd-b{padding:0 max(18px,env(safe-area-inset-right,0px)) 10px max(18px,env(safe-area-inset-left,0px))}.gd-s{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:14px}.gd-l{margin:0}.gd-l button{padding:6px 8px;font-size:14px}.gd-f{padding:6px 18px 8px}}
@media(prefers-reduced-motion:reduce){.gd-v .pl,.gd-v .sp,.gd-f .pg u i{transition:none}}
`;
const VER=55;/* raise it when a picture in guide/ changes */
const src=n=>`guide/${n}.webp?v=${VER}`,$=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const keys=s=>esc(s).replace(/\[(\w+)\]/g,'<kbd>$1</kbd>');

/* o = {updates: UPDATES, reduce, log(): is the update log still to come, act: {name: f}, behind(on), tour(): the short tour of the city screen} */
function attach(o){
  const touch=matchMedia('(pointer:coarse)').matches,HOLD=5200;
  if(!document.getElementById('gdCss')){const s=$('style');s.id='gdCss';s.textContent=css;document.head.appendChild(s)}
  const root=$('div','gd',`<div class="gd-c"><button class="gd-x" type="button" aria-label="Close the guide">✕</button><div class="gd-h"><div class="kick"></div><h2 id="gdT" tabindex="-1"></h2><p id="gdP"></p></div><div class="gd-b"></div><div class="gd-f"><div class="pg"><span></span><u><i></i></u></div><button class="btn link" type="button" data-a="all">All topics</button><button class="btn link" type="button" data-a="skip">Skip</button><button class="btn ghost" type="button" data-a="back">Back</button><button class="btn am" type="button" data-a="next"></button></div></div>`);
  root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','gdT');root.setAttribute('aria-describedby','gdP');document.body.appendChild(root);
  const q=s=>root.querySelector(s),body=q('.gd-b'),A=n=>q(`[data-a=${n}]`);
  let list=[],at=-1,done=null,full=false,from=null,timer=0,on=-1,later=null;

  /* what a rider who has been shown everything up to `after` hasn't been shown yet, newest first */
  const since=after=>{if(!after)return STEPS;const fresh=o.updates.filter(u=>u.n>after).sort((a,b)=>b.n-a.n),out=[];
    for(const u of fresh){const l=STEPS.filter(s=>s.u.includes(u.n));if(!l.length)out.push({id:'u'+u.n,u:[u.n],h:u.h,p:u.p,do:[]});l.forEach(s=>out.includes(s)||out.push(s))}return out};

  /* moves the picture so the spot sits near the middle, never past an edge */
  function aim(i){const v=q('.gd-v');if(!v)return;const s=list[at],d=s.do[i],sp=d&&d[1],pl=v.firstChild,mk=v.querySelector('.sp'),small=v.clientWidth<480;mk.classList.toggle('on',!!sp);
    if(!sp){pl.style.transform='';return}
    const[x,y,w,h]=sp,z=Math.max(1,Math.min(small?2.6:1.9,72/w,72/h)),c=(p)=>Math.min(0,Math.max(100-100*z,50-p*z));
    mk.style.cssText=`left:${x-w/2}%;top:${y-h/2}%;width:${w}%;height:${h}%;outline-width:${3/z}px;outline-offset:${3/z}px`;pl.style.transform=`translate(${c(x)}%,${c(y)}%) scale(${z})`}
  function line(i,mine){on=i;body.querySelectorAll('.gd-l button').forEach((b,k)=>b.setAttribute('aria-current',k===i));aim(i);if(mine)stop()}
  const stop=()=>{clearInterval(timer);timer=0};
  /* goes through the lines by itself until the rider presses one */
  function play(){stop();const n=list[at].do.length;if(!n)return;line(-1);if(o.reduce)return;let i=-1;const next=()=>{if(document.hidden)return;i=(i+1)%n;line(i)};timer=setTimeout(()=>{next();timer=setInterval(next,HOLD)},1100)}

  function head(k,h,p){q('.kick').textContent=k;q('#gdT').textContent=h;q('#gdP').textContent=p}
  function show(i){at=i;const s=list[i],last=i===list.length-1,ch=CH.find(c=>c[0]===s.c);
    head(full?'使い方 · '+ch[1].toUpperCase():'新着 · NEW',s.h,s.p);
    body.innerHTML=s.pic?`<div class="gd-s"><div class="gd-v"><div class="pl"><img alt="" src="${src(s.pic)}"><div class="sp"></div></div></div><div><ol class="gd-l">${s.do.map((d,k)=>`<li><button type="button"><i>${k+1}</i><span>${keys(touch&&d[2]||d[0])}</span></button></li>`).join('')}</ol>${s.note?`<p class="gd-n">${esc(s.note)}</p>`:''}${s.go?`<button type="button" class="btn ghost gd-go">${esc(s.go[0])}</button>`:''}</div></div>`:'';
    body.scrollTop=0;body.hidden=!s.pic;root.classList.toggle('gd-p',!s.pic);
    body.querySelectorAll('.gd-l button').forEach((b,k)=>b.onclick=()=>line(k,true));const g=q('.gd-go');if(g)g.onclick=()=>tryIt(s.go[1]);
    q('.pg').hidden=list.length<2;q('.pg span').textContent=`${i+1} of ${list.length}`;q('.pg i').style.width=(i+1)/list.length*100+'%';
    A('all').hidden=!full;A('skip').hidden=full||last;A('back').hidden=!i;A('next').hidden=false;A('next').textContent=!last?'Next':done&&o.log()?'See the update log':'Done';
    const n=list[i+1];if(n&&n.pic)new Image().src=src(n.pic);play();focus()}
  /* the first page of the full guide */
  function index(){stop();at=-1;full=true;list=STEPS;head('使い方 · GUIDE','Everything you can do here','Platform 12 has grown a lot. Go through it all in a few minutes, or pick what you want to know.');body.hidden=false;root.classList.remove('gd-p');
    body.innerHTML=`<div class="gd-g">${CH.map((c,i)=>`<button type="button" data-c="${c[0]}"><img alt="" src="${src(c[3])}"><b>${c[1]}</b><span>${c[2]}</span></button>`).join('')}<button type="button" class="q"><b>Tour of this screen</b><span>A one-minute walk through the city's buttons</span></button></div>`;body.scrollTop=0;
    body.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>show(STEPS.findIndex(s=>s.c===b.dataset.c)));q('.q').onclick=()=>{const d=done;hide();done=null;o.tour(d)};
    q('.pg').hidden=false;q('.pg span').textContent=STEPS.length+' topics';q('.pg i').style.width=0;A('all').hidden=true;A('skip').hidden=!done;A('back').hidden=true;A('next').textContent='Start';focus()}
  const focus=()=>q('#gdT').focus({preventScroll:true});

  function up(){if(root.hidden)from=document.activeElement;root.hidden=false;o.behind(true)}
  function hide(){stop();root.hidden=true;body.innerHTML='';o.behind(false);if(from&&from.isConnected&&from!==document.body)from.focus({preventScroll:true});from=null}
  function finish(){const d=done;done=later=null;hide();if(d)d()}
  /* leaves for the real thing. The guide comes back by itself afterwards, see back() */
  function tryIt(k){later={list,full,at:Math.min(at+1,list.length-1),end:at===list.length-1,done,t:Date.now()};done=null;hide();setTimeout(o.act[k])}/* after this click, which would close the settings again */
  q('.gd-x').onclick=A('skip').onclick=finish;A('all').onclick=index;A('back').onclick=()=>show(at-1);
  A('next').onclick=()=>at<0?show(0):at<list.length-1?show(at+1):finish();
  /* capture phase, so the page's own shortcuts stay quiet while it is open */
  addEventListener('keydown',e=>{if(root.hidden)return;e.stopImmediatePropagation();
    if(e.key==='Escape')finish();else if(e.key==='ArrowRight'&&at<list.length-1)show(at+1);else if(e.key==='ArrowLeft'&&at>0)show(at-1);
    else if(e.key==='Tab'){const f=[...root.querySelectorAll('button')].filter(b=>b.offsetParent),k=f.indexOf(document.activeElement);if(k<0||(e.shiftKey?k===0:k===f.length-1)){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}}},true);
  addEventListener('resize',()=>{if(!root.hidden&&at>=0)aim(on)});

  return{get open(){return!root.hidden},
    has:after=>since(after).length>0,
    /* opens with what is new after that update number, 0 for everything. end() runs when the rider finishes or skips */
    start(after,end){later=null;done=end||null;up();if(!after){index();return}full=false;list=since(after);if(!list.length){finish();return}show(0)},
    all(){later=null;done=null;up();index()},
    /* index.html asks once the rider is free again. Too long ago, or it was the last page: the guide counts as finished */
    get waiting(){return!!later},
    back(){const l=later;later=null;if(!l)return;if(l.end||Date.now()-l.t>6e5){if(l.done)l.done();return}done=l.done;full=l.full;list=l.list;up();show(l.at)}}}
window.P12Guide={attach,STEPS};
})();
