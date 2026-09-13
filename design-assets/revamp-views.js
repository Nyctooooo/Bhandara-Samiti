
function info(p,title,copy,w){const n=box(p,title,w,null,'VERTICAL',null,0,8);text(n,title,12,'cobalt',3,w);text(n,copy,18,'ink',2,w);return n;}
function mapArt(p,w,h){const s=keep(figma.createNodeFromSvg('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 800 600"><rect width="800" height="600" fill="#E9E6DB"/><path d="M-30 105L830 270M-20 415L850 570M100 -30L360 660M580 -20L380 660M-40 360L810 80" stroke="#FFFDF5" stroke-width="34"/><path d="M-30 105L830 270M-20 415L850 570M100 -30L360 660M580 -20L380 660M-40 360L810 80" stroke="#CBC7BD" stroke-width="2"/><path d="M585 305h160v140H585zM28 453h130v110H28z" fill="#CEDCAB"/><circle cx="355" cy="293" r="105" fill="#2446EB" fill-opacity=".09"/><circle cx="355" cy="293" r="15" fill="#2446EB"/><circle cx="484" cy="221" r="26" fill="#2446EB"/><circle cx="484" cy="221" r="9" fill="#D9F36C"/><circle cx="224" cy="365" r="26" fill="#2446EB"/><circle cx="224" cy="365" r="9" fill="#D9F36C"/><circle cx="580" cy="416" r="26" fill="#BBA8F0"/><circle cx="580" cy="416" r="9" fill="#24241F"/></svg>'));s.name='Illustrative neighbourhood map';s.resize(w,h);p.appendChild(s);return s;}
const root=await figma.getNodeByIdAsync(M[view]);header(root,M,mobile);const w=root.width,pad=mobile?24:w<1000?32:48,iw=w-pad*2,stack=w<1000;
const S=section(root,view+' / main content','paper',pad,32);
const navModal=mobile?'NAVIGATE':'OVERLAY';
if(view==='Details'){
heading(S,'SERVING NOW / CONFIRMED 5 MIN AGO','LUNCH IS AROUND\nTHE CORNER.',null,stack?56:96);
const row=box(S,'Details and directions',iw,null,stack?'VERTICAL':'HORIZONTAL',null,0,32),a=box(row,'Food and access',stack?iw:800,null,'VERTICAL',null,0,24),cw=a.width;
const strip=box(a,'Serving facts',cw,null,stack?'VERTICAL':'HORIZONTAL','lime',24,24);info(strip,'WHEN','Today · 12:30–2:30 PM',stack?cw-48:320);info(strip,'DISTANCE','0.8 km from NSUT Main',stack?cw-48:360);
text(a,'A fresh community lunch, open to everyone. Come while serving is confirmed and help keep the information current.',18,'ink',1,cw);
rule(a,cw);info(a,'WHERE','Community hall near NSUT Main\nDwarka, New Delhi · Sample address',cw);
info(a,'WHAT TO EXPECT','Vegetarian meal · Free entry\nNo registration or student ID needed',cw);text(a,'Please respect the host, avoid food waste and follow the serving queue.',14,'muted',1,cw);
const b=box(row,'Directions card',stack?iw:512,null,'VERTICAL','white',24,20);b.strokes=[paint('ink')];b.strokeWeight=2;mapArt(b,b.width-48,260);
text(b,'YOUR NEXT PLATE\nIS CLOSE.',38,'ink',0,b.width-48);button(b,'Get directions ↗',b.width-48,'Primary',M.Directions,navModal);button(b,'Share this bhandara',b.width-48,'Outline',M.Share,navModal);button(b,'Report an update',b.width-48,'Outline',M.Report,navModal);
}
if(view==='Regular places'){
const row=box(S,'Regular meals introduction',iw,null,stack?'VERTICAL':'HORIZONTAL','violet',32,24),tw=stack?iw-64:760;
const words=box(row,'Regular meals message',tw,null,'VERTICAL',null,0,20);heading(words,'REGULAR PLACES / LANGAR + COMMUNITY MEALS','SOME TABLES\nOPEN EVERY DAY.','Browse recurring meal schedules. A schedule is not a live serving confirmation.',stack?48:80);img(row,'stack',stack?Math.min(iw-64,310):430,310);
rule(S,iw,'ink',3);text(S,'YOUR REGULAR SPOTS.',stack?44:64,'ink',0,iw);button(S,'NSUT Main · Change area',Math.min(iw,320),'Outline',M['Choose area'],navModal);
const cards=box(S,'Recurring venue list',iw,null,stack?'VERTICAL':'HORIZONTAL',null,0,24);const cw=stack?iw:(iw-48)/3;ticket(cards,cw,'The everyday\nlangar.','Nearby gurudwara · 2.4 km','Daily · 12:00–3:00 PM','schedule',M.Details);ticket(cards,cw,'A weekend\nat the table.','Community kitchen · 3.1 km','Sunday · 12:00–2:00 PM','schedule',M.Details);if(!stack)ticket(cards,cw,'Evening meals.\nWarm welcomes.','Community hall · 2.8 km','Friday · 6:00–8:00 PM','schedule',M.Details);
}
if(view==='Map'){
heading(S,'NEARBY / MAP VIEW','FOLLOW THE FOOD.',null,stack?56:88);
const filters=box(S,'Map actions',iw,null,stack?'VERTICAL':'HORIZONTAL',null,0,16);button(filters,'NSUT Main · Change',Math.min(iw,300),'Outline',M['Choose area'],navModal);button(filters,'List view →',Math.min(iw,200),'Primary',M.Home);
const row=box(S,'Map and nearby listings',iw,null,stack?'VERTICAL':'HORIZONTAL',null,0,24);
const board=box(row,'Neighbourhood map',stack?iw:864,null,'VERTICAL',null,0,12);mapArt(board,board.width,stack?400:570);text(board,'ILLUSTRATIVE MAP / DISTANCES START AT THE SELECTED AREA',10,'muted',3,board.width);
const list=box(row,'Nearest result',stack?iw:456,null,'VERTICAL',null,0,16);ticket(list,list.width,'Lunch is\naround the corner.','NSUT Main · 0.8 km','Today · 12:30–2:30 PM','live',M.Details);
}
if(view==='Alerts'){
const row=box(S,'Alert signup',iw,null,stack?'VERTICAL':'HORIZONTAL',null,0,32);
const poster=box(row,'Alerts / cobalt poster',stack?iw:640,null,'VERTICAL','cobalt',32,24);text(poster,'GOOD FOOD.\nGREAT TIMING.',stack?56:88,'white',0,poster.width-64);text(poster,'Follow your area. Let the next plate find you.',18,'white',1,poster.width-64);img(poster,'bell',poster.width-64,stack?220:350);
const form=box(row,'Alert preferences',stack?iw:672,null,'VERTICAL',null,0,24),fw=form.width;heading(form,'JOIN THE SAMITI / FOOD ALERTS','WHERE SHOULD\nWE LOOK?',null,stack?48:64);button(form,'NSUT Main · Change area',fw,'Outline',M['Choose area'],navModal);
text(form,'How far would you travel?',16,'ink',2,fw);const r=box(form,'Alert radius',fw,null,'HORIZONTAL',null,0,8);chip(r,'1 km',(fw-16)/3);chip(r,'3 km',(fw-16)/3,true);chip(r,'5 km',(fw-16)/3);
text(form,'✓ New bhandaras nearby\n✓ Serving starts and important changes\n○ Regular-service reminders',16,'ink',1,fw);
text(form,'You choose what to follow. Pause or change alerts at any time.',14,'muted',1,fw);button(form,'Continue to notifications →',fw,'Primary',M['Notification permission'],navModal);hit(form,'Privacy and data',M.Privacy,200);
}
if(view==='Join'){
const row=box(S,'Contributor application',iw,null,stack?'VERTICAL':'HORIZONTAL',null,0,48);
const a=box(row,'Contributor invitation',stack?iw:592,null,'VERTICAL','lime',32,24);text(a,'KEEP THE\nTABLE GOING.',stack?56:84,'ink',0,a.width-64);text(a,'Become a contributor. Add bhandaras, keep serving times current and help students reach a meal.',18,'ink',1,a.width-64);img(a,'pin',a.width-64,250);text(a,'Followers receive alerts. Approved contributors can publish and update listings.',14,'ink',1,a.width-64);
const b=box(row,'Application form',stack?iw:704,null,'VERTICAL',null,0,20),fw=b.width;heading(b,'CONTRIBUTOR MEMBERSHIP','JOIN THE SAMITI.',null,48);field(b,'Full name','Your name','',fw);field(b,'Email','you@example.com','We’ll use this for your application.',fw);field(b,'Campus / area','Choose your campus or neighbourhood','',fw);field(b,'Your connection to the community','Student / organiser / volunteer','',fw);field(b,'How would you like to help?','Tell us a little about yourself','',fw);text(b,'By applying, you agree to share accurate information and follow the community guidelines.',13,'muted',1,fw);button(b,'Submit application →',fw,'Primary',M['Application pending'],navModal);hit(b,'Already a contributor? Sign in',M['Sign in'],300);
}
if(view==='Sign in'){
heading(S,'CONTRIBUTOR ACCESS','WELCOME\nBACK.',null,stack?64:104);
const row=box(S,'Sign in panel',iw,null,stack?'VERTICAL':'HORIZONTAL',null,0,48);
const form=box(row,'Sign in form',stack?iw:560,null,'VERTICAL','white',32,24),fw=form.width-64;field(form,'Email','you@example.com','Use the email linked to your membership.',fw);field(form,'One-time code','Enter your 6-digit code','A code is sent after you request it.',fw);button(form,'Continue to workspace →',fw,'Primary',M.Workspace);text(form,'DEMO FLOW / SIGN-IN IS NOT CONNECTED',10,'muted',3,fw);
const msg=box(row,'Member access note',stack?iw:640,null,'VERTICAL',null,0,24);text(msg,'GOOD INFORMATION\nGETS PEOPLE FED.',stack?44:72,'ink',0,msg.width);text(msg,'Your workspace brings your listings, confirmations and updates into one place.',18,'muted',1,msg.width);button(msg,'Apply to contribute',Math.min(msg.width,280),'Outline',M.Join);
}
if(view==='Publish'||view==='Regular service'){
const regular=view==='Regular service';heading(S,'CONTRIBUTOR / NEW LISTING',regular?'MAKE IT\nA REGULAR THING.':'PUT A MEAL\nON THE MAP.',null,stack?56:88);
const tabs=box(S,'Listing type',iw,null,stack?'VERTICAL':'HORIZONTAL',null,0,12);button(tabs,'One-time bhandara',Math.min(iw,250),regular?'Outline':'Primary',M.Publish);button(tabs,'Regular service',Math.min(iw,250),regular?'Primary':'Outline',M['Regular service']);
const row=box(S,'Editor and preview',iw,null,stack?'VERTICAL':'HORIZONTAL',null,0,48),form=box(row,'Listing form',stack?iw:800,null,'VERTICAL',null,0,20),fw=form.width;
field(form,regular?'Venue name':'Bhandara name',regular?'Community langar':'Community lunch','Use a name people can recognise.',fw);field(form,'Address and landmark','Add the full address and a useful landmark','Exact location helps students reach the serving point.',fw);field(form,'Campus / nearby area','NSUT Main','Distances are measured from the selected area.',fw);
if(regular)field(form,'Repeat schedule','Every day','Select days and keep the schedule up to date.',fw);else field(form,'Date','18 September 2026','',fw);
const time=box(form,'Serving window',fw,null,stack?'VERTICAL':'HORIZONTAL',null,0,16);field(time,'Starts at','12:30 PM','',stack?fw:(fw-16)/2);field(time,'Ends at','2:30 PM','',stack?fw:(fw-16)/2);
field(form,'Food and access details','Vegetarian meal · Open to everyone','Include registration, access or queue requirements.',fw);field(form,'Contact for verification','Private phone or email','For verification only; not shown publicly.',fw);
text(form,'✓ I can confirm this information and will update the listing if plans change.',14,'ink',1,fw);
const actions=box(form,'Publishing actions',fw,null,stack?'VERTICAL':'HORIZONTAL',null,0,16);button(actions,'Review listing →',stack?fw:300,'Primary',M.Review,navModal);button(actions,'Save draft',stack?fw:220,'Outline',M['Draft saved'],navModal);
const prev=box(row,'Student-facing preview',stack?iw:496,null,'VERTICAL','violet',24,20);text(prev,'WHAT STUDENTS WILL SEE',11,'ink',3,prev.width-48);ticket(prev,prev.width-48,regular?'Your next\nregular spot.':'Community\nlunch.','Near NSUT Main · Sample location',regular?'Daily · 12:00–3:00 PM':'18 Sep · 12:30–2:30 PM',regular?'schedule':'soon',M.Details);
}
if(view==='Workspace'){
heading(S,'CONTRIBUTOR / YOUR WORKSPACE','KEEP IT\nCURRENT.',null,stack?64:96);button(S,'Add a bhandara +',Math.min(iw,300),'Primary',M.Publish);
const metrics=box(S,'Listing overview',iw,null,stack?'VERTICAL':'HORIZONTAL',null,0,16);for(const [v,label,c] of [['02','SERVING NOW','lime'],['01','NEEDS AN UPDATE','tomato'],['01','DRAFT','violet']]){const card=box(metrics,label,stack?iw:(iw-32)/3,null,'VERTICAL',c,24,12);text(card,v,72,c==='tomato'?'white':'ink',0);text(card,label,12,c==='tomato'?'white':'ink',3);}
const list=box(S,'Manage listings',iw,null,'VERTICAL',null,0,24);
for(const [title,status] of [['Community lunch','Last confirmed 5 minutes ago'],['Weekly langar','Schedule review due']]){const c=box(list,title,iw,null,'VERTICAL','white',24,20);c.strokes=[paint('ink')];c.strokeWeight=2;text(c,title,32,'ink',2,iw-48);text(c,status,14,'muted',1,iw-48);const acts=box(c,'Listing management actions',iw-48,null,stack?'VERTICAL':'HORIZONTAL',null,0,12);button(acts,'Confirm serving',stack?iw-48:250,'Primary',M['Serving confirmed'],navModal);button(acts,'Edit details',stack?iw-48:220,'Outline',M.Publish);button(acts,'Mark as ended',stack?iw-48:220,'Outline',M['Serving ended'],navModal);}
}
if(view==='About'){
const row=box(S,'The Samiti story',iw,null,stack?'VERTICAL':'HORIZONTAL','cobalt',32,24);const words=box(row,'Why this exists',stack?iw-64:780,null,'VERTICAL',null,0,24);text(words,'ONE CITY.\nONE BIG TABLE.',stack?60:100,'white',0,words.width);text(words,'Good food is already being shared. We help students find it while it is being served.',20,'white',1,words.width);img(row,'pin',stack?iw-64:420,360);
text(S,'FROM YOUR CAMPUS\nTO YOUR NEXT PLATE.',stack?48:72,'ink',0,iw);
for(const [num,title,copy] of [['01','Find food nearby','Choose a campus or neighbourhood. See serving status, distance and timing.'],['02','Join the alerts','Follow an area for relevant serving updates. Browse freely without an account.'],['03','Keep the table current','Approved contributors post meals and confirm changes. Clear information helps everyone.']]){const r=box(S,title,iw,null,stack?'VERTICAL':'HORIZONTAL',null,0,24);text(r,num,72,'cobalt',0,100);const c=box(r,title,stack?iw:iw-124,null,'VERTICAL',null,0,12);text(c,title,28,'ink',2,c.width);text(c,copy,18,'muted',1,c.width);rule(S,iw);}
button(S,'Find your next plate →',Math.min(iw,320),'Primary',M.Home);footer(root,M);
}
if(view==='Contact'){
heading(S,'CONTACT / QUESTIONS + CORRECTIONS','LET’S TALK\nABOUT THE TABLE.',null,stack?56:88);
const row=box(S,'Contact form and guidance',iw,null,stack?'VERTICAL':'HORIZONTAL',null,0,48),form=box(row,'Contact form',stack?iw:760,null,'VERTICAL',null,0,20),fw=form.width;
field(form,'Your name','Name','',fw);field(form,'Email','you@example.com','So we can reply.',fw);field(form,'Topic','Question / partnership / campus expansion','',fw);field(form,'Message','How can we help?','Please leave private or sensitive information out.',fw);button(form,'Send message →',fw,'Primary',M['Message sent'],navModal);
const note=box(row,'For listing corrections',stack?iw:536,null,'VERTICAL','lime',32,24);text(note,'FOOD UPDATE?\nREPORT IT THERE.',stack?44:56,'ink',0,note.width-64);text(note,'If a bhandara ended, moved or has incorrect timing, use Report on its listing so the correction stays attached to the right event.',18,'ink',1,note.width-64);button(note,'Find the listing',note.width-64,'Outline',M.Home);footer(root,M);
}
if(view==='Moderation'){
heading(S,'SAMITI TEAM / MODERATION','TRUST NEEDS\nUPKEEP.',null,stack?56:88);text(S,'Reports, contributor applications and schedules needing confirmation.',18,'muted',1,iw);
for(const [title,copy,cta] of [['Incorrect serving time','A student reported that Community lunch has finished.','Review listing'],['Contributor application','New volunteer application awaiting review.','Review application'],['Stale regular schedule','A recurring venue has not reconfirmed its timetable.','Request confirmation']]){const c=box(S,title,iw,null,'VERTICAL','white',24,20);c.strokes=[paint('ink')];c.strokeWeight=2;text(c,title,28,'ink',2,iw-48);text(c,copy,16,'muted',1,iw-48);button(c,cta,Math.min(iw-48,300),'Primary',cta==='Review listing'?M.Details:M['Application pending'],cta==='Review listing'?'NAVIGATE':navModal);}
}
if(view==='Privacy'||view==='Guidelines'){
const privacy=view==='Privacy';heading(S,privacy?'PRIVACY / YOUR CHOICES':'COMMUNITY / HOW WE SHOW UP',privacy?'YOUR AREA.\nYOUR CHOICE.':'EVERYONE\nIS WELCOME.',null,stack?56:88);
const blocks=privacy?[['Browse freely','You can discover food without creating an account. Choose a campus or area manually if you prefer not to share device location.'],['Control your alerts','Notification permission is optional. Pause alerts or change your area at any time.'],['Contributor information','Application and verification contact details should remain private. Only approved listing content is public.'],['Questions about your information','Use Contact for privacy questions and requests. Final data-retention and deletion details must match the implemented service.']]:[['Share accurate details','Post meals you can verify. Add an exact location, serving window and any access requirements.'],['Keep status current','Confirm when food is actually serving. Mark ended or cancelled promptly. A repeating schedule alone is not a live confirmation.'],['Respect the host and the queue','Follow venue rules, take what you need and avoid wasting food. Everyone deserves to feel welcome.'],['Report issues with care','Flag incorrect information through the listing. Do not publish private phone numbers, harassment or unrelated promotion.']];
for(const [title,copy] of blocks){rule(S,iw);text(S,title,28,'ink',2,iw);text(S,copy,18,'muted',1,Math.min(iw,900));}
button(S,'Contact the Samiti →',Math.min(iw,320),'Outline',M.Contact);footer(root,M);
}
return out({view,root:root.id});
