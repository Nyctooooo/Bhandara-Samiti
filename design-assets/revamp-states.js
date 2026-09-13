
const root=await figma.getNodeByIdAsync(M[state]),w=root.width;
if(mobile){const top=box(root,'State navigation',w,80,'HORIZONTAL','paper',24,16);const b=button(top,'← Back',108,'Outline');b.reactions=[{trigger:{type:'ON_CLICK'},actions:[{type:'BACK'}]}];changed.push(b.id);text(top,'BHANDARA SAMITI',11,'ink',3);rule(root,w);}
else{const top=box(root,'Dialog title bar',576,44,'HORIZONTAL',null,0,12);text(top,'BHANDARA / SAMITI',11,'cobalt',3,480);const x=button(top,'×',52,'Outline');x.resize(52,44);close(x);}
const content=mobile?section(root,'State / '+state,'paper',24,24):root;const iw=mobile?342:576;
const titles={'Choose area':'WHERE ARE\nYOU STARTING?','Notification permission':'LET THE NEXT\nPLATE FIND YOU.','Alerts enabled':'YOU’RE ON\nTHE LIST.','Notifications blocked':'ALERTS ARE\nPAUSED.','Report':'HELP KEEP\nTHIS ACCURATE.','Report sent':'THANKS FOR\nTHE HEADS-UP.','Share':'PASS THE\nPLATE ON.','Copied':'LINK COPIED.','Directions':'YOUR NEXT STOP.','Review':'READY FOR\nTHE TABLE?','Published':'IT’S ON\nTHE MAP.','Draft saved':'SAVED FOR\nLATER.','Application pending':'YOU’RE IN\nTHE QUEUE.','Message sent':'MESSAGE\nRECEIVED.','Serving confirmed':'FRESHLY\nCONFIRMED.','Serving ended':'SERVING\nHAS ENDED.','No results':'NO PLATES\nNEARBY. YET.','Location denied':'CHOOSE AN AREA\nINSTEAD.','Form error':'A FEW DETAILS\nARE MISSING.'};
text(content,state.toUpperCase(),10,'cobalt',3,iw);text(content,titles[state]||state.toUpperCase(),mobile?46:48,'ink',0,iw);
const go=(label,to,style='Primary')=>button(content,label,iw,style,M[to],mobile?'NAVIGATE':(Object.keys(D).includes(to)?'SWAP':'NAVIGATE'));
if(state==='Choose area'){
text(content,'Pick a campus or neighbourhood. Nearby results will use this starting point.',16,'muted',1,iw);
field(content,'Search area','Campus, locality or postcode','',iw);const grid=box(content,'Campus choices',iw,null,'HORIZONTAL',null,0,8);grid.layoutWrap='WRAP';grid.counterAxisSpacing=8;
for(const label of ['NSUT Main','NSUT East','NSUT West','DTU','IGDTUW','IIT Delhi','IIIT Delhi'])chip(grid,label,(iw-8)/2,label==='NSUT Main',M.Home);
go('Use this area →','Home');go('Use my device location','Location denied','Outline');
}
else if(state==='Notification permission'){
img(content,'bell',iw,150);text(content,'Get alerts for food near NSUT Main, within 3 km. Your browser will ask for notification permission next.',16,'muted',1,iw);go('Enable notifications','Alerts enabled');go('Maybe later','Home','Outline');go('Permission unavailable','Notifications blocked','Outline');
}
else if(state==='Notifications blocked'){
text(content,'Notifications are currently unavailable. You can allow them in browser settings or keep finding food here.',16,'muted',1,iw);go('Try again','Notification permission');go('Browse nearby food','Home','Outline');
}
else if(state==='Report'){
text(content,'What needs updating on Community lunch?',16,'muted',1,iw);field(content,'Reason','Serving ended / wrong time / wrong location','Choose the closest reason.',iw);field(content,'Additional details','What did you notice?','Do not include private contact details.',iw);go('Send report','Report sent');text(content,'Reports help the Samiti review information. They do not immediately change the listing.',12,'muted',1,iw);
}
else if(state==='Share'||state==='Copied'){
text(content,'Community lunch · NSUT Main\nToday, 12:30–2:30 PM · Free and open to everyone',16,'ink',1,iw);rule(content,iw);field(content,'Listing link','bhandara / community-lunch','Preview link for this design.',iw);go(state==='Copied'?'Copied ✓':'Copy listing link',state==='Copied'?'Details':'Copied');go('Back to listing','Details','Outline');
}
else if(state==='Directions'){
text(content,'Community hall near NSUT Main\nDwarka, New Delhi\n0.8 km from your selected campus',18,'ink',2,iw);text(content,'The live site will open your chosen map app with the exact serving location. This prototype uses an example address.',14,'muted',1,iw);go('View location on map →','Map');go('Back to listing','Details','Outline');
}
else if(state==='Review'){
const summary=box(content,'Listing summary',iw,null,'VERTICAL','white',24,12);text(summary,'Community lunch',28,'ink',2,iw-48);text(summary,'18 Sep · 12:30–2:30 PM\nNear NSUT Main\nVegetarian · Open to everyone',16,'ink',1,iw-48);text(content,'Check the location, schedule and access details. Publishing shares this information with nearby students.',15,'muted',1,iw);go('Publish listing →','Published');go('Back to edit','Publish','Outline');
}
else if(state==='No results'||state==='Location denied'){
img(content,'pin',iw,150);text(content,state==='No results'?'Nothing is confirmed nearby right now. Try another area, check regular places or join alerts.':'Device location is optional. Choose a campus or neighbourhood to continue.',16,'muted',1,iw);go('Choose another area','Choose area');go('See regular places','Regular places','Outline');
}
else if(state==='Form error'){
const e=box(content,'Validation summary',iw,null,'VERTICAL','white',24,12);e.strokes=[paint('tomato')];e.strokeWeight=2;text(e,'Add a full address and an end time.',18,'tomato',2,iw-48);text(e,'Your other details have been kept.',14,'ink',1,iw-48);go('Return to form','Publish');
}
else{
const config={
'Alerts enabled':['bell','You’ll receive updates for your chosen area. Change or pause them whenever you need.','Find nearby food','Home'],
'Report sent':['pin','Your report is attached to the listing for review. Thanks for helping people reach reliable information.','Back to listing','Details'],
'Published':['stack','Your listing is published. Confirm when serving begins and update it if plans change.','Manage my listings','Workspace'],
'Draft saved':['stack','Your listing is saved as a draft. It is not visible to students yet.','Continue editing','Publish'],
'Application pending':['pin','The Samiti will review your application. You can browse meals and join alerts while you wait.','Find nearby food','Home'],
'Message sent':['bell','Thanks for reaching out. Your message is ready for the Samiti’s contact workflow.','Back to home','Home'],
'Serving confirmed':['stack','This listing now carries a fresh serving confirmation. Keep the end time current.','Back to workspace','Workspace'],
'Serving ended':['stack','Live serving status has been removed. The listing now shows that serving has ended.','Back to workspace','Workspace']
}[state];if(config){img(content,config[0],iw,140);text(content,config[1],16,'muted',1,iw);go(config[2],config[3]);}
}
return out({state,root:root.id,height:root.height});

