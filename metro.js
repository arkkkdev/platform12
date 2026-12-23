/* Platform 12: "The Last Train", a first-person ride where you talk with passengers of different ages.
   Self-contained: its own canvas, scene and styles. index.html loads this file the first time someone boards
   and calls P12Metro.open(ctx). ctx = {reduce, high, name, exam(), heard[], save(heard), badges() -> {id:day}, badge(id), style, setStyle(id),
   creator, online, extra(live), play(f,delay,dur,vol,type), rumble(v), onClose()}. Other riders are added by ride-live.js. It moves like the study train (train.js): W A S D, mouse, Shift, Space, E. */
(function(){
const T=window.THREE;
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};

/* ================= STORY ================= */
const STOPS=[['Platform 12','十二番線'],['Lantern Street','灯籠通り'],['Market Road','市場通り'],['University','大学前'],['Depot Gate','車庫前'],['Garden Road','花園通り'],['Harbour Terminus','終点・港']];
const F=15.6;/* one carriage to the next: z is measured from the middle of the middle carriage, and the front of the train is minus */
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
const M=(h,r,m,o)=>new T.MeshStandardMaterial(Object.assign({color:C(h),roughness:r==null?.7:r,metalness:m||0},o));
const cvs=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const tex=(c,rx,ry)=>{const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;if(rx){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry)}return window.P12GL.keep(t)};
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};const pick=a=>a[Math.floor(rnd()*a.length)];
function rbox(w,h,d,r){r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const s=new T.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:4,curveSegments:4});g.translate(0,0,-(d-2*r)/2);return g}
/* merges a group's still parts into one mesh per material, so a whole carriage is a handful of draw calls */
function bake(g){g.updateMatrixWorld(true);const by=new Map();g.traverse(o=>{if(!o.isMesh)return;const k=o.material;if(!by.has(k))by.set(k,[]);let q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.applyMatrix4(o.matrixWorld);by.get(k).push(q);});
  const out=new T.Group();by.forEach((gs,m)=>{const n=gs.reduce((a,q)=>a+q.attributes.position.count,0),p=new Float32Array(n*3),nr=new Float32Array(n*3),uv=new Float32Array(n*2);let i=0;
    gs.forEach(q=>{p.set(q.attributes.position.array,i*3);nr.set(q.attributes.normal.array,i*3);uv.set(q.attributes.uv.array,i*2);i+=q.attributes.position.count;q.dispose()});
    const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(p,3));b.setAttribute('normal',new T.BufferAttribute(nr,3));b.setAttribute('uv',new T.BufferAttribute(uv,2));
    const me=new T.Mesh(b,m);me.castShadow=me.receiveShadow=!m.isMeshBasicMaterial&&!m.transparent;out.add(me)});
  g.traverse(o=>o.geometry&&o.geometry.dispose());return out}
const JF='"IBM Plex Sans JP","Noto Sans JP",sans-serif',EF='"IBM Plex Sans",sans-serif';

/* ================= PEOPLE ================= */
const SK={a:'#c68a62',b:'#a96f4b',c:'#d9a17c',d:'#8d5a3b'};
const LOOK={
 tara:{h:.70,head:1.42,skin:SK.b,hair:'#1d1512',style:'pigtails',top:'#f7c51e',leg:'#3c5a8a',shoe:'#e2483d',cloth:'raincoat',pose:'lap',slim:.95},
 kabir:{h:1.03,skin:SK.b,hair:'#1a1412',style:'short',beard:1,top:'#5d7f58',leg:'#37404d',shoe:'#5a4030',cloth:'sweater',pose:'lap',wide:1.08,asleep:1},
 rhea:{h:.95,skin:SK.a,hair:'#17110f',style:'braid',top:'#f4f5f6',leg:'#26365c',shoe:'#1b1c20',cloth:'uniform',pose:'read',book:'#c43d3d',slim:.92},
 dev:{h:1.05,skin:SK.d,hair:'#120e0d',style:'short',top:'#39414f',leg:'#2b303a',shoe:'#1a1716',cloth:'suit',pose:'read',paper:1,wide:1.12},
 ananya:{h:.98,skin:SK.b,hair:'#1c1310',style:'pony',top:'#2f9d92',leg:'#2f9d92',shoe:'#eceff0',cloth:'scrubs',pose:'lap'},
 farah:{h:.97,skin:SK.c,hair:'#6a5a55',style:'bob',top:'#7b4fa8',leg:'#2e2a33',shoe:'#7a3b2a',cloth:'cardigan',pose:'lap',glasses:1,tote:1},
 iyer:{h:1.0,skin:SK.d,hair:'#c9c7c2',style:'short',top:'#1f2c49',leg:'#1f2c49',shoe:'#141414',cloth:'driver',pose:'lap',cap:1,tash:'#d6d4cf',wide:1.12},
 dsouza:{h:.90,skin:SK.a,hair:'#eceae6',style:'bun',top:'#b3405f',leg:'#6d3349',shoe:'#3b2b28',cloth:'shawl',pose:'lap',glasses:1,cane:1},
 zoya:{h:.78,head:1.32,skin:SK.a,hair:'#231612',style:'bob',top:'#ff8f4d',leg:'#2e5e6e',shoe:'#f1f0ec',cloth:'stripes',pose:'lap',slim:.94},
 arjun:{h:.93,head:1.18,skin:SK.b,hair:'#15100e',style:'short',top:'#4f8f3a',leg:'#30363f',shoe:'#e8e8e6',cloth:'hoodie',pose:'read',paper:1,slim:.92},
 meher:{h:.98,skin:SK.c,hair:'#2b1a14',style:'bun',brow:'#2b1a14',top:'#e8dcc6',leg:'#5b4a44',shoe:'#7a4632',cloth:'apron',pose:'lap'},
 sam:{h:1.04,skin:SK.a,hair:'#1c1412',style:'short',top:'#f1e9ea',leg:'#2a2f45',shoe:'#2a1b16',cloth:'shirt',pose:'read',ring:1},
 leela:{h:.94,skin:SK.d,hair:'#120d0c',style:'pony',top:'#3f86c9',leg:'#3a3f52',shoe:'#e2b13c',cloth:'hoodie',pose:'lap',suitcase:'#d9566b'},
 joseph:{h:1.04,skin:SK.d,hair:'#4a4644',style:'short',beard:1,top:'#5a6b82',leg:'#3d3a36',shoe:'#4a3024',cloth:'sweater',pose:'read',stick:1,wide:1.12},
 nasreen:{h:.95,skin:SK.c,hair:'#77706c',style:'bob',top:'#1f8f8a',leg:'#33475a',shoe:'#f0f0ee',cloth:'towel',pose:'lap',glasses:1},
 bose:{h:.96,skin:SK.b,hair:'#dedbd5',style:'short',tash:'#e6e3dd',top:'#8c6f3f',leg:'#4a443c',shoe:'#2e211a',cloth:'cardigan',pose:'read',phone:1,glasses:1},
 robot:{h:1.0,skin:'#c4ccd6',hair:'#c4ccd6',style:'short',top:'#dfe5ec',leg:'#8a95a3',shoe:'#39434f',cloth:'panel',pose:'lap',robot:1},
 astro:{h:1.03,skin:SK.b,hair:'#1f1613',style:'pony',top:'#eef1f5',leg:'#e3e7ec',shoe:'#c9ced6',cloth:'space',pose:'read',helmet:1,wide:1.16},
 ghost:{h:1.05,skin:'#bfe8dd',hair:'#dff5ef',style:'short',tash:'#e8faf5',top:'#4d8a80',leg:'#4d8a80',shoe:'#38685f',cloth:'driver',pose:'lap',cap:1,wide:1.06,ghost:1},
 you:{h:1.0,skin:SK.a,hair:'#d8d5cf',style:'short',top:'#2f5d50',leg:'#4a4540',shoe:'#6b4630',cloth:'sweater',pose:'lap',glasses:1,mybag:1}
};
function torsoTex(o){const[c,x]=cvs(512,256);x.fillStyle=o.top;x.fillRect(0,0,512,256);
  const poly=(col,p)=>{x.fillStyle=col;x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(256+a,b):x.moveTo(256+a,b));x.closePath();x.fill()};
  const dots=(col,ys,dx)=>{x.fillStyle=col;ys.forEach(y=>{x.beginPath();x.arc(256+(dx||0),y,4,0,7);x.fill()})};
  if(o.cloth==='raincoat'){x.fillStyle='rgba(120,80,0,.4)';x.fillRect(254,0,4,256);dots('#8a5b00',[90,140,190],12);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(0,214,512,10)}
  if(o.cloth==='sweater'){for(let y=40;y<256;y+=9){x.fillStyle='rgba(255,255,255,.07)';x.fillRect(0,y,512,3)}x.fillStyle='#e8e0cc';x.fillRect(0,96,512,26);x.fillStyle='#3e5a3b';x.fillRect(0,104,512,10);poly('#d9dde2',[[-30,0],[30,0],[0,46]])}
  if(o.cloth==='uniform'){x.fillStyle='rgba(120,130,150,.25)';x.fillRect(255,30,2,226);poly('#26365c',[[-9,34],[9,34],[14,170],[0,190],[-14,170]]);for(let y=60;y<175;y+=26)poly('#d8b24a',[[-13,y+8],[13,y-4],[13,y+2],[-13,y+14]]);poly('#fff',[[-46,0],[0,38],[-30,56]]);poly('#fff',[[46,0],[0,38],[30,56]]);x.fillStyle='#26365c';x.fillRect(0,232,512,24)}
  if(o.cloth==='suit'){poly('#f3f4f6',[[-44,0],[44,0],[0,170]]);poly('#a8322f',[[-9,22],[9,22],[11,130],[0,150],[-11,130]]);poly('#4a5363',[[-46,0],[-74,60],[-56,70],[0,176],[-6,150]]);poly('#4a5363',[[46,0],[74,60],[56,70],[0,176],[6,150]]);dots('#161a20',[196,226],6)}
  if(o.cloth==='scrubs'){poly(SK.b,[[-30,0],[30,0],[0,66]]);poly('#247d74',[[-40,0],[-30,0],[2,70],[-4,82]]);poly('#247d74',[[40,0],[30,0],[-2,70],[4,82]]);x.strokeStyle='#f1f0ec';x.lineWidth=4;x.beginPath();x.moveTo(226,0);x.lineTo(252,140);x.lineTo(286,0);x.stroke();x.fillStyle='#fff';x.fillRect(236,138,34,44);x.fillStyle='#2b7fd0';x.fillRect(236,138,34,12)}
  if(o.cloth==='cardigan'){poly('#f0e6d6',[[-36,0],[36,0],[24,256],[-24,256]]);poly('#e0a63c',[[-14,34],[0,56],[14,34],[0,42]]);x.fillStyle='rgba(0,0,0,.2)';x.fillRect(228,0,4,256);x.fillRect(280,0,4,256);dots('#4b2c6b',[110,160,210],-32)}
  if(o.cloth==='driver'){poly('#f3f4f6',[[-32,0],[32,0],[0,80]]);poly('#111825',[[-7,18],[7,18],[8,74],[0,84],[-8,74]]);poly('#16213a',[[-34,0],[-56,48],[0,100]]);poly('#16213a',[[34,0],[56,48],[0,100]]);dots('#e6bf56',[120,160,200],-22);dots('#e6bf56',[120,160,200],22);x.fillStyle='#e6bf56';x.fillRect(306,70,34,8)}
  if(o.cloth==='stripes')for(let y=20;y<256;y+=44){x.fillStyle='#fff3df';x.fillRect(0,y,512,20)}
  if(o.cloth==='hoodie'){x.strokeStyle='#f1f0ec';x.lineWidth=5;[-16,16].forEach(a=>{x.beginPath();x.moveTo(256+a,10);x.lineTo(256+a*1.1,80);x.stroke()});x.fillStyle='rgba(0,0,0,.2)';x.beginPath();x.moveTo(196,240);x.lineTo(214,176);x.lineTo(298,176);x.lineTo(316,240);x.fill();x.fillStyle='rgba(0,0,0,.18)';x.fillRect(0,0,512,14)}
  if(o.cloth==='apron'){poly('#a8432f',[[-40,40],[40,40],[86,256],[-86,256]]);x.strokeStyle='#a8432f';x.lineWidth=10;[-1,1].forEach(k=>{x.beginPath();x.moveTo(256+k*36,44);x.lineTo(256+k*26,0);x.stroke()});x.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<30;i++){x.beginPath();x.arc(180+rnd()*150,80+rnd()*160,2+rnd()*7,0,7);x.fill()}}
  if(o.cloth==='shirt'){x.fillStyle='rgba(120,90,110,.3)';x.fillRect(255,20,2,236);dots('#b9a7b0',[60,110,160,210]);poly('#fff',[[-44,0],[0,34],[-28,52]]);poly('#fff',[[44,0],[0,34],[28,52]]);x.fillStyle='#c8455f';x.fillRect(296,70,30,8);poly('#c8455f',[[42,70],[68,70],[55,54]])}
  if(o.cloth==='towel'){poly('#f3efe6',[[-90,0],[-34,0],[-40,230],[-84,230]]);poly('#f3efe6',[[90,0],[34,0],[40,230],[84,230]]);x.fillStyle='#e58a5b';x.fillRect(172,196,44,10);x.fillRect(296,196,44,10)}
  if(o.cloth==='panel'){x.strokeStyle='rgba(60,75,95,.5)';x.lineWidth=3;x.strokeRect(196,50,120,130);x.fillStyle='#10151c';x.fillRect(212,66,88,40);x.fillStyle='#66e3ff';x.font='700 30px "IBM Plex Sans",sans-serif';x.textAlign='center';x.fillText('P-12',256,96);dots('#ff6b5e',[140],-26);dots('#ffcf4d',[140],0);dots('#6be39a',[140],26)}
  if(o.cloth==='space'){x.fillStyle='rgba(80,95,120,.25)';x.fillRect(0,120,512,4);x.fillRect(150,0,4,256);x.fillRect(358,0,4,256);x.fillStyle='#8f9bad';x.fillRect(206,120,100,70);x.fillStyle='#e0563f';x.fillRect(216,132,20,14);x.fillStyle='#3f7fe0';x.fillRect(244,132,20,14);x.fillStyle='#e9c14d';x.fillRect(272,132,20,14);x.beginPath();x.arc(324,62,22,0,7);x.fillStyle='#1f3f86';x.fill();x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.ellipse(324,62,30,9,-.5,0,7);x.stroke()}
  if(o.cloth==='shawl'){for(let i=0;i<40;i++){x.fillStyle=pick(['#e9c0a0','#8b2743','#f0d9b5']);x.beginPath();x.arc(rnd()*512,rnd()*256,4,0,7);x.fill()}poly('#efe3d2',[[-28,0],[28,0],[0,60]])}
  return tex(c)}
const G0={};const shared=(k,f)=>G0[k]||(G0[k]=f());
function person(id,vm){if(id==='cat')return cat(vm);const o=LOOK[id],root=new T.Group(),W=(o.wide||1)*(o.slim||1);
  const skin=M(o.skin,.62),hair=M(o.hair,.55),leg=M(o.leg,.85),shoe=M(o.shoe,.45),top=new T.MeshStandardMaterial({map:torsoTex(o),roughness:.85}),slv=M(o.cloth==='shawl'?'#b3405f':o.top,.85),ink=M('#17110f',.25),mouthM=M('#7a3730',.7);
  const add=(p,g,m,x,y,z)=>{const e=new T.Mesh(g,m);e.position.set(x||0,y||0,z||0);e.castShadow=true;p.add(e);return e};
  const cap=(r,l)=>{const g=new T.CapsuleGeometry(r,l,6,14);g.translate(0,-l/2,0);return g};
  const hips=new T.Group();root.add(hips);
  /* legs */
  const TH=.40,SH=.39,legs=[-1,1].map(s=>{const hip=new T.Group();hip.position.set(s*.088*W,0,0);hips.add(hip);add(hip,cap(o.cloth==='shawl'?.095:.082,TH),leg);const knee=new T.Group();knee.position.y=-TH;hip.add(knee);add(knee,cap(o.cloth==='shawl'?.085:.062,SH-.03),leg);
    const f=add(knee,rbox(.10,.085,.25,.038),shoe,0,-SH-.035,.055);return{hip,knee,f}});
  /* torso */
  const prof=[[0,-.07],[.12,-.07],[.158,0],[.155,.1],[.148,.2],[.16,.32],[.158,.40],[.128,.455],[.07,.49],[.045,.50]].map(([r,y])=>new T.Vector2(r,y));
  const body=new T.Group();hips.add(body);const tg=new T.LatheGeometry(prof,28,-Math.PI,Math.PI*2);tg.scale(1.16*W,1,.80);add(body,tg,top);
  add(body,new T.CylinderGeometry(.047,.055,.12,16),skin,0,.53,0);
  if(o.cloth==='raincoat')add(body,new T.TorusGeometry(.075,.035,10,20),slv,0,.49,-.02).rotation.x=Math.PI/2+.25;
  if(o.cloth==='shawl'){const s=new T.LatheGeometry([[.23,.19],[.226,.30],[.19,.42],[.10,.49],[.06,.505]].map(([r,y])=>new T.Vector2(r,y)),28,-Math.PI+.35+Math.PI,Math.PI*2-.7);s.scale(1.08,1,.86);const sm=M('#e8d3b4',.95);sm.side=T.DoubleSide;add(body,s,sm)}
  /* arms */
  const arms=[-1,1].map(s=>{const sh=new T.Group();sh.position.set(s*.172*W,.392,0);body.add(sh);add(sh,cap(.047,.23),slv);const el=new T.Group();el.position.y=-.24;sh.add(el);
    add(el,cap(.043,o.cloth==='scrubs'?.03:.17),slv);if(o.cloth==='scrubs')add(el,cap(.034,.18),skin);const hd=add(el,new T.SphereGeometry(.043,14,12),skin,0,-.245,0);hd.scale.set(.8,1.2,.95);return{sh,el,hd,s}});
  /* head */
  const hs=(o.head||1.12),head=new T.Group();head.position.y=.565;head.scale.setScalar(hs);body.add(head);
  const hg=new T.SphereGeometry(1,40,30),hp=hg.attributes.position;for(let i=0;i<hp.count;i++){let x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i);if(y<0){const k=y*y;x*=1-.20*k;z*=1-.10*k;if(z>0)z+=.05*k}hp.setXYZ(i,x*.098,y*.122+.105,z*.108)}hg.computeVertexNormals();add(head,hg,skin);
  [-1,1].forEach(s=>{const e=add(head,new T.SphereGeometry(.022,12,10),skin,s*.098,.10,-.004);e.scale.set(.45,1.15,.8)});
  const nose=add(head,new T.SphereGeometry(.0165,14,12),skin,0,.085,.107);nose.scale.set(.85,1.1,1);
  const white=M('#f4f1ea',.35),eyes=[-1,1].map(s=>{const g=new T.Group();g.position.set(s*.037,.115,.0965);g.rotation.y=s*.30;head.add(g);const w=add(g,new T.SphereGeometry(.0165,16,12),white);w.scale.set(1,.82,.42);w.castShadow=false;const p=new T.Group();g.add(p);const q=add(p,new T.SphereGeometry(.0105,14,12),ink,0,0,.0045);q.scale.set(1,1.08,.42);const l=add(p,new T.SphereGeometry(.003,8,6),M('#ffffff',.2),.0035,.0045,.0092);
    const lid=add(g,new T.SphereGeometry(.0185,16,8,0,Math.PI*2,0,Math.PI/2),skin,0,0,0);lid.scale.set(1,.85,.52);lid.castShadow=false;return{g,p,lid}});
  const browG=new T.Group();head.add(browG);[-1,1].forEach(s=>{const b=add(browG,new T.CapsuleGeometry(.0036,.021,4,8),M(o.brow||o.tash||(o.style==='bun'?'#c9c5bf':o.style==='bob'?'#4a3b36':o.hair),.8),s*.038,.147,.101);b.rotation.set(0,s*.3,Math.PI/2+s*-.12)});
  const mo=add(head,new T.SphereGeometry(.0175,16,10),mouthM,0,.045,.0985);mo.scale.set(1,.16,.35);
  const smile=add(head,new T.TorusGeometry(.022,.0026,8,18,Math.PI*.72),mouthM,0,.064,.1025);smile.rotation.z=-Math.PI/2-Math.PI*.36;smile.rotation.x=.12;
  if(o.glasses){const gm=M('#3a2a22',.3,.3);[-1,1].forEach(s=>{const r=add(head,new T.TorusGeometry(.0265,.0026,8,26),gm,s*.0385,.113,.110);r.rotation.y=s*.24;const a=add(head,new T.CylinderGeometry(.002,.002,.1,6),gm,s*.082,.117,.055);a.rotation.set(Math.PI/2,0,s*.32)});add(head,new T.CylinderGeometry(.0022,.0022,.022,6),gm,0,.118,.115).rotation.z=Math.PI/2}
  /* hair: a slightly larger head whose face area is pushed inside the skin, which leaves a clean hairline */
  const vol={short:1.10,pigtails:1.10,braid:1.09,pony:1.075,bob:1.18,bun:1.10}[o.style],side=o.style==='short'?-.02:o.style==='bob'?-.75:.05,hh=new T.SphereGeometry(1,64,48),q=hh.attributes.position;
  /* a = how far a point is outside the face opening; blending over a small band keeps the hairline smooth */
  for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),ax=Math.abs(x),bob=o.style==='bob',sh=o.style==='short';
    const part=sh?.56-.16*ax*ax:.56-.5*Math.pow(ax,2.2)*(bob?.5:1),nape=lerp(side,-.62,clamp((.15-z)/.5,0,1));
    const a=Math.max(Math.min(y-part,1),Math.min(y-nape,(.12-z)+(ax>.8?.12:0)));const v=lerp(.88,vol+(sh?.05*clamp(y*2,0,1):0)+(bob&&y<0?.03:0),smooth(a/.16+.42));
    q.setXYZ(i,x*.098*v,y*.122*v+.105,z*.108*v)}hh.computeVertexNormals();add(head,hh,hair);
  if(o.style==='pigtails')[-1,1].forEach(s=>{const t=add(head,new T.SphereGeometry(.040,16,14),hair,s*.128,.125,-.03);t.scale.set(.85,1.35,.9);t.rotation.z=s*.35;add(head,new T.TorusGeometry(.015,.007,8,14),M('#e2483d',.5),s*.105,.155,-.025).rotation.y=Math.PI/2});
  if(o.style==='braid'){for(let i=0;i<11;i++){const b=add(body,new T.SphereGeometry(.034-.0014*i,12,10),hair,.072+.034*Math.min(1,i/4),.64-i*.034,-.085+Math.min(.205,i*.034));b.scale.set(1,.9,.85)}add(body,new T.SphereGeometry(.018,10,8),M('#e8edf5',.6),.10,.285,.12)}
  if(o.style==='pony'){const t=add(head,new T.CapsuleGeometry(.030,.13,6,14),hair,0,.055,-.142);t.rotation.x=.18;add(head,new T.TorusGeometry(.021,.009,8,16),M('#f1f0ec',.6),0,.135,-.122).rotation.x=.5}
  if(o.style==='bun')add(head,new T.SphereGeometry(.05,18,14),hair,0,.20,-.085);
  if(o.beard){const b=new T.SphereGeometry(1,72,54),p=b.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const line=-.30+.42*Math.pow(Math.abs(x),2.2);const lip=z>0?Math.max(Math.abs(y+.49)-.12,Math.abs(x)-.20):1,a=Math.min(line-y,z+.25,lip);const v=lerp(.88,1.05,smooth(a/.14+.4)),k=y<0?y*y:0;p.setXYZ(i,x*(1-.2*k)*.098*v,y*.122*v+.105,(z*(1-.1*k)+(z>0?.05*k:0))*.108*v)}b.computeVertexNormals();add(head,b,hair)}
  if(o.tash){const tm=M(o.tash,.8);[-1,1].forEach(s=>{const t=add(head,new T.CapsuleGeometry(.0068,.022,4,10),tm,s*.0145,.0635,.1055);t.rotation.z=Math.PI/2-s*.35;t.rotation.y=s*.2})}
  if(o.cap){const nv=M('#16213a',.6);const a=add(head,new T.CylinderGeometry(.128,.108,.05,28),nv,0,.208,-.004);a.scale.z=1.08;const b=add(head,new T.CylinderGeometry(.106,.106,.032,28),M('#0d1424',.4),0,.17,-.002);b.scale.z=1.08;const v=add(head,new T.CylinderGeometry(.098,.108,.008,24,1,false,-1.15,2.3),M('#0a0c10',.2),0,.155,.035);v.rotation.x=.22;add(head,new T.SphereGeometry(.013,12,10),M('#e6bf56',.3,.7),0,.19,.118).scale.z=.4}
  /* things they carry */
  const prop=new T.Group();body.add(prop);
  if(o.book){[-1,1].forEach(s=>{const c=add(prop,rbox(.15,.21,.012,.004),M(o.book,.7),s*.073,0,0);c.rotation.y=s*.28;const pg=add(prop,rbox(.138,.196,.014,.004),M('#f6f1e2',.9),s*.072,.004,-.010);pg.rotation.y=s*.28})}
  if(o.paper)add(prop,rbox(.19,.26,.006,.002),M('#f7f6f1',.9));
  if(o.phone){add(prop,rbox(.075,.15,.010,.004),M('#1b1e24',.3),0,0,0);add(prop,rbox(.066,.135,.004,.001),M('#bfe2ff',.4),0,0,-.006)}
  if(o.ring){add(prop,rbox(.075,.05,.075,.012),M('#7a1f33',.6),0,0,0);add(prop,new T.TorusGeometry(.016,.003,8,20),M('#ffd76a',.2),0,.036,0)}
  if(o.stick){const w=add(prop,new T.CylinderGeometry(.008,.011,.38,10),M('#d9b27c',.5),0,0,0);w.rotation.z=1.35}
  prop.position.set(0,.13,.30);prop.rotation.x=.75;
  if(o.suitcase){const t=add(root,rbox(.36,.50,.20,.04),M(o.suitcase,.5),.42,.27,.42);t.userData.sitOnly=1}
  if(o.tote){const t=add(root,rbox(.30,.32,.13,.03),M('#e6d7b8',.95),.36,.61,-.02);t.userData.sitOnly=1;t.visible=false}
  let cane=null;if(o.cane){cane=new T.Group();root.add(cane);const wm=M('#5b3a22',.4);add(cane,new T.CylinderGeometry(.011,.011,.74,10),wm,0,.37,0);const c=add(cane,new T.TorusGeometry(.036,.011,8,16,Math.PI),wm,0,.74,-.036);c.rotation.y=Math.PI/2}
  if(id==='tara'||id==='rhea'){const bp=add(body,rbox(id==='tara'?.24:.28,.30,.12,.045),M(id==='tara'?'#e2483d':'#39506f',.8),0,.24,-.17);bp.userData.standOnly=1}
  let led=null;if(o.robot){head.clear();const mt=M('#c4ccd6',.3),dk=M('#10151c',.2),gl=new T.MeshBasicMaterial({color:C('#66e3ff')});add(head,rbox(.23,.20,.19,.045),mt,0,.10,0);add(head,rbox(.185,.125,.02,.009),dk,0,.105,.09);[-1,1].forEach(s=>{add(head,new T.CylinderGeometry(.03,.03,.03,18),M('#4a5563',.4),s*.125,.10,0).rotation.z=Math.PI/2;add(head,new T.SphereGeometry(.0165,14,12),gl,s*.042,.122,.1005).scale.set(1,1.25,.25)});led=add(head,rbox(.062,.013,.006,.0025),gl,0,.074,.102);add(head,new T.CylinderGeometry(.0035,.0035,.07,8),mt,0,.23,0);add(head,new T.SphereGeometry(.012,12,10),gl,0,.27,0)}
  if(o.helmet){const w=M('#f2f4f7',.35);add(prop,new T.SphereGeometry(.135,28,20),w,0,.0,0);const v=add(prop,new T.SphereGeometry(.125,28,20),M('#d9a441',.12),0,.01,.032);v.scale.set(.9,.75,1);prop.rotation.x=0;prop.position.set(0,.09,.27)}
  if(o.mybag){const t=add(root,rbox(.32,.38,.19,.07),M('#b45428',.9),.36,.64,-.02);t.userData.sitOnly=1}
  fuse(root,vm,[mo,smile,led].concat(eyes.map(e=>e.lid)));
  const [bc,bx]=cvs(64,64),bg=bx.createRadialGradient(32,32,2,32,32,32);bg.addColorStop(0,'rgba(0,0,0,.5)');bg.addColorStop(1,'rgba(0,0,0,0)');bx.fillStyle=bg;bx.fillRect(0,0,64,64);
  const blob=new T.Mesh(shared('blob',()=>new T.PlaneGeometry(.75,.75)),new T.MeshBasicMaterial({map:tex(bc),transparent:true,depthWrite:false}));blob.rotation.x=-Math.PI/2;root.add(blob);
  root.scale.setScalar(o.h);const S=o.h,LH=TH+SH+.077;
  const st={blink:1+rnd()*3,look:0,yaw:0,pitch:0,sleep:o.asleep?1:0,mouth:0,walk:0};
  const only=[];root.traverse(e=>{if(e.userData.standOnly||e.userData.sitOnly)only.push(e)});
  /* sit: 0 standing to 1 seated. talk: 0..1. target: world point to look at, or null */
  const wv=new T.Vector3();
  function pose(dt,t,sit,walk,talk,target){
    st.walk+=dt*walk*7.2;const sw=Math.sin(st.walk)*walk*.5,seatY=(.505)/S,standY=LH;
    hips.position.y=lerp(standY,seatY,sit)+Math.abs(Math.cos(st.walk))*walk*.018;hips.position.z=lerp(0,-.06/S,sit);
    legs.forEach((l,i)=>{const s=i?1:-1;l.hip.rotation.x=lerp(sw*s,-1.5,sit);l.hip.rotation.z=lerp(0,s*.06,sit);l.knee.rotation.x=lerp(Math.max(0,-sw*s)*1.3,1.5-(S<.8?.25+.18*Math.sin(t*2.2+i*2):0),sit)});
    const br=Math.sin(t*1.4+S*9)*.004;body.scale.set(1+br,1,1+br*2);body.rotation.x=lerp(.02,o.pose==='read'?.06:-.03,sit)+st.sleep*.05;
    const read=o.pose==='read'?1:0;
    arms.forEach((a,i)=>{const s=a.s,g=talk&&i===1?Math.max(0,Math.sin(t*2.3+S*5))*.35*talk:0;
      a.sh.rotation.x=lerp(-sw*s*.8,read?-.62:-.42-g*.5,Math.max(sit,read*.7));a.sh.rotation.z=lerp(s*.09,read?s*-.04:s*.10,sit);
      a.el.rotation.x=lerp(-.18,read?-1.15:-1.02-g,Math.max(sit,read*.7));a.el.rotation.z=lerp(0,-s*(read?.42:.48),sit)});
    if(cane){cane.position.set(lerp(.27,.10,sit),0,lerp(.12,.44,sit));if(!sit){arms[1].sh.rotation.x=-.42;arms[1].el.rotation.x=-.45}}
    only.forEach(e=>e.visible=e.userData.sitOnly?sit>.6:sit<.5);
    prop.visible=true;blob.visible=true;blob.position.set(0,.012,sit*.32);blob.material.opacity=1-.45*sit;
    /* head */
    let ty=0,tp=read&&sit>.5?.34:.03;if(target&&!st.sleepHold){wv.copy(target);head.parent.worldToLocal(wv);wv.sub(head.position);ty=clamp(Math.atan2(wv.x,wv.z),-1.15,1.15);tp=clamp(-Math.atan2(wv.y-.11,Math.hypot(wv.x,wv.z)),-.5,.5)}else if(!read)ty=Math.sin(t*.23+S*40)*.35*(1-st.sleep);
    if(st.sleep>.5){tp=.42+Math.sin(t*1.1)*.02;ty=.18}
    const k=1-Math.exp(-dt*5);st.yaw+=(ty-st.yaw)*k;st.pitch+=(tp-st.pitch)*k;head.rotation.set(st.pitch+(talk?Math.sin(t*5.1)*.018*talk:0),st.yaw*.85,st.sleep*.14);
    eyes.forEach(e=>{e.p.position.x=clamp(st.yaw*.15,-1,1)*.004;st.blink>0||0});
    st.blink-=dt;const bl=st.blink<0?1:0;if(st.blink<-.12)st.blink=1.8+Math.random()*3.5;const shut=Math.max(bl,st.sleep>.5?1:0);eyes.forEach(e=>{e.lid.rotation.x=lerp(-.62,.95,shut);e.g.scale.y=lerp(1,.5,shut)});
    const mt=talk?(.25+.75*Math.abs(Math.sin(t*13+Math.sin(t*7)*2)))*talk:0;st.mouth+=(mt-st.mouth)*Math.min(1,dt*22);mo.visible=st.mouth>.06;mo.scale.y=.12+st.mouth*.55;smile.visible=st.mouth<=.06;
    browG.position.y=st.mouth*.004;if(led)led.scale.y=.25+st.mouth*1.6}
  const face=[mo,smile,browG,...eyes.map(e=>e.lid)];let near=true;
  return{root,pose,st,head,H:S,headY:sit=>(lerp(LH,.505/S,sit)+.565+.13*hs)*S,detail(n){if(n===near)return;near=n;face.forEach(e=>{if(!n)e.layers.disable(0);else e.layers.enable(0)})}}}
/* joins the parts of each limb into one mesh with the colours stored in it, so a person costs about 20 draw calls and not 60 */
function fuse(root,vm,keep){const groups=[];root.traverse(o=>{if(o.isGroup)groups.push(o)});groups.forEach(g=>{const ms=g.children.filter(e=>e.isMesh&&!keep.includes(e)&&!e.userData.standOnly&&!e.userData.sitOnly&&e.material.isMeshStandardMaterial&&!e.material.map&&!e.material.side);if(!ms.length)return;
  const gs=ms.map(e=>{e.updateMatrix();const q=e.geometry.index?e.geometry.toNonIndexed():e.geometry.clone();q.applyMatrix4(e.matrix);return[q,e.material.color]}),n=gs.reduce((a,[q])=>a+q.attributes.position.count,0),p=new Float32Array(n*3),nr=new Float32Array(n*3),cl=new Float32Array(n*3);let i=0;
  gs.forEach(([q,c])=>{const k=q.attributes.position.count;p.set(q.attributes.position.array,i*3);nr.set(q.attributes.normal.array,i*3);for(let j=0;j<k;j++)cl.set([c.r,c.g,c.b],(i+j)*3);i+=k;q.dispose()});
  const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(p,3));b.setAttribute('normal',new T.BufferAttribute(nr,3));b.setAttribute('color',new T.BufferAttribute(cl,3));ms.forEach(e=>{g.remove(e);e.geometry.dispose()});const m=new T.Mesh(b,vm);m.castShadow=true;g.add(m)})}
/* the stationmaster */
function cat(vm){const root=new T.Group(),b=new T.Group(),head=new T.Group(),tail=new T.Group(),or=M('#d98a3d',.85),wh=M('#f6efe2',.85),nv=M('#16213a',.6),gd=M('#e6bf56',.3),k=M('#1a1412',.3);root.add(b);
  const add=(p,g,m,x,y,z,sx,sy,sz)=>{const e=new T.Mesh(g,m);e.position.set(x,y,z);if(sx)e.scale.set(sx,sy,sz);p.add(e);return e},S=(r)=>new T.SphereGeometry(r,24,18);
  add(b,S(.14),or,0,.13,-.03,1,1,1.05);add(b,S(.10),or,0,.27,.03,.95,1.2,.9);add(b,S(.075),wh,0,.24,.08,.9,1.2,.7);[-1,1].forEach(s=>{add(b,new T.CapsuleGeometry(.027,.17,6,12),or,s*.05,.12,.12);add(b,S(.034),wh,s*.05,.025,.135,1,.75,1.2);add(b,S(.07),or,s*.10,.07,.02,.8,1,1.3)});
  add(b,new T.TorusGeometry(.072,.012,8,20),nv,0,.345,.04).rotation.x=Math.PI/2+.2;add(b,S(.017),gd,0,.325,.115);
  head.position.set(0,.40,.05);b.add(head);add(head,S(.105),or,0,.03,0,1.08,.92,.95);add(head,S(.05),wh,0,-.005,.075,1.15,.75,.7);[-1,1].forEach(s=>{const e=add(head,new T.ConeGeometry(.042,.075,4),or,s*.066,.125,-.005);e.rotation.z=-s*.25;add(head,S(.0175),k,s*.041,.042,.086,.85,1.15,.5);add(head,S(.0045),wh,s*.041+.005,.05,.0945);for(let i=-1;i<2;i++){const w=add(head,new T.CylinderGeometry(.0011,.0011,.09,4),wh,s*.085,-.004+i*.012,.083);w.rotation.z=Math.PI/2+s*i*.18}});add(head,S(.0085),M('#d9707a',.5),0,.015,.111);
  add(head,new T.CylinderGeometry(.062,.052,.036,24),nv,0,.135,.005);add(head,new T.CylinderGeometry(.051,.051,.018,24),k,0,.112,.007);const v=add(head,new T.CylinderGeometry(.048,.054,.006,20,1,false,-1.15,2.3),k,0,.104,.025);v.rotation.x=.2;add(head,S(.009),gd,0,.126,.060);
  tail.position.set(0,.06,-.15);b.add(tail);for(let i=0;i<9;i++)add(tail,S(.026-.001*i),i>6?wh:or,.012*i*i*.35,.012*i,-.02+.006*i-.03*Math.sin(i*.5));
  fuse(root,vm,[]);b.position.y=.47;const st={yaw:0,pitch:0,sleep:0},wv=new T.Vector3();
  return{root,st,head,H:.3,headY:()=>.90,detail(){},pose(dt,t,sit,walk,talk,target){let ty=Math.sin(t*.4)*.4,tp=0;if(target){wv.copy(target);b.worldToLocal(wv);wv.sub(head.position);ty=clamp(Math.atan2(wv.x,wv.z),-1.2,1.2);tp=clamp(-Math.atan2(wv.y,Math.hypot(wv.x,wv.z)),-.7,.4)}const k=1-Math.exp(-dt*4);st.yaw+=(ty-st.yaw)*k;st.pitch+=(tp-st.pitch)*k;head.rotation.set(st.pitch,st.yaw,talk?Math.sin(t*3)*.05:0);tail.rotation.y=Math.sin(t*1.3)*.45;tail.rotation.z=Math.sin(t*.9)*.2;b.scale.y=1+Math.sin(t*1.8)*.008}}}

/* ================= THE CARRIAGE ================= */
const CL=15,CW=1.42,CH=2.3,DOORS=[-5,0,5],DW=.66;
function carriage(mats){const g=new T.Group(),B=(w,h,d,m,x,y,z,r)=>{const e=new T.Mesh(r?rbox(w,h,d,r):new T.BoxGeometry(w,h,d),m);e.position.set(x,y,z);g.add(e);return e};
  const fl=new T.Mesh(new T.PlaneGeometry(CW*2,CL+.7),mats.floor);fl.rotation.x=-Math.PI/2;g.add(fl);
  const yl=.012;[-1,1].forEach(s=>DOORS.forEach(z=>B(.14,.006,DW*2,mats.yellow,s*(CW-.10),yl/2,z)));
  /* ceiling: centre panel, slopes, two long lights, air vents */
  B(1.1,.04,CL,mats.wall,0,CH,0);[-1,1].forEach(s=>{const p=B(.98,.03,CL,mats.wall,s*1.0,CH-.035,0);p.rotation.z=-s*.10;B(.15,.025,CL-.5,mats.light,s*.56,CH-.018,0);B(.05,.03,CL,mats.trim,s*.45,CH-.022,0);B(.05,.03,CL,mats.trim,s*.67,CH-.028,0)});
  for(let z=-6.5;z<7;z+=1.3)B(.5,.02,.5,mats.vent,0,CH-.022,z);
  [-1,1].forEach(s=>{const X=s*CW;
    B(.06,.30,CL,mats.wall,X,CH-.12,0);
    const segs=[[-CL/2,-5-DW],[-5+DW,-DW],[DW,5-DW],[5+DW,CL/2]];
    segs.forEach(([a,b],i)=>{const m=(a+b)/2,l=b-a;
      B(.06,.92,l,mats.wall,X,.46,m);B(.06,.18,l,mats.wall,X,1.98,m);[a+.09,b-.09].forEach(z=>B(.07,1.2,.18,mats.wall,X,1.45,z));
      [[.94],[1.88]].forEach(([y])=>B(.03,.035,l-.34,mats.metal,X-s*.035,y,m));
      if(l>3)B(.035,.98,.045,mats.metal,X-s*.02,1.41,m);
      /* bench */
      const n=l-.16;B(.46,.10,n,mats.seat,s*(CW-.27),.42,m,.045);const bk=B(.09,.46,n,mats.seat,s*(CW-.085),.70,m,.04);bk.rotation.z=-s*.10;B(.38,.30,n-.1,mats.under,s*(CW-.22),.20,m);
      const k=Math.round(n/.8);for(let j=1;j<k;j++)B(.465,.105,.012,mats.seam,s*(CW-.27),.42,m-n/2+n*j/k,.005);
      /* end screens and poles by the doors */
      [a+.04,b-.04].forEach((z,j)=>{if((i===0&&j===0)||(i===3&&j===1))return;B(.44,.62,.022,mats.panel,s*(CW-.27),.78,z,.01);const p=new T.Mesh(new T.CylinderGeometry(.017,.017,CH,14),mats.metal);p.position.set(s*(CW-.50),CH/2,z);g.add(p);B(.5,.026,.026,mats.metal,s*(CW-.26),1.10,z)});
      /* luggage rack and strap rail */
      if(l>3){for(let r=0;r<4;r++){const q=new T.Mesh(new T.CylinderGeometry(.009,.009,n,8),mats.metal);q.rotation.x=Math.PI/2;q.position.set(s*(CW-.08-r*.085),1.80-.0*r,m);g.add(q)}[m-n/2+.2,m,m+n/2-.2].forEach(z=>B(.33,.02,.02,mats.metal,s*(CW-.18),1.79,z))}
    });
    const rl=new T.Mesh(new T.CylinderGeometry(.015,.015,CL-.6,10),mats.metal);rl.rotation.x=Math.PI/2;rl.position.set(s*.72,1.96,0);g.add(rl);
    for(let z=-6;z<=6;z+=2)B(.02,.30,.02,mats.metal,s*.72,2.11,z);
    /* door header and frame */
    DOORS.forEach(z=>{B(.12,.36,DW*2+.12,mats.wall,X-s*.03,1.99,z);[-1,1].forEach(k=>B(.08,1.86,.05,mats.metal,X-s*.01,.93,z+k*(DW+.02)))})});
  [-2.5,2.5].forEach(z=>{const p=new T.Mesh(new T.CylinderGeometry(.018,.018,CH,14),mats.metal);p.position.set(0,CH/2,z);g.add(p)});
  /* open gangway to the next carriage */
  [-1,1].forEach(e=>{const z=e*CL/2;[-1,1].forEach(s=>B(.72,CH,.10,mats.wall,s*1.06,CH/2,z));B(2.8,.30,.10,mats.wall,0,CH-.14,z);[-1,1].forEach(s=>B(.05,CH-.28,.14,mats.metal,s*.70,(CH-.28)/2,z));
    [-1,1].forEach(s=>B(.04,CH,.6,mats.rubber,s*.74,CH/2,z+e*.32));B(1.5,.04,.6,mats.rubber,0,CH-.26,z+e*.32)});
  return bake(g)}

/* ================= CITY OUTSIDE ================= */
function skyline(kind){const W=2048,H=512,[c,x]=cvs(W,H);let X=0;const neon=['#ff4d6d','#4de1ff','#ffb238','#5dff9a','#ff5ad1','#b98bff'],words=['夜食','ホテル','薬局','カラオケ','珈琲','本屋','ラーメン','24H'];
  while(X<W-10){const near=kind==='near';const w=Math.min(W-X,(near?150:kind==='mid'?90:34)+rnd()*(near?160:kind==='mid'?90:46)),h=H*(near?.42+rnd()*.5:kind==='mid'?.35+rnd()*.6:.25+rnd()*rnd()*.7),y=H-h;
    if(near&&rnd()<.22){X+=w*.6;continue}
    x.fillStyle=near?pick(['#1b2129','#232830','#262320','#1d2624']):kind==='mid'?pick(['#121a24','#162029','#19202a']):pick(['#0e1a28','#101e2d','#0d1826']);x.fillRect(X,y,w,h);
    if(near){x.fillStyle='rgba(255,255,255,.05)';x.fillRect(X,y,w,5);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(X+w-7,y,7,h)}
    const cw=near?26:kind==='mid'?13:6,ch=near?34:kind==='mid'?17:8,on=near?.42:kind==='mid'?.40:.30;
    for(let yy=y+ch*.6;yy<H-ch;yy+=ch)for(let xx=X+cw*.4;xx<X+w-cw;xx+=cw)if(rnd()<on){x.globalAlpha=.35+rnd()*.65;x.fillStyle=rnd()<.68?pick(['#ffd79a','#ffe9c4','#ffc36e']):pick(['#cfe8ff','#9fd2ff']);x.fillRect(xx,yy,cw*.6,ch*.55);if(near&&rnd()<.4){x.fillStyle='rgba(20,16,14,.6)';x.fillRect(xx,yy,cw*.6,ch*.2)}}
    x.globalAlpha=1;
    if(near&&rnd()<.75){const col=pick(neon),wd=pick(words);x.save();x.shadowColor=col;x.shadowBlur=22;x.fillStyle=col;x.font='700 34px '+JF;x.textAlign='center';const nx=X+20+rnd()*(w-40),ny=y+44;[...wd].forEach((k,i)=>{x.fillText(k,nx,ny+i*38);x.fillText(k,nx,ny+i*38)});x.restore()}
    if(kind==='far'&&rnd()<.3){x.fillStyle='#ff4a3d';x.fillRect(X+w/2,y-5,3,3)}
    X+=w+(near?6+rnd()*50:2)}
  const t=tex(c,1,1);return t}

/* ================= THE RIDE ================= */
let open=null;
function start(ctx){
  if(open)return true;if(!T||!T.CapsuleGeometry)return false;
  let cv=$('canvas'),R=null,ready=false,easy=0,covered=false,exposure=.98;
  /* gl.js replaces the renderer and its canvas whenever the browser takes the graphics away. R is null until the next one is there, and the ride waits. */
  const gfx=window.P12GL({canvas:cv,opts:{antialias:true,powerPreference:'high-performance'},down(){R=null},up(r,c){R=r;cv=c;if(ready)dress()}});
  if(!gfx||!gfx.R){if(gfx)gfx.stop();return false}
  if(!document.getElementById('mtCss')){const s=$('style');s.id='mtCss';s.textContent=css;document.head.appendChild(s)}
  const touch=matchMedia('(pointer:coarse)').matches,badges=ctx.badges(),owned=STYLES.filter(q=>!q.badge||badges[q.badge]),ST=owned.find(q=>q.id===ctx.style)||STYLES[0];
  seed=7;const reduce=ctx.reduce,back=document.activeElement;
  let PR=Math.min(devicePixelRatio||1,ctx.high?1.5:1);let shadows=!!ctx.high;
  const root=$('div','mt');root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','The Last Train, a first-person train ride');
  const fade=$('div','fade'),tags=$('div'),topB=$('div','mt-top'),line=$('div','mt-line'),btns=$('div','mt-btns'),hint=$('div','mt-hint'),say=$('div','mt-say');say.hidden=true;hint.setAttribute('aria-live','polite');
  const dot=$('div','mt-dot'),act=$('button','mt-act','<kbd>E</kbd><span></span>'),stickE=$('div','mt-stick','<i></i>'),bNext=$('button','mt-b','Next stop'),bTick=$('button','mt-b'),bQuit=$('button','mt-b','Leave');btns.append(bNext,bTick,bQuit);topB.append(line,btns);dot.hidden=act.hidden=stickE.hidden=true;root.append(cv,tags,dot,fade,topB,hint,act,stickE,say);document.body.appendChild(root);
  line.innerHTML='<div class="now"><span id="mtNow"></span><span class="j" id="mtJ"></span></div><div class="mt-dots"><b id="mtBar"></b>'+STOPS.map(()=>'<i></i>').join('')+'</div>';
  const nowE=line.querySelector('#mtNow'),jE=line.querySelector('#mtJ'),bar=line.querySelector('#mtBar'),dots=[...line.querySelectorAll('i')];

  /* ---- scene ---- */
  const sc=new T.Scene();sc.background=C('#0a1420');const cam=new T.PerspectiveCamera(70,1,.05,400);cam.rotation.order='YXZ';
  /* soft reflections for metal, from a tiny room with two light strips */
  function mirror(){const e=new T.Scene();e.background=new T.Color(.06,.07,.09);const lm=new T.MeshBasicMaterial();lm.color.setScalar(7);[-1,1].forEach(s=>{const b=new T.Mesh(new T.BoxGeometry(.5,.1,9),lm);b.position.set(s*1.4,2.6,0);e.add(b)});const wl=new T.MeshBasicMaterial({color:new T.Color(.27,.25,.22),side:T.BackSide});const w=new T.Mesh(new T.BoxGeometry(8,6,12),wl);e.add(w);const pm=new T.PMREMGenerator(R);sc.environment=pm.fromScene(e,.03).texture;pm.dispose()}
  /* everything a new renderer needs. The shadows are redrawn by hand, see the loop. */
  function dress(){R.setPixelRatio(PR);R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=exposure;R.shadowMap.enabled=shadows;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;mirror();easy=performance.now()/1000+3;if(ready)size()}
  dress();
  const [fc,fx]=cvs(512,512);fx.fillStyle='#676c73';fx.fillRect(0,0,512,512);for(let i=0;i<9000;i++){const v=pick([70,95,150,175,190]);fx.fillStyle=`rgba(${v},${v+3},${v+8},.5)`;fx.fillRect(rnd()*512,rnd()*512,2,2)}
  const [qc,qx]=cvs(128,128);qx.fillStyle=ST.seat[0];qx.fillRect(0,0,128,128);for(let y=0;y<8;y++)for(let x=0;x<8;x++){qx.fillStyle=(x+y)%2?'rgba(255,255,255,.07)':'rgba(0,0,0,.10)';qx.fillRect(x*16,y*16,16,16);if(!ST.paw&&!ST.lily&&(x*3+y)%8===0){qx.fillStyle=ST.seat[1];qx.fillRect(x*16+6,y*16+6,4,4)}}
  if(ST.lily){qx.strokeStyle=ST.seat[1];qx.lineWidth=1.6;qx.lineCap='round';[[34,44],[98,104]].forEach(([a,b])=>{for(let i=0;i<9;i++){const an=-Math.PI/2+(i-4)*.36,r=19+(i%2)*5;qx.beginPath();qx.moveTo(a,b);qx.quadraticCurveTo(a+Math.cos(an)*r*.9,b+Math.sin(an)*r*1.25,a+Math.cos(an)*r*1.25-Math.sign(i-4)*5,b+Math.sin(an)*r*.55);qx.stroke()}qx.beginPath();qx.moveTo(a,b);qx.lineTo(a+2,b+20);qx.stroke()})}
  if(ST.paw){qx.fillStyle=ST.seat[1];[[34,40],[98,100]].forEach(([a,b])=>{qx.beginPath();qx.ellipse(a,b,11,9,0,0,7);qx.fill();[[-13,-9],[-5,-17],[5,-17],[13,-9]].forEach(([i,j])=>{qx.beginPath();qx.arc(a+i,b+j,4.4,0,7);qx.fill()})})}
  const mats={floor:new T.MeshStandardMaterial({map:tex(fc,3,15),roughness:.42}),wall:M(ST.wall,.55),trim:M('#c9c7bf',.6),vent:M('#8f9296',.6),metal:M('#d5d8dc',.22,1),seat:new T.MeshStandardMaterial({map:tex(qc,2.2,2.2),roughness:.95}),seam:M('#0f443c',.9),under:M('#53585f',.6),panel:M('#cfd5d6',.25,.1),rubber:M('#2c3036',.9),yellow:M('#f2b51d',.7),light:new T.MeshBasicMaterial({color:new T.Color(...ST.light)})};
  const car=carriage(mats);sc.add(car);[-1,1].forEach(e=>{const n=car.clone();n.position.z=e*F;sc.add(n);const w=new T.Mesh(new T.PlaneGeometry(1.5,2.1),mats.vent);w.position.set(0,1.05,e*(F+CL/2+.02));w.rotation.y=e>0?Math.PI:0;const g=new T.Mesh(new T.PlaneGeometry(.6,.8),mats.rubber);g.position.set(0,1.45,e*(F+CL/2-.01));g.rotation.y=w.rotation.y;sc.add(w,g)});
  const hemi=new T.HemisphereLight(C(ST.hemi),C('#4d4a48'),.40);sc.add(hemi);
  const key=new T.DirectionalLight(C(ST.key),.80);key.position.set(.7,5,1.1);key.castShadow=!!ctx.high;key.shadow.mapSize.set(2048,1024);Object.assign(key.shadow.camera,{left:-9,right:9,top:3,bottom:-3,near:2.65,far:7});key.shadow.camera.up.set(1,0,0);key.shadow.bias=-.0006;key.shadow.normalBias=.012;key.shadow.radius=4;sc.add(key,key.target);
  car.children.forEach(m=>{if(m.material===mats.wall||m.material===mats.trim||m.material===mats.vent)m.castShadow=false});
  /* glass with rain streaks */
  const [rc,rx]=cvs(512,256);for(let i=0;i<150;i++){const x=rnd()*512,y=rnd()*256,l=10+rnd()*46;const g=rx.createLinearGradient(x,y,x+l,y+l*.35);g.addColorStop(0,'rgba(200,225,240,0)');g.addColorStop(1,'rgba(215,235,250,.45)');rx.strokeStyle=g;rx.lineWidth=.8+rnd();rx.beginPath();rx.moveTo(x,y);rx.lineTo(x+l,y+l*.35);rx.stroke()}
  const rainT=tex(rc,1.6,1),glass=new T.MeshStandardMaterial({color:C('#0b1218'),roughness:.05,transparent:true,opacity:.16,depthWrite:false}),streak=new T.MeshBasicMaterial({map:rainT,transparent:true,depthWrite:false,opacity:.75});
  const CARS=[-F,0,F],each=f=>CARS.forEach(c=>[-1,1].forEach(s=>f(c,s)));
  const gl=new T.Group();each((c,s)=>[[-2.5,3.4],[2.5,3.4],[-6.55,1.6],[6.55,1.6]].forEach(([z,l])=>[glass,streak].forEach((m,i)=>{const p=new T.Mesh(new T.PlaneGeometry(l,.96),m);p.rotation.y=-s*Math.PI/2;p.position.set(s*(CW+.01+i*.015),1.41,c+z);if(s<0&&i)p.scale.x=-1;gl.add(p)})));
  /* doors: the right side opens. Leaves that slide the same way are one object. */
  const doorM=M('#c9ced3',.3,.75),still=new T.Group(),slide=[-1,1].map(k=>({k,g:new T.Group()}));
  each((c,s)=>DOORS.forEach(z=>slide.forEach(({k,g:mv})=>{const g=new T.Group();const w=DW,B=(h,d,y,zz)=>{const e=new T.Mesh(new T.BoxGeometry(.035,h,d),doorM);e.position.set(0,y,zz);g.add(e)};
    B(.78,w,.39,0);B(.14,w,1.75,0);B(.92,.10,1.23,-w/2+.05);B(.92,.10,1.23,w/2-.05);const pane=new T.Mesh(new T.PlaneGeometry(w-.2,.92),glass);pane.rotation.y=-s*Math.PI/2;pane.position.y=1.22;g.add(pane);const ru=new T.Mesh(new T.BoxGeometry(.04,1.82,.014),mats.rubber);ru.position.set(0,.91,-k*(w/2-.007));g.add(ru);
    g.position.set(s*(CW+.015),0,c+z+k*w/2);(s>0?mv:still).add(g)})));
  sc.add(bake(gl),bake(still));const leaves=slide.map(({k,g})=>{const b=bake(g);sc.add(b);return{g:b,k}});
  /* screens above the doors */
  const [lc,lx]=cvs(1024,192),lcdT=tex(lc),lcdM=new T.MeshBasicMaterial({map:lcdT});
  {const g=new T.Group();each((c,s)=>DOORS.forEach(z=>{const p=new T.Mesh(new T.PlaneGeometry(1.12,.21),lcdM);p.rotation.y=-s*Math.PI/2;p.position.set(s*(CW-.095),1.985,c+z);g.add(p)}));sc.add(bake(g))}
  function lcd(a,j,b){lx.fillStyle='#0c1118';lx.fillRect(0,0,1024,192);lx.fillStyle='#ffb627';lx.fillRect(0,0,10,192);lx.fillStyle='#aeb6c0';lx.font='500 34px '+EF;lx.fillText(b,36,48);lx.fillStyle='#fff';lx.font='600 60px '+EF;lx.fillText(a,36,118);lx.fillStyle='#ffb627';lx.font='500 40px '+JF;lx.textAlign='right';lx.fillText(j,992,52);lx.textAlign='left';
    const y=162;lx.fillStyle='#3a4350';lx.fillRect(40,y-3,944,6);STOPS.forEach((_,i)=>{lx.beginPath();lx.arc(40+i*944/6,y,11,0,7);lx.fillStyle=i<=stop?'#ffb627':'#e8ecf0';lx.fill()});lcdT.needsUpdate=true}
  /* adverts over the windows */
  const ads=[['Night Library','夜の図書館','Open until the last train','#1f4e79'],['Moon Curry House','月カレー','Half price after 9 PM','#a3401f'],['Lost something?','お忘れ物','Ask at Depot Gate','#2f6b4a'],['Piano for beginners','はじめてのピアノ','Any age. Really, any age.','#6b3f7d']];
  {const g=new T.Group(),am=ads.map(d=>{const[k,x]=cvs(800,128);x.fillStyle=d[3];x.fillRect(0,0,800,128);x.fillStyle='rgba(255,255,255,.10)';x.beginPath();x.arc(720,64,90,0,7);x.fill();x.fillStyle='#fff';x.font='600 42px '+EF;x.fillText(d[0],22,56);x.font='500 25px '+EF;x.fillStyle='rgba(255,255,255,.88)';x.fillText(d[2],22,100);x.font='500 34px '+JF;x.textAlign='right';x.fillText(d[1],778,76);return new T.MeshStandardMaterial({map:tex(k),roughness:.6})});let n=0;
    each((c,s)=>[-2.5,2.5].forEach(z=>[-.85,.85].forEach(o=>{const p=new T.Mesh(new T.PlaneGeometry(1.1,.17),am[(n++*3+(c>0?1:0))%am.length]);p.rotation.y=-s*Math.PI/2;p.position.set(s*(CW-.034),2.0,c+z+o);g.add(p)})));sc.add(bake(g))}
  /* which carriage this is, over each gangway */
  CARS.forEach((c,i)=>[-1,1].forEach(e=>{const[k,x]=cvs(512,96);x.fillStyle='#0c1118';x.fillRect(0,0,512,96);x.textAlign='center';x.fillStyle='#fff';x.font='600 46px '+EF;x.fillText(['Front carriage','Middle carriage','Rear carriage'][i],256,64);const p=new T.Mesh(new T.PlaneGeometry(.80,.15),new T.MeshBasicMaterial({map:tex(k)}));p.position.set(0,2.13,c+e*(CL/2-.056));p.rotation.y=e>0?Math.PI:0;sc.add(p)}));
  /* hanging straps, which swing with the train: one draw call for all of them */
  const SP=[];each((c,s)=>{for(let z=-4.1;z<=4.2;z+=.42)if(!DOORS.some(d=>Math.abs(z-d)<.5))SP.push([s*.72,c+z])});
  const sg=new T.Group();{const a=new T.Mesh(new T.BoxGeometry(.022,.17,.006),mats.trim);a.position.y=-.085;const q=new T.Mesh(new T.TorusGeometry(.046,.0085,8,20),mats.trim);q.position.y=-.215;sg.add(a,q)}
  const straps=new T.InstancedMesh(bake(sg).children[0].geometry,M('#f0eee6',.4),SP.length);straps.castShadow=true;straps.frustumCulled=false;sc.add(straps);
  const sm=new T.Matrix4(),sq=new T.Quaternion(),se=new T.Euler(),sp1=new T.Vector3(),one=new T.Vector3(1,1,1);
  const swing=(a,t,k)=>{SP.forEach(([x,z],i)=>{se.set(a+Math.sin(t*2.1+i*.5)*.045*k,0,Math.sin(t*1.5+i*.3)*.05*k);sm.compose(sp1.set(x,1.95,z),sq.setFromEuler(se),one);straps.setMatrixAt(i,sm)});straps.instanceMatrix.needsUpdate=true};swing(0,0,0);
  /* the bag on the seat and the toy under it */
  const bag=new T.Group();{const m=M('#d4622f',.85),d=M('#8f3d1a',.85);const b=new T.Mesh(rbox(.34,.40,.20,.075),m);b.position.y=.20;const p=new T.Mesh(rbox(.25,.17,.07,.03),d);p.position.set(0,.12,.11);const h=new T.Mesh(new T.TorusGeometry(.045,.011,8,16,Math.PI),d);h.position.y=.395;bag.add(b,p,h);bag.children.forEach(e=>e.castShadow=true);bag.position.set(-(CW-.30),.47,1.3);bag.rotation.set(-.12,Math.PI/2,0,'YXZ');sc.add(bag)}
  const toy=new T.Group();{const r=M('#e02f2a',.35),y=M('#ffd23f',.4),k=M('#1c1f24',.5),b=M('#cfe8ff',.2);const A=(g,m,x,yy,z)=>{const e=new T.Mesh(g,m);e.position.set(x,yy,z);e.castShadow=true;toy.add(e)};A(rbox(.075,.06,.19,.02),r,0,.058,0);A(rbox(.07,.055,.075,.015),r,0,.105,-.05);A(rbox(.074,.024,.05,.005),b,0,.108,-.05);A(new T.CylinderGeometry(.012,.016,.045,12),y,0,.105,.055);A(rbox(.08,.012,.20,.004),y,0,.038,0);[-.06,0,.06].forEach(z=>[-1,1].forEach(s=>{const w=new T.Mesh(new T.CylinderGeometry(.02,.02,.014,16),k);w.rotation.z=Math.PI/2;w.position.set(s*.04,.02,z);toy.add(w)}));toy.position.set(-.90,0,-1.75);toy.rotation.y=.7;sc.add(toy)}

  /* ---- outside ---- */
  const outs=[];const layer=(t,w,h,x,y,wrapW,tint)=>[-1,1].forEach(s=>{const m=t.clone();m.needsUpdate=true;m.wrapS=T.RepeatWrapping;m.repeat.set(w/wrapW*(s>0?1:-1),1);const mt=new T.MeshBasicMaterial({map:m,transparent:true,alphaTest:.02,depthWrite:false,toneMapped:false});mt.color.setScalar(tint);const p=new T.Mesh(new T.PlaneGeometry(w,h),mt);p.rotation.y=-s*Math.PI/2;p.position.set(s*x,y,0);p.renderOrder=-10+30/x;sc.add(p);outs.push({m,s,wrapW,w,p,off:s*.37})});
  {const [c,x]=cvs(16,256),g=x.createLinearGradient(0,0,0,256);const q=ST.space?['#02030a','#050918','#0a1230']:ST.sky||['#050a12','#12304a','#33566b'];g.addColorStop(0,q[0]);g.addColorStop(.62,q[1]);g.addColorStop(1,q[2]);x.fillStyle=g;x.fillRect(0,0,16,256);[-1,1].forEach(s=>{const p=new T.Mesh(new T.PlaneGeometry(700,110),new T.MeshBasicMaterial({map:tex(c),toneMapped:false,depthWrite:false}));p.rotation.y=-s*Math.PI/2;p.position.set(s*150,28,0);p.renderOrder=-20;sc.add(p)})}
  if(ST.moon){const[c,x]=cvs(256,256),g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,92,70,1)');g.addColorStop(.36,'rgba(232,48,40,1)');g.addColorStop(.40,'rgba(190,24,26,.42)');g.addColorStop(1,'rgba(150,10,16,0)');x.fillStyle=g;x.fillRect(0,0,256,256);x.globalAlpha=.16;x.fillStyle='#5a0808';[[104,112,15],[148,96,10],[134,150,19],[98,150,8]].forEach(([a,b,r])=>{x.beginPath();x.arc(a,b,r,0,7);x.fill()});
    const p=new T.Mesh(new T.PlaneGeometry(42,42),new T.MeshBasicMaterial({map:tex(c),transparent:true,toneMapped:false,depthWrite:false}));p.rotation.y=Math.PI/2;p.position.set(-140,24,-14);p.renderOrder=-19;sc.add(p)}
  if(ST.space){/* stars, and the Earth going by below */
    const[a,x]=cvs(2048,512);for(let i=0;i<900;i++){x.globalAlpha=.25+rnd()*.75;x.fillStyle=pick(['#fff','#cfe0ff','#ffe6c4']);const q=rnd()<.06?2.6:rnd()*1.5+.4;x.beginPath();x.arc(rnd()*2048,rnd()*512,q,0,7);x.fill()}x.globalAlpha=1;layer(tex(a),620,130,120,12,520,1);
    const[b,y]=cvs(2048,512),g=y.createLinearGradient(0,0,0,512);g.addColorStop(0,'rgba(120,190,255,0)');g.addColorStop(.10,'rgba(150,210,255,.8)');g.addColorStop(.14,'#2f74c4');g.addColorStop(1,'#123a78');y.fillStyle=g;y.fillRect(0,0,2048,512);for(let i=0;i<420;i++){const px=rnd()*2048,py=90+rnd()*420,w=30+rnd()*150;y.fillStyle=rnd()<.24?'rgba(72,120,72,.5)':'rgba(255,255,255,'+(.10+rnd()*.28)+')';[0,-2048,2048].forEach(o=>{y.beginPath();y.ellipse(px+o,py,w,4+rnd()*13,(rnd()-.5)*.2,0,7);y.fill()})}layer(tex(b),420,60,70,-29,260,1)}
  else{layer(skyline('far'),620,46,120,10,170,ST.sky?.95:.75);layer(skyline('mid'),400,32,48,5,105,.95);layer(skyline('near'),260,17,17,0,62,1.15)}
  outs.forEach(o=>{o.p.renderOrder=-Math.abs(o.p.position.x)/10});
  {const m=M('#3b4249',.9);[-1,1].forEach(s=>{const p=new T.Mesh(new T.BoxGeometry(.2,1.0,260),m);p.position.set(s*3.6,-.45,0);p.userData.par=s;sc.add(p);if(s>0)parapet=p})}
  var parapet;const poles=[];for(let i=0;i<8;i++){const g=new T.Group();const m=mats.under,a=new T.Mesh(new T.BoxGeometry(.16,5,.16),m);a.position.y=1.4;g.add(a);const l=new T.Mesh(new T.BoxGeometry(.35,.07,.12),new T.MeshBasicMaterial({color:new T.Color(3,2.3,1.3)}));l.position.set(i%2?-.3:.3,2.6,0);g.add(l);g.position.x=i%2?3.4:-3.4;sc.add(g);poles.push(g)}
  /* platform */
  const pf=new T.Group(),pfb=new T.Group();sc.add(pf);pf.visible=false;const [sc2,sx]=cvs(1024,256),signT=tex(sc2);
  {const tl=M('#c9c6bc',.55),gr=M('#8d9196',.6),dk=M('#3b4046',.6);const P=(w,h,d,m,x,y,z)=>{const e=new T.Mesh(new T.BoxGeometry(w,h,d),m);e.position.set(x,y,z);pfb.add(e);return e};
   const signM=new T.MeshBasicMaterial({map:signT});
   P(5.4,.5,76,gr,1.55+2.7,-.26,0);P(.32,.012,76,mats.yellow,2.05,0,0);P(.12,4.4,76,tl,6.7,2.1,0);P(5.6,.12,76,dk,4.3,3.35,0);P(.14,.5,76,M(ST.band,.6),6.66,2.35,0);
   for(let z=-36;z<=36;z+=6)P(.34,3.4,.34,tl,4.9,1.6,z);for(let z=-36;z<=36;z+=4)P(.2,.05,2.6,mats.light,3.2,3.26,z);
   for(let z=-34.2;z<=34.3;z+=7.6){const p=new T.Mesh(new T.PlaneGeometry(2.8,.7),signM);p.rotation.y=-Math.PI/2;p.position.set(6.55,1.62,z);pfb.add(p)}
   for(let z=-30.4;z<=31;z+=7.6)P(.5,.09,1.7,M('#8a5a34',.6),6.2,.46,z);
   pf.add(bake(pfb));const l=new T.PointLight(C('#fff2dd'),.9,14,1.6);l.position.set(3.6,2.8,0);pf.add(l)}
  function sign(i){sx.fillStyle='#f4f6f7';sx.fillRect(0,0,1024,256);sx.fillStyle='#ffb627';sx.fillRect(0,214,1024,42);sx.fillStyle='#14161a';sx.textAlign='center';sx.font='700 88px '+EF;sx.fillText(STOPS[i][0],512,112);sx.font='500 50px '+JF;sx.fillStyle='#4a5058';sx.fillText(STOPS[i][1],512,184);sx.textAlign='left';signT.needsUpdate=true}

  /* ---- ride state ---- */
  const val=x=>typeof x==='function'?x(f):x;const nm=c=>c.secret?c.name:c.name+', '+c.age;
  const f={name:ctx.name,met:{},toy:0,pen:0,bun:0,bag:true,sticker:false,exam:ctx.exam()};const got={},heard=new Set(ctx.heard||[]);let fresh=0;
  let stop=0,phase='intro',pt=0,v=0,dist=0,acc=0,d0=0,pDist=0,doors=0,skip=false,ended=false,paused=true,quest='';const V=15;
  /* one secret passenger at most, decided now and seated later */
  let secret=null;{let k=Math.random();for(const c of SECRET){if(ctx.preview?ctx.preview===c.id:k<c.odds){const on=1+Math.floor(Math.random()*3),front=Math.random()<.5;secret={...c,secret:true,name:val(c.name),on,off:on+2,side:front?-1:1,z:front?-F-3.7:F+1.3};break}k-=c.odds}}
  const vm=new T.MeshStandardMaterial({vertexColors:true,roughness:.66});
  /* people are modelled when they get on, so boarding the train stays quick */
  const people=CAST.concat(secret||[]).map(c=>{const p={c,state:'away',sit:0,walk:0,path:[],root:new T.Group()};
    const b=$('button','mt-tag'+(c.secret?' sec':''),'<span></span>');b.hidden=true;b.onclick=()=>goTalk(p);tags.appendChild(b);p.tag=b;p.lab=b.firstChild;return p});
  function model(p){if(p.st)return p;Object.assign(p,person(p.c.id,vm));if(LOOK[p.c.id]&&LOOK[p.c.id].ghost){const m=new Map();p.root.traverse(o=>{if(!o.isMesh||o.material.isMeshBasicMaterial)return;if(!m.has(o.material)){const q=o.material.clone();q.transparent=true;q.opacity=.5;q.emissive=C('#2f8f78');q.emissiveIntensity=.7;m.set(o.material,q)}o.material=m.get(o.material);o.castShadow=false})}p.root.visible=false;sc.add(p.root);return p}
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
    if(Math.abs(z)>END||Math.hypot(x,lz-2.5)<.2)return false;if(lz>CL/2-.3)return ax<.48;return ax<(DOORS.some(d=>Math.abs(lz-d)<.42)?1.16:.76)}
  const SEATS=[];each((c,s)=>[-3.7,-2.9,-2.1,-1.3,1.3,2.1,2.9,3.7].forEach(z=>SEATS.push({s,z:c+z})));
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
    if(p==='accel'){doorsTo=0;appear();head('Next stop',STOPS[stop+1])}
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
  function onOff(){moved=true;people.filter(p=>p.c.off===stop&&!p.c.secret&&(p.state==='seat'||p.state==='stand')).forEach((p,i)=>{const d=doorFor(p.c.z);p.state='walk';p.leaving=true;p.delay=i*.7;p.path=[{x:p.c.side*.45,z:p.c.z},{x:.3,z:d},{x:2.6,z:d},{x:3.4,z:d+6}]});
    if(by.tara.leaving&&!f.toy){toy.visible=false;if(/red toy/.test(quest))quest=''}if(by.tara.leaving)quest='';
    people.filter(p=>p.state==='wait').forEach((p,i)=>{p.state='walk';p.delay=2.2+i*1.2;const d=p.door,st=p.c.stands&&f.bag;p.path=[{x:1.9,z:d},{x:.1,z:d},st?{x:-.42,z:.55,end:'stand'}:{x:p.c.side*.45,z:p.c.z},...(st?[]:[{seat:1}])]})}
  function walkers(dt){people.forEach(p=>{if(p.state==='wait'){p.root.position.set(2.75,0,p.door+pf.position.z+(p.c.id==='iyer'?.9:0));p.root.rotation.y=-Math.PI/2;return}
    if(p.state!=='walk'){p.walk+=(0-p.walk)*Math.min(1,dt*8);return}
    if(p.delay>0){p.delay-=dt;return}
    const g=p.path[0];if(!g){p.walk=0;if(p.leaving){p.state='gone';p.root.visible=false}return}
    if(g.seat){const tx=seatX(p.c.side),ty=face(p.c.side);p.walk*=Math.max(0,1-dt*8);turn(p,ty,dt);p.root.position.x+=(tx-p.root.position.x)*Math.min(1,dt*4);p.root.position.z+=(p.c.z-p.root.position.z)*Math.min(1,dt*4);if(Math.abs(p.root.position.x-tx)<.12)p.sit=Math.min(1,p.sit+dt*1.7);if(p.sit>=1){p.root.position.set(tx,0,p.c.z);p.root.rotation.y=ty;p.state='seat';p.path=[]}return}
    if(p.sit>0){p.sit=Math.max(0,p.sit-dt*1.8);p.root.position.x+=(p.c.side*.75-p.root.position.x)*Math.min(1,dt*3);return}
    const dx=g.x-p.root.position.x,dz=g.z-p.root.position.z,l=Math.hypot(dx,dz),sp=(p.c.id==='dsouza'?.75:1.15);if(l<.06){p.path.shift();if(g.end==='stand'){p.state='stand';p.root.rotation.y=.7}return}
    const s=Math.min(l,sp*dt);p.root.position.x+=dx/l*s;p.root.position.z+=dz/l*s;p.walk+=(1-p.walk)*Math.min(1,dt*6);turn(p,Math.atan2(dx,dz),dt);
    /* step aside for people walking past */
    if(!talk&&!me.sit&&Math.abs(p.root.position.z-me.z)<.9&&Math.abs(p.root.position.x-me.x)<.55&&Math.abs(p.root.position.x)<1){const nx=me.x+(p.root.position.x>me.x?-1:1)*dt*.9;if(free(nx,me.z))me.x=nx}})}
  function turn(p,a,dt){let d=a-p.root.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));p.root.rotation.y+=d*Math.min(1,dt*7)}
  const busy=()=>people.some(p=>p.state==='walk'&&!(p.leaving&&p.root.position.x>2.2));
  function train(dt){pt+=dt;const v0=v;
    if(phase==='intro'){if(pt>2.2)setPhase('accel')}
    else if(phase==='accel'){v=V*smooth(pt/6);dist+=v*dt;if(pt>=6)setPhase('cruise')}
    else if(phase==='cruise'){v=V;dist+=v*dt;if(!talk&&!solo&&pt>2.4&&(skip||pt>70))setPhase('near')}
    else if(phase==='near'){v=V;dist+=v*dt;if(pt>=3.6)setPhase('brake')}
    else if(phase==='brake'){const u=clamp(pt/6,0,1);v=V*(1-smooth(u));dist=d0+V*6*(u-u*u*u+u*u*u*u/2);if(u>=1){v=0;dist=pDist;setPhase('dwell')}}
    else if(phase==='dwell'){v=0;if(stop===STOPS.length-1){if(!moved&&pt>1.4&&!talk){moved=true;people.filter(p=>(p.state==='seat'||p.state==='stand')&&!p.c.secret).forEach((p,i)=>{const d=doorFor(p.c.z);p.state='walk';p.leaving=true;p.delay=i*.7;p.path=[{x:p.c.side*.45,z:p.c.z},{x:.15,z:d},{x:2.6,z:d},{x:3.4,z:d+6}]})}if(moved&&!talk&&!busy()&&pt>5)ending()}
      else{if(!moved&&pt>1.3&&!talk)onOff();if(moved&&!busy()&&pt>5&&!talk&&doorsTo){doorsTo=0;ctx.play(1175,0,.25,.04,'triangle');ctx.play(988,.2,.35,.04,'triangle')}if(!doorsTo&&doors<.02){people.forEach(p=>{if(p.leaving&&p.state==='walk'){p.root.position.x=Math.max(p.root.position.x,2.4)}});setPhase('accel')}}}
    acc+=(((v-v0)/Math.max(dt,.001))-acc)*Math.min(1,dt*4);
    doors+=clamp(doorsTo-doors,-dt*.9,dt*.9);const e=smooth(doors);leaves.forEach(l=>{l.g.position.z=l.k*e*(DW-.06);l.g.position.x=Math.min(1,e*8)*.045});
    const pz=dist-pDist;pf.position.z=pz;if(phase!=='near'&&phase!=='brake'&&phase!=='dwell'&&pz>72)pf.visible=false;parapet.position.x=pf.visible?9:3.6;
    people.forEach(p=>{if(p.leaving&&p.root.position.x>2.2&&phase==='accel')p.root.position.z+=v*dt;if(p.leaving&&p.root.position.z>50){p.root.visible=false;p.state='gone'}});
    outs.forEach(o=>o.m.offset.x=((o.off+(o.s>0?-1:1)*dist/o.wrapW)%1));
    poles.forEach((g,i)=>{const sp=18*4;let z=((dist+i*9)%sp+sp)%sp-sp/2;g.position.z=z;g.visible=!(pf.visible&&g.position.x>0)});
    rainT.offset.y=(performance.now()/9000)%1;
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
    const ox=me.x,oz=me.z,stuck=!free(me.x,me.z);if(stuck||free(me.x+me.vx*dt,me.z))me.x=clamp(me.x+me.vx*dt,-1.16,1.16);else me.vx=0;if(free(me.x,me.z+me.vz*dt))me.z+=me.vz*dt;else if(stuck)me.x+=(0-me.x)*Math.min(1,dt*6);else me.vz=0;
    people.forEach(p=>{if(p.state!=='stand')return;const dx=me.x-p.root.position.x,dz=me.z-p.root.position.z,q=Math.hypot(dx,dz)||1;if(q<.45){me.x+=dx/q*(.45-q);me.z+=dz/q*(.45-q)}});
    me.speed=Math.hypot(me.x-ox,me.z-oz)/Math.max(dt,.001);bob+=dt*me.speed*3.4;
    if(me.y>0||me.vy>0){me.vy-=8*JH/JUMP/JUMP*dt;me.y+=me.vy*dt;if(me.y<=0)me.y=me.vy=0}}
  const jump=()=>{if(!paused&&!frozen&&!talk&&!me.sit&&!me.y)me.vy=4*JH/JUMP};
  function sitAt(q){me.sit=q;me.x=q.s*.62;me.z=q.z;me.y=me.vy=0;lookQ.yaw=q.s*Math.PI/2;lookQ.pitch=-.05;ctx.play(170,0,.12,.05)}
  function stand(){me.x=me.sit.s*.6;me.z=me.sit.z;me.sit=null}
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
  function view(dt,t){let gx,gz,gy,gyaw=lookQ.yaw,gp=lookQ.pitch;
    if(talk){talk.t+=dt;const p=talk.p;headPos(p,hv);const s=Math.sign(p.root.position.x)||-1;const st=p.sit<.5&&p.state!=='walk';gx=st?.55:s>0?-.42:.42;gz=st?p.root.position.z+.75:p.root.position.z;gy=clamp(hv.y+.12,p.c.id==='cat'?1.1:1.02,1.6);const dx=hv.x-cp.x,dz=hv.z-cp.z,l=Math.hypot(dx,dz);gyaw=Math.atan2(-dx,-dz);const lift=innerHeight<innerWidth?.17:.22;gp=Math.atan2(hv.y-cp.y,l)-lift;me.x=gx;me.z=gz;me.speed=0}
    else{walk(dt);gx=me.sit?me.sit.s*(CW-.38):me.x;gz=me.z;gy=me.sit?1.18:1.55}
    const k=1-Math.exp(-dt*(talk||me.sit?4.2:30)),k2=1-Math.exp(-dt*(talk?5:60));cp.x+=(gx-cp.x)*k;cp.z+=(gz-cp.z)*k;cp.y+=(gy-cp.y)*(1-Math.exp(-dt*(talk?5:9)));let d=gyaw-cy;d=Math.atan2(Math.sin(d),Math.cos(d));cy+=d*k2;cpit+=(gp-cpit)*k2;if(talk){lookQ.yaw=cy;lookQ.pitch=cpit}
    const sh=reduce?0:v/V;cam.position.set(cp.x+Math.sin(t*1.3)*.006*sh,cp.y+me.y+(reduce?0:Math.abs(Math.sin(bob))*.028*Math.min(1,me.speed/2))+Math.sin(t*9.1)*.0016*sh,cp.z-clamp(acc,-4,4)*(reduce?0:.012));cam.rotation.set(cpit+(reduce?0:clamp(acc,-4,4)*.004),cy,Math.sin(t*.9)*.005*sh);
    const wf=innerWidth<innerHeight?84:70,tf=talk?(innerWidth<innerHeight?56:46):wf;if(Math.abs(cam.fov-tf)>.05){cam.fov+=(tf-cam.fov)*(1-Math.exp(-dt*4));cam.updateProjectionMatrix()}
    if(key.castShadow){const z=Math.round(cam.position.z*2)/2;key.position.z=z+1.1;key.target.position.z=z}}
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

  /* ---- loop ---- (shadows are redrawn every third frame, which nobody can see and saves a third of the work) */
  let fr=0;
  let alive=true,last=0,slowT=0,slowN=0,T0=0,said=0;
  function loop(now){if(!alive)return;requestAnimationFrame(loop);const raw=last?(now-last)/1000:.016;last=now;const dt=clamp(raw,0,.05),t=now/1000;
    if(!R){ctx.rumble(0);slowT=slowN=0;for(const h of live.hooks)h(dt,t);return}
    if(!paused){train(dt);rails(dt);walkers(dt);
      if(talk&&!waitC){typed+=dt*46;const n=Math.floor(typed);if(n>=full.length)lineDone();else{say.querySelector('p').textContent=full.slice(0,n);if(n-said>4||n<said){said=n;if(/\w/.test(full[n]||''))ctx.play(talk.p.c.voice*(.94+Math.random()*.14),0,.05,.018,'triangle')}}}
      if(hintT>0){hintT-=dt;if(hintT<=0)setHint(quest)}
    }else ctx.rumble(v/V*.35);
    view(dt,t);prompt();
    if(flick>0){flick-=dt;const q=flick>0&&Math.sin(t*47)+Math.sin(t*31)>.2?.35:1;mats.light.color.setRGB(...ST.light).multiplyScalar(q);hemi.intensity=.40*q;key.intensity=.80*q}
    people.forEach(p=>{if(!p.st||!p.root.visible)return;const far=Math.hypot(p.root.position.x-cp.x,p.root.position.z-cp.z);p.detail(far<5);if(far>30)return;const tk=talk&&talk.p===p;let tg=null;if(p.state!=='walk'&&(tk||(p.state!=='wait'&&!p.st.sleep&&Math.hypot(p.root.position.x-cp.x,p.root.position.z-cp.z)<1.5&&!talk)))tg=cam.position;p.pose(dt,t,p.sit,p.walk,tk&&!waitC?1:0,tg)});
    if(!reduce)swing(clamp(acc,-4,4)*.09,t,v/V);
    placeTags();for(const h of live.hooks)h(dt,t);if(fr++%3===0)R.shadowMap.needsUpdate=true;if(!covered)R.render(sc,cam);
    if(!document.hidden&&raw<.5&&t>T0+3&&t>easy){slowT+=raw;slowN++;if(slowT>2){const av=slowT/slowN;slowT=slowN=0;if(av>.03&&shadows){shadows=R.shadowMap.enabled=false;key.castShadow=false;sc.traverse(o=>{if(o.material)o.material.needsUpdate=true})}else if(av>.027&&PR>.65){PR=Math.max(.65,PR-.2);R.setPixelRatio(PR);size()}}}}
  function close(again){if(!alive)return;alive=false;open=null;api.live=null;live.ends.forEach(h=>h());ctx.rumble(0);removeEventListener('keydown',kd,true);removeEventListener('keyup',ku,true);removeEventListener('blur',blur);removeEventListener('resize',size);L.forEach(([o,n,g])=>o.removeEventListener(n,g));if(locked())document.exitPointerLock();
    const kill=()=>{root.remove();sc.traverse(o=>{if(o.geometry)o.geometry.dispose();[].concat(o.material||[]).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})});for(const k in G0)delete G0[k];if(sc.environment)sc.environment.dispose();gfx.stop()};
    if(again===true)kill();else{root.classList.remove('in');setTimeout(kill,600)}
    ctx.onClose();if(again!==true&&back&&back.isConnected&&back.focus)back.focus({preventScroll:true})}
  open={close};root.tabIndex=-1;tick();sign(0);pf.visible=true;pDist=0;phase='intro';head('Now at',STOPS[0]);bNext.hidden=true;paused=false;
  root.focus({preventScroll:true});
  const go=()=>{hideCard();root.focus({preventScroll:true});if(!touch){relock=false;lock()}setHint(hints,12)};
  function intro(){const rest=STYLES.length-owned.length;
    showCard(`<h2>The Last Train</h2><p class="lead">The night line from Platform 12 to the harbour. Sixteen passengers, aged 6 to 81, get on and off in three carriages. Walk up and talk to them before their stop, and each one stamps your ticket. Very rarely, somebody else is on board too.</p>
      ${ctx.online?'<p class="sm">Other riders are on this train live. They see your name, where you are, and how long you have been on board. You can chat with them, and messages are not saved. Everyone gets their own stops and passengers.</p>':''}
      <dl>${touch?'<dt>Left side</dt><dd>Drag to walk</dd><dt>Right side</dt><dd>Drag to look around</dd><dt>Button</dt><dd>Talk, pick up, or sit down</dd>':`<dt>W A S D</dt><dd>Walk. Hold Shift to run</dd><dt>Mouse</dt><dd>Look around. Press Esc to get your mouse back</dd><dt>E</dt><dd>Talk, pick up, or sit down</dd><dt>Space</dt><dd>Jump</dd>${ctx.online?'<dt>T</dt><dd>Chat with other riders</dd>':''}`}</dl>
      ${owned.length>1?`<h3>Train style</h3><div class="mt-sty">${owned.map(q=>`<button data-sty="${q.id}" aria-pressed="${q===ST}" style="--c:${q.seat[0]}"><i></i>${q.name}</button>`).join('')}</div><p class="sm">${rest?rest+' more to find.':'You have them all.'}</p>`:''}
      ${ctx.creator?`<h3>Creator only: preview a secret passenger</h3><div class="mt-sty">${SECRET.map(q=>`<button data-pre="${q.id}" aria-pressed="${ctx.preview===q.id}" style="--c:${q.col}"><i></i>${typeof q.name==='string'?q.name:'Older you'}</button>`).join('')}</div><p class="sm">They get on within the first three stops. Previews don't give the badge.</p>`:''}`,[['Start the ride',go,1],['Not now',()=>close()]],()=>close());
    const again=o=>{const c2=Object.assign({},ctx,o,{heard:[...heard]}),oc=ctx.onClose;ctx.onClose=()=>{};close(true);ctx.onClose=oc;start(c2)};
    card.querySelectorAll('[data-sty]').forEach(b=>b.onclick=()=>{if(b.dataset.sty===ST.id)return;ctx.setStyle(b.dataset.sty);again({style:b.dataset.sty})});
    card.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>again({preview:ctx.preview===b.dataset.pre?null:b.dataset.pre}))}
  intro();
  /* for add-ons in their own files: the scene, what the ride is doing, and hooks called with (dt, t) before each frame is drawn */
  const live={T,scene:sc,camera:cam,get renderer(){return R},root,ctx,
    /* exposure: how bright the picture is. cover(true): something else fills the screen, so the train is not drawn */
    get exposure(){return exposure},set exposure(v){exposure=v;if(R)R.toneMappingExposure=v},cover(on){covered=!!on},hooks:[],/* ends: called once when the ride closes */ends:[],
    /* taken(side, z), set by an add-on: somebody it added sits there. used(side, z): a passenger or your bag is there. tell: the line of text at the bottom */
    taken:null,/* chat: the riders' chat, set by ride-live.js. frozen: lock(true) is on */chat:null,/* voice: their voice chat (voice.js), too */voice:null,get frozen(){return frozen},used:(s,z)=>(f.bag&&s<0&&Math.abs(z-1.3)<.3)||people.some(p=>p.c.side===s&&Math.abs(p.c.z-z)<.3&&/seat|walk/.test(p.state)&&!p.leaving&&p.root.visible),tell(t,s){if(!talk&&!paused&&!solo)setHint(t,s)},lock(on){frozen=!!on;prompt()},
    /* alone(true): nobody on board to see or talk to, and no stop comes up. light(strips, fill): 1 is normal, 0 is off. card and resume: the ride's own pop-up */
    get solo(){return solo},alone(on){solo=!!on;people.forEach(p=>{if(!p.st)return;if(solo){if(p.root.visible){p.hid=true;p.root.visible=false}}else if(p.hid){p.hid=false;p.root.visible=true}});prompt()},
    light(a,b){mats.light.color.setRGB(...ST.light).multiplyScalar(a);hemi.intensity=.40*b;key.intensity=.80*b},card:showCard,resume,
    me:{get x(){return me.x},set x(v){me.x=v},get y(){return me.y},get z(){return me.z},set z(v){me.z=v},get sitting(){return!!me.sit},get yaw(){return lookQ.yaw},set yaw(v){lookQ.yaw=v},get pitch(){return lookQ.pitch},set pitch(v){lookQ.pitch=v}},
    ride:{get stop(){return stop},get phase(){return phase},get moving(){return v>.05},get carriage(){return me.z<-F/2?0:me.z>F/2?2:1},get talking(){return!!talk},get paused(){return paused},get ended(){return ended},get seconds(){return Math.max(0,last/1000-T0)}}};
  api.live=live;if(ctx.extra)ctx.extra(live);
  requestAnimationFrame(n=>{T0=n/1000;loop(n);root.classList.add('in')});return true}
const api=window.P12Metro={open:start,live:null,get running(){return !!open}};
})();
