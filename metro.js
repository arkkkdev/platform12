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
{id:'city',name:'Night city',seat:['#33614d','rgba(255,196,84,.40)'],rug:'#74302c',wall:'#efe2c8',light:[3.4,2.6,1.6],hemi:'#ffe9cc',key:'#ffe8c8',band:'#1d6f63'},
{id:'cat',badge:'ride-cat',name:'Paw prints',seat:['#c9743f','#ffe9cf'],paw:1,wall:'#efe0c8',light:[3.3,2.9,2.3],hemi:'#ffe6c4',key:'#ffe2b8',band:'#c9743f'},
{id:'robot',badge:'ride-robot',name:'Neon',wood:'#4a5078',seat:['#20264d','#4de1ff'],wall:'#4b5270',light:[1.0,2.9,3.6],hemi:'#9fc4ff',key:'#b9a4ff',band:'#c23bd1'},
{id:'astro',badge:'ride-astro',name:'Orbit',seat:['#27417d','#e8eefc'],wall:'#e4e8ee',light:[3,3.1,3.4],hemi:'#dbe6ff',key:'#eef2ff',band:'#27417d',space:1},
{id:'ghost',badge:'ride-ghost',name:'1987',seat:['#7a2331','#d9a35a'],wall:'#a9835a',light:[3.4,2.4,1.3],hemi:'#ffd59a',key:'#ffc98a',band:'#7a2331'},
{id:'you',badge:'ride-you',name:'Golden hour',seat:['#a8662a','#ffe2a8'],wall:'#ead9bd',light:[2.6,2.2,1.7],hemi:'#ffd2a0',key:'#ffbf7a',band:'#a8662a',sky:['#5b4a7d','#f08a4b','#ffd08a']},
{id:'higan',badge:'ride-yoru',name:'Higanbana',seat:['#74101c','#0d0507'],lily:1,wall:'#3a3034',light:[3.3,1.7,1.5],hemi:'#ffab9c',key:'#ff9c8a',band:'#74101c',sky:['#070104','#33060f','#8a1a1c'],moon:1},
{id:'hunt',badge:'ride-hunt',name:'Last Lantern',seat:['#1b2030','#8f6a2c'],wall:'#6d6353',light:[3.4,2.1,.95],hemi:'#ffb870',key:'#ffb060',band:'#7a0f12',sky:['#030407','#0a0d14','#1c1a22']},
{id:'zero',badge:'ride-zero',name:'Platform Zero',seat:['#1d4639','#c9b78c'],wall:'#b9bba9',light:[2.7,3.2,3.0],hemi:'#cfe6dc',key:'#e6fff4',band:'#1d4639',sky:['#04080a','#0a171a','#1d3236']},
/* shop: sold for tickets, every one needs its line in ITEMS (shop.js). mark: the picture woven into the seats, see MARK */
{id:'blossom',shop:1,name:'Blossom Express',seat:['#b8587c','#ffe3ec'],mark:'petal',rug:'#7d2f4e',wall:'#f4e3e2',light:[3.4,2.7,2.5],hemi:'#ffe0e4',key:'#ffd9dc',band:'#d8648e',sky:['#1b1033','#6b3565','#f0a0b8']},
{id:'tide',shop:1,name:'Deep Tide',seat:['#0f4a5c','#7fe0e6'],mark:'wave',rug:'#0d3b52',wood:'#3f6f74',wall:'#cfe3e0',light:[1.9,3.0,3.2],hemi:'#bfeaf0',key:'#d6f6ff',band:'#12708a',sky:['#02101f','#06304a','#1a6a7a']},
{id:'aurora',shop:1,name:'Northern Lights',seat:['#1d2f52','#8effc9'],mark:'flake',rug:'#1c3a4c',wall:'#dfe8ea',light:[2.6,3.0,3.0],hemi:'#d4f2ee',key:'#e6fff8',band:'#2a9c82',sky:['#04122b','#0f5a56','#2b8a6c'],moon:1},
{id:'arcade',shop:1,name:'Arcade',seat:['#2b1450','#ff5fc8'],mark:'pixel',rug:'#45107a',wood:'#41306e',wall:'#4d3f78',light:[3.3,1.3,3.4],hemi:'#d9a8ff',key:'#ffb0f0',band:'#ff3d9a',sky:['#0d0326','#4a0f6b','#a83468']},
{id:'royal',shop:1,name:'Royal Night',seat:['#4a1f6e','#f2c75c'],mark:'crown',rug:'#3a1658',wood:'#5c2f24',wall:'#efe2cc',light:[3.4,2.7,1.7],hemi:'#ffe6c0',key:'#ffe0b0',band:'#c99a34',sky:['#0b0620','#2a1650','#7a4a7a'],moon:1}
];
/* the pictures on the seats of the styles from the shop, 128 by 128 and repeated */
const MARK={
 petal(x){[[34,38,17],[98,100,17],[96,30,9],[30,98,9]].forEach(([a,b,r],j)=>{for(let i=0;i<5;i++){const u=i*Math.PI*.4+j*.5;x.beginPath();x.ellipse(a+Math.cos(u)*r*.58,b+Math.sin(u)*r*.58,r*.50,r*.34,u,0,7);x.fill()}})},
 wave(x){x.lineWidth=2.2;for(let j=0;j<4;j++)for(let i=-1;i<5;i++)for(let k=0;k<3;k++){x.beginPath();x.arc(i*32+(j%2?16:0),j*32+34,15-k*5,Math.PI,0);x.stroke()}},
 flake(x){x.lineWidth=1.8;x.lineCap='round';[[34,36,19],[98,100,19],[98,32,10],[32,100,10]].forEach(([a,b,r])=>{for(let i=0;i<6;i++){const u=i*Math.PI/3,c=Math.cos(u),s=Math.sin(u),L=(q,w,p,v)=>{x.beginPath();x.moveTo(a+c*q-s*w,b+s*q+c*w);x.lineTo(a+c*p-s*v,b+s*p+c*v);x.stroke()};L(0,0,r,0);L(r*.5,0,r*.78,r*.24);L(r*.5,0,r*.78,-r*.24)}})},
 pixel(x){const P=['..#.....#..','...#...#...','..#######..','.##.###.##.','###########','#.#######.#','#.#.....#.#','...##.##...'];[[17,20],[81,84]].forEach(([a,b])=>P.forEach((r,j)=>[...r].forEach((k,i)=>{if(k==='#')x.fillRect(a+i*3,b+j*3,3,3)})));[[94,34],[30,98]].forEach(([a,b])=>{x.fillRect(a-6,b-2,12,4);x.fillRect(a-2,b-6,4,12)})},
 crown(x){[[34,38],[98,102]].forEach(([a,b])=>{x.beginPath();x.moveTo(a-17,b+10);x.lineTo(a-19,b-9);x.lineTo(a-9,b);x.lineTo(a,b-14);x.lineTo(a+9,b);x.lineTo(a+19,b-9);x.lineTo(a+17,b+10);x.fill();x.fillRect(a-17,b+12,34,3)});[[98,36],[34,100]].forEach(([a,b])=>{x.beginPath();x.moveTo(a,b-11);x.lineTo(a+7,b);x.lineTo(a,b+11);x.lineTo(a-7,b);x.fill()})}
};
const hasStyle=(q,badges)=>q.shop?!!(window.P12Shop&&P12Shop.has('ride-'+q.id)):!q.badge||!!badges[q.badge];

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
@media(max-width:640px){.mt-top{flex-wrap:wrap;gap:8px;padding-left:12px;padding-right:12px}.mt-line{width:100%;padding:10px 14px 12px}.mt-btns{width:100%;gap:6px}.mt-b,.mt-btns .ch-b{padding:0 10px}.mt-btns .vc{gap:6px}.mt-btns .vc-mic span{display:none}.mt-btns .vc-mic{padding:0 11px}.mt-say{padding:14px 16px 16px}.mt-say p{font-size:17px}.mt-ch button kbd{display:none}.mt-card>div{padding:20px 18px}}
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

/* ================= THE CARRIAGE ================= */
/* paint and materials of the carriage real/ride.bin: [colour, roughness, metal, tile, repeats a metre, relief] */
const CL=18.5,CW=1.85,CH=2.65,DOORS=[-6.6,0,6.6],DW=.82;/* the same sizes as the script that makes real/ride.bin. The middle of each door, and half its width */
const PAINT=S=>({floor:['#8a5a34',.27,0,4,.55,.30],runner:[S.rug||S.seat[0],.96,0,6,2.2,.45],wall:[S.wall,.5,0,0,1.6,.05],ceil:['#f0e2c6',.55,0,0,1.4,.05],wood:[S.wood||'#96602f',.30,0,3,1.1,.16],dark:['#643c22',.34,0,3,1.1,.16],brass:['#eebc62',.27,.62,5,2,.05],seat:['#808080',.9,0,2,6,.22],pipe:['#c9a157',.55,0,2,6,.2],curtain:[S.rug||S.seat[0],.92,0,2,5,.35],
  grille:['#1c1511',.7,0,0,2,.1],rubber:['#1b1a1a',.62,0,0,4,.1],door:[S.wood||'#96602f',.28,0,3,1.1,.16],doorL:[S.wood||'#96602f',.28,0,3,1.1,.16],doorR:[S.wood||'#96602f',.28,0,3,1.1,.16],leather:['#7a4826',.5,0,0,3,.25],plast:['#26282c',.35,0,0,3,.06],red:['#b3231c',.3,0,0,2,.03],print:['#e2d8c0',.6,0,0,2,.03],light:['#ffffff',.5],shade:['#ffc98e',.5]});
const BRIGHT=3.23,LIFT=1.5;/* what white in real/ride_lm.webp stands for. Printed by the script that makes it */

/* ================= THE RIDE ================= */
let open=null;
function start(ctx){
  if(open)return true;if(!T||!T.CapsuleGeometry||!window.P12Real||!window.P12Passengers)return false;
  let cv=$('canvas'),R=null,ready=false,easy=0,covered=false,exposure=1.14;
  /* gl.js replaces the renderer and its canvas whenever the browser takes the graphics away. R is null until the next one is there, and the ride waits. */
  const gfx=window.P12GL({canvas:cv,opts:{antialias:true,powerPreference:'high-performance'},down(){R=null},up(r,c){R=r;cv=c;if(ready)dress()}});
  if(!gfx||!gfx.R||!gfx.R.capabilities.isWebGL2){if(gfx)gfx.stop();return false}
  if(!document.getElementById('mtCss')){const s=$('style');s.id='mtCss';s.textContent=css;document.head.appendChild(s)}
  const touch=matchMedia('(pointer:coarse)').matches,badges=ctx.badges(),owned=STYLES.filter(q=>hasStyle(q,badges)),ST=owned.find(q=>q.id===ctx.style)||STYLES[0];
  seed=7;const reduce=ctx.reduce,back=document.activeElement;
  const root=$('div','mt');root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','The Last Train, a first-person train ride');
  const fade=$('div','fade'),tags=$('div'),topB=$('div','mt-top'),line=$('div','mt-line'),btns=$('div','mt-btns'),hint=$('div','mt-hint'),say=$('div','mt-say');say.hidden=true;hint.setAttribute('aria-live','polite');
  const dot=$('div','mt-dot'),act=$('button','mt-act','<kbd>E</kbd><span></span>'),stickE=$('div','mt-stick','<i></i>'),bNext=$('button','mt-b','Next stop'),bTick=$('button','mt-b'),bQuit=$('button','mt-b','Leave');
  /* the drop-down menu (train-menu.js). Leave stays last in the row: yoru.js counts on it. slot: chat and voice on touch screens */
  const slot=$('div'),menu=window.P12Menu?window.P12Menu({root,btn:'mt-b',touch:matchMedia('(pointer:coarse)').matches,settings:ctx.settings,busy:()=>!!card||frozen||ended,lock:()=>lock()}):null;slot.style.display='contents';
  if(menu){menu.top.append(bTick);btns.append(bNext,slot,menu.el,bQuit)}else btns.append(bNext,bTick,bQuit);topB.append(line,btns);dot.hidden=act.hidden=stickE.hidden=true;root.append(cv,tags,dot,fade,topB,hint,act,stickE,say);document.body.appendChild(root);
  line.innerHTML='<div class="now"><span id="mtNow"></span><span class="j" id="mtJ"></span></div><div class="mt-dots"><b id="mtBar"></b>'+STOPS.map(()=>'<i></i>').join('')+'</div>';
  const nowE=line.querySelector('#mtNow'),jE=line.querySelector('#mtJ'),bar=line.querySelector('#mtBar'),dots=[...line.querySelectorAll('i')];

  /* ---- scene ---- */
  const X=window.P12Real(T,{low:!ctx.high,style:ST,lamp:[1,.765,.47],hw:CW,ch:CH,hl:CL/2,step:F,win:[[2.08,1.07],[4.52,1.07],[8.335,.68],[.41,.27],[6.19,.27],[7.01,.27]],winY:[1.50,.53],doors:[6.6,DW-.06]}),PPL=window.P12Passengers(T,X);M=X.std;let drop=null,loaded=false;
  const sc=new T.Scene();sc.background=C('#0a1420');const cam=new T.PerspectiveCamera(70,1,.05,1200);cam.rotation.order='YXZ';
  const city=X.outside(),pace=X.pace(city,p=>{if(R&&ready){R.setPixelRatio(p);size()}});
  /* everything a new renderer needs. The picture of the city and the reflections live on the graphics card only, so they are made again. */
  function dress(){pace.use();R.setPixelRatio(pace.pixels);R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=exposure;city.lost();if(loaded)drop=X.probe(R,sc,0);easy=performance.now()/1000+3;if(ready)size()}
  dress();
  /* the seat cover: a woven check in the colours of the train's style */
  const [qc,qx]=cvs(512,512);{const k=64;qx.fillStyle=ST.seat[0];qx.fillRect(0,0,512,512);for(let y=0;y<8;y++)for(let x=0;x<8;x++){qx.fillStyle=(x+y)%2?'rgba(255,255,255,.02)':'rgba(0,0,0,.04)';qx.fillRect(x*k,y*k,k,k);if(!ST.paw&&!ST.lily&&!ST.mark&&(x+y)%2===0){qx.fillStyle=ST.seat[1];qx.beginPath();qx.moveTo(x*k+32,y*k+27);qx.lineTo(x*k+37,y*k+32);qx.lineTo(x*k+32,y*k+37);qx.lineTo(x*k+27,y*k+32);qx.fill()}}
    qx.fillStyle='rgba(8,10,12,.20)';qx.fillRect(0,0,512,512);
    qx.scale(4,4);if(ST.lily){qx.strokeStyle=ST.seat[1];qx.lineWidth=1.3;qx.lineCap='round';[[34,44],[98,104]].forEach(([a,b])=>{for(let i=0;i<9;i++){const an=-Math.PI/2+(i-4)*.36,r=19+(i%2)*5;qx.beginPath();qx.moveTo(a,b);qx.quadraticCurveTo(a+Math.cos(an)*r*.9,b+Math.sin(an)*r*1.25,a+Math.cos(an)*r*1.25-Math.sign(i-4)*5,b+Math.sin(an)*r*.55);qx.stroke()}qx.beginPath();qx.moveTo(a,b);qx.lineTo(a+2,b+20);qx.stroke()})}
    if(ST.mark){qx.fillStyle=qx.strokeStyle=ST.seat[1];qx.globalAlpha=.8;MARK[ST.mark](qx);qx.globalAlpha=1}
    if(ST.paw){qx.fillStyle=ST.seat[1];[[34,40],[98,100]].forEach(([a,b])=>{qx.beginPath();qx.ellipse(a,b,11,9,0,0,7);qx.fill();[[-13,-9],[-5,-17],[5,-17],[13,-9]].forEach(([i,j])=>{qx.beginPath();qx.arc(a+i,b+j,4.4,0,7);qx.fill()})})}}
  const cloth=tex(qc,1,1),mats={trim:M('#54301b',.4),metal:M('#eebc62',.28,.62),rubber:M('#1b1d20',.65)};
  const CARS=[-F,0,F],each=f=>CARS.forEach(c=>[-1,1].forEach(s=>f(c,s)));
  /* the carriage arrives from its file, and then stands three times in a row */
  function fit(c){const dress=k=>X.surface(c,PAINT(ST),{seat:cloth,seatS:1.25,slide:k,glow:ST.light}),a=dress(0),b=dress(1);
    CARS.forEach(z=>X.stand(sc,c,z,k=>k==='doorR'?b:a))}
  const key=new T.DirectionalLight(C(ST.key),.45);key.position.set(.7,5,1.1);key.layers.enable(2);sc.add(key,key.target);
  /* the closed doors at both ends of the train, with a window onto the track */
  [-1,1].forEach(e=>{const z=e*(F+CL/2+.002),s=new T.Shape(),h=new T.Path(),dm=M('#96602f',.32),g=new T.Group();s.moveTo(-.92,0);s.lineTo(.92,0);s.lineTo(.92,2.3);s.lineTo(-.92,2.3);s.closePath();h.moveTo(-.3,1.05);h.lineTo(-.3,1.85);h.lineTo(.3,1.85);h.lineTo(.3,1.05);h.closePath();s.holes.push(h);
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
  {const g=new T.Group(),am=ads.map(d=>{const[k,x]=cvs(800,128),w=x.createLinearGradient(0,0,800,0);w.addColorStop(0,'#d9c08c');w.addColorStop(.5,'#ecdcb4');w.addColorStop(1,'#d2b780');x.fillStyle=w;x.fillRect(0,0,800,128);x.fillStyle=d[3];x.fillRect(0,0,150,128);x.fillStyle='#f0dfb4';x.beginPath();x.arc(75,64,38,0,7);x.fill();x.fillStyle=d[3];x.font='600 44px '+JF;x.textAlign='center';x.fillText(d[1][0],75,80);x.textAlign='left';x.strokeStyle=d[3];x.lineWidth=3;x.strokeRect(9,9,782,110);
    x.font='700 42px Georgia,"Times New Roman",serif';x.fillText(d[0],174,58);x.font='italic 400 26px Georgia,"Times New Roman",serif';x.fillStyle='#3a2a1c';x.fillText(d[2],174,98);x.font='500 28px '+JF;x.textAlign='right';x.fillText(d[1],772,56);return X.paper(tex(k))});let n=0;
    each((c,s)=>[-3.3,3.3].forEach(z=>[-1.25,0,1.25].forEach(o=>{const p=new T.Mesh(new T.PlaneGeometry(1.108,.173),am[(n++*3+(c>0?1:0))%am.length]);p.rotation.y=-s*Math.PI/2;p.position.set(s*(CW-.0535),2.30,c+z+o);g.add(p)})));sc.add(bake(g))}
  /* framed travel posters at both ends of every carriage */
  {const P=[['Lantern Street','#16324f','#f2b04a'],['Harbour Terminus','#123c3a','#ef7f4d'],['Night Express','#3a1730','#f4d28a'],['Garden Road','#23401f','#f0c765']].map(([n,a,b],i)=>{const[k,x]=cvs(256,348),g=x.createLinearGradient(0,0,0,348);g.addColorStop(0,a);g.addColorStop(.62,b);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,256,348);x.fillStyle='#fbeecb';x.beginPath();x.arc(i%2?74:184,92,34,0,7);x.fill();
      x.fillStyle=a;x.beginPath();x.moveTo(0,232);for(let q=0;q<=256;q+=8)x.lineTo(q,196-26*Math.sin(q*.021+i*1.7)-12*Math.sin(q*.06+i));x.lineTo(256,270);x.lineTo(0,270);x.fill();x.strokeStyle='#fbeecb';x.lineWidth=3;x.beginPath();x.moveTo(0,262);x.lineTo(256,236);x.stroke();x.save();x.translate(60,246);x.rotate(-.101);x.fillStyle='#8f2a22';for(let q=0;q<4;q++){x.fillRect(q*46,-20,43,20)}x.fillStyle='#ffe9ae';for(let q=0;q<16;q++)x.fillRect(4+q*11.4,-15,7,7);x.restore();
      x.fillStyle='#f3e4bd';x.fillRect(0,286,256,62);x.fillStyle=a;x.textAlign='center';x.font='700 25px Georgia,"Times New Roman",serif';x.fillText(n,128,326);return X.paper(tex(k))}),g=new T.Group();let i=0;CARS.forEach(c=>[-1,1].forEach(e=>[-1,1].forEach(s=>{const p=new T.Mesh(new T.PlaneGeometry(.338,.458),P[i++%4]);p.position.set(s*1.34,1.50,c+e*(CL/2-.0575));p.rotation.y=e>0?Math.PI:0;g.add(p)})));sc.add(bake(g))}
  /* which carriage this is, over each gangway */
  CARS.forEach((c,i)=>[-1,1].forEach(e=>{const[k,x]=cvs(512,96);x.fillStyle='#0c1118';x.fillRect(0,0,512,96);x.textAlign='center';x.fillStyle='#fff';x.font='600 46px '+EF;x.fillText(['Front carriage','Middle carriage','Rear carriage'][i],256,64);const p=new T.Mesh(new T.PlaneGeometry(.80,.15),new T.MeshBasicMaterial({map:tex(k)}));p.position.set(0,2.33,c+e*(CL/2-.063));p.rotation.y=e>0?Math.PI:0;sc.add(p)}));
  /* hanging straps, which swing with the train: one draw call for all of them */
  const SP=[];each((c,s)=>{for(let z=-8.6;z<=8.7;z+=.43)if(!DOORS.some(d=>Math.abs(z-d)<.62))SP.push([s*1.02,c+z])});
  const sg=new T.Group(),hm=M('#7a4826',.5);{const a=new T.Mesh(new T.BoxGeometry(.024,.17,.004),hm);a.position.y=-.085;const lp=new T.Mesh(new T.TorusGeometry(.0165,.0035,4,10),hm);lp.rotation.y=Math.PI/2;const b=new T.Mesh(new T.BoxGeometry(.032,.028,.015),hm);b.position.y=-.172;const q=new T.Mesh(new T.TorusGeometry(.046,.0068,7,22),hm);q.position.y=-.228;sg.add(a,lp,b,q)}
  const straps=new T.InstancedMesh(bake(sg).children[0].geometry,M('#7a4826',.5),SP.length);straps.frustumCulled=false;sc.add(straps);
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
  const person=c=>{const p={c,state:'away',sit:0,walk:0,path:[],root:new T.Group()};
    const b=$('button','mt-tag'+(c.secret?' sec':''),'<span></span>');b.hidden=true;b.onclick=()=>goTalk(p);tags.appendChild(b);p.tag=b;p.lab=b.firstChild;return p},people=CAST.concat(secret||[]).map(person);
  function model(p){if(p.st)return p;Object.assign(p,PPL.person(p.c.id));p.root.visible=false;sc.add(p.root);return p}
  /* somebody beyond the doors is seen through the glass, so they are drawn into the picture of the city too (layer 2) */
  function beyond(p){const on=Math.abs(p.root.position.x)>CW-.17;if(p.out===on)return;p.out=on;p.root.traverse(e=>on?e.layers.enable(2):e.layers.disable(2))}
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
  function endTalk(){const p=talk.p,c=p.c;if(node.keep!=null&&got[c.id]!==0){const k=val(node.keep),nw=got[c.id]==null;got[c.id]=k;if(nw&&!ctx.preview&&ctx.did)ctx.did('talk');const id=c.id+k;if(!c.secret&&!heard.has(id)){heard.add(id);fresh++;ctx.save([...heard])}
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
  function list(end){return '<ul>'+CAST.concat(people.map(p=>p.c).filter(c=>c.secret&&f.met[c.id])).map(c=>{const k=got[c.id],m=k!=null;const sub=m?'“'+c.keep[k]+'”':c.on>stop?'Gets on at '+STOPS[c.on][0]+'.':(end||c.off<=stop&&phase!=='intro')?'Got off at '+STOPS[c.off][0]+(f.met[c.id]?' before you finished talking.':' before you talked.'):f.met[c.id]?'Not finished talking yet.':"On the train now. You haven't talked yet.";
    return `<li class="${m?'yes':'no'}"><span class="mt-st" aria-hidden="true">${c.secret?'★':m||f.met[c.id]?c.age:'?'}</span><span><b>${m||f.met[c.id]?nm(c):c.who} <small>${c.stage}</small></b>${sub}</span></li>`}).join('')+'</ul>'}
  function showCard(html,acts,close){hideCard();if(menu)menu.close();relock=locked()||relock;if(locked())document.exitPointerLock();for(const k in keys)keys[k]=false;stick=null;stickE.hidden=true;act.hidden=true;paused=true;card=$('div','mt-card');const d=$('div','',html);const r=$('div','row2');acts.forEach(([t,fn,go])=>{const b=$('button','mt-b'+(go?' go':''));b.textContent=t;b.onclick=fn;r.appendChild(b)});d.appendChild(r);card.appendChild(d);card.close=close;root.appendChild(card);[topB,tags,say].forEach(e=>e.inert=true);const g=r.querySelector('.go');g&&g.focus({preventScroll:true})}
  function hideCard(){if(!card)return;card.remove();card=null;paused=false;[topB,tags,say].forEach(e=>e.inert=false)}
  const resume=()=>{hideCard();root.focus({preventScroll:true});grab()};
  bTick.onclick=()=>showCard('<h2>Your ticket</h2><p class="lead">Everyone you talk to leaves you with something. Each passenger can say one of two things, depending on how you talk to them.</p>'+list(false),[['Back to the ride',resume,1]],resume);
  bQuit.onclick=()=>showCard('<h2>Leave the train?</h2><p class="lead">This ride ends here. Everything passengers have told you stays saved.</p>',[['Keep riding',resume,1],['Leave the train',()=>close()]],resume);
  bNext.onclick=()=>{if(phase==='cruise'){skip=true;bNext.disabled=true}};
  function ending(){ended=true;const n=CAST.filter(c=>got[c.id]!=null).length;const h=n===CAST.length?'You met everyone':n?'End of the line':'A quiet ride';
    showCard(`<h2>${h}</h2><p class="lead">${n===CAST.length?'Sixteen people, from six to eighty-one, and you talked to all of them.':n?`You talked to ${n} of ${CAST.length} passengers tonight.`:'You reached the harbour without a word. Some nights are like that.'} You have now heard ${heard.size} of the ${TOTAL} things they can tell you${fresh?`, ${fresh} of them new`:''}.${heard.size<TOTAL?' Ride again and answer differently to hear the rest.':''}</p>`+list(true),[['Ride again',()=>{const c2=Object.assign({},ctx,{heard:[...heard],preview:null});const oc=ctx.onClose;ctx.onClose=()=>{};close(true);ctx.onClose=oc;start(c2)},1],['Back to Platform 12',()=>close()]],null)}

  /* ---- train movement and stops ---- */
  function setPhase(p){phase=p;pt=0;
    if(p==='accel'){doorsTo=0;appear();head('Next stop',STOPS[stop+1])}
    if(p==='cruise'){skip=false;bNext.disabled=false}
    if(p==='near'){pDist=dist+V*3.6+V*6/2;sign(stop+1);pf.visible=true;people.filter(q=>q.c.on===stop+1&&!q.c.secret).forEach(q=>{model(q);q.state='wait';q.root.visible=true;q.door=doorFor(q.c.z)});bNext.disabled=true}
    if(p==='brake'){d0=dist;ctx.play(784,0,.5,.05,'triangle');ctx.play(659,.25,.7,.05,'triangle');head('Arriving at',STOPS[stop+1])}
    if(p==='dwell'){stop++;head('Now at',STOPS[stop]);doorsTo=1;moved=false;[784,988,1175].forEach((q,i)=>ctx.play(q,i*.14,.4,.04,'triangle'));tick()}
    bNext.hidden=!/cruise|accel|near/.test(p);bNext.disabled=p!=='cruise'}
  /* hold: an add-on stops the train between two stations (live.hold). kept: how long it had been cruising */
  let hold=false,kept=0;let doorsTo=0,moved=false,flick=0;
  /* a secret passenger is simply there when the train pulls out. The lights flicker, and that is the only sign. */
  function sudden(q){seatNow(q);flick=1.6;ctx.play(196,.2,1.6,.05,'sine');ctx.play(293,.5,1.6,.04,'sine');setHint('The lights flicker. Was that seat empty before?',5)}
  /* one of them, called by the creator for the whole train (spawn.js). False: not possible at this moment */
  function guest(id){const s=SECRET.find(c=>c.id===id);if(!s||ended)return true;if(solo||frozen||live.away||talk||paused||phase==='intro')return false;
    let q=people.find(p=>p.c.secret&&p.c.id===id);if(q&&q.state==='seat')return true;
    /* a seat nobody has or will have. The search starts at the same place for everybody, so friends usually find them in the same seat */
    const seat=SEATS.filter(a=>Math.abs(a.z)>F-6.5&&!taken(a)&&!(me.sit&&me.sit.s===a.s&&me.sit.z===a.z)&&!CAST.some(c=>c.side===a.s&&Math.abs(c.z-a.z)<.6)&&!people.some(p=>p.c.secret&&p!==q&&p.c.side===a.s&&Math.abs(p.c.z-a.z)<.6))[SECRET.indexOf(s)*3];if(!seat)return false;
    if(!q){q=person({...s,secret:true,name:val(s.name)});people.push(q)}Object.assign(q.c,{on:stop,off:stop+2,side:seat.s,z:seat.z});label(q);sudden(q);return true}
  function appear(){people.forEach(q=>{if(!q.c.secret)return;if(q.state==='away'&&stop===q.c.on)sudden(q)
    else if(q.state==='seat'&&stop>=q.c.off&&!talk){q.state='gone';q.root.visible=false;flick=.8;ctx.play(233,.1,1.2,.04,'sine')}})}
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
    else if(phase==='hbrake'){const u=clamp(pt/6,0,1);v=V*(1-smooth(u));dist+=v*dt;if(u>=1){v=0;setPhase('held')}}
    else if(phase==='held'){v=0;if(!hold)setPhase('pull')}
    else if(phase==='pull'){v=V*smooth(pt/6);dist+=v*dt;if(pt>=6){setPhase('cruise');pt=kept}}
    else if(phase==='cruise'&&hold){kept=pt;setPhase('hbrake')}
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
    if(!/hbrake|held|pull/.test(phase))bar.style.width='calc('+((stop+(phase==='accel'?.1:phase==='cruise'?.12+.7*Math.min(1,pt/70):phase==='near'?.82:phase==='brake'?.85+.15*pt/6:0))/(STOPS.length-1)*100)+'% - 8px)';
    ctx.rumble(v/V*.8)}
  /* rails: a soft double knock, faster with speed */
  let clack=0;function rails(dt){clack+=v*dt;if(clack>19){clack-=19;ctx.play(85,0,.09,.05,'sine');ctx.play(70,.13,.1,.04,'sine')}}

  /* ---- walking and camera ---- */
  let frozen=false,solo=false;/* an add-on can hold the player still, or empty the train for a while: see live below */
  /* emotes (emotes.js). The ride works the same without them */
  let E=null;try{E=window.P12Emotes&&window.P12Emotes.attach({T,people:PPL,scene:sc,camera:cam,root,bar:menu?menu.bar:btns,btn:'mt-b',touch,reduce,uid:ctx.uid,look:ctx.look,ceil:CH,half:CW-.72,
    fits:(x,z)=>{const lz=Math.abs(z-CARS.reduce((a,c)=>Math.abs(c-z)<Math.abs(a-z)?c:a));return Math.abs(z)<END&&Math.abs(x)<(lz>CL/2-.35?.5:CW-.3)&&Math.hypot(x,lz-3.3)>.14},
    me:()=>({x:me.sit?seatX(me.sit.s):me.x,z:me.z,y:me.y,yaw:lookQ.yaw,sit:!!me.sit,seat:me.sit&&me.sit.s*Math.PI/2,speed:me.speed}),stand,can:()=>!paused&&!talk&&!frozen&&(!solo||!!live.hunt)&&!ended&&!(live.chat&&live.chat.open),hunt:()=>!!live.hunt,crowd:()=>people.filter(p=>p.st&&p.root.visible&&/seat|stand/.test(p.state)),
    now:()=>live.now?live.now():Date.now(),audio:ctx.sfx,play:ctx.play,locked:()=>locked(),tell:setHint})}catch(e){console.warn('Platform 12: no emotes',e)}
  const hv=new T.Vector3();let bob=0,cy=-.32,cpit=-.08,target=null;
  /* which way the rider wants to go, from the keys or the stick. An add-on that takes them somewhere else reads it too */
  function axes(){let a=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),b=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),run=keys.ShiftLeft||keys.ShiftRight;if(stick){a=-stick.y;b=stick.x;run=Math.hypot(a,b)>.95}return{a,b,run}}
  function walk(dt){let {a,b,run}=axes();
    const l=Math.hypot(a,b);if(l>1){a/=l;b/=l}
    if(me.sit){if(l>.3&&!paused&&!frozen)stand();else{me.speed=0;return}}
    const w=paused||frozen?0:run?3.7:2.2,sn=Math.sin(lookQ.yaw),cs=Math.cos(lookQ.yaw),k=Math.min(1,dt*12);me.vx=lerp(me.vx,(-sn*a+cs*b)*w,k);me.vz=lerp(me.vz,(-cs*a-sn*b)*w,k);
    const ox=me.x,oz=me.z,stuck=!free(me.x,me.z);if(stuck||free(me.x+me.vx*dt,me.z))me.x=clamp(me.x+me.vx*dt,.26-CW,CW-.26);else me.vx=0;if(free(me.x,me.z+me.vz*dt))me.z+=me.vz*dt;else if(stuck)me.x+=(0-me.x)*Math.min(1,dt*6);else me.vz=0;
    people.forEach(p=>{if(p.state!=='stand')return;const dx=me.x-p.root.position.x,dz=me.z-p.root.position.z,q=Math.hypot(dx,dz)||1;if(q<.45){me.x+=dx/q*(.45-q);me.z+=dz/q*(.45-q)}});
    me.speed=Math.hypot(me.x-ox,me.z-oz)/Math.max(dt,.001);bob+=dt*me.speed*3.4;
    if(me.y>0||me.vy>0){me.vy-=8*JH/JUMP/JUMP*dt;me.y+=me.vy*dt;if(me.y<=0)me.y=me.vy=0}}
  const jump=()=>{if(live.away)return live.away.jump();if(!paused&&!frozen&&!talk&&!me.sit&&!me.y)me.vy=4*JH/JUMP};
  function sitAt(q){me.sit=q;me.x=q.s*(CW-.80);me.z=q.z;me.y=me.vy=0;lookQ.yaw=q.s*Math.PI/2;lookQ.pitch=-.05;ctx.play(170,0,.12,.05)}
  function stand(){me.x=me.sit.s*(CW-.82);me.z=me.sit.z;me.sit=null}
  /* what E would do right now: the person or thing you are facing, or else the nearest free seat */
  function facing(){if(live.away)return paused||ended?null:live.away.act();if(live.hunt&&!paused&&!frozen&&!ended)return live.hunt.act();if(talk||paused||ended||frozen||solo||(E&&E.busy))return null;const sn=-Math.sin(lookQ.yaw),cs=-Math.cos(lookQ.yaw);let b=null,bs=1e9;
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
  const look=(dx,dy,k)=>{if(E&&E.look(dx*k,dy*k))return;lookQ.yaw-=dx*k;lookQ.pitch=clamp(lookQ.pitch-dy*k,-1.25,1.2)},locked=()=>document.pointerLockElement===cv;
  function lock(){try{const q=cv.requestPointerLock&&cv.requestPointerLock();if(q&&q.catch)q.catch(()=>{})}catch(e){}}
  cv.onpointerdown=e=>{if(paused)return;if(talk){advance();return}if(e.pointerType==='mouse'){if(locked()){if(target&&target.t!=='Sit here'&&target.t!=='Stand up')target.go();return}lock();drag={id:e.pointerId,x:e.clientX,y:e.clientY};return}
    try{cv.setPointerCapture(e.pointerId)}catch(x){}if(e.clientX<innerWidth*.45&&sid===null){sid=e.pointerId;sx0=e.clientX;sy0=e.clientY;stick={x:0,y:0};stickE.style.left=sx0+'px';stickE.style.top=sy0+'px';stickE.firstChild.style.transform='';stickE.hidden=false}else drag={id:e.pointerId,x:e.clientX,y:e.clientY}};
  const mv=e=>{if(paused||talk||frozen)return;if(locked()){if(skipM>0){skipM--;return}look(clamp(e.movementX,-200,200),clamp(e.movementY,-200,200),.0023);return}
      if(stick&&e.pointerId===sid){let x=(e.clientX-sx0)/48,y=(e.clientY-sy0)/48;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick={x,y};stickE.firstChild.style.transform=`translate(${x*42}px,${y*42}px)`;return}
      if(drag&&e.pointerId===drag.id){look(e.clientX-drag.x,e.clientY-drag.y,.0045);drag.x=e.clientX;drag.y=e.clientY}},
    up=e=>{if(e.pointerId===sid){sid=null;stick=null;stickE.hidden=true}if(drag&&e.pointerId===drag.id)drag=null},
    lk=()=>{dot.hidden=!locked();skipM=2;if(!locked()&&!paused&&!talk&&!touch&&!(live.chat&&live.chat.open)&&!(menu&&menu.open_))setHint('Click the train to look around again.',5)};
  const L=[[window,'pointermove',mv],[window,'pointerup',up],[window,'pointercancel',up],[document,'pointerlockchange',lk]];L.forEach(([o,n,g])=>o.addEventListener(n,g));
  /* capture phase, so the site's own shortcuts stay quiet during a ride */
  const kd=ev=>{if(live.away&&!card&&!(live.chat&&live.chat.open)&&live.away.key(ev)){ev.preventDefault();ev.stopImmediatePropagation();return}if(live.chat&&live.chat.key(ev,!card&&!talk&&!frozen&&(!solo||!!live.hunt))){blur();return}if(!card&&!talk&&live.voice&&live.voice.key(ev,true)){ev.stopImmediatePropagation();return}if(!card&&!talk&&E&&E.key(ev,!frozen&&(!solo||!!live.hunt))){ev.stopImmediatePropagation();return}if(ev.ctrlKey||ev.metaKey||ev.altKey)return;ev.stopImmediatePropagation();const k=ev.key.toLowerCase();if(!card&&menu&&menu.key(ev))return;
    if(k==='tab'){const b=[...(card||root).querySelectorAll('button,input')].filter(x=>!x.disabled&&!x.closest('[hidden]')&&!x.closest('[inert]'));if(b.length){ev.preventDefault();const i=b.indexOf(document.activeElement);b[(i+(ev.shiftKey?-1:1)+b.length)%b.length].focus()}return}
    if(k==='escape'){if(card){card.close&&card.close()}else if(talk){advance()}else bQuit.click();return}
    if(card)return;if(live.spawn&&live.spawn.key&&live.spawn.key(ev))return;
    if(talk){if(/^[1-9]$/.test(k)){if(!waitC)lineDone();else{const b=say.querySelectorAll('.mt-ch button kbd')[+k-1];b&&b.parentElement.click()}}else if((k===' '||k==='enter')&&!waitC){ev.preventDefault();lineDone()}else if(/^arrow(up|down)$/.test(k)){ev.preventDefault();const b=[...say.querySelectorAll('.mt-ch button')],i=b.indexOf(document.activeElement);b.length&&b[(i+(k==='arrowdown'?1:-1)+b.length)%b.length].focus()}return}
    if(/^(Key[WASD]|Arrow|Shift)/.test(ev.code)){keys[ev.code]=true;if(/^Arrow/.test(ev.code))ev.preventDefault();return}
    const ob=ev.target&&ev.target.closest&&ev.target.closest('button');if(ev.repeat||(ob&&(k===' '||k==='enter')))return;
    if(ev.code==='KeyE'){if(target)target.go()}else if(ev.code==='Space'){ev.preventDefault();jump()}};
  const ku=ev=>{keys[ev.code]=false;if(live.hunt&&live.hunt.up)live.hunt.up(ev.code);if(E)E.keyup(ev);if(live.voice)live.voice.key(ev,false);ev.stopImmediatePropagation()},blur=()=>{for(const k in keys)keys[k]=false};
  addEventListener('keydown',kd,true);addEventListener('keyup',ku,true);addEventListener('blur',blur);
  function size(){if(R)R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}addEventListener('resize',size);size();ready=true;

  /* ---- loop ---- */
  let alive=true,last=0,T0=0,said=0;
  function loop(now){if(!alive)return;requestAnimationFrame(loop);const raw=last?(now-last)/1000:.016;last=now;const dt=clamp(raw,0,.05),t=now/1000;
    if(!R){ctx.rumble(0);pace.rest();for(const h of live.hooks)h(dt,t);return}
    /* a rider who got off somewhere (station.js) walks, sees and is drawn there. The train waits */
    if(live.away){ctx.rumble(0);prompt();for(const h of live.hooks)h(dt,t);if(!document.hidden&&live.away&&t>easy)pace.frame(raw*1000);else pace.rest();return}
    if(!paused){train(dt);rails(dt);walkers(dt);
      if(talk&&!waitC){typed+=dt*46;const n=Math.floor(typed);if(n>=full.length)lineDone();else{say.querySelector('p').textContent=full.slice(0,n);if(n-said>4||n<said){said=n;if(/\w/.test(full[n]||''))ctx.play(talk.p.c.voice*(.94+Math.random()*.14),0,.05,.018,'triangle')}}}
      if(hintT>0){hintT-=dt;if(hintT<=0)setHint(quest)}
    }else ctx.rumble(v/V*.35);
    view(dt,t);if(E)E.view(dt);prompt();
    if(flick>0){flick-=dt;const q=flick>0&&Math.sin(t*47)+Math.sin(t*31)>.2?.35:1;flash(q,q)}
    people.forEach(p=>{if(!p.st||!p.root.visible)return;const far=Math.hypot(p.root.position.x-cp.x,p.root.position.z-cp.z);p.detail(far<3.6);if(far>30)return;const tk=talk&&talk.p===p;let tg=null;if(p.state!=='walk'&&(tk||(p.state!=='wait'&&!p.st.sleep&&Math.hypot(p.root.position.x-cp.x,p.root.position.z-cp.z)<1.5&&!talk)))tg=cam.position;beyond(p);p.pose(dt,t,p.sit,p.walk,tk&&!waitC?1:0,tg)});
    if(!reduce)swing(clamp(acc,-4,4)*.09,t,v/V);
    placeTags();for(const h of live.hooks)h(dt,t);if(E)E.frame(dt,t);if(!covered&&loaded){city.move(dist,paused?0:dt,t,v/V);cam.updateMatrixWorld();X.see(cam.position.z);city.draw(R,cam,pf.visible?sc:null);R.render(sc,cam)}
    if(!document.hidden&&loaded&&!covered&&t>T0+2&&t>easy)pace.frame(raw*1000);else pace.rest()}
  function close(again){if(!alive)return;alive=false;open=null;api.live=null;live.ends.forEach(h=>h());if(E)E.end();ctx.rumble(0);removeEventListener('keydown',kd,true);removeEventListener('keyup',ku,true);removeEventListener('blur',blur);removeEventListener('resize',size);L.forEach(([o,n,g])=>o.removeEventListener(n,g));if(locked())document.exitPointerLock();
    const kill=()=>{root.remove();sc.traverse(o=>{if(o.geometry)o.geometry.dispose();[].concat(o.material||[]).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})});X.dispose();city.dispose();if(drop)drop();gfx.stop()};
    if(again===true)kill();else{root.classList.remove('in');setTimeout(kill,600)}
    ctx.onClose();if(again!==true&&back&&back.isConnected&&back.focus)back.focus({preventScroll:true})}
  open={close};root.tabIndex=-1;tick();sign(0);pf.visible=true;pDist=0;phase='intro';head('Now at',STOPS[0]);bNext.hidden=true;paused=false;
  /* the carriage and the first passengers load while the first card is being read */
  let failed=false;const startB=()=>{const b=card&&card.querySelector('.mt-b.go');if(!b||b.dataset.go==null)return;b.disabled=!loaded&&!failed;b.textContent=loaded?'Start the ride':failed?'Try again':'The train is pulling in…'};
  function load(){failed=false;startB();Promise.all([X.tiles(),X.carriage('ride',BRIGHT*LIFT)]).then(async([,c])=>{if(!alive)return;fit(c);if(live.wait.length){await Promise.race([Promise.all(live.wait).catch(()=>{}),new Promise(k=>setTimeout(k,6000))]);if(!alive)return}const r=R;const d=r&&await X.ready(r,sc,cam,city,true);if(!alive)return;loaded=true;if(d&&R===r)drop=d;else if(R)try{drop=X.probe(R,sc,0)}catch(e){console.warn(e)}easy=performance.now()/1000+3;startB();const b=card&&card.querySelector('.mt-b.go');if(b&&document.activeElement===document.body)b.focus({preventScroll:true})}).catch(()=>{if(alive){failed=true;startB()}})}
  root.focus({preventScroll:true});
  const go=()=>{if(!loaded){if(failed)load();return}hideCard();root.focus({preventScroll:true});if(!touch){relock=false;lock()}setHint(hints,12)};
  function intro(){const rest=STYLES.filter(q=>!q.shop).length-owned.filter(q=>!q.shop).length;
    showCard(`<h2>The Last Train</h2><p class="lead">The night line from Platform 12 to the harbour. Sixteen passengers, aged 6 to 81, get on and off in three carriages. Walk up and talk to them before their stop, and each one stamps your ticket. Very rarely, somebody else is on board too.</p>
      ${ctx.online?'<p class="sm">Other riders are on this train live. They see your name, where you are, and how long you have been on board. You can chat with them, and messages are not saved. Everyone gets their own stops and passengers.</p>':''}
      <div class="mt-pc"></div>
      <dl>${touch?'<dt>Left side</dt><dd>Drag to walk</dd><dt>Right side</dt><dd>Drag to look around</dd><dt>Button</dt><dd>Talk, pick up, or sit down</dd><dt>Menu</dt><dd>Your ticket, quiz battle, emotes and settings</dd>':`<dt>W A S D</dt><dd>Walk. Hold Shift to run</dd><dt>Mouse</dt><dd>Look around. Press Esc to get your mouse back</dd><dt>E</dt><dd>Talk, pick up, or sit down</dd><dt>Space</dt><dd>Jump</dd><dt>M</dt><dd>Menu: your ticket, quiz battle, emotes and settings</dd><dt>Q</dt><dd>Emotes: wave, dance, high five and more</dd>${ctx.online?'<dt>T</dt><dd>Chat with other riders</dd>':''}`}</dl>
      ${owned.length>1?`<h3>Train style</h3><div class="mt-sty">${owned.map(q=>`<button data-sty="${q.id}" aria-pressed="${q===ST}" style="--c:${q.seat[0]}"><i></i>${q.name}</button>`).join('')}</div><p class="sm">${rest?rest+' more to find on the train.':'You have found every hidden one.'}${owned.filter(q=>q.shop).length<STYLES.filter(q=>q.shop).length?' There are more in the shop, in the city.':''}</p>`:''}
      ${ctx.creator&&ctx.scary&&!ctx.preview?`<h3>Creator only: start something</h3><div class="mt-sty"><button data-now="hunt" aria-pressed="${ctx.startAll==='hunt'||!!ctx.huntNow}" style="--c:#7a0f12"><i></i>Ghost Hour</button><button data-now="zero" aria-pressed="${ctx.startAll==='zero'||!!ctx.stationNow}" style="--c:#1c4035"><i></i>Stop at Platform 0</button></div><p class="sm">${ctx.online?'It begins soon after you board, for everybody on your train, and it counts: whoever makes it keeps the badge. During the ride, press P for the admin panel.':"It begins soon after you board. You are not online, so it is only for you and doesn't give the badge."}</p>`:''}
      ${ctx.creator?`<h3>Creator only: preview a secret passenger</h3><div class="mt-sty">${SECRET.map(q=>`<button data-pre="${q.id}" aria-pressed="${ctx.preview===q.id}" style="--c:${q.col}"><i></i>${typeof q.name==='string'?q.name:'Older you'}</button>`).join('')}</div><p class="sm">They get on within the first three stops. Previews don't give the badge.</p>`:''}`,[['Start the ride',go,1],['Not now',()=>close()]],()=>close());
    if(ctx.carriage)ctx.carriage.pick(card.querySelector('.mt-pc'));
    const again=o=>{const c2=Object.assign({},ctx,o,{heard:[...heard]}),oc=ctx.onClose;ctx.onClose=()=>{};close(true);ctx.onClose=oc;start(c2)};
    card.querySelectorAll('[data-sty]').forEach(b=>b.onclick=()=>{if(b.dataset.sty===ST.id)return;ctx.setStyle(b.dataset.sty);again({style:b.dataset.sty})});
    card.querySelectorAll('[data-now]').forEach(b=>b.onclick=()=>{const k=b.dataset.now,on=b.getAttribute('aria-pressed')!=='true';/* online it goes to the whole train, spawn.js */again({startAll:on&&ctx.online?k:null,huntNow:on&&!ctx.online&&k==='hunt',stationNow:on&&!ctx.online&&k==='zero'})});
    card.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>again({preview:ctx.preview===b.dataset.pre?null:b.dataset.pre}))}
  intro();card.querySelector('.mt-b.go').dataset.go='';load();
  /* for add-ons in their own files: the scene, what the ride is doing, and hooks called with (dt, t) before each frame is drawn */
  const live={/* spawn: what the creator starts for everybody, spawn.js */spawn:null,guest,guests:SECRET.map(c=>({id:c.id,col:c.col,name:typeof c.name==='string'?c.name:'Older you'})),T,scene:sc,camera:cam,get renderer(){return R},root,ctx,/* where add-ons put their buttons: menu in the drop-down list, slot beside it */menu:menu?menu.bar:btns,slot:menu?slot:btns,
    /* exposure: how bright the picture is. cover(true): something else fills the screen, so the train is not drawn */
    get exposure(){return exposure},set exposure(v){exposure=v;if(R)R.toneMappingExposure=v},cover(on){covered=!!on},hooks:[],/* ends: called once when the ride closes */ends:[],
    /* taken(side, z), set by an add-on: somebody it added sits there. used(side, z): a passenger or your bag is there. tell: the line of text at the bottom */
    taken:null,/* chat: the riders' chat, set by ride-live.js. frozen: lock(true) is on */chat:null,/* emotes: emotes.js, or null */emotes:E,/* voice: their voice chat (voice.js), too */voice:null,get frozen(){return frozen},used:(s,z)=>(f.bag&&s<0&&Math.abs(z-1.3)<.3)||people.some(p=>p.c.side===s&&Math.abs(p.c.z-z)<.3&&/seat|walk/.test(p.state)&&!p.leaving&&p.root.visible),tell(t,s){if(!talk&&!paused&&!solo&&!live.away)setHint(t,s)},lock(on){frozen=!!on;prompt()},
    /* alone(true): nobody on board to see or talk to, and no stop comes up. light(strips, fill): 1 is normal, 0 is off. card and resume: the ride's own pop-up */
    get solo(){return solo},alone(on){solo=!!on;people.forEach(p=>{if(!p.st)return;if(solo){if(p.root.visible){p.hid=true;p.root.visible=false}}else if(p.hid){p.hid=false;p.root.visible=true}});prompt()},
    /* hunt: Ghost Hour is on (ghosthour.js): {act, code}. wait: promises the ride waits for, six seconds at most, before the graphics are prepared: what an add-on wants to draw has to be in the scene by then. real: real.js, for its light */
    hunt:null,/* away: the rider is somewhere else, see station.js: {act, up, key, jump, code, rider, me}. hold(true) stops the train as soon as it cruises, hold(false) lets it go on. holding: it stands. busy: an add-on is about to begin, others wait */away:null,busy:false,hold(on){hold=!!on},get holding(){return phase==='held'},axes,grab(){relock=true;grab()},wait:[],real:X,people:PPL,size:{F,CL,CW,CH},light:flash,/* how much of the city outside is seen, 0 to 1 */city(k){city.seen=k},card:showCard,resume,
    me:{get x(){return me.x},set x(v){me.x=v},get y(){return me.y},get z(){return me.z},set z(v){me.z=v},get sitting(){return!!me.sit},get yaw(){return lookQ.yaw},set yaw(v){lookQ.yaw=v},get pitch(){return lookQ.pitch},set pitch(v){lookQ.pitch=v}},
    ride:{get stop(){return stop},get phase(){return phase},get moving(){return v>.05},get carriage(){return me.z<-F/2?0:me.z>F/2?2:1},get talking(){return!!talk},get paused(){return paused},get ended(){return ended},get seconds(){return Math.max(0,last/1000-T0)}}};
  api.live=live;if(ctx.extra)ctx.extra(live);
  requestAnimationFrame(n=>{T0=n/1000;loop(n);root.classList.add('in')});return true}
/* A page left open during an update holds older files than the ones it fetches next. They need not fit together, so the numbers are
   compared, and the right files fetched, before the ride opens. Raise BUILD here, in train.js, real.js and passengers.js, and after ?v= in
   index.html, all together. */
const BUILD=53;
function boarded(ctx){const old=[['P12Passengers','passengers.js'],['P12Real','real.js'],['P12Emotes','emotes.js']].filter(([n])=>!window[n]||window[n].v!==BUILD);if(!old.length)return start(ctx);
  Promise.all(old.map(([,f])=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=f+'?v='+BUILD;s.onload=ok;s.onerror=no;document.head.appendChild(s)}))).catch(()=>{}).then(()=>{let ok=false;try{ok=start(ctx)}catch(e){console.error(e)}if(!ok)ctx.onClose()});return true}
const api=window.P12Metro={open:boarded,live:null,get running(){return !!open}};
})();
