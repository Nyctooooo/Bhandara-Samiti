
const root=await figma.getNodeByIdAsync(M.Home);header(root,M,mobile);const w=root.width, pad=mobile?24:w<1000?32:48, iw=w-2*pad;
const hero=section(root,'Hero / Free food, good people','paper',pad,24);
if(w>1000){
const row=box(hero,'Hero columns',iw,null,'HORIZONTAL',null,0,24),words=box(row,'Opening message',760,null,'VERTICAL',null,0,20);
text(words,'DELHI / COME HUNGRY. EVERYONE IS WELCOME.',11,'cobalt',3,760);
text(words,'FREE FOOD.\nGOOD PEOPLE.\nNEAR YOU.',120,'ink',0,760);
text(words,'Find a bhandara nearby. Check what’s serving. Pull up a plate.',17,'muted',1,660);
const actions=box(words,'Find food actions',720,52,'HORIZONTAL',null,0,16);button(actions,'Find food near me →',244,'Primary',M['Choose area'],'OVERLAY');button(actions,'Choose campus / area',244,'Outline',M['Choose area'],'OVERLAY');
text(words,'NO ACCOUNT NEEDED TO EAT. NO ONE LEFT OUT.',10,'green',3,720);
const poster=art(row,'Floating thali / hero poster',560,576);const food=img(poster,'hero',570,560);food.x=-8;food.y=0;
const stamp=box(poster,'Brutal red sticker',176,null,'VERTICAL','tomato',16,0);stamp.x=350;stamp.y=420;stamp.rotation=-7;text(stamp,'ONE TABLE.\nMANY PLATES.',24,'white',0,144);
}else{
text(hero,'DELHI / ONE TABLE. EVERYONE WELCOME.',10,'cobalt',3,iw);
const poster=art(hero,'Hero / responsive poster',iw,mobile?354:470);text(poster,'FREE FOOD.\nNEAR YOU.',mobile?70:100,'ink',0,iw);
const food=img(poster,'hero',mobile?220:360,mobile?220:360);food.x=mobile?124:370;food.y=mobile?139:95;
const stamp=box(poster,'Come hungry sticker',134,48,'HORIZONTAL','tomato',12,0);stamp.x=0;stamp.y=mobile?267:312;stamp.rotation=5;text(stamp,'COME HUNGRY.',11,'white',3);
text(hero,'Find food nearby. Check what’s serving. Pull up a plate.',16,'muted',1,iw);
button(hero,'Find food near me →',iw,'Primary',M['Choose area']);button(hero,'Choose campus / area',iw,'Outline',M['Choose area']);
}
const ribbon=box(root,'Community ribbon',w,56,'HORIZONTAL','cobalt',pad,24);ribbon.counterAxisAlignItems='CENTER';ribbon.clipsContent=true;text(ribbon,mobile?'FREE FOOD.  GOOD PEOPLE.  ONE TABLE.':'NSUT   /   DTU   /   IGDTUW   /   IIT DELHI   /   IIIT DELHI   /   ONE TABLE.',mobile?20:27,'white',0);
await hero.screenshot({scale:mobile?.7:.4});return out({hero:hero.id});


const root=await figma.getNodeByIdAsync(M.Home),w=root.width,pad=mobile?24:w<1000?32:48,iw=w-pad*2;
const sec=section(root,'Find food / nearby results','paper',pad,24);rule(sec,iw,'ink',3);
const head=box(sec,'Finder heading',iw,null,mobile?'VERTICAL':'HORIZONTAL',null,0,24);
text(head,'WHAT’S\nSERVING?',mobile?58:88,'ink',0,mobile?iw:iw-330);
const location=box(head,'Search location',mobile?iw:306,null,'VERTICAL',null,0,12);
text(location,'YOUR STARTING POINT',10,'cobalt',3);
button(location,'NSUT Main · Change ↗',mobile?iw:306,'Outline',M['Choose area'],mobile?'NAVIGATE':'OVERLAY');
text(location,'Within 3 km · Updated just now',12,'muted',1);
const filters=box(sec,'Serving filters',iw,null,'HORIZONTAL',null,0,8);filters.layoutWrap='WRAP';
chip(filters,'Serving now',mobile?136:168,true);chip(filters,'Starting soon',mobile?146:168);chip(filters,'All nearby',mobile?136:168);chip(filters,'Map view ↗',mobile?146:168,false,M.Map);
const row=box(sec,'Results grid',iw,null,mobile?'VERTICAL':'HORIZONTAL',null,0,24);
const cw=mobile?iw:w<1000?(iw-24)/2:(iw-48)/3;
ticket(row,cw,'Lunch is\naround the corner.','NSUT Main · 0.8 km','Today / 12:30–2:30 PM','live',M.Details);
ticket(row,cw,'A little further.\nStill worth it.','Dwarka community area · 1.6 km','Today / 1:00–3:00 PM','live',M.Details);
if(w>1000||mobile)ticket(row,cw,'Your next\nregular spot.','Nearby langar venue · 2.4 km','Daily / 12:00–3:00 PM','schedule',M['Regular places']);
text(sec,'Check the latest confirmation before heading out. Listings shown here are examples.',12,'muted',1,iw);
await sec.screenshot({scale:mobile?.45:.4});return out({finder:sec.id});


const root=await figma.getNodeByIdAsync(M.Home),w=root.width,pad=mobile?24:w<1000?32:48,iw=w-pad*2;
const sec=section(root,'Community / regular tables and alerts','paper',pad,24);
const grid=box(sec,'Community poster grid',iw,null,w<1000?'VERTICAL':'HORIZONTAL',null,0,24);const cw=w<1000?iw:(iw-24)/2;
for(const a of [{name:'Regular places',title:'SOME TABLES\nOPEN EVERY DAY.',copy:'Find recurring langar and regular community meals. Check today’s schedule before you go.',key:'stack',color:'violet',ink:'ink',label:'Explore regular places →',dest:M['Regular places']},{name:'Samiti alerts',title:'GOOD FOOD.\nGREAT TIMING.',copy:'Follow your area. Get a heads-up when food is serving nearby.',key:'bell',color:'cobalt',ink:'white',label:'Join the alerts →',dest:M.Alerts}]){
const card=box(grid,a.name,cw,null,'VERTICAL',a.color,mobile?24:32,24);card.strokes=[paint('ink')];card.strokeWeight=2;
text(card,a.name.toUpperCase(),11,a.ink,3,cw-(mobile?48:64));
text(card,a.title,mobile?48:64,a.ink,0,cw-(mobile?48:64));
text(card,a.copy,16,a.ink,1,cw-(mobile?48:64));
const visual=art(card,'3D / '+a.name,cw-(mobile?48:64),mobile?220:300);const im=img(visual,a.key,mobile?244:340,mobile?244:340);im.x=(visual.width-im.width)/2;im.y=-8;
button(card,a.label,cw-(mobile?48:64),'Lime',a.dest);
}
footer(root,M);return out({community:sec.id});
