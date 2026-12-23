/* Platform 12: "The Last Train", a first-person ride where you talk with passengers of different ages.
   Its own canvas, scene and styles. How things look comes from real.js (carriage, glass, city, light) and passengers.js (passengers).
   index.html loads those and this file the first time someone boards
   and calls P12Metro.open(ctx). ctx = {reduce, high, name, exam(), heard[], save(heard), badges() -> {id:day}, badge(id), style, setStyle(id),
   creator, online, extra(live), play(f,delay,dur,vol,type), rumble(v), onClose()}. Other riders are added by ride-live.js. It moves like the study train (train.js): W A S D, mouse, Shift, Space, E. */
(function(){
const T=window.THREE;
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};

/* ================= STORY ================= */
const STOPS=[['Platform 12','十二番線'],['Lantern Street','灯籠通り'],['Market Road','市場通り'],['University','大学前'],['Depot Gate','車庫前'],['Garden Road','花園通り'],['Harbour Terminus','終点・港']];
const F=19.1;/* one carriage to the next: z is measured from the middle of the middle carriage, and the front of the train is minus */
/* on/off = stop where they board and leave. keep = the two lines this person can leave you with.
   A node is {t:lines, c:[[choice, next node, effect]], next, keep}. Text, choices and keep may be functions of the ride's flags f. */
const CAST=[
{id:'tara',name:'Tara',age:6,stage:'Childhood',who:'Girl in a raincoat',on:0,off:2,side:1,z:-2.1,voice:620,col:'#ffd23f',
 keep:['You can be six and in charge of a train.',"It's not lost. It's just living somewhere else now."],
 start:f=>f.toy===1?'back':f.met.tara?'wait':'a',
 n:{
  a:{t:["You're big. Do you drive the train?"],c:[['Not yet.','b1'],['Only at weekends.','b2']]},
  b1:{t:["Me neither. I'm six. You have to be at least nine."],next:'c'},
  b2:{t:['I knew it. You have a driver face.'],next:'c'},
  c:{t:['I had a train too. A red one. It went under the seats when we turned, and Papa fell asleep, so now it just lives there.'],c:[["I'll look for it.",'q'],["I'm sure it'll turn up.",'n']]},
  q:{t:["It's on the other side. It can't have gone far, it doesn't have a ticket."],quest:'Find the red toy train. It rolled under the seats across from Tara.'},
  n:{t:["That's what grown-ups say about lost things. It's not lost. It's just living somewhere else now."],keep:1},
  wait:{t:["Did you find it? It's red. It rolled across to the other side."]},
  back:{t:["You found it! It's only a bit dusty."],next:'st'},
  st:{t:["Here, this is my best sticker. It goes on your hand, not on your coat."],c:[["What is it?",'s1','sticker'],['Thank you, Tara.','s2','sticker']]},
  s1:{t:["A star. It's a tired star, so be gentle."],next:'z'},
  s2:{t:["You're welcome. That's what you say after. Papa taught me."],next:'z'},
  z:{t:["I'm going to drive it all the way home. You can be six and in charge of a train."],keep:0}}},
{id:'kabir',name:'Kabir',age:34,stage:'New parent',who:'Man, fast asleep',on:0,off:2,side:1,z:-2.9,voice:170,col:'#7fb069',
 keep:['I had all the time in the world, and I spent it looking for something to do.',"The days are very long, and then she's six."],
 start:()=>'a',
 n:{
  a:{t:['Mm. Is this Market Road? No? Good.',"Sorry. She's been awake since five, so I've been awake since five."],c:[['How old is she?','b1'],['Are you all right?','b2']]},
  b1:{t:["Six. Last week she was in a car seat and I was reading the manual for it at a red light."],next:'c'},
  b2:{t:['Tired. The good kind, mostly. Nobody tells you there are kinds.'],next:'c'},
  c:{t:['I used to ride this line at this hour, coming home from concerts. Same seat, I think. Now I know the price of every size of raincoat.'],c:[['Do you miss it?','k0'],["She seems like good company.",'k1']]},
  k0:{t:['The concerts, yes. The person who had all that time? I had all the time in the world, and I spent it looking for something to do.'],keep:0},
  k1:{t:["She told a man on the escalator that I'm scared of moths.","But yes. She is. The days are very long, and then she's six."],keep:1}}},
{id:'rhea',name:'Rhea',age:17,stage:'Class 12',who:'Student with a textbook',on:0,off:3,side:-1,z:-2.9,voice:400,col:'#8fd3ff',
 keep:['Everyone who says they finished in October is lying.','One question before my stop. Then another one.'],
 start:()=>'a',
 n:{
  a:{t:["Sorry, is my bag in your way? It's four kilos of sample papers.",f=>f.exam.text],c:[["I'm stuck on that one too.",'b1'],['Try reading it a seventh time.','b2']]},
  b1:{t:['Really? Everyone in my class says they finished the syllabus in October.'],next:'c'},
  b2:{t:["That's what my brother said. He's an accountant now. He's fine. He's a bit beige."],next:'c'},
  c:{t:['Can I ask you something? Do you ever sit down to study and then tidy your desk for an hour?'],c:[['My desk is spotless.','k0'],['I start with one tiny thing.','d']]},
  d:{t:['How tiny?'],c:[['One question.','k1'],['Finding a pen.','k1b']]},
  k0:{t:["Okay. Good. So it isn't only me. Everyone who says they finished in October is lying."],next:'p0'},
  k1:{t:['One question before my stop. Then another one. I can do that.'],next:'p1'},
  k1b:{t:["That I can do. And then one question before my stop. Then another one."],next:'p1'},
  p0:{t:["Here, have a pen. I've got eleven. My mother buys me one every time she's worried."],fx:'pen',keep:0},
  p1:{t:["Here, have a pen. I've got eleven. My mother buys me one every time she's worried."],fx:'pen',keep:1}}},
{id:'dev',name:'Dev',age:22,stage:'First job',who:'Man in a big blazer',on:1,off:4,side:1,z:2.1,voice:230,col:'#ff8a5c',
 keep:['My name on a real contract. It looks smaller than I imagined.','The first week is free. Ask every silly question you have.'],
 start:()=>'a',
 n:{
  a:{t:["Honest answer. Does this blazer look like it's mine?"],c:[["It looks like your dad's.",'b1'],['It looks great.','b2']]},
  b1:{t:["It is my dad's. He's told the whole building I'm wearing it."],next:'c'},
  b2:{t:["You're kind. The sleeves have their own plans."],next:'c'},
  c:{t:["First job. I start at nine tomorrow. I've been to look at the office twice so I don't get lost. It's one turn from the station."],next:'d'},
  d:{t:["They want this form signed, and my pen is on the kitchen table. That's how ready I am."],c:f=>f.pen===1?[['Here, use this one.','p','givepen'],["They'll have pens there.",'e']]:[["They'll have pens there.",'e'],["I don't have one either.",'e2']]},
  p:{t:["You're a lifesaver. There. My name on a real contract. It looks smaller than I imagined."],next:'g'},
  e:{t:['Right. An office. Famous for pens.'],next:'g'},
  e2:{t:["Then we're both ready."],next:'g'},
  g:{t:["What if they work out that I don't know anything?"],c:[['They hired you knowing that.','h1'],['Ask lots of questions.','h2']]},
  h1:{t:["Huh. I suppose it was on my CV. So the first week is free, and I can ask every silly question I have."],keep:f=>f.pen===2?0:1},
  h2:{t:["One free week of silly questions. I'm going to use all of it."],keep:f=>f.pen===2?0:1}}},
{id:'ananya',name:'Ananya',age:29,stage:'Finding balance',who:'Nurse after a shift',on:2,off:5,side:-1,z:2.9,voice:330,col:'#5fd1c4',
 keep:["I'll put the brushes on the table, where I can see them.","It doesn't get easier. You get better at it."],
 start:()=>'a',
 n:{
  a:{t:["Don't mind me. I'm going to look at the window until I'm a person again."],c:[['Long shift?','b1'],['Take your time.','b2']]},
  b1:{t:["Thirteen hours, children's ward. I've been bitten once, and honestly he had a point."],next:'c'},
  b2:{t:['Thank you. Most people tell me to smile.'],next:'c'},
  c:{t:['A boy asked me today if I live at the hospital. I said no, and then I had to think about it.'],c:[["What do you do when you're not there?",'d'],['Does it get easier?','k1']]},
  d:{t:["I had a whole answer to that once. I used to paint. There's a set of brushes at home that still has the plastic on."],c:[['Open them tonight.','k0'],["They'll keep.",'e']]},
  k0:{t:["Tonight I'm opening a tin of soup. But I'll put the brushes on the table, where I can see them."],keep:0},
  e:{t:["They will. That's the nice thing about brushes, and the bad thing."],c:[['Does the job get easier?','k1'],['What would you paint first?','k2']]},
  k1:{t:["It doesn't get easier. You get better at it. People mix those two up."],keep:1},
  k2:{t:["This. The window, with everyone's faces in it and the city going through them.","All right. I'll put the brushes on the table, where I can see them."],keep:0}}},
{id:'farah',name:'Farah',age:47,stage:'Starting over',who:'Woman with a tote bag',on:3,off:5,side:1,z:-2.1,voice:260,col:'#c89bff',
 keep:['I kept the letter for twenty-nine years. Then I noticed I was still keeping it.','The maths is harder now. Everything around the maths is easier.'],
 start:()=>'a',
 n:{
  a:{t:['Quick question. Do I look like a student to you?'],c:[["You've got the bag for it.",'b1'],['Are you one?','b2']]},
  b1:{t:['The bag was the best part. I bought highlighters in five colours.'],next:'c'},
  b2:{t:["Since Monday! You're the first person who's asked it as a question."],next:'c'},
  c:{t:["First year, civil engineering. I'm forty-seven. A boy in my tutorial asked me where the photocopier was, because he thought I worked there."],c:[['What did you tell him?','d1'],['What did you do before?','d2']]},
  d1:{t:["I told him where it was. I'd found it the day before and I was proud of that."],next:'e'},
  d2:{t:["Payroll, for twenty-two years. I was good at it. You can be good at a thing and still be done with it."],next:'e'},
  e:{t:['My daughter helps me with integration. She sighs exactly the way I used to sigh at her.'],c:[['Why engineering?','k0'],['Is it harder now?','k1']]},
  k0:{t:["They offered me a place at eighteen, and it wasn't a good year for it. I kept the letter for twenty-nine years. Then I noticed I was still keeping it."],keep:0},
  k1:{t:["The maths is harder now. Everything around the maths is easier. I don't mind at all who sits with me."],keep:1}}},
{id:'iyer',name:'Mr Iyer',age:60,stage:'Last day of work',who:"Man in a driver's cap",on:4,off:6,side:-1,z:-2.9,voice:140,col:'#ffb627',
 keep:["The alarm is still set for 3:40. I'd like to find out what it feels like to ignore it.",'A girl with a cello. Then a woman with a cello. Then a woman with a very small cello beside her.'],
 start:()=>'a',
 n:{
  a:{t:['Braking a little late into that curve. Not badly. Just late.'],c:[['You know this train?','b1'],["I didn't notice.",'b2']]},
  b1:{t:["Thirty-six years in the front of it. Today was my last. I've never sat back here at night."],next:'c'},
  b2:{t:["That's the highest praise there is. For thirty-six years I tried to get people not to notice. Today was my last day."],next:'c'},
  c:{t:['They gave me a cake shaped like a carriage. It had the wrong number of doors. I said nothing.'],c:[['What will you do tomorrow?','k0'],['What did you see from up there?','k1']]},
  k0:{t:["The alarm is still set for 3:40. I'd like to find out what it feels like to ignore it."],keep:0},
  k1:{t:['The same people, mostly, getting older.','A girl with a cello. Then a woman with a cello. Then a woman with a very small cello beside her.'],keep:1}}},
{id:'dsouza',name:"Mrs D'Souza",age:81,stage:'Old age',who:'Woman with a cane',on:4,off:6,side:-1,z:1.3,voice:300,col:'#ff9bb3',stands:true,
 keep:['I still keep to the left side of the bench.','Everybody photographs the party. Write down what the kitchen looked like.'],
 start:f=>f.bag?'bag':'a',
 n:{
  bag:{t:["That's a handsome bag. Does it pay for its own seat?"],c:[["Sorry! I'll move it.",'moved','movebag'],["It's mine. Please, sit down.",'moved','movebag']]},
  moved:{t:['Thank you. My knees thank you separately.'],next:'a'},
  a:{t:["Eighty-one, before you ask. People look at me on this train as if I'd done something clever."],next:f=>f.sticker?'star':'b'},
  star:{t:['Is that a star on your hand?'],c:[['A girl called Tara gave it to me.','s1'],["It's a tired star.",'s2']]},
  s1:{t:["Then you must have done something for it. They don't hand those out."],next:'b'},
  s2:{t:['Then it and I will get along.'],next:'b'},
  b:{t:["I'm going to the terminus. My husband used to say you meet a better class of person once the impatient ones get off."],c:[['Is he waiting for you there?','k0'],['What would you tell someone my age?','k1']]},
  k0:{t:["He's eleven years gone. I still keep to the left side of the bench. Look, I've done it just now."],keep:0},
  k1:{t:["Nothing you'd listen to.","All right, one thing. Everybody photographs the party. Write down what the kitchen looked like."],keep:1}}},
/* front carriage */
{id:'zoya',name:'Zoya',age:10,stage:'Big plans',who:'Girl with a fringe',on:0,off:3,side:1,z:-F-2.9,voice:540,col:'#ff9f6b',
 keep:["I'm not lost. I'm early.","When I'm grown up I'll have a dog, a shop and a different dog."],
 start:()=>'a',
 n:{
  a:{t:["I'm allowed to ride alone now. It's three stops and Nani is waiting at the other end. She's probably been there since lunch."],c:[['Are you nervous?','b1'],["That's very grown up.",'b2']]},
  b1:{t:["No. I counted the stops on the map eleven times, and that's just being organised."],next:'c'},
  b2:{t:["I know. I've got a phone, a banana and a plan."],next:'c'},
  c:{t:["A lady already asked me if I was lost."],c:[['What did you say?','k0'],["What's the plan after this?",'k1']]},
  k0:{t:["I said, I'm not lost. I'm early. Then I offered her half the banana so she wouldn't feel bad."],keep:0},
  k1:{t:["After this stop, or in general?","In general, when I'm grown up I'll have a dog, a shop and a different dog."],keep:1}}},
{id:'arjun',name:'Arjun',age:14,stage:'Teenager',who:'Boy in a green hoodie',on:0,off:2,side:-1,z:-F-2.1,voice:310,col:'#8fe07a',
 keep:['Forty-one out of eighty. It sounds better if you say it fast.',"Everyone's looking at me. Nobody's looking at me. It's both."],
 start:()=>'a',
 n:{
  a:{t:["You're not a teacher, are you?"],c:[['No. You can relax.','b1'],['Would it matter?','b2']]},
  b1:{t:['Okay. So I have a maths paper in this bag, and it needs a signature.'],next:'c'},
  b2:{t:["It would matter to the maths paper in this bag. It needs a signature."],next:'c'},
  c:{t:["I've gone past my stop twice while I work out how to say it."],c:[['How bad is it?','d1'],['What are you worried about?','d2']]},
  d1:{t:['Forty-one out of eighty. It sounds better if you say it fast.'],c:[['It does, a bit.','k0'],["Say it slowly, at home, tonight.",'k0b']]},
  d2:{t:["Not even the marks. It's walking in. My voice goes weird now when I'm nervous and my sister does an impression of it."],next:'k1'},
  k0:{t:['Right? Forty-one out of eighty. I\'ll get it over with before dinner. Nobody shouts on an empty stomach. I think.'],keep:0},
  k0b:{t:["Slowly. Okay. Forty-one. Out of eighty.","That's not so bad out loud. I'm getting off at the right stop this time."],keep:0},
  k1:{t:["Everyone's looking at me. Nobody's looking at me. It's both. Does that stop?","Don't tell me. I'm getting off at the right stop this time."],keep:1}}},
{id:'meher',name:'Meher',age:38,stage:'Own business',who:'Woman dusted with flour',on:1,off:5,side:1,z:-F-2.1,voice:285,col:'#ffcf8a',
 keep:["The shop is six square metres and it's all mine.",'I used to have weekends. Now I have a sourdough.'],
 start:()=>'a',
 n:{
  a:{t:["If something smells of cinnamon, that's me. It doesn't wash out. I've stopped trying."],c:[['Are you a baker?','b1'],["It's a good smell.",'b2']]},
  b1:{t:["Since March. Before that I was in insurance, which smells of carpet."],next:'c'},
  b2:{t:["Tell my landlord. I opened a bakery under his flat in March."],next:'c'},
  c:{t:["Tomorrow's dough is already resting. It gets more sleep than I do."],c:[['Do you regret it?','k0'],['When do you get a day off?','k1']]},
  k0:{t:["On the days the oven breaks, a lot. Then I unlock the door in the morning. The shop is six square metres and it's all mine."],next:'p0'},
  k1:{t:['I used to have weekends. Now I have a sourdough. It needs feeding at eleven, so I leave parties early. I quite like that part.'],next:'p1'},
  p0:{t:['Take this bun, it was the last one. If you meet somebody who looks far from home, give it to them.'],fx:'bun',keep:0},
  p1:{t:['Take this bun, it was the last one. If you meet somebody who looks far from home, give it to them.'],fx:'bun',keep:1}}},
{id:'sam',name:'Sam',age:26,stage:'Falling in love',who:'Man holding a small box',on:3,off:6,side:-1,z:-F-2.9,voice:205,col:'#ff7f9d',
 keep:["I've practised it in four rooms, and it's a different speech in each one.","He already knows. He's been wearing a clean shirt for a week."],
 start:()=>'a',
 n:{
  a:{t:["Sorry, was I saying that out loud?"],c:[['Only the last part.','b1'],['Saying what?','b2']]},
  b1:{t:["That's the worst part to walk in on. It's the bit with the question in it."],next:'c'},
  b2:{t:["A speech. There's a ring in this box, and he'll be on the platform at the harbour in about ten minutes."],next:'c'},
  c:{t:["We met on this line. He was holding a lamp. A whole floor lamp, at rush hour, and he kept apologising to it."],c:[['What are you going to say?','k0'],['Do you think he knows?','k1']]},
  k0:{t:["I've practised it in four rooms, and it's a different speech in each one. I think I'll just say the lamp part."],keep:0},
  k1:{t:["He already knows. He's been wearing a clean shirt for a week.","I'm still going to do the speech. I've worked really hard on the speech."],keep:1}}},
/* rear carriage */
{id:'leela',name:'Leela',age:19,stage:'Away from home',who:'Girl with a suitcase',on:2,off:6,side:1,z:F+2.1,voice:375,col:'#7fc7ff',
 keep:['It smells like the shop at the end of our street.',"Nobody tells you that you can be homesick for a tap."],
 start:()=>'a',
 n:{
  a:{t:["Do you know if you're meant to rinse rice? Before, not after. I've been here three weeks and I'm scared to ask my flatmates."],c:[['Before. Until the water runs clear.','b1'],['Ring home and ask.','b2']]},
  b1:{t:['Thank you. I did after. It was a sort of soup.'],next:'c'},
  b2:{t:["If I ring, Amma will hear my voice and get on a bus. It's a nine-hour bus."],next:'c'},
  c:{t:["It's a good college. I wanted it for two years. I just didn't know it would be so quiet at dinner."],c:f=>f.bun===1?[['Here. A baker gave me this.','k0','givebun'],['What do you miss?','k1']]:[['What do you miss?','k1'],['Does it get less quiet?','k1b']]},
  k0:{t:["Is that cinnamon?","It smells like the shop at the end of our street. Okay. I'm going to eat half, and knock on somebody's door with the other half."],keep:0},
  k1:{t:["The kitchen tap. It squeaks, and that's how you know who's up. Nobody tells you that you can be homesick for a tap."],keep:1},
  k1b:{t:["Second years say it does. One of them has a squeaky tap and I nearly cried. Nobody tells you that you can be homesick for a tap."],keep:1}}},
{id:'joseph',name:'Joseph',age:52,stage:'Empty nest',who:'Man with a drumstick',on:2,off:4,side:-1,z:F+2.9,voice:155,col:'#b7c4d6',
 keep:["I complained about those drums for nine years. It's very quiet.",'I made dinner for three on Tuesday. I ate it on Wednesday as well.'],
 start:()=>'a',
 n:{
  a:{t:['My daughter moved out today. Four trips in a borrowed van, and she left one drumstick behind.'],c:[['Are you taking it back to her?','b1'],['How was today?','b2']]},
  b1:{t:["I was. Then I thought, she has the other one, and she'll have to come round for this."],next:'c'},
  b2:{t:["Busy. Boxes are good like that. It's the train home you have to watch out for."],next:'c'},
  c:{t:["She's four stops away. My own father left for another country with one bag, so I know it's nothing."],c:[["It's not nothing.",'k0'],["What will you do with the room?",'k1']]},
  k0:{t:["No.","I complained about those drums for nine years. It's very quiet."],keep:0},
  k1:{t:["Leave it a while. I made dinner for three on Tuesday. I ate it on Wednesday as well. I'm still learning the amounts."],keep:1}}},
{id:'nasreen',name:'Nasreen',age:67,stage:'Something new',who:'Woman with wet hair',on:4,off:6,side:1,z:F+2.9,voice:265,col:'#6fe0d0',
 keep:["I'm not good at it. I'd forgotten how nice that can be.",'The deep end is the same water. There\'s just more of it.'],
 start:()=>'a',
 n:{
  a:{t:["Don't sit too close, I'm still dripping. Swimming class. Beginners."],c:[['How is it going?','b1'],['You never learned?','b2']]},
  b1:{t:['Tonight I let go of the edge. On purpose, I mean.'],next:'c'},
  b2:{t:["I grew up forty steps from the sea. My mother said not to go in until I could swim. Nobody noticed the problem with that."],next:'c'},
  c:{t:["The others in the class are seven years old. They clap for me. They're very sincere."],c:[['Are you getting good at it?','k0'],['Were you scared?','k1']]},
  k0:{t:["Not at all. I taught chemistry for thirty-five years, I was good at everything by the end. I'm not good at it. I'd forgotten how nice that can be."],keep:0},
  k1:{t:["Of the deep end, very. Then a boy called Kunal told me the deep end is the same water. There's just more of it."],keep:1}}},
{id:'bose',name:'Mr Bose',age:74,stage:'Grandfather',who:'Man squinting at a phone',on:0,off:4,side:-1,z:F+2.1,voice:150,col:'#d9c27a',
 keep:['I sent her a goat. She sent back eleven hearts.','I write it like a letter. She reads it like a letter. It just arrives faster.'],
 start:()=>'a',
 n:{
  a:{t:['You look like a person who understands telephones. My granddaughter has written to me and I would like to answer correctly.'],c:[['What did she write?','b1'],["There's no correct way.",'b2']]},
  b1:{t:['"gn nanu". I have been thinking about it since the last station.'],c:[['Good night, grandfather.','c'],['She misses you.','c']]},
  b2:{t:["There's always a correct way. I was a postmaster."],next:'c'},
  c:{t:["Ah. Of course it is. She's nine. She writes to me every night, and every night I answer a day late."],c:[['Send her a picture.','k0'],['Write what you would say.','k1']]},
  k0:{t:["There are hundreds of tiny ones here. Which is the... no, I've pressed it.","I sent her a goat. She sent back eleven hearts. This is a much better system than the post."],keep:0},
  k1:{t:['"Dear Mishti. Good night. The train is on time. Your Nanu."',"There. I write it like a letter. She reads it like a letter. It just arrives faster."],keep:1}}}
];
const TOTAL=CAST.length*2;

/* ---- secret passengers ----
   At most one per ride. odds = chance per ride. They get on unseen, stay two stops, and give a badge and a train style.
   Badge names and pictures are in index.html (BADGES). */
const SECRET=[
{id:'cat',badge:'ride-cat',odds:.04,name:'Stationmaster Mikan',age:'Cat',stage:'On duty',who:'A cat in a hat',voice:760,col:'#ffb85c',keep:['Mrrp.'],start:()=>'a',
 n:{
  a:{t:['Mrrp.'],c:[['Hold out your hand.','b1'],['Salute.','b2']]},
  b1:{t:['(The cat sniffs your fingers, finds them satisfactory, and puts its chin on them.)'],next:'c'},
  b2:{t:['(The cat looks at you for a long time. Then, slowly, it closes both eyes. You have been saluted back.)'],next:'c'},
  c:{t:['(There is a name tag on its collar. MIKAN, STATIONMASTER. Under that, smaller: ALWAYS ON TIME.)'],c:[['Good work, Stationmaster.','d'],['Are you going far?','d2']]},
  d:{t:['Mrrp.'],next:'z'},d2:{t:['(The cat looks at the line map, then at you, as if you could have worked that out yourself.)'],next:'z'},
  z:{t:['(It pushes something across the seat with one paw. A badge, slightly chewed.)'],keep:0}}},
{id:'robot',badge:'ride-robot',odds:.03,name:'P-12',age:'9 days old',stage:'First day out',who:'Someone made of metal',voice:480,col:'#66e3ff',keep:['I have observed a yawn. I wish to report that it worked on me.'],start:()=>'a',
 n:{
  a:{t:['Good evening. I am nine days old. I have been asked to go outside and observe a normal train.'],c:[['How is it going?','b1'],['Is this a normal train?','b2']]},
  b1:{t:['I have made four hundred notes. Most of them are about shoes.'],next:'c'},
  b2:{t:['I have nothing to compare it with. I have marked it as excellent.'],next:'c'},
  c:{t:['I have a question that is not on my list. Everyone here is going home, and they all look tired, and none of them look sad about it. Why?'],c:[["Home's where you can stop.",'d1'],["I've wondered that too.",'d2']]},
  d1:{t:['Stop. I have a button for that. I did not know that you had a place.'],next:'z'},
  d2:{t:['Then it is a good question. I will move it to the top.'],next:'z'},
  z:{t:['One more thing. I have observed a yawn. I wish to report that it worked on me.','Please accept this badge. It confirms that you are a person. I was only given one.'],keep:0}}},
{id:'astro',badge:'ride-astro',odds:.02,name:'Commander Rao',age:44,stage:'Back since Tuesday',who:'Someone in a space suit',voice:240,col:'#c9d6ff',keep:['From up there you can cover every place you have ever been with one thumb.'],start:()=>'a',
 n:{
  a:{t:["Don't mind the suit. They lost my luggage. It's still going round, actually. Every ninety minutes."],c:[['You were in space?','b1'],['How long were you gone?','b2']]},
  b1:{t:['Until Tuesday. I keep letting go of cups and being surprised.'],next:'c'},
  b2:{t:['Two hundred and four days. My plant died, and my neighbour bought an identical one and said nothing. I noticed. I said nothing either.'],next:'c'},
  c:{t:["I could have had a car home. I asked for the night train. I wanted to sit next to people who weren't being careful of me."],c:[['What did you miss?','d1'],['What did you see?','d2']]},
  d1:{t:['Rain. There is no weather up there at all. I got off the plane and stood in a car park, getting wet, very happy.'],next:'z'},
  d2:{t:["This line, once. A tiny thread of light going to the harbour. I waved, so if you were on it, hello."],next:'z'},
  z:{t:['From up there you can cover every place you have ever been with one thumb. I did it every night.','Here, take the mission patch. I have the memory, and a lot of bone density to get back.'],keep:0}}},
{id:'ghost',badge:'ride-ghost',odds:.01,name:'The Conductor',age:'1987',stage:'Still on shift',who:'Someone you can see through',voice:115,col:'#a9f0dc',keep:["Nobody told me it was the last train, so I didn't stop."],start:()=>'a',
 n:{
  a:{t:['Tickets, please.'],c:[['Show your ticket.','b1'],['I can see the seat through you.','b2']]},
  b1:{t:["Platform 12 to the harbour. Quite right. You'd be amazed how many people don't look up."],next:'c'},
  b2:{t:['Yes. You get used to it. The seat has not complained.'],next:'c'},
  c:{t:["This service was withdrawn in 1987, you know. New timetable. They sent a letter round, and I was at work."],c:[["You've been working since then?",'d1'],['You could go home now.','d2']]},
  d1:{t:["Thirty-nine years without a late arrival. I'd like to see them put that in a letter."],next:'z'},
  d2:{t:["I could. I think about it at every terminus. Then the doors close and somebody's fallen asleep past their stop, and who'd wake them?"],next:'z'},
  z:{t:["Nobody told me it was the last train, so I didn't stop.","Here's your ticket back. I've punched it. That's valid for life, whichever way you count it."],keep:0}}},
{id:'you',badge:'ride-you',odds:.005,name:f=>f.name||'You',age:70,stage:'Much later',who:'Someone with your bag',voice:210,col:'#ffd98a',keep:['It mostly turns out to be about the people on the train.'],start:()=>'a',
 n:{
  a:{t:['Ah. I wondered if it would be tonight.'],c:[['Do I know you?','b1'],["That's my bag.",'b2']]},
  b1:{t:["You will. You'll be a little early for everything and then, one day, you'll be me."],next:'c'},
  b2:{t:["It is. The zip goes in a few years. Get it mended, don't replace it."],next:'c'},
  c:{t:["I can't tell you much. I remember this ride, and I remember that I didn't tell you much."],c:[['Does it work out?','d1'],['Do I pass?','d2']]},
  d1:{t:["Bits of it. Not the bits you're worried about tonight, those just stop mattering. Other bits, that you haven't thought of yet."],next:'z'},
  d2:{t:["You'd be surprised how hard I had to think to remember which exam you mean."],next:'z'},
  z:{t:['It mostly turns out to be about the people on the train.',"Take this badge. It's yours anyway. I've had it for years."],keep:0}}}
];
/* how the train looks. All but the first are gifts from secret passengers. */
const STYLES=[
{id:'city',name:'Night city',seat:['#1d6f63','rgba(255,196,84,.55)'],wall:'#d9d4c6',light:[3.2,3,2.6],hemi:'#ffe9cc',key:'#ffe8c8',band:'#1d6f63'},
{id:'cat',badge:'ride-cat',name:'Paw prints',seat:['#c9743f','#ffe9cf'],paw:1,wall:'#efe0c8',light:[3.3,2.9,2.3],hemi:'#ffe6c4',key:'#ffe2b8',band:'#c9743f'},
{id:'robot',badge:'ride-robot',name:'Neon',seat:['#20264d','#4de1ff'],wall:'#4b5270',light:[1.0,2.9,3.6],hemi:'#9fc4ff',key:'#b9a4ff',band:'#c23bd1'},
{id:'astro',badge:'ride-astro',name:'Orbit',seat:['#27417d','#e8eefc'],wall:'#e4e8ee',light:[3,3.1,3.4],hemi:'#dbe6ff',key:'#eef2ff',band:'#27417d',space:1},
{id:'ghost',badge:'ride-ghost',name:'1987',seat:['#7a2331','#d9a35a'],wall:'#a9835a',light:[3.4,2.4,1.3],hemi:'#ffd59a',key:'#ffc98a',band:'#7a2331'},
{id:'you',badge:'ride-you',name:'Golden hour',seat:['#a8662a','#ffe2a8'],wall:'#ead9bd',light:[2.6,2.2,1.7],hemi:'#ffd2a0',key:'#ffbf7a',band:'#a8662a',sky:['#5b4a7d','#f08a4b','#ffd08a']},
{id:'higan',badge:'ride-yoru',name:'Higanbana',seat:['#74101c','#0d0507'],lily:1,wall:'#3a3034',light:[3.3,1.7,1.5],hemi:'#ffab9c',key:'#ff9c8a',band:'#74101c',sky:['#070104','#33060f','#8a1a1c'],moon:1}
];

/* ================= STYLES ================= */
const css=`
.mt{position:fixed;inset:0;z-index:14;background:#07090c;overflow:hidden;opacity:0;transition:opacity .6s;user-select:none;-webkit-user-select:none;color:var(--ink)}
.mt.in{opacity:1}
.mt canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:pointer}
.mt-dot{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:rgba(255,255,255,.8);pointer-events:none}
.mt-act{position:absolute;left:50%;top:calc(50% + 34px);transform:translateX(-50%);display:flex;align-items:center;gap:9px;font:600 15px/1.2 var(--F);min-height:44px;padding:6px 16px 6px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.24);background:rgba(10,12,16,.86);color:var(--ink);cursor:pointer;white-space:nowrap}
.mt-act kbd{font:600 14px/1 var(--F);min-width:28px;height:28px;display:grid;place-items:center;border-radius:6px;background:var(--am);color:#0b0d10}
.mt-stick{position:absolute;width:110px;height:110px;margin:-55px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(10,12,16,.3);pointer-events:none}.mt-stick i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.6)}
.mt-card dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:7px 16px;margin:0 0 18px;font-size:15px;align-items:baseline}
.mt-card dt{font:600 14px/1.3 var(--N)}.mt-card dd{margin:0;color:#474c55}
.mt-card h3{margin:0 0 8px;font-size:15px;font-weight:600}
.mt-sty{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px}
.mt-sty button{display:flex;align-items:center;gap:8px;font:600 14px/1 var(--F);min-height:44px;padding:0 14px 0 10px;border-radius:8px;border:1px solid #9c988a;background:none;color:#17191d;cursor:pointer}
.mt-sty button i{width:20px;height:20px;border-radius:50%;background:var(--c)}
.mt-sty button[aria-pressed=true]{border:2px solid #17191d;background:#e6e1d2}
.mt-card .sm{margin:0 0 18px;font-size:14px;color:#5d626b}
.mt-gift{display:flex;align-items:center;gap:16px;margin:0 0 18px}.mt-gift span{flex:none;width:72px;height:72px;border-radius:50%;display:grid;place-items:center;font-size:36px;background:#17191d;border:4px solid var(--c)}
@media(pointer:coarse){.mt-act{left:auto;right:max(20px,env(safe-area-inset-right,0px));top:auto;bottom:calc(92px + env(safe-area-inset-bottom,0px));transform:none;min-height:56px;padding:6px 20px}.mt-act kbd{display:none}}
.mt .fade{position:absolute;inset:0;background:#05070a;opacity:0;pointer-events:none}
.mt-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:calc(env(safe-area-inset-top,0px) + 16px) max(20px,env(safe-area-inset-right,0px)) 0 max(20px,env(safe-area-inset-left,0px));pointer-events:none}
.mt-top>*{pointer-events:auto}
.mt-line{border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:12px 16px 14px;width:min(420px,60vw);background:rgba(10,12,16,.82)}
.mt-line .now{display:flex;justify-content:space-between;gap:12px;align-items:baseline;font-size:15px;font-weight:600}
.mt-line .now .j{font-family:var(--J);font-size:12px;font-weight:500;color:#c4c7cc}
.mt-line .now span{white-space:nowrap}
.mt-dots{display:flex;align-items:center;margin-top:12px;position:relative;height:12px;justify-content:space-between}
.mt-dots::before{content:"";position:absolute;left:4px;right:4px;top:4px;height:4px;border-radius:2px;background:rgba(255,255,255,.2)}
.mt-dots b{position:absolute;left:4px;top:4px;height:4px;border-radius:2px;background:var(--am)}
.mt-dots i{position:relative;width:12px;height:12px;border-radius:50%;background:#30353c;border:2px solid #0d1014}
.mt-dots i.on{background:var(--am)}
.mt-btns{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.mt-b{font:600 14px/1 var(--F);min-height:44px;padding:0 16px;border-radius:8px;border:1px solid rgba(255,255,255,.22);background:rgba(10,12,16,.82);color:var(--ink);cursor:pointer;white-space:nowrap}
.mt-b:disabled{opacity:.55;cursor:default}
.mt-b:hover:enabled{background:rgba(34,39,47,.95)}
.mt-b.go{background:var(--am);border-color:var(--am);color:#0b0d10}.mt-b.go:hover{filter:brightness(1.1)}
.mt-tag{position:absolute;left:0;top:0;border:0;padding:0;min-width:44px;min-height:44px;display:grid;place-items:center;background:none;cursor:pointer;color:var(--ink);font:600 13px/1 var(--F);will-change:transform}
.mt-tag span{display:flex;align-items:center;gap:8px;background:rgba(10,12,16,.86);border:1px solid rgba(255,255,255,.2);border-radius:99px;padding:8px 13px 8px 10px;white-space:nowrap}
.mt-tag span::before{content:"";width:9px;height:9px;border-radius:50%;background:var(--am)}
.mt-tag.sec span::before{background:#fff;box-shadow:0 0 10px 3px var(--am)}
.mt-tag.done span::before{background:none;border:2px solid #7be3a6;width:8px;height:8px}
.mt-tag.far span{padding:7px;font-size:0;gap:0}
.mt-tag:hover span,.mt-tag:focus-visible span{padding:8px 13px 8px 10px;font-size:13px;gap:8px;border-color:var(--am)}
.mt-hint:empty{display:none}
.mt-hint{position:absolute;left:50%;bottom:calc(26px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);max-width:calc(100vw - 32px);width:max-content;padding:11px 18px;border-radius:8px;background:rgba(10,12,16,.82);font-size:15px;text-align:center;transition:opacity .4s;pointer-events:none}
.mt-say{position:absolute;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(720px,calc(100vw - 32px));padding:18px 22px 20px;border-radius:10px;background:rgba(11,13,17,.93);border:1px solid rgba(255,255,255,.14);box-shadow:0 20px 60px rgba(0,0,0,.5)}
.mt-say .nm{display:flex;align-items:baseline;gap:10px;font-size:16px;font-weight:600;color:var(--c)}
.mt-say .nm small{font-size:13px;font-weight:500;color:#b4b8be}
.mt-say p{margin:8px 0 0;font-size:19px;line-height:1.5;min-height:3em}
.mt-ch{display:grid;gap:8px;margin-top:12px}
.mt-ch button{display:flex;gap:12px;align-items:center;text-align:left;font:500 16px/1.3 var(--F);color:var(--ink);min-height:46px;padding:8px 14px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);cursor:pointer}
.mt-ch button:hover{background:rgba(255,255,255,.14)}
.mt-ch button kbd{font:500 13px/1 var(--N);color:#b4b8be}
.mt-ch .nx{justify-self:end}
.mt-card{position:absolute;inset:0;overflow:auto;display:grid;padding:24px 16px;background:rgba(4,6,9,.72)}
.mt-card>div{margin:auto;width:min(760px,100%);background:#f3f0e6;color:#17191d;border-radius:10px;padding:26px 28px 24px;box-shadow:0 30px 80px rgba(0,0,0,.6)}
.mt-card h2{margin:0;font-size:28px;font-weight:600;line-height:1.2}
.mt-card .lead{margin:8px 0 18px;font-size:16px;color:#474c55;max-width:60ch}
.mt-card ul{list-style:none;margin:0 0 20px;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:0 28px}
.mt-card li{display:grid;grid-template-columns:46px minmax(0,1fr);gap:12px;padding:12px 0;border-top:1px solid #d5d0c0;font-size:15px;line-height:1.4}
.mt-card li b{display:block;font-weight:600}
.mt-card li small{font-size:13px;font-weight:400;color:#5d626b}
.mt-card li.no{color:#6d717a}
.mt-st{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;border:2px dashed #aaa595;color:#7b776a;font:700 15px/1 var(--F)}
li.yes .mt-st{border:3px solid #b5371f;color:#b5371f;transform:rotate(-9deg)}
.mt-card .row2{display:flex;gap:10px;flex-wrap:wrap}
.mt-card .mt-b{background:none;border-color:#9c988a;color:#17191d}.mt-card .mt-b:hover{background:#e6e1d2}
.mt-card .mt-b.go{background:#17191d;border-color:#17191d;color:#fff}
.mt :focus-visible{outline:2px solid #8fd3ff;outline-offset:2px}.mt-card :focus-visible{outline-color:#0a5cff}
@media(max-width:640px){.mt-top{flex-wrap:wrap;gap:8px;padding-left:12px;padding-right:12px}.mt-line{width:100%;padding:10px 14px 12px}.mt-btns{width:100%}.mt-b{padding:0 12px}.mt-say{padding:14px 16px 16px}.mt-say p{font-size:17px}.mt-ch button kbd{display:none}.mt-card>div{padding:20px 18px}}
@media(max-height:480px){.mt-say p{min-height:0;font-size:16px}.mt-ch{grid-auto-flow:column;grid-auto-columns:1fr}.mt-line{width:300px;padding:8px 12px 10px}}
`;

/* ================= 3D HELPERS ================= */
const C=h=>new T.Color(h).convertSRGBToLinear();
let M=null;/* (colour, roughness, metal): a material that dims with the lamps. Comes from real.js, see start */
const cvs=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const tex=(c,rx,ry)=>{const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;if(rx){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry)}return window.P12GL.keep(t)};
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};const pick=a=>a[Math.floor(rnd()*a.length)];
function rbox(w,h,d,r){r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const s=new T.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:4,curveSegments:4});g.translate(0,0,-(d-2*r)/2);return g}
/* merges a group's still parts into one mesh per material, so the small things in a carriage are a handful of draw calls */
function bake(g){g.updateMatrixWorld(true);const by=new Map();g.traverse(o=>{if(!o.isMesh)return;const k=o.material;if(!by.has(k))by.set(k,[]);let q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.applyMatrix4(o.matrixWorld);by.get(k).push(q);});
  const out=new T.Group();by.forEach((gs,m)=>{const n=gs.reduce((a,q)=>a+q.attributes.position.count,0),p=new Float32Array(n*3),nr=new Float32Array(n*3),uv=new Float32Array(n*2);let i=0;
    gs.forEach(q=>{p.set(q.attributes.position.array,i*3);nr.set(q.attributes.normal.array,i*3);uv.set(q.attributes.uv.array,i*2);i+=q.attributes.position.count;q.dispose()});
    const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(p,3));b.setAttribute('normal',new T.BufferAttribute(nr,3));b.setAttribute('uv',new T.BufferAttribute(uv,2));out.add(new T.Mesh(b,m))});
  g.traverse(o=>o.geometry&&o.geometry.dispose());return out}
const JF='"IBM Plex Sans JP","Noto Sans JP",sans-serif',EF='"IBM Plex Sans",sans-serif';

/* ================= PEOPLE ================= */
/* hold: what their hands do when seated. The rest is what they carry or wear on top of their clothes. Bodies, faces, hair and clothes are in real/<id> */
const LOOK={
 tara:{h:1.13,pack:'#e2483d'},kabir:{h:1.75,clasp:1,asleep:1},rhea:{h:1.60,hold:'read',book:'#a8323a',pack:'#39506f'},dev:{h:1.77,hold:'read',paper:1},
 ananya:{h:1.65,clasp:1},farah:{h:1.63,glasses:1,tote:1},iyer:{h:1.70,clasp:1,cap:1},dsouza:{h:1.53,glasses:1,cane:1},zoya:{h:1.36},arjun:{h:1.60,hold:'read',paper:1},
 meher:{h:1.65,clasp:1},sam:{h:1.76,hold:'phone',two:1,ring:1},leela:{h:1.60,suitcase:'#b8404f'},joseph:{h:1.76,hold:'read',stick:1},nasreen:{h:1.58,clasp:1,glasses:1},
 bose:{h:1.66,hold:'phone',phone:1,glasses:1},astro:{h:1.70,hold:'read',helmet:1},ghost:{h:1.76,cap:1,ghost:1},you:{h:1.68,glasses:1,mybag:1},robot:{robot:1}};
/* PPL: passengers.js. X: real.js */
function person(id,PPL,X){if(id==='cat')return cat(X);if(id==='robot')return robot(X);const o=LOOK[id],P=PPL.person(id,{h:o.h,tune:o.ghost?ms=>ms.forEach(m=>{m.transparent=true}):null}),root=P.root,st=P.st;if(o.ghost)P.u.uGhost.value=1;
  const add=(p,g,m,x,y,z)=>{const e=new T.Mesh(g,m);e.position.set(x||0,y||0,z||0);p.add(e);return e};
  const foot=X.shade(.62,.62,o.ghost?.2:.62),lap=X.shade(.62,.50,o.ghost?.15:.5);root.add(foot,lap);
  /* things in their hands */
  const prop=new T.Group();root.add(prop);let px=0,py=.05,pz=.06;
  if(o.book){[-1,1].forEach(s=>{add(prop,rbox(.15,.21,.006,.002),M(o.book,.55),s*.074,0,.004).rotation.y=s*.22;const pg=add(prop,rbox(.140,.198,.016,.004),M('#efe9da',.9),s*.071,.0,-.008);pg.rotation.y=s*.22;for(let i=0;i<15;i++){const l=add(prop,new T.PlaneGeometry(.108*(i%5===4?.6:1),.0035),M('#8d887c',.9),s*.071-(i%5===4?.02:0),.078-i*.011,-.0185+Math.abs(0)*s);l.rotation.y=Math.PI+s*.22}})}
  if(o.paper){add(prop,rbox(.21,.297,.0015,.0005),M('#f4f2ea',.85));for(let i=0;i<20;i++){const l=add(prop,new T.PlaneGeometry(i%6===5?.09:.16,.003),M('#9a968c',.9),i%6===5?.035:0,.12-i*.012,-.0012);l.rotation.y=Math.PI}}
  if(o.phone){add(prop,rbox(.072,.148,.008,.0035),M('#15171b',.2,.4));const sc=add(prop,new T.PlaneGeometry(.066,.140),new T.MeshBasicMaterial({color:C('#cfe6ff')}),0,0,-.0045);sc.rotation.y=Math.PI;px=.02;py=.085;pz=.03}
  if(o.ring){add(prop,rbox(.056,.034,.056,.007),M('#5e1426',.75),0,0,0);const lid=add(prop,rbox(.056,.022,.056,.007),M('#5e1426',.75),0,.036,.034);lid.rotation.x=-1.15;add(prop,rbox(.046,.006,.046,.003),M('#f0e8dc',.9),0,.017,0);add(prop,new T.TorusGeometry(.0095,.0014,8,24),M('#e8c25a',.15,1),0,.026,0);add(prop,new T.OctahedronGeometry(.0036),M('#ffffff',.02,.2),0,.037,0);py=.07;pz=.07}
  if(o.stick){const w=add(prop,new T.CylinderGeometry(.0055,.0075,.40,12),M('#c79d68',.45));w.rotation.z=1.42;add(prop,new T.SphereGeometry(.0075,12,10),M('#c79d68',.45),-.198,.03,0);py=.02;pz=.075}
  if(o.helmet){add(prop,new T.SphereGeometry(.150,36,26),M('#eef0f3',.28),0,.02,0);const v=add(prop,new T.SphereGeometry(.139,36,26),M('#c98f2e',.08,1),0,.026,.034);v.scale.set(.9,.76,1);add(prop,new T.TorusGeometry(.112,.014,12,32),M('#8f98a5',.35,.7),0,-.115,0).rotation.x=Math.PI/2;py=.12;pz=.02}
  const only=[];const keep=(e,sit)=>{e.userData.sit=sit;only.push(e);return e};
  if(o.suitcase){const g=new T.Group(),m=M(o.suitcase,.32),k=M('#1d1f23',.5);add(g,rbox(.38,.52,.23,.045),m,0,.33,0);for(let i=-3;i<=3;i++)add(g,rbox(.012,.46,.238,.005),m,i*.046,.33,0);[-1,1].forEach(s=>{add(g,new T.CylinderGeometry(.006,.006,.34,8),M('#b9bcc0',.25,1),s*.09,.75,-.08);[-1,1].forEach(q=>{const w=add(g,new T.CylinderGeometry(.028,.028,.022,16),k,s*.15,.028,q*.08);w.rotation.z=Math.PI/2})});add(g,rbox(.21,.026,.03,.01),k,0,.92,-.08);const s=X.shade(.6,.45,.6);s.position.y=.012;g.add(s);g.position.set(.45,0,.44);g.rotation.y=.2;root.add(keep(g,1))}
  const sack=(w,h,d,c,strap)=>{const g=new T.Group(),m=M(c,.92);const b=add(g,rbox(w,h,d,Math.min(w,h,d)*.42),m,0,h/2,0);const q=b.geometry.attributes.position;for(let i=0;i<q.count;i++){const y=q.getY(i)/h+.5;q.setX(i,q.getX(i)*(1.06-.16*y+.02*Math.sin(q.getY(i)*40)));q.setZ(i,q.getZ(i)*(1.12-.35*y))}b.geometry.computeVertexNormals();if(strap)[-1,1].forEach(s=>add(g,new T.TorusGeometry(w*.24,.008,8,22,Math.PI),M(strap,.8),0,h-.01,s*d*.24));return g};
  if(o.tote){const g=sack(.32,.32,.13,'#d9c8a4','#8b5a33');g.position.set(.38,.485,-.03);root.add(keep(g,1))}
  if(o.mybag){const g=sack(.33,.38,.20,'#a84f28','#5d2b14');g.position.set(.38,.485,-.02);root.add(keep(g,1))}
  let cane=null;if(o.cane){cane=new T.Group();root.add(cane);const wm=M('#4e2f1b',.3);add(cane,new T.CylinderGeometry(.010,.0085,.76,14),wm,0,.38,0);const c=add(cane,new T.TorusGeometry(.038,.0105,12,22,Math.PI),wm,0,.76,.038);c.rotation.y=Math.PI/2;add(cane,new T.CylinderGeometry(.0135,.0145,.035,14),M('#1a1a1a',.8),0,.0175,0)}
  let E=1.5,hip=.9;
  P.onReady=()=>{const J=P.J,B=PPL.B,l=J[B.eyeL],rr=J[B.eyeR];E=l.y;hip=P.hip;
    if(o.glasses){const g=new T.Group(),m=M('#2a1f1a',.25,.3),d=Math.abs(l.x-rr.x),R=d*.39;[-1,1].forEach(s=>{const t=add(g,new T.TorusGeometry(R,.0016,8,36),m,s*d/2,0,0);t.scale.y=.84;t.rotation.y=s*.12;const n=add(g,new T.CircleGeometry(R,28),M('#ffffff',.03,0,{transparent:true,opacity:.07,depthWrite:false}),s*d/2,0,0);n.scale.y=.84;n.rotation.y=s*.12;const a=add(g,new T.CylinderGeometry(.0014,.0014,.105,6),m,s*(d/2+R+.003),.003,-.052);a.rotation.set(Math.PI/2,0,s*.05)});const b=add(g,new T.TorusGeometry(d*.12,.0015,6,14,Math.PI),m,0,.001,.001);b.scale.y=.5;g.position.set(0,l.y-.004,l.z+.026);P.wear('head',g)}
    if(o.cap){const g=new T.Group(),n=M('#131c33',.85),k=M('#0b0f1a',.55);const top=P.E[0].y,L=(p,m)=>{const e=add(g,new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),40),m);e.scale.z=1.14;return e};L([[0,.078],[.06,.080],[.112,.070],[.126,.056],[.124,.046],[.103,.026]],n);L([[.103,.028],[.1035,.0],[.101,-.012]],k);const v=add(g,new T.SphereGeometry(.118,36,12,0,Math.PI,1.20,.34),M('#07080c',.12),0,-.022,.034);v.scale.set(.93,.42,1);v.rotation.x=.12;v.material.side=T.DoubleSide;add(g,new T.SphereGeometry(.011,16,12),M('#d8b04a',.2,1),0,.018,.117).scale.z=.4;g.position.set(0,top-.052,l.z-.082);P.wear('head',g)}
    if(o.pack){const g=sack(.27,.36,.15,o.pack,null),k=J[B.chest];g.position.set(0,k.y-.24,-.17);keep(g,0);P.wear('chest',g);if(o.h<1.3)g.scale.setScalar(.72)}
    if(o.ghost)root.traverse(e=>{if(e.isMesh&&!e.isSkinnedMesh&&e.material.isMeshStandardMaterial){e.material.transparent=true;e.material.opacity=.4}})};
  const v=new T.Vector3(),a={sit:0,seat:.485,speed:0,hold:o.hold||'lap',clasp:o.clasp,two:o.two,talk:0,look:null,back:.055,reach:null},look=[0,0],grip={s:-1,x:0,y:0,z:0,fist:1},headY=sit=>lerp(P.ready?E:o.h*.93,(P.ready?E-hip:o.h*.45)+.485+.08,sit);
  /* sit: 0 standing to 1 seated. walk: 0..1. talk: 0..1. target: world point to look at, or null */
  function pose(dt,t,sit,walk,talk,target){a.sit=sit;a.speed=walk*(o.cane?.75:1.15);a.talk=talk;a.look=null;
    if(target&&st.sleep<.5){root.updateMatrixWorld();v.copy(target);root.worldToLocal(v);const y=Math.atan2(v.x,v.z);look[0]=clamp(y,-1.2,1.2);look[1]=clamp(-Math.atan2(v.y-headY(sit),Math.hypot(v.x,v.z)),-.5,.55);a.look=look}
    if(cane){grip.x=lerp(-.25,-.13,sit);grip.y=.775;grip.z=lerp(.20,.46,sit);cane.position.set(grip.x-.02,0,grip.z);a.reach=grip}
    P.act(dt,t,a);foot.position.set(0,.012,sit*.34);foot.scale.set(1,1+sit*.25,1);lap.visible=sit>.6;lap.position.set(0,.487,.0);only.forEach(e=>e.visible=e.userData.sit?sit>.6:sit<.5);
    prop.visible=P.ready&&sit>.5;if(prop.visible&&prop.children.length){const B=PPL.B,l=P.wp[B.handL],h=P.wp[B.handR];if(o.phone)prop.position.copy(h);else prop.position.copy(l).add(h).multiplyScalar(.5);prop.position.x+=px;prop.position.y+=py;prop.position.z+=pz;prop.rotation.x=o.helmet?0:o.ring?.1:.78}}
  return{root,pose,st,P,H:o.h/1.7,headY,detail:n=>P.detail(n),dispose:()=>P.dispose()}}
/* P-12, made of metal */
const shared={};
function robot(X){const root=new T.Group(),mt=M('#c4ccd6',.24,.85),dk=M('#1a2028',.35,.5),wh=M('#e4e9ef',.32,.1),bk=M('#07090c',.06,.2),gl=new T.MeshBasicMaterial({color:new T.Color(.5,2.2,3)});
  const add=(p,g,m,x,y,z)=>{const e=new T.Mesh(g,m);e.position.set(x||0,y||0,z||0);p.add(e);return e},cap=(r,l)=>{const g=new T.CapsuleGeometry(r,l,8,20);g.translate(0,-l/2,0);return g},joint=(p,r,y,w)=>{const j=add(p,new T.CylinderGeometry(r,r,w,24),dk,0,y||0,0);j.rotation.z=Math.PI/2;return j};
  const hips=new T.Group(),body=new T.Group(),head=new T.Group();root.add(hips);hips.add(body);const TH=.40,SH=.39;
  const legs=[-1,1].map(s=>{const hip=new T.Group();hip.position.x=s*.095;hips.add(hip);joint(hip,.058,0,.10);add(hip,cap(.052,TH-.10),wh,0,-.05,0);const knee=new T.Group();knee.position.y=-TH;hip.add(knee);joint(knee,.046,0,.11);add(knee,cap(.043,SH-.12),mt,0,-.05,0);add(knee,rbox(.105,.075,.25,.03),wh,0,-SH-.038,.05);add(knee,rbox(.108,.02,.255,.008),dk,0,-SH-.068,.05);return{hip,knee}});
  add(body,rbox(.34,.16,.22,.06),mt,0,.0,0);add(body,new T.CylinderGeometry(.10,.115,.10,28),dk,0,.12,0);add(body,rbox(.40,.33,.25,.085),wh,0,.31,0);
  const[c,x]=cvs(256,160);x.fillStyle='#07090c';x.fillRect(0,0,256,160);x.fillStyle='#66e3ff';x.font='700 64px '+EF;x.textAlign='center';x.fillText('P-12',128,84);['#ff6b5e','#ffcf4d','#6be39a'].forEach((q,i)=>{x.fillStyle=q;x.beginPath();x.arc(96+i*32,122,7,0,7);x.fill()});add(body,rbox(.20,.13,.012,.005),dk,0,.33,.124);add(body,new T.PlaneGeometry(.185,.115),new T.MeshBasicMaterial({map:tex(c)}),0,.33,.1315);
  add(body,new T.CylinderGeometry(.036,.042,.10,20),dk,0,.52,0);
  const arms=[-1,1].map(s=>{const sh=new T.Group();sh.position.set(s*.235,.40,0);body.add(sh);add(sh,new T.SphereGeometry(.06,24,18),mt);add(sh,cap(.038,.14),wh,0,-.05,0);const el=new T.Group();el.position.y=-.25;sh.add(el);joint(el,.036,0,.085);add(el,cap(.034,.13),mt,0,-.04,0);add(el,rbox(.05,.075,.075,.02),dk,0,-.245,0);[-1,0,1].forEach(k=>add(el,cap(.0095,.045),mt,s*-.012,-.28,k*.022));return{sh,el,s}});
  head.position.y=.585;body.add(head);add(head,rbox(.245,.21,.205,.07),wh,0,.10,0);add(head,rbox(.195,.13,.03,.014),bk,0,.105,.094);const eyes=[-1,1].map(s=>{const j=add(head,new T.CylinderGeometry(.034,.034,.03,28),mt,s*.13,.10,0);j.rotation.z=Math.PI/2;const e=add(head,new T.SphereGeometry(.0165,18,14),gl,s*.043,.122,.107);e.scale.set(1,1.25,.2);return e});const led=add(head,rbox(.062,.013,.006,.0025),gl,0,.074,.109);add(head,new T.CylinderGeometry(.0035,.0035,.07,8),mt,0,.235,0);add(head,new T.SphereGeometry(.011,14,12),gl,0,.275,0);
  const foot=X.shade(.62,.62);root.add(foot);const st={yaw:0,pitch:0,sleep:0,blink:2,walk:0,mouth:0},wv=new T.Vector3(),LH=TH+SH+.077;
  return{root,st,head,H:1,headY:s=>lerp(LH,.545,s)+.585+.12,detail(){},pose(dt,t,sit,walk,talk,target){st.walk+=dt*walk*7.2;const sw=Math.sin(st.walk)*walk*.45;hips.position.set(0,lerp(LH,.545,sit)+Math.abs(Math.cos(st.walk))*walk*.014,-.06*sit);
    legs.forEach((l,i)=>{const s=i?1:-1;l.hip.rotation.x=lerp(sw*s,-1.5,sit);l.knee.rotation.x=lerp(Math.max(0,-sw*s)*1.3,1.5,sit)});arms.forEach((a,i)=>{const s=a.s,g=talk&&i===1?Math.max(0,Math.sin(t*2.3))*.4*talk:0;a.sh.rotation.x=lerp(-sw*s*.8,-.42-g*.5,sit);a.sh.rotation.z=s*.06;a.el.rotation.x=lerp(-.18,-1.0-g,sit)});
    foot.position.set(0,.012,sit*.34);let ty=Math.sin(t*.5)*.3,tp=0;if(target){wv.copy(target);body.updateWorldMatrix(true,false);body.worldToLocal(wv);wv.sub(head.position);ty=clamp(Math.atan2(wv.x,wv.z),-1.15,1.15);tp=clamp(-Math.atan2(wv.y-.11,Math.hypot(wv.x,wv.z)),-.5,.5)}const k=1-Math.exp(-dt*5);st.yaw+=(ty-st.yaw)*k;st.pitch+=(tp-st.pitch)*k;head.rotation.set(st.pitch,st.yaw,0);
    st.blink-=dt;if(st.blink<-.12)st.blink=2+Math.random()*4;eyes.forEach(e=>e.scale.y=st.blink<0?.12:1.25);const mt=talk?(.25+.75*Math.abs(Math.sin(t*13+Math.sin(t*7)*2)))*talk:0;st.mouth+=(mt-st.mouth)*Math.min(1,dt*22);led.scale.y=.25+st.mouth*1.6}}}
/* joins the parts of each limb into one mesh with the colours stored in it */
function fuse(root,vm){const groups=[];root.traverse(o=>{if(o.isGroup)groups.push(o)});groups.forEach(g=>{const ms=g.children.filter(e=>e.isMesh);if(!ms.length)return;
  const gs=ms.map(e=>{e.updateMatrix();const q=e.geometry.index?e.geometry.toNonIndexed():e.geometry.clone();q.applyMatrix4(e.matrix);return[q,e.material.color]}),n=gs.reduce((a,[q])=>a+q.attributes.position.count,0),p=new Float32Array(n*3),nr=new Float32Array(n*3),cl=new Float32Array(n*3);let i=0;
  gs.forEach(([q,c])=>{const k=q.attributes.position.count;p.set(q.attributes.position.array,i*3);nr.set(q.attributes.normal.array,i*3);for(let j=0;j<k;j++)cl.set([c.r,c.g,c.b],(i+j)*3);i+=k;q.dispose()});
  const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(p,3));b.setAttribute('normal',new T.BufferAttribute(nr,3));b.setAttribute('color',new T.BufferAttribute(cl,3));ms.forEach(e=>{g.remove(e);e.geometry.dispose()});g.add(new T.Mesh(b,vm))})}
/* the stationmaster */
function cat(X){const vm=X.std('#ffffff',.8,0,{vertexColors:true}),root=new T.Group(),b=new T.Group(),head=new T.Group(),tail=new T.Group(),or=M('#d98a3d',.85),wh=M('#f6efe2',.85),nv=M('#16213a',.6),gd=M('#e6bf56',.3),k=M('#1a1412',.3);root.add(b);
  const add=(p,g,m,x,y,z,sx,sy,sz)=>{const e=new T.Mesh(g,m);e.position.set(x,y,z);if(sx)e.scale.set(sx,sy,sz);p.add(e);return e},S=(r)=>new T.SphereGeometry(r,24,18);
  add(b,S(.14),or,0,.13,-.03,1,1,1.05);add(b,S(.10),or,0,.27,.03,.95,1.2,.9);add(b,S(.075),wh,0,.24,.08,.9,1.2,.7);[-1,1].forEach(s=>{add(b,new T.CapsuleGeometry(.027,.17,6,12),or,s*.05,.12,.12);add(b,S(.034),wh,s*.05,.025,.135,1,.75,1.2);add(b,S(.07),or,s*.10,.07,.02,.8,1,1.3)});
  add(b,new T.TorusGeometry(.072,.012,8,20),nv,0,.345,.04).rotation.x=Math.PI/2+.2;add(b,S(.017),gd,0,.325,.115);
  head.position.set(0,.40,.05);b.add(head);add(head,S(.105),or,0,.03,0,1.08,.92,.95);add(head,S(.05),wh,0,-.005,.075,1.15,.75,.7);[-1,1].forEach(s=>{const e=add(head,new T.ConeGeometry(.042,.075,4),or,s*.066,.125,-.005);e.rotation.z=-s*.25;add(head,S(.0175),k,s*.041,.042,.086,.85,1.15,.5);add(head,S(.0045),wh,s*.041+.005,.05,.0945);for(let i=-1;i<2;i++){const w=add(head,new T.CylinderGeometry(.0011,.0011,.09,4),wh,s*.085,-.004+i*.012,.083);w.rotation.z=Math.PI/2+s*i*.18}});add(head,S(.0085),M('#d9707a',.5),0,.015,.111);
  add(head,new T.CylinderGeometry(.062,.052,.036,24),nv,0,.135,.005);add(head,new T.CylinderGeometry(.051,.051,.018,24),k,0,.112,.007);const v=add(head,new T.CylinderGeometry(.048,.054,.006,20,1,false,-1.15,2.3),k,0,.104,.025);v.rotation.x=.2;add(head,S(.009),gd,0,.126,.060);
  tail.position.set(0,.06,-.15);b.add(tail);for(let i=0;i<9;i++)add(tail,S(.026-.001*i),i>6?wh:or,.012*i*i*.35,.012*i,-.02+.006*i-.03*Math.sin(i*.5));
  fuse(root,vm);b.position.y=.49;const under=X.shade(.46,.46,.55);under.position.y=.488;root.add(under);const st={yaw:0,pitch:0,sleep:0},wv=new T.Vector3();
  return{root,st,head,H:.3,headY:()=>.90,detail(){},pose(dt,t,sit,walk,talk,target){let ty=Math.sin(t*.4)*.4,tp=0;if(target){wv.copy(target);b.worldToLocal(wv);wv.sub(head.position);ty=clamp(Math.atan2(wv.x,wv.z),-1.2,1.2);tp=clamp(-Math.atan2(wv.y,Math.hypot(wv.x,wv.z)),-.7,.4)}const k=1-Math.exp(-dt*4);st.yaw+=(ty-st.yaw)*k;st.pitch+=(tp-st.pitch)*k;head.rotation.set(st.pitch,st.yaw,talk?Math.sin(t*3)*.05:0);tail.rotation.y=Math.sin(t*1.3)*.45;tail.rotation.z=Math.sin(t*.9)*.2;b.scale.y=1+Math.sin(t*1.8)*.008}}}

/* ================= THE CARRIAGE ================= */
/* paint and materials of the carriage real/ride.bin: [colour, roughness, metal, tile, repeats a metre, relief] */
const CL=18.5,CW=1.85,CH=2.65,DOORS=[-6.6,0,6.6],DW=.82;/* the same sizes as the script that makes real/ride.bin. The middle of each door, and half its width */
const PAINT=S=>({floor:['#777b80',.46,0,1,1.1,.10],wall:[S.wall,.38,0,0,1.6,.05],ceil:['#e9e6de',.5,0,0,1.4,.05],trim:['#a9aba9',.42,0,0,2,.05],metal:['#c6c9cc',.24,1,5,2.2,.10],seat:['#808080',.95,0,2,5,.35],pipe:[S.pipe,.6,0,2,6,.2],under:['#4a4e54',.5,.4,0,3,.08],grille:['#1b1d20',.7,0,0,2,.1],panel:['#aeb6b6',.12,0,0,1,.02],rubber:['#1b1d20',.62,0,0,4,.1],yellow:['#e2a81c',.55,0,1,2,.15],
  door:['#b4b8bd',.34,.75,5,1.6,.10],doorL:['#b4b8bd',.32,.75,5,1.6,.10],doorR:['#b4b8bd',.32,.75,5,1.6,.10],plast:['#5a5f66',.45,0,0,3,.06],red:['#b3231c',.3,0,0,2,.03],print:['#d8d6cf',.5,0,0,2,.03],light:['#ffffff',.5]});
const BRIGHT=4.23;/* what white in real/ride_lm.webp stands for. Printed by the script that makes it */

/* ================= THE RIDE ================= */
let open=null;
function start(ctx){
  if(open)return true;if(!T||!T.CapsuleGeometry||!window.P12Real||!window.P12Passengers)return false;
  let cv=$('canvas'),R=null,ready=false,easy=0,covered=false,exposure=.98;
  /* gl.js replaces the renderer and its canvas whenever the browser takes the graphics away. R is null until the next one is there, and the ride waits. */
  const gfx=window.P12GL({canvas:cv,opts:{antialias:true,powerPreference:'high-performance'},down(){R=null},up(r,c){R=r;cv=c;if(ready)dress()}});
  if(!gfx||!gfx.R||!gfx.R.capabilities.isWebGL2){if(gfx)gfx.stop();return false}
  if(!document.getElementById('mtCss')){const s=$('style');s.id='mtCss';s.textContent=css;document.head.appendChild(s)}
  const touch=matchMedia('(pointer:coarse)').matches,badges=ctx.badges(),owned=STYLES.filter(q=>!q.badge||badges[q.badge]),ST=owned.find(q=>q.id===ctx.style)||STYLES[0];
  seed=7;const reduce=ctx.reduce,back=document.activeElement;
  let PR=Math.min(devicePixelRatio||1,ctx.high?1.5:1);
  const root=$('div','mt');root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','The Last Train, a first-person train ride');
  const fade=$('div','fade'),tags=$('div'),topB=$('div','mt-top'),line=$('div','mt-line'),btns=$('div','mt-btns'),hint=$('div','mt-hint'),say=$('div','mt-say');say.hidden=true;hint.setAttribute('aria-live','polite');
  const dot=$('div','mt-dot'),act=$('button','mt-act','<kbd>E</kbd><span></span>'),stickE=$('div','mt-stick','<i></i>'),bNext=$('button','mt-b','Next stop'),bTick=$('button','mt-b'),bQuit=$('button','mt-b','Leave');btns.append(bNext,bTick,bQuit);topB.append(line,btns);dot.hidden=act.hidden=stickE.hidden=true;root.append(cv,tags,dot,fade,topB,hint,act,stickE,say);document.body.appendChild(root);
  line.innerHTML='<div class="now"><span id="mtNow"></span><span class="j" id="mtJ"></span></div><div class="mt-dots"><b id="mtBar"></b>'+STOPS.map(()=>'<i></i>').join('')+'</div>';
  const nowE=line.querySelector('#mtNow'),jE=line.querySelector('#mtJ'),bar=line.querySelector('#mtBar'),dots=[...line.querySelectorAll('i')];

  /* ---- scene ---- */
  const X=window.P12Real(T,{low:!ctx.high,style:ST,hw:CW,ch:CH,hl:CL/2,step:F,win:[[2.08,1.07],[4.52,1.07],[8.335,.68],[.41,.27],[6.19,.27],[7.01,.27]],winY:[1.50,.53],doors:[6.6,DW-.06]}),PPL=window.P12Passengers(T,{half:!ctx.high,light:X.lit});M=X.std;let drop=null,loaded=false;
  const sc=new T.Scene();sc.background=C('#0a1420');const cam=new T.PerspectiveCamera(70,1,.05,1200);cam.rotation.order='YXZ';
  const city=X.outside();
  /* everything a new renderer needs. The picture of the city and the reflections live on the graphics card only, so they are made again. */
  function dress(){R.setPixelRatio(PR);R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=exposure;city.lost();if(loaded)drop=X.probe(R,sc,0);easy=performance.now()/1000+3;if(ready)size()}
  dress();
  /* the seat cover: a woven check in the colours of the train's style */
  const [qc,qx]=cvs(512,512);{const k=64;qx.fillStyle=ST.seat[0];qx.fillRect(0,0,512,512);for(let y=0;y<8;y++)for(let x=0;x<8;x++){qx.fillStyle=(x+y)%2?'rgba(255,255,255,.06)':'rgba(0,0,0,.13)';qx.fillRect(x*k,y*k,k,k);qx.fillStyle='rgba(0,0,0,.10)';qx.fillRect(x*k,y*k,k,3);qx.fillRect(x*k,y*k,3,k);if(!ST.paw&&!ST.lily&&(x*3+y)%8===0){qx.fillStyle=ST.seat[1];qx.beginPath();qx.moveTo(x*k+32,y*k+20);qx.lineTo(x*k+44,y*k+32);qx.lineTo(x*k+32,y*k+44);qx.lineTo(x*k+20,y*k+32);qx.fill()}}
    qx.fillStyle='rgba(8,14,18,.34)';qx.fillRect(0,0,512,512);
    qx.scale(4,4);if(ST.lily){qx.strokeStyle=ST.seat[1];qx.lineWidth=1.3;qx.lineCap='round';[[34,44],[98,104]].forEach(([a,b])=>{for(let i=0;i<9;i++){const an=-Math.PI/2+(i-4)*.36,r=19+(i%2)*5;qx.beginPath();qx.moveTo(a,b);qx.quadraticCurveTo(a+Math.cos(an)*r*.9,b+Math.sin(an)*r*1.25,a+Math.cos(an)*r*1.25-Math.sign(i-4)*5,b+Math.sin(an)*r*.55);qx.stroke()}qx.beginPath();qx.moveTo(a,b);qx.lineTo(a+2,b+20);qx.stroke()})}
    if(ST.paw){qx.fillStyle=ST.seat[1];[[34,40],[98,100]].forEach(([a,b])=>{qx.beginPath();qx.ellipse(a,b,11,9,0,0,7);qx.fill();[[-13,-9],[-5,-17],[5,-17],[13,-9]].forEach(([i,j])=>{qx.beginPath();qx.arc(a+i,b+j,4.4,0,7);qx.fill()})})}}
  const cloth=tex(qc,1,1),mats={trim:M('#c9c7bf',.45),metal:M('#c9ccd0',.25,1),rubber:M('#1b1d20',.65)};
  const CARS=[-F,0,F],each=f=>CARS.forEach(c=>[-1,1].forEach(s=>f(c,s)));
  /* the carriage arrives from its file, and then stands three times in a row */
  function fit(c){const dress=k=>X.surface(c,PAINT({...ST,pipe:'#'+C(ST.seat[0]).convertLinearToSRGB().multiplyScalar(.62).getHexString()}),{seat:cloth,seatS:1.25,slide:k,glow:ST.light}),a=dress(0),b=dress(1);
    CARS.forEach(z=>X.stand(sc,c,z,k=>k==='doorR'?b:a))}
  const key=new T.DirectionalLight(C(ST.key),.45);key.position.set(.7,5,1.1);key.layers.enable(2);sc.add(key,key.target);
  /* the closed doors at both ends of the train, with a window onto the track */
  [-1,1].forEach(e=>{const z=e*(F+CL/2+.002),s=new T.Shape(),h=new T.Path(),dm=M('#a9adb2',.36,.7),g=new T.Group();s.moveTo(-.92,0);s.lineTo(.92,0);s.lineTo(.92,2.3);s.lineTo(-.92,2.3);s.closePath();h.moveTo(-.3,1.05);h.lineTo(-.3,1.85);h.lineTo(.3,1.85);h.lineTo(.3,1.05);h.closePath();s.holes.push(h);
    const d=new T.Mesh(new T.ShapeGeometry(s),dm);g.add(d);const B=(w,q,d2,m,x,y,zz,r)=>{const b=new T.Mesh(rbox(w,q,d2,r||.004),m);b.position.set(x,y,zz);g.add(b)};B(.66,.03,.016,mats.rubber,0,1.865,.004);B(.66,.03,.016,mats.rubber,0,1.035,.004);B(.03,.86,.016,mats.rubber,.315,1.45,.004);B(.03,.86,.016,mats.rubber,-.315,1.45,.004);B(.56,.62,.010,dm,0,.52,.002);B(.03,.20,.04,mats.metal,.52,1.02,.02,.012);B(1.62,.16,.012,mats.metal,0,.10,.002);
    g.rotation.y=e>0?Math.PI:0;g.position.z=z;sc.add(g)});
  /* glass: the windows, the doors (the right-hand ones slide), and the two ends */
  {const q=[];each((c,s)=>{[[2.08,2.18],[4.52,2.18],[-2.08,2.18],[-4.52,2.18],[8.335,1.41],[-8.335,1.41]].forEach(([z,l])=>q.push([s*(CW+.02),1.50,c+z,l,1.10,s]));DOORS.forEach(d=>[-1,1].forEach(k=>q.push([s*(CW+.016),1.446,c+d+k*DW/2,.60,1.06,s,s>0?k:0])))});[-1,1].forEach(e=>q.push([0,1.45,e*(F+CL/2-.009),.6,.8,e,0,1]));sc.add(X.glass(q),X.backdrop())}
  /* screens above the doors */
  const [lc,lx]=cvs(1024,192),lcdT=tex(lc),lcdM=new T.MeshBasicMaterial({map:lcdT});
  {const g=new T.Group();each((c,s)=>DOORS.forEach(z=>{const p=new T.Mesh(new T.PlaneGeometry(1.12,.21),lcdM);p.rotation.y=-s*Math.PI/2;p.position.set(s*(CW-.1235),2.268,c+z);g.add(p)}));sc.add(bake(g))}
  function lcd(a,j,b){lx.fillStyle='#0c1118';lx.fillRect(0,0,1024,192);lx.fillStyle='#ffb627';lx.fillRect(0,0,10,192);lx.fillStyle='#aeb6c0';lx.font='500 34px '+EF;lx.fillText(b,36,48);lx.fillStyle='#fff';lx.font='600 60px '+EF;lx.fillText(a,36,118);lx.fillStyle='#ffb627';lx.font='500 40px '+JF;lx.textAlign='right';lx.fillText(j,992,52);lx.textAlign='left';
    const y=162;lx.fillStyle='#3a4350';lx.fillRect(40,y-3,944,6);STOPS.forEach((_,i)=>{lx.beginPath();lx.arc(40+i*944/6,y,11,0,7);lx.fillStyle=i<=stop?'#ffb627':'#e8ecf0';lx.fill()});lcdT.needsUpdate=true}
  /* adverts over the windows */
  const ads=[['Night Library','夜の図書館','Open until the last train','#1f4e79'],['Moon Curry House','月カレー','Half price after 9 PM','#a3401f'],['Lost something?','お忘れ物','Ask at Depot Gate','#2f6b4a'],['Piano for beginners','はじめてのピアノ','Any age. Really, any age.','#6b3f7d']];
  {const g=new T.Group(),am=ads.map(d=>{const[k,x]=cvs(800,128);x.fillStyle=d[3];x.fillRect(0,0,800,128);x.fillStyle='rgba(255,255,255,.10)';x.beginPath();x.arc(720,64,90,0,7);x.fill();x.fillStyle='#fff';x.font='600 42px '+EF;x.fillText(d[0],22,56);x.font='500 25px '+EF;x.fillStyle='rgba(255,255,255,.88)';x.fillText(d[2],22,100);x.font='500 34px '+JF;x.textAlign='right';x.fillText(d[1],778,76);return X.paper(tex(k))});let n=0;
    each((c,s)=>[-3.3,3.3].forEach(z=>[-1.25,0,1.25].forEach(o=>{const p=new T.Mesh(new T.PlaneGeometry(1.108,.173),am[(n++*3+(c>0?1:0))%am.length]);p.rotation.y=-s*Math.PI/2;p.position.set(s*(CW-.0535),2.30,c+z+o);g.add(p)})));sc.add(bake(g))}
  /* which carriage this is, over each gangway */
  CARS.forEach((c,i)=>[-1,1].forEach(e=>{const[k,x]=cvs(512,96);x.fillStyle='#0c1118';x.fillRect(0,0,512,96);x.textAlign='center';x.fillStyle='#fff';x.font='600 46px '+EF;x.fillText(['Front carriage','Middle carriage','Rear carriage'][i],256,64);const p=new T.Mesh(new T.PlaneGeometry(.80,.15),new T.MeshBasicMaterial({map:tex(k)}));p.position.set(0,2.33,c+e*(CL/2-.063));p.rotation.y=e>0?Math.PI:0;sc.add(p)}));
  /* hanging straps, which swing with the train: one draw call for all of them */
  const SP=[];each((c,s)=>{for(let z=-8.6;z<=8.7;z+=.43)if(!DOORS.some(d=>Math.abs(z-d)<.62))SP.push([s*1.02,c+z])});
  const sg=new T.Group(),hm=M('#eceae2',.35);{const a=new T.Mesh(new T.BoxGeometry(.024,.17,.004),hm);a.position.y=-.085;const lp=new T.Mesh(new T.TorusGeometry(.0165,.0035,4,10),hm);lp.rotation.y=Math.PI/2;const b=new T.Mesh(new T.BoxGeometry(.032,.028,.015),hm);b.position.y=-.172;const q=new T.Mesh(new T.TorusGeometry(.046,.0068,7,22),hm);q.position.y=-.228;sg.add(a,lp,b,q)}
  const straps=new T.InstancedMesh(bake(sg).children[0].geometry,M('#eceae2',.32),SP.length);straps.frustumCulled=false;sc.add(straps);
  const sm=new T.Matrix4(),sq=new T.Quaternion(),se=new T.Euler(),sp1=new T.Vector3(),one=new T.Vector3(1,1,1);
  const swing=(a,t,k)=>{SP.forEach(([x,z],i)=>{se.set(a+Math.sin(t*2.1+i*.5)*.045*k,0,Math.sin(t*1.5+i*.3)*.05*k);sm.compose(sp1.set(x,2.11,z),sq.setFromEuler(se),one);straps.setMatrixAt(i,sm)});straps.instanceMatrix.needsUpdate=true};swing(0,0,0);
  /* the bag on the seat and the toy under it */
  const bag=new T.Group();{const m=M('#d4622f',.85),d=M('#8f3d1a',.85);const b=new T.Mesh(rbox(.34,.40,.20,.075),m);b.position.y=.20;const p=new T.Mesh(rbox(.25,.17,.07,.03),d);p.position.set(0,.12,.11);const h=new T.Mesh(new T.TorusGeometry(.045,.011,8,16,Math.PI),d);h.position.y=.395;bag.add(b,p,h);const z=X.shade(.5,.36,.6);z.position.y=.006;bag.add(z);bag.position.set(-(CW-.30),.483,1.3);bag.rotation.set(-.12,Math.PI/2,0,'YXZ');sc.add(bag)}
  const toy=new T.Group();{const r=M('#e02f2a',.35),y=M('#ffd23f',.4),k=M('#1c1f24',.5),b=M('#cfe8ff',.2);const A=(g,m,x,yy,z)=>{const e=new T.Mesh(g,m);e.position.set(x,yy,z);toy.add(e)};A(rbox(.075,.06,.19,.02),r,0,.058,0);A(rbox(.07,.055,.075,.015),r,0,.105,-.05);A(rbox(.074,.024,.05,.005),b,0,.108,-.05);A(new T.CylinderGeometry(.012,.016,.045,12),y,0,.105,.055);A(rbox(.08,.012,.20,.004),y,0,.038,0);[-.06,0,.06].forEach(z=>[-1,1].forEach(s=>{const w=new T.Mesh(new T.CylinderGeometry(.02,.02,.014,16),k);w.rotation.z=Math.PI/2;w.position.set(s*.04,.02,z);toy.add(w)}));{const z=X.shade(.17,.30,.7);z.position.y=.004;toy.add(z)}toy.position.set(.58-CW,0,-1.75);toy.rotation.y=.7;sc.add(toy)}

  /* ---- outside: the city is in real.js. The platform is here, because the doors open onto it ---- */
  const pf=new T.Group();pf.position.x=CW-1.42;sc.add(pf);pf.visible=false;const [sc2,sx]=cvs(1024,256),signT=tex(sc2);
  {const l=[],P=(w,h,d,c,x,y,z,t,g)=>l.push([w,h,d,c,x,y,z,t,g]),bd=ST.band;
   P(5.15,.5,76,'#8f9088',1.65+2.575,-.26,0,2);P(.10,.012,76,'#cfcbbd',1.70,-.005,0,0);P(.34,.012,76,'#d9a514',2.35,-.006,0,3);P(.12,3.6,76,'#d5d1c4',6.76,1.55,0,1);P(.02,.34,76,bd,6.69,2.42,0,0);P(.03,.16,76,'#4a4d50',6.69,.07,0,0);P(5.7,.14,76,'#4b5055',4.35,3.42,0,0);
   for(let z=-36;z<=36;z+=6){P(.36,3.4,.36,'#cbc7ba',4.75,1.6,z,1);P(.40,.16,.40,'#55595d',4.75,.07,z,0);P(.38,.22,.38,bd,4.75,2.42,z,0)}
   for(let z=-36;z<=36;z+=4)[3.2,5.7].forEach(x=>{P(.22,.07,2.7,'#a7abae',x,3.32,z,0);P(.13,.03,2.6,'#fff6e6',x,3.275,z,0,3.1)});for(let x=2.2;x<6.7;x+=1.5)P(.07,.12,76,'#3d4246',x,3.30,0,0);
   for(let z=-30.4;z<=31;z+=7.6){for(let i=0;i<4;i++)P(.10,.035,1.8,'#8a5a34',6.02+i*.13,.46,z,0);for(let i=0;i<3;i++)P(.03,.10,1.8,'#8a5a34',6.56,.62+i*.14,z,0);[-.7,.7].forEach(o=>P(.44,.44,.05,'#3a3e42',6.24,.22,z+o,0))}
   for(let z=-26.6;z<=27;z+=15.2){P(.72,1.86,1.05,'#c8372d',6.30,.93,z,0);P(.02,1.0,.90,'#f4efe2',5.935,1.25,z,0,1.5);for(let i=0;i<3;i++)for(let k=0;k<7;k++)P(.03,.20,.07,['#2f6fb0','#c23b2e','#3f8a4f','#d9a02a','#e9e4d6','#6b3f7d'][(i*7+k*5)%6],5.92,.92+i*.33,z-.36+k*.12,0,.9);P(.02,.16,.7,'#17191c',5.935,.34,z,0);P(.02,.22,.12,'#22262a',5.935,.60,z+.36,0)}
   for(let z=-24;z<=24;z+=24){P(.05,.5,.05,'#3d4246',4.75,3.1,z+1.2,0);P(.16,.52,.52,'#1a1c1f',4.75,2.72,z+1.2,0);P(.172,.44,.44,'#f6f3e8',4.75,2.72,z+1.2,0,1.3);P(.18,.17,.022,'#15171a',4.75,2.78,z+1.2,0);P(.18,.022,.13,'#15171a',4.75,2.72,z+1.26,0)}
   pf.add(X.platform(l));const g=new T.Group();const signM=new T.MeshBasicMaterial({map:signT});signM.color.setScalar(.95);for(let z=-34.2;z<=34.3;z+=7.6){if(Math.abs(((z+26.6)%15.2+15.2)%15.2)<2)continue;const p=new T.Mesh(new T.PlaneGeometry(2.8,.7),signM);p.rotation.y=-Math.PI/2;p.position.set(6.685,1.55,z);g.add(p)}const b=bake(g);b.traverse(e=>{e.layers.enable(2);e.frustumCulled=false});pf.add(b)}
  function sign(i){sx.fillStyle='#f4f6f7';sx.fillRect(0,0,1024,256);sx.fillStyle='#ffb627';sx.fillRect(0,214,1024,42);sx.fillStyle='#14161a';sx.textAlign='center';sx.font='700 88px '+EF;sx.fillText(STOPS[i][0],512,112);sx.font='500 50px '+JF;sx.fillStyle='#4a5058';sx.fillText(STOPS[i][1],512,184);sx.textAlign='left';signT.needsUpdate=true}

  /* ---- ride state ---- */
  const val=x=>typeof x==='function'?x(f):x;const nm=c=>c.secret?c.name:c.name+', '+c.age;
  const f={name:ctx.name,met:{},toy:0,pen:0,bun:0,bag:true,sticker:false,exam:ctx.exam()};const got={},heard=new Set(ctx.heard||[]);let fresh=0;
  let stop=0,phase='intro',pt=0,v=0,dist=0,acc=0,d0=0,pDist=0,doors=0,skip=false,ended=false,paused=true,quest='';const V=15;
  /* one secret passenger at most, decided now and seated later */
  let secret=null;{let k=Math.random();for(const c of SECRET){if(ctx.preview?ctx.preview===c.id:k<c.odds){const on=1+Math.floor(Math.random()*3),front=Math.random()<.5;secret={...c,secret:true,name:val(c.name),on,off:on+2,side:front?-1:1,z:front?-F-3.7:F+1.3};break}k-=c.odds}}
  /* people are modelled when they get on, so boarding the train stays quick */
  const people=CAST.concat(secret||[]).map(c=>{const p={c,state:'away',sit:0,walk:0,path:[],root:new T.Group()};
    const b=$('button','mt-tag'+(c.secret?' sec':''),'<span></span>');b.hidden=true;b.onclick=()=>goTalk(p);tags.appendChild(b);p.tag=b;p.lab=b.firstChild;return p});
  function model(p){if(p.st)return p;Object.assign(p,person(p.c.id,PPL,X));p.root.visible=false;sc.add(p.root);return p}
  /* somebody beyond the doors is seen through the glass, so they are drawn into the picture of the city too (layer 2) */
  function beyond(p){const on=Math.abs(p.root.position.x)>CW-.17;if(p.out===on&&p.outN===(p.P?p.P.ready:1))return;p.out=on;p.outN=p.P?p.P.ready:1;p.root.traverse(e=>on?e.layers.enable(2):e.layers.disable(2))}
  const fetchFor=n=>PPL.preload(people.filter(p=>LOOK[p.c.id]&&!LOOK[p.c.id].robot&&(p.c.secret?p.c.on-1===n||p.c.on===n:p.c.on===n)).map(p=>p.c.id));
  const by=Object.fromEntries(people.map(p=>[p.c.id,p]));
  const seatX=s=>s*(CW-.33),face=s=>-s*Math.PI/2;
  function seatNow(p){model(p);p.state='seat';p.sit=1;p.root.position.set(seatX(p.c.side),0,p.c.z);p.root.rotation.y=face(p.c.side);p.root.visible=true}
  const DZ=CARS.flatMap(c=>DOORS.map(d=>c+d)),doorFor=z=>DZ.reduce((a,d)=>Math.abs(d-z)<Math.abs(a-z)?d:a);
  people.filter(p=>p.c.on===0&&!p.c.secret).forEach(seatNow);by.kabir.st.sleep=1;
  const toyTag=$('button','mt-tag','<span>Red toy train</span>');toyTag.hidden=true;toyTag.onclick=()=>takeToy();const bagTag=$('button','mt-tag','<span>Your bag</span>');bagTag.hidden=true;bagTag.onclick=()=>moveBag();tags.append(toyTag,bagTag);
  function label(p){p.lab.textContent=f.met[p.c.id]?nm(p.c):p.c.who;p.tag.classList.toggle('done',got[p.c.id]!=null);p.tag.setAttribute('aria-label','Talk to '+(f.met[p.c.id]?p.c.name:p.c.who.toLowerCase()))}
  people.forEach(label);
  const aboard=()=>people.filter(p=>p.state==='seat'||p.state==='stand');

  /* ---- player ---- */
  const me={x:0,z:1.7,y:0,vx:0,vz:0,vy:0,speed:0,sit:null};const cp=new T.Vector3(0,1.55,1.7),lookQ={yaw:-.32,pitch:-.08};let talk=null;const keys={};let stick=null;
  const JUMP=.55,JH=.42,END=F+CL/2-.35;
  function free(x,z){const lz=Math.abs(z-CARS.reduce((a,c)=>Math.abs(c-z)<Math.abs(a-z)?c:a)),ax=Math.abs(x);
    if(Math.abs(z)>END||Math.hypot(x,lz-3.3)<.2)return false;if(lz>CL/2-.3)return ax<.62;return ax<(DOORS.some(d=>Math.abs(lz-d)<.56)?CW-.26:CW-.66)}
  const SEATS=[];each((c,s)=>[-8.75,-7.92,-5.3,-4.5,-3.7,-2.9,-2.1,-1.3,1.3,2.1,2.9,3.7,4.5,5.3,7.92,8.75].forEach(z=>SEATS.push({s,z:c+z})));
  const taken=q=>(live.taken&&live.taken(q.s,q.z))||(f.bag&&q.s<0&&q.z===1.3)||people.some(p=>p.c.side===q.s&&Math.abs(p.c.z-q.z)<.1&&/seat|walk|wait/.test(p.state)&&!p.leaving);
  const hints=touch?'Drag on the left to walk, on the right to look around. Walk up to someone to talk.':'Move the mouse to look around, W A S D to walk. Walk up to someone and press E to talk.';
  let hintT=0;function setHint(t,s){hint.textContent=t;hint.style.opacity=t?1:0;hintT=s||0}

  /* ---- talking ---- */
  let typed=0,full='',lineI=0,node=null,waitC=false,relock=false;
  function goTalk(p){if(talk||ended||paused||frozen||!(p.state==='seat'||p.state==='stand'))return;const c=p.c;me.sit=null;me.y=me.vy=0;stick=null;stickE.hidden=true;relock=locked()||relock;if(locked())document.exitPointerLock();
    talk={p,t:0};if(p.st.sleep){p.st.sleep=0}const s=c.start(f);f.met[c.id]=true;label(p);say.style.setProperty('--c',c.col);say.innerHTML='<div class="nm"><span></span><small></small></div><p aria-live="polite"></p><div class="mt-ch"></div>';say.querySelector('.nm span').textContent=c.name;say.querySelector('.nm small').textContent=c.age+' · '+c.stage;say.hidden=false;setHint('');root.classList.add('talking');enter(s)}
  function enter(k){node=talk.p.c.n[k];lineI=0;if(node.fx)effect(node.fx);showLine()}
  function showLine(){full=val(node.t[lineI]);typed=0;waitC=false;say.querySelector('p').textContent='';say.querySelector('.mt-ch').innerHTML='';if(reduce)typed=full.length-1}
  function lineDone(){if(waitC)return;waitC=true;typed=full.length;say.querySelector('p').textContent=full;const box=say.querySelector('.mt-ch'),last=lineI===node.t.length-1,cs=last&&node.c?val(node.c):null;box.innerHTML='';
    if(cs)cs.forEach((c,i)=>{const b=$('button','','<kbd>'+(i+1)+'</kbd><span></span>');b.lastChild.textContent=c[0];b.onclick=()=>{ctx.play(880,0,.08,.03);if(c[2])effect(c[2]);enter(c[1])};box.appendChild(b)});
    else{const end=last&&!node.next,b=$('button','nx mt-b'+(end?' go':''),end?'Goodbye':'Continue');b.onclick=advance;box.appendChild(b)}
    const b=box.querySelector('button');b&&b.focus({preventScroll:true})}
  function advance(){if(!talk)return;if(!waitC){lineDone();return}if(node.c&&lineI===node.t.length-1)return;if(lineI<node.t.length-1){lineI++;showLine();return}if(node.next){enter(val(node.next));return}endTalk()}
  function endTalk(){const p=talk.p,c=p.c;if(node.keep!=null&&got[c.id]!==0){const k=val(node.keep),nw=got[c.id]==null;got[c.id]=k;const id=c.id+k;if(!c.secret&&!heard.has(id)){heard.add(id);fresh++;ctx.save([...heard])}
      if(c.secret){gift(c,nw);return}
      setHint(nw?c.name+"'s stamp is on your ticket.":c.name+' gave you a new line for your ticket.',4);[523,659,784].forEach((q,i)=>ctx.play(q,i*.09,.4,.045,'triangle'))}
    if(node.quest)quest=node.quest;leaveTalk(p)}
  function leaveTalk(p){talk=null;say.hidden=true;root.classList.remove('talking');label(p);tick();
    lookQ.yaw=yawTo(p);if(document.activeElement===document.body||!root.contains(document.activeElement))root.focus({preventScroll:true});if(quest&&!hintT)setHint(quest);if(!card)grab()}
  /* give the mouse back to looking around, if that is how they were playing */
  function grab(){if(relock&&!touch){relock=false;lock()}}
  function gift(c,nw){const had=!!badges[c.badge],st=STYLES.find(q=>q.badge===c.badge),b=ctx.badgeInfo(c.badge);if(nw&&!had&&!ctx.preview){badges[c.badge]=1;ctx.badge(c.badge)}
    [523,659,784,1047].forEach((q,i)=>ctx.play(q,i*.12,.6,.05,'triangle'));leaveTalk(talk.p);
    showCard(`<div class="mt-gift"><span style="--c:${b.color}">${b.icon}</span><div><h2>${b.name}</h2><p class="lead" style="margin:4px 0 0">${ctx.preview?'Preview only. You have to meet them on a real ride to keep this.':had?'You already have this badge. They were glad to see you again.':'A secret passenger gave you a badge. Very few riders have one.'}</p></div></div><p class="lead">${ctx.preview||had?'It comes with':'You also unlocked'} the <b>${st.name}</b> train style. Pick it when you start a ride. Your badges are in Settings.</p>`,[['Back to the ride',resume,1]],resume)}
  function effect(e){if(e==='sticker'){f.sticker=true;f.toy=2;quest='';ctx.play(1200,0,.2,.04)}if(e==='pen'&&!f.pen)f.pen=1;if(e==='bun'&&!f.bun)f.bun=1;if(e==='givebun')f.bun=2;if(e==='givepen')f.pen=2;if(e==='movebag')moveBag(true)}
  function takeToy(){if(f.toy||talk||paused||frozen||!(by.tara.state==='seat'))return;f.toy=1;toy.visible=false;quest='You found the red train. Give it back to Tara.';setHint(quest);ctx.play(990,0,.15,.05);ctx.play(1320,.08,.2,.05)}
  function moveBag(inTalk){if(!f.bag||(talk&&!inTalk))return;f.bag=false;bag.visible=false;ctx.play(180,0,.2,.06);const d=by.dsouza;if(d.state==='stand'){d.state='walk';d.path=[{x:-.55,z:1.3},{seat:1}]}else setHint('You put your bag on your lap.',3)}
  const headPos=(p,o)=>{o.set(0,p.headY(p.sit),0);o.x+=p.root.position.x-Math.sign(p.root.position.x)*p.sit*.05;o.z+=p.root.position.z;return o};
  const yawTo=p=>Math.atan2(-(p.root.position.x-cp.x),-(p.root.position.z-cp.z));

  /* ---- ticket, pause, ending ---- */
  let card=null;
  function tick(){const n=CAST.filter(c=>got[c.id]!=null).length;bTick.textContent='Ticket '+n+'/'+CAST.length;bTick.setAttribute('aria-label','Open your ticket. '+n+' of '+CAST.length+' stamps')}
  function list(end){return '<ul>'+CAST.concat(secret&&f.met[secret.id]?secret:[]).map(c=>{const k=got[c.id],m=k!=null;const sub=m?'“'+c.keep[k]+'”':c.on>stop?'Gets on at '+STOPS[c.on][0]+'.':(end||c.off<=stop&&phase!=='intro')?'Got off at '+STOPS[c.off][0]+(f.met[c.id]?' before you finished talking.':' before you talked.'):f.met[c.id]?'Not finished talking yet.':"On the train now. You haven't talked yet.";
    return `<li class="${m?'yes':'no'}"><span class="mt-st" aria-hidden="true">${c.secret?'★':m||f.met[c.id]?c.age:'?'}</span><span><b>${m||f.met[c.id]?nm(c):c.who} <small>${c.stage}</small></b>${sub}</span></li>`}).join('')+'</ul>'}
  function showCard(html,acts,close){hideCard();relock=locked()||relock;if(locked())document.exitPointerLock();for(const k in keys)keys[k]=false;stick=null;stickE.hidden=true;act.hidden=true;paused=true;card=$('div','mt-card');const d=$('div','',html);const r=$('div','row2');acts.forEach(([t,fn,go])=>{const b=$('button','mt-b'+(go?' go':''));b.textContent=t;b.onclick=fn;r.appendChild(b)});d.appendChild(r);card.appendChild(d);card.close=close;root.appendChild(card);[topB,tags,say].forEach(e=>e.inert=true);const g=r.querySelector('.go');g&&g.focus({preventScroll:true})}
  function hideCard(){if(!card)return;card.remove();card=null;paused=false;[topB,tags,say].forEach(e=>e.inert=false)}
  const resume=()=>{hideCard();root.focus({preventScroll:true});grab()};
  bTick.onclick=()=>showCard('<h2>Your ticket</h2><p class="lead">Everyone you talk to leaves you with something. Each passenger can say one of two things, depending on how you talk to them.</p>'+list(false),[['Back to the ride',resume,1]],resume);
  bQuit.onclick=()=>showCard('<h2>Leave the train?</h2><p class="lead">This ride ends here. Everything passengers have told you stays saved.</p>',[['Keep riding',resume,1],['Leave the train',()=>close()]],resume);
  bNext.onclick=()=>{if(phase==='cruise'){skip=true;bNext.disabled=true}};
  function ending(){ended=true;const n=CAST.filter(c=>got[c.id]!=null).length;const h=n===CAST.length?'You met everyone':n?'End of the line':'A quiet ride';
    showCard(`<h2>${h}</h2><p class="lead">${n===CAST.length?'Sixteen people, from six to eighty-one, and you talked to all of them.':n?`You talked to ${n} of ${CAST.length} passengers tonight.`:'You reached the harbour without a word. Some nights are like that.'} You have now heard ${heard.size} of the ${TOTAL} things they can tell you${fresh?`, ${fresh} of them new`:''}.${heard.size<TOTAL?' Ride again and answer differently to hear the rest.':''}</p>`+list(true),[['Ride again',()=>{const c2=Object.assign({},ctx,{heard:[...heard],preview:null});const oc=ctx.onClose;ctx.onClose=()=>{};close(true);ctx.onClose=oc;start(c2)},1],['Back to Platform 12',()=>close()]],null)}

  /* ---- train movement and stops ---- */
  function setPhase(p){phase=p;pt=0;
    if(p==='accel'){doorsTo=0;appear();fetchFor(stop+1);head('Next stop',STOPS[stop+1])}
    if(p==='cruise'){skip=false;bNext.disabled=false}
    if(p==='near'){pDist=dist+V*3.6+V*6/2;sign(stop+1);pf.visible=true;people.filter(q=>q.c.on===stop+1&&!q.c.secret).forEach(q=>{model(q);q.state='wait';q.root.visible=true;q.door=doorFor(q.c.z)});bNext.disabled=true}
    if(p==='brake'){d0=dist;ctx.play(784,0,.5,.05,'triangle');ctx.play(659,.25,.7,.05,'triangle');head('Arriving at',STOPS[stop+1])}
    if(p==='dwell'){stop++;head('Now at',STOPS[stop]);doorsTo=1;moved=false;[784,988,1175].forEach((q,i)=>ctx.play(q,i*.14,.4,.04,'triangle'));tick()}
    bNext.hidden=!/cruise|accel|near/.test(p);bNext.disabled=p!=='cruise'}
  let doorsTo=0,moved=false,flick=0;
  /* a secret passenger is simply there when the train pulls out. The lights flicker, and that is the only sign. */
  function appear(){const q=secret&&people[people.length-1];if(!q)return;if(q.state==='away'&&stop===secret.on){seatNow(q);flick=1.6;ctx.play(196,.2,1.6,.05,'sine');ctx.play(293,.5,1.6,.04,'sine');setHint('The lights flicker. Was that seat empty before?',5)}
    else if(q.state==='seat'&&stop>=secret.off&&!talk){q.state='gone';q.root.visible=false;flick=.8;ctx.play(233,.1,1.2,.04,'sine')}}
  function head(a,s){nowE.textContent=a+': '+s[0];jE.textContent=s[1];lcd(s[0],s[1],a);dots.forEach((d,i)=>d.classList.toggle('on',i<=stop))}
  function onOff(){moved=true;people.filter(p=>p.c.off===stop&&!p.c.secret&&(p.state==='seat'||p.state==='stand')).forEach((p,i)=>{const d=doorFor(p.c.z);p.state='walk';p.leaving=true;p.delay=i*.7;p.path=[{x:p.c.side*.45,z:p.c.z},{x:.3,z:d},{x:3,z:d},{x:3.9,z:d+6}]});
    if(by.tara.leaving&&!f.toy){toy.visible=false;if(/red toy/.test(quest))quest=''}if(by.tara.leaving)quest='';
    people.filter(p=>p.state==='wait').forEach((p,i)=>{p.state='walk';p.delay=2.2+i*1.2;const d=p.door,st=p.c.stands&&f.bag;p.path=[{x:2.4,z:d},{x:.1,z:d},st?{x:-.42,z:.55,end:'stand'}:{x:p.c.side*.45,z:p.c.z},...(st?[]:[{seat:1}])]})}
  function walkers(dt){people.forEach(p=>{if(p.state==='wait'){p.root.position.set(3.2,0,p.door+pf.position.z+(p.c.id==='iyer'?.9:0));p.root.rotation.y=-Math.PI/2;return}
    if(p.state!=='walk'){p.walk+=(0-p.walk)*Math.min(1,dt*8);return}
    if(p.delay>0){p.delay-=dt;return}
    const g=p.path[0];if(!g){p.walk=0;if(p.leaving){p.state='gone';p.root.visible=false}return}
    if(g.seat){const tx=seatX(p.c.side),ty=face(p.c.side);p.walk*=Math.max(0,1-dt*8);turn(p,ty,dt);p.root.position.x+=(tx-p.root.position.x)*Math.min(1,dt*4);p.root.position.z+=(p.c.z-p.root.position.z)*Math.min(1,dt*4);if(Math.abs(p.root.position.x-tx)<.12)p.sit=Math.min(1,p.sit+dt*1.7);if(p.sit>=1){p.root.position.set(tx,0,p.c.z);p.root.rotation.y=ty;p.state='seat';p.path=[]}return}
    if(p.sit>0){p.sit=Math.max(0,p.sit-dt*1.8);p.root.position.x+=(p.c.side*(CW-.67)-p.root.position.x)*Math.min(1,dt*3);return}
    const dx=g.x-p.root.position.x,dz=g.z-p.root.position.z,l=Math.hypot(dx,dz),sp=(p.c.id==='dsouza'?.75:1.15);if(l<.06){p.path.shift();if(g.end==='stand'){p.state='stand';p.root.rotation.y=.7}return}
    const s=Math.min(l,sp*dt);p.root.position.x+=dx/l*s;p.root.position.z+=dz/l*s;p.walk+=(1-p.walk)*Math.min(1,dt*6);turn(p,Math.atan2(dx,dz),dt);
    /* step aside for people walking past */
    if(!talk&&!me.sit&&Math.abs(p.root.position.z-me.z)<.9&&Math.abs(p.root.position.x-me.x)<.55&&Math.abs(p.root.position.x)<1){const nx=me.x+(p.root.position.x>me.x?-1:1)*dt*.9;if(free(nx,me.z))me.x=nx}})}
  function turn(p,a,dt){let d=a-p.root.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));p.root.rotation.y+=d*Math.min(1,dt*7)}
  const busy=()=>people.some(p=>p.state==='walk'&&!(p.leaving&&p.root.position.x>2.6));
  function train(dt){pt+=dt;const v0=v;
    if(phase==='intro'){if(pt>2.2)setPhase('accel')}
    else if(phase==='accel'){v=V*smooth(pt/6);dist+=v*dt;if(pt>=6)setPhase('cruise')}
    else if(phase==='cruise'){v=V;dist+=v*dt;if(!talk&&!solo&&pt>2.4&&(skip||pt>70))setPhase('near')}
    else if(phase==='near'){v=V;dist+=v*dt;if(pt>=3.6)setPhase('brake')}
    else if(phase==='brake'){const u=clamp(pt/6,0,1);v=V*(1-smooth(u));dist=d0+V*6*(u-u*u*u+u*u*u*u/2);if(u>=1){v=0;dist=pDist;setPhase('dwell')}}
    else if(phase==='dwell'){v=0;if(stop===STOPS.length-1){if(!moved&&pt>1.4&&!talk){moved=true;people.filter(p=>(p.state==='seat'||p.state==='stand')&&!p.c.secret).forEach((p,i)=>{const d=doorFor(p.c.z);p.state='walk';p.leaving=true;p.delay=i*.7;p.path=[{x:p.c.side*.45,z:p.c.z},{x:.15,z:d},{x:3,z:d},{x:3.9,z:d+6}]})}if(moved&&!talk&&!busy()&&pt>5)ending()}
      else{if(!moved&&pt>1.3&&!talk)onOff();if(moved&&!busy()&&pt>5&&!talk&&doorsTo){doorsTo=0;ctx.play(1175,0,.25,.04,'triangle');ctx.play(988,.2,.35,.04,'triangle')}if(!doorsTo&&doors<.02){people.forEach(p=>{if(p.leaving&&p.state==='walk'){p.root.position.x=Math.max(p.root.position.x,2.8)}});setPhase('accel')}}}
    acc+=(((v-v0)/Math.max(dt,.001))-acc)*Math.min(1,dt*4);
    doors+=clamp(doorsTo-doors,-dt*.9,dt*.9);const e=smooth(doors);X.u.uDoor.value=e;
    const pz=dist-pDist;pf.position.z=pz;if(phase!=='near'&&phase!=='brake'&&phase!=='dwell'&&pz>72)pf.visible=false;X.u.uPf.value=pf.visible?pz:-999;
    people.forEach(p=>{if(p.leaving&&p.root.position.x>2.6&&phase==='accel')p.root.position.z+=v*dt;if(p.leaving&&p.root.position.z>50){p.root.visible=false;p.state='gone'}});
    bar.style.width='calc('+((stop+(phase==='accel'?.1:phase==='cruise'?.12+.7*Math.min(1,pt/70):phase==='near'?.82:phase==='brake'?.85+.15*pt/6:0))/(STOPS.length-1)*100)+'% - 8px)';
    ctx.rumble(v/V*.8)}
  /* rails: a soft double knock, faster with speed */
  let clack=0;function rails(dt){clack+=v*dt;if(clack>19){clack-=19;ctx.play(85,0,.09,.05,'sine');ctx.play(70,.13,.1,.04,'sine')}}

  /* ---- walking and camera ---- */
  let frozen=false,solo=false;/* an add-on can hold the player still, or empty the train for a while: see live below */
  const hv=new T.Vector3();let bob=0,cy=-.32,cpit=-.08,target=null;
  function walk(dt){let a=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),b=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),run=keys.ShiftLeft||keys.ShiftRight;if(stick){a=-stick.y;b=stick.x;run=Math.hypot(a,b)>.95}
    const l=Math.hypot(a,b);if(l>1){a/=l;b/=l}
    if(me.sit){if(l>.3&&!paused&&!frozen)stand();else{me.speed=0;return}}
    const w=paused||frozen?0:run?3.7:2.2,sn=Math.sin(lookQ.yaw),cs=Math.cos(lookQ.yaw),k=Math.min(1,dt*12);me.vx=lerp(me.vx,(-sn*a+cs*b)*w,k);me.vz=lerp(me.vz,(-cs*a-sn*b)*w,k);
    const ox=me.x,oz=me.z,stuck=!free(me.x,me.z);if(stuck||free(me.x+me.vx*dt,me.z))me.x=clamp(me.x+me.vx*dt,.26-CW,CW-.26);else me.vx=0;if(free(me.x,me.z+me.vz*dt))me.z+=me.vz*dt;else if(stuck)me.x+=(0-me.x)*Math.min(1,dt*6);else me.vz=0;
    people.forEach(p=>{if(p.state!=='stand')return;const dx=me.x-p.root.position.x,dz=me.z-p.root.position.z,q=Math.hypot(dx,dz)||1;if(q<.45){me.x+=dx/q*(.45-q);me.z+=dz/q*(.45-q)}});
    me.speed=Math.hypot(me.x-ox,me.z-oz)/Math.max(dt,.001);bob+=dt*me.speed*3.4;
    if(me.y>0||me.vy>0){me.vy-=8*JH/JUMP/JUMP*dt;me.y+=me.vy*dt;if(me.y<=0)me.y=me.vy=0}}
  const jump=()=>{if(!paused&&!frozen&&!talk&&!me.sit&&!me.y)me.vy=4*JH/JUMP};
  function sitAt(q){me.sit=q;me.x=q.s*(CW-.80);me.z=q.z;me.y=me.vy=0;lookQ.yaw=q.s*Math.PI/2;lookQ.pitch=-.05;ctx.play(170,0,.12,.05)}
  function stand(){me.x=me.sit.s*(CW-.82);me.z=me.sit.z;me.sit=null}
  /* what E would do right now: the person or thing you are facing, or else the nearest free seat */
  function facing(){if(talk||paused||ended||frozen||solo)return null;const sn=-Math.sin(lookQ.yaw),cs=-Math.cos(lookQ.yaw);let b=null,bs=1e9;
    const see=(x,z,max,min,o,bias)=>{const dx=x-cp.x,dz=z-cp.z,d=Math.hypot(dx,dz);if(d>max)return;const k=d<.35?1:(sn*dx+cs*dz)/d;if(k<min)return;const v=d-k*1.1+(bias||0);if(v<bs){bs=v;b=o}};
    people.forEach(p=>{if(p.state==='seat'||p.state==='stand')see(p.root.position.x,p.root.position.z,me.sit?2.6:2.3,me.sit?.8:.45,{t:'Talk to '+(f.met[p.c.id]?p.c.name:p.c.who.charAt(0).toLowerCase()+p.c.who.slice(1)),p,go:()=>goTalk(p)},got[p.c.id]!=null?.5:0)});
    if(toy.visible&&!f.toy&&by.tara.state==='seat')see(toy.position.x,toy.position.z,1.7,.4,{t:'Pick up the toy train',go:takeToy},-.6);
    if(f.bag&&by.dsouza.state==='stand')see(bag.position.x,bag.position.z,1.7,.5,{t:'Move your bag',go:()=>moveBag()},-.3);
    if(me.sit)return b||{t:'Stand up',go:stand};if(b)return b;
    SEATS.forEach(q=>{if(!taken(q))see(q.s*(CW-.27),q.z,1.35,.6,{t:'Sit here',go:()=>sitAt(q)})});return b}
  let shown='';function prompt(){target=facing();const t=target?target.t:'';if(t===shown)return;shown=t;act.hidden=!t;if(t)act.lastChild.textContent=t}
  act.onclick=()=>{if(target)target.go()};
  function flash(a,b){const k=b<1?Math.pow(b,.38):b;/* half the lamps still light most of a white carriage */X.light(a,k);key.intensity=.45*k}
  function view(dt,t){let gx,gz,gy,gyaw=lookQ.yaw,gp=lookQ.pitch;
    if(talk){talk.t+=dt;const p=talk.p;headPos(p,hv);const s=Math.sign(p.root.position.x)||-1;const st=p.sit<.5&&p.state!=='walk';gx=st?.55:s*(CW-1.85);gz=st?p.root.position.z+.75:p.root.position.z;gy=clamp(hv.y+.12,p.c.id==='cat'?1.1:1.02,1.6);const dx=hv.x-cp.x,dz=hv.z-cp.z,l=Math.hypot(dx,dz);gyaw=Math.atan2(-dx,-dz);const lift=innerHeight<innerWidth?.17:.22;gp=Math.atan2(hv.y-cp.y,l)-lift;me.x=gx;me.z=gz;me.speed=0}
    else{walk(dt);gx=me.sit?me.sit.s*(CW-.38):me.x;gz=me.z;gy=me.sit?1.18:1.55}
    const k=1-Math.exp(-dt*(talk||me.sit?4.2:30)),k2=1-Math.exp(-dt*(talk?5:60));cp.x+=(gx-cp.x)*k;cp.z+=(gz-cp.z)*k;cp.y+=(gy-cp.y)*(1-Math.exp(-dt*(talk?5:9)));let d=gyaw-cy;d=Math.atan2(Math.sin(d),Math.cos(d));cy+=d*k2;cpit+=(gp-cpit)*k2;if(talk){lookQ.yaw=cy;lookQ.pitch=cpit}
    const sh=reduce?0:v/V;cam.position.set(cp.x+Math.sin(t*1.3)*.006*sh,cp.y+me.y+(reduce?0:Math.abs(Math.sin(bob))*.028*Math.min(1,me.speed/2))+Math.sin(t*9.1)*.0016*sh,cp.z-clamp(acc,-4,4)*(reduce?0:.012));cam.rotation.set(cpit+(reduce?0:clamp(acc,-4,4)*.004),cy,Math.sin(t*.9)*.005*sh);
    const wf=innerWidth<innerHeight?84:70,tf=talk?(innerWidth<innerHeight?56:46):wf;if(Math.abs(cam.fov-tf)>.05){cam.fov+=(tf-cam.fov)*(1-Math.exp(-dt*4));cam.updateProjectionMatrix()}
}
  function placeTags(){const w=innerWidth,h=innerHeight;let best=target&&target.p,bd=best?-1:1e9;cam.updateMatrixWorld();const put=(b,x,y,z,show)=>{const far=Math.hypot(x-cp.x,z-cp.z);hv.set(x,y,z).project(cam);const on=show&&!talk&&!solo&&far<9.5&&hv.z<1&&Math.abs(hv.x)<.96&&Math.abs(hv.y)<.95;if(b.hidden===on)b.hidden=!on;if(on)b.style.transform=`translate(${((hv.x+1)/2*w).toFixed(1)}px,${((1-hv.y)/2*h).toFixed(1)}px) translate(-50%,-90%)`;return on?Math.hypot(hv.x*w,hv.y*h*.5)+60*far:1e9};
    people.forEach(p=>{if(!p.st)return;const q=p.root.position,dd=put(p.tag,q.x-Math.sign(q.x)*p.sit*.05,p.headY(p.sit)+.16*p.H,q.z,p.state==='seat'||p.state==='stand');p.tag.classList.add('far');if(dd<bd){bd=dd;best=p}});if(best)best.tag.classList.remove('far');
    put(toyTag,toy.position.x,.22,toy.position.z,toy.visible&&f.met.tara&&!f.toy&&by.tara.state==='seat');put(bagTag,bag.position.x,1.0,bag.position.z,f.bag&&(by.dsouza.state==='stand'))}

  /* ---- input: the same as the study train ---- */
  let drag=null,sid=null,sx0=0,sy0=0,skipM=0;/* browsers can report one big jump just after the mouse is captured */
  const look=(dx,dy,k)=>{lookQ.yaw-=dx*k;lookQ.pitch=clamp(lookQ.pitch-dy*k,-1.25,1.2)},locked=()=>document.pointerLockElement===cv;
  function lock(){try{const q=cv.requestPointerLock&&cv.requestPointerLock();if(q&&q.catch)q.catch(()=>{})}catch(e){}}
  cv.onpointerdown=e=>{if(paused)return;if(talk){advance();return}if(e.pointerType==='mouse'){if(locked()){if(target&&target.t!=='Sit here'&&target.t!=='Stand up')target.go();return}lock();drag={id:e.pointerId,x:e.clientX,y:e.clientY};return}
    try{cv.setPointerCapture(e.pointerId)}catch(x){}if(e.clientX<innerWidth*.45&&sid===null){sid=e.pointerId;sx0=e.clientX;sy0=e.clientY;stick={x:0,y:0};stickE.style.left=sx0+'px';stickE.style.top=sy0+'px';stickE.firstChild.style.transform='';stickE.hidden=false}else drag={id:e.pointerId,x:e.clientX,y:e.clientY}};
  const mv=e=>{if(paused||talk||frozen)return;if(locked()){if(skipM>0){skipM--;return}look(clamp(e.movementX,-200,200),clamp(e.movementY,-200,200),.0023);return}
      if(stick&&e.pointerId===sid){let x=(e.clientX-sx0)/48,y=(e.clientY-sy0)/48;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick={x,y};stickE.firstChild.style.transform=`translate(${x*42}px,${y*42}px)`;return}
      if(drag&&e.pointerId===drag.id){look(e.clientX-drag.x,e.clientY-drag.y,.0045);drag.x=e.clientX;drag.y=e.clientY}},
    up=e=>{if(e.pointerId===sid){sid=null;stick=null;stickE.hidden=true}if(drag&&e.pointerId===drag.id)drag=null},
    lk=()=>{dot.hidden=!locked();skipM=2;if(!locked()&&!paused&&!talk&&!touch&&!(live.chat&&live.chat.open))setHint('Click the train to look around again.',5)};
  const L=[[window,'pointermove',mv],[window,'pointerup',up],[window,'pointercancel',up],[document,'pointerlockchange',lk]];L.forEach(([o,n,g])=>o.addEventListener(n,g));
  /* capture phase, so the site's own shortcuts stay quiet during a ride */
  const kd=ev=>{if(live.chat&&live.chat.key(ev,!card&&!talk&&!frozen&&!solo)){blur();return}if(!card&&!talk&&live.voice&&live.voice.key(ev,true)){ev.stopImmediatePropagation();return}if(ev.ctrlKey||ev.metaKey||ev.altKey)return;ev.stopImmediatePropagation();const k=ev.key.toLowerCase();
    if(k==='tab'){const b=[...(card||root).querySelectorAll('button')].filter(x=>!x.disabled&&!x.closest('[hidden]')&&!x.closest('[inert]'));if(b.length){ev.preventDefault();const i=b.indexOf(document.activeElement);b[(i+(ev.shiftKey?-1:1)+b.length)%b.length].focus()}return}
    if(k==='escape'){if(card){card.close&&card.close()}else if(talk){advance()}else bQuit.click();return}
    if(card)return;
    if(talk){if(/^[1-9]$/.test(k)){if(!waitC)lineDone();else{const b=say.querySelectorAll('.mt-ch button kbd')[+k-1];b&&b.parentElement.click()}}else if((k===' '||k==='enter')&&!waitC){ev.preventDefault();lineDone()}else if(/^arrow(up|down)$/.test(k)){ev.preventDefault();const b=[...say.querySelectorAll('.mt-ch button')],i=b.indexOf(document.activeElement);b.length&&b[(i+(k==='arrowdown'?1:-1)+b.length)%b.length].focus()}return}
    if(/^(Key[WASD]|Arrow|Shift)/.test(ev.code)){keys[ev.code]=true;if(/^Arrow/.test(ev.code))ev.preventDefault();return}
    const ob=ev.target&&ev.target.closest&&ev.target.closest('button');if(ev.repeat||(ob&&(k===' '||k==='enter')))return;
    if(ev.code==='KeyE'){if(target)target.go()}else if(ev.code==='Space'){ev.preventDefault();jump()}};
  const ku=ev=>{keys[ev.code]=false;if(live.voice)live.voice.key(ev,false);ev.stopImmediatePropagation()},blur=()=>{for(const k in keys)keys[k]=false};
  addEventListener('keydown',kd,true);addEventListener('keyup',ku,true);addEventListener('blur',blur);
  function size(){if(R)R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}addEventListener('resize',size);size();ready=true;

  /* ---- loop ---- */
  let alive=true,last=0,slowT=0,slowN=0,T0=0,said=0;
  function loop(now){if(!alive)return;requestAnimationFrame(loop);const raw=last?(now-last)/1000:.016;last=now;const dt=clamp(raw,0,.05),t=now/1000;
    if(!R){ctx.rumble(0);slowT=slowN=0;for(const h of live.hooks)h(dt,t);return}
    if(!paused){train(dt);rails(dt);walkers(dt);
      if(talk&&!waitC){typed+=dt*46;const n=Math.floor(typed);if(n>=full.length)lineDone();else{say.querySelector('p').textContent=full.slice(0,n);if(n-said>4||n<said){said=n;if(/\w/.test(full[n]||''))ctx.play(talk.p.c.voice*(.94+Math.random()*.14),0,.05,.018,'triangle')}}}
      if(hintT>0){hintT-=dt;if(hintT<=0)setHint(quest)}
    }else ctx.rumble(v/V*.35);
    view(dt,t);prompt();
    if(flick>0){flick-=dt;const q=flick>0&&Math.sin(t*47)+Math.sin(t*31)>.2?.35:1;flash(q,q)}
    people.forEach(p=>{if(!p.st||!p.root.visible)return;const far=Math.hypot(p.root.position.x-cp.x,p.root.position.z-cp.z);p.detail(far<3.6);if(far>30)return;const tk=talk&&talk.p===p;let tg=null;if(p.state!=='walk'&&(tk||(p.state!=='wait'&&!p.st.sleep&&Math.hypot(p.root.position.x-cp.x,p.root.position.z-cp.z)<1.5&&!talk)))tg=cam.position;beyond(p);p.pose(dt,t,p.sit,p.walk,tk&&!waitC?1:0,tg)});
    if(!reduce)swing(clamp(acc,-4,4)*.09,t,v/V);
    placeTags();for(const h of live.hooks)h(dt,t);if(!covered&&loaded){city.move(dist,paused?0:dt,t,v/V);cam.updateMatrixWorld();X.see(cam.position.z);city.draw(R,cam,pf.visible?sc:null);R.render(sc,cam)}
    if(!document.hidden&&raw<.5&&t>T0+3&&t>easy){slowT+=raw;slowN++;if(slowT>2){const av=slowT/slowN;slowT=slowN=0;if(av>.024&&city.scale>.42)city.scale-=.12;else if(av>.027&&PR>.65){PR=Math.max(.65,PR-.2);R.setPixelRatio(PR);size()}}}}
  function close(again){if(!alive)return;alive=false;open=null;api.live=null;live.ends.forEach(h=>h());ctx.rumble(0);removeEventListener('keydown',kd,true);removeEventListener('keyup',ku,true);removeEventListener('blur',blur);removeEventListener('resize',size);L.forEach(([o,n,g])=>o.removeEventListener(n,g));if(locked())document.exitPointerLock();
    const kill=()=>{root.remove();sc.traverse(o=>{if(o.geometry)o.geometry.dispose();[].concat(o.material||[]).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})});PPL.dispose();X.dispose();city.dispose();if(drop)drop();gfx.stop()};
    if(again===true)kill();else{root.classList.remove('in');setTimeout(kill,600)}
    ctx.onClose();if(again!==true&&back&&back.isConnected&&back.focus)back.focus({preventScroll:true})}
  open={close};root.tabIndex=-1;tick();sign(0);pf.visible=true;pDist=0;phase='intro';head('Now at',STOPS[0]);bNext.hidden=true;paused=false;
  /* the carriage and the first passengers load while the first card is being read */
  let failed=false;const startB=()=>{const b=card&&card.querySelector('.mt-b.go');if(!b||b.dataset.go==null)return;b.disabled=!loaded&&!failed;b.textContent=loaded?'Start the ride':failed?'Try again':'The train is pulling in…'};
  function load(){failed=false;startB();Promise.all([X.tiles(),X.carriage('ride',BRIGHT),...people.filter(p=>p.st).map(p=>PPL.file(p.c.id).ready)]).then(([,c])=>{if(!alive)return;fit(c);loaded=true;if(R)drop=X.probe(R,sc,0);fetchFor(1);easy=performance.now()/1000+3;startB();const b=card&&card.querySelector('.mt-b.go');if(b&&document.activeElement===document.body)b.focus({preventScroll:true})}).catch(()=>{if(alive){failed=true;startB()}})}
  root.focus({preventScroll:true});
  const go=()=>{if(!loaded){if(failed)load();return}hideCard();root.focus({preventScroll:true});if(!touch){relock=false;lock()}setHint(hints,12)};
  function intro(){const rest=STYLES.length-owned.length;
    showCard(`<h2>The Last Train</h2><p class="lead">The night line from Platform 12 to the harbour. Sixteen passengers, aged 6 to 81, get on and off in three carriages. Walk up and talk to them before their stop, and each one stamps your ticket. Very rarely, somebody else is on board too.</p>
      ${ctx.online?'<p class="sm">Other riders are on this train live. They see your name, where you are, and how long you have been on board. You can chat with them, and messages are not saved. Everyone gets their own stops and passengers.</p>':''}
      <dl>${touch?'<dt>Left side</dt><dd>Drag to walk</dd><dt>Right side</dt><dd>Drag to look around</dd><dt>Button</dt><dd>Talk, pick up, or sit down</dd>':`<dt>W A S D</dt><dd>Walk. Hold Shift to run</dd><dt>Mouse</dt><dd>Look around. Press Esc to get your mouse back</dd><dt>E</dt><dd>Talk, pick up, or sit down</dd><dt>Space</dt><dd>Jump</dd>${ctx.online?'<dt>T</dt><dd>Chat with other riders</dd>':''}`}</dl>
      ${owned.length>1?`<h3>Train style</h3><div class="mt-sty">${owned.map(q=>`<button data-sty="${q.id}" aria-pressed="${q===ST}" style="--c:${q.seat[0]}"><i></i>${q.name}</button>`).join('')}</div><p class="sm">${rest?rest+' more to find.':'You have them all.'}</p>`:''}
      ${ctx.creator?`<h3>Creator only: preview a secret passenger</h3><div class="mt-sty">${SECRET.map(q=>`<button data-pre="${q.id}" aria-pressed="${ctx.preview===q.id}" style="--c:${q.col}"><i></i>${typeof q.name==='string'?q.name:'Older you'}</button>`).join('')}</div><p class="sm">They get on within the first three stops. Previews don't give the badge.</p>`:''}`,[['Start the ride',go,1],['Not now',()=>close()]],()=>close());
    const again=o=>{const c2=Object.assign({},ctx,o,{heard:[...heard]}),oc=ctx.onClose;ctx.onClose=()=>{};close(true);ctx.onClose=oc;start(c2)};
    card.querySelectorAll('[data-sty]').forEach(b=>b.onclick=()=>{if(b.dataset.sty===ST.id)return;ctx.setStyle(b.dataset.sty);again({style:b.dataset.sty})});
    card.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>again({preview:ctx.preview===b.dataset.pre?null:b.dataset.pre}))}
  intro();card.querySelector('.mt-b.go').dataset.go='';load();
  /* for add-ons in their own files: the scene, what the ride is doing, and hooks called with (dt, t) before each frame is drawn */
  const live={T,scene:sc,camera:cam,get renderer(){return R},root,ctx,
    /* exposure: how bright the picture is. cover(true): something else fills the screen, so the train is not drawn */
    get exposure(){return exposure},set exposure(v){exposure=v;if(R)R.toneMappingExposure=v},cover(on){covered=!!on},hooks:[],/* ends: called once when the ride closes */ends:[],
    /* taken(side, z), set by an add-on: somebody it added sits there. used(side, z): a passenger or your bag is there. tell: the line of text at the bottom */
    taken:null,/* chat: the riders' chat, set by ride-live.js. frozen: lock(true) is on */chat:null,/* voice: their voice chat (voice.js), too */voice:null,get frozen(){return frozen},used:(s,z)=>(f.bag&&s<0&&Math.abs(z-1.3)<.3)||people.some(p=>p.c.side===s&&Math.abs(p.c.z-z)<.3&&/seat|walk/.test(p.state)&&!p.leaving&&p.root.visible),tell(t,s){if(!talk&&!paused&&!solo)setHint(t,s)},lock(on){frozen=!!on;prompt()},
    /* alone(true): nobody on board to see or talk to, and no stop comes up. light(strips, fill): 1 is normal, 0 is off. card and resume: the ride's own pop-up */
    get solo(){return solo},alone(on){solo=!!on;people.forEach(p=>{if(!p.st)return;if(solo){if(p.root.visible){p.hid=true;p.root.visible=false}}else if(p.hid){p.hid=false;p.root.visible=true}});prompt()},
    people:PPL,size:{F,CL,CW,CH},light:flash,card:showCard,resume,
    me:{get x(){return me.x},set x(v){me.x=v},get y(){return me.y},get z(){return me.z},set z(v){me.z=v},get sitting(){return!!me.sit},get yaw(){return lookQ.yaw},set yaw(v){lookQ.yaw=v},get pitch(){return lookQ.pitch},set pitch(v){lookQ.pitch=v}},
    ride:{get stop(){return stop},get phase(){return phase},get moving(){return v>.05},get carriage(){return me.z<-F/2?0:me.z>F/2?2:1},get talking(){return!!talk},get paused(){return paused},get ended(){return ended},get seconds(){return Math.max(0,last/1000-T0)}}};
  api.live=live;if(ctx.extra)ctx.extra(live);
  requestAnimationFrame(n=>{T0=n/1000;loop(n);root.classList.add('in')});return true}
const api=window.P12Metro={open:start,live:null,get running(){return !!open}};
})();
