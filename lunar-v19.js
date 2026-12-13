(()=>{'use strict';
// maoReloadToTop: reset scroll only for a real browser reload.
const navigationEntry=performance.getEntriesByType('navigation')[0];
const isReload=navigationEntry?navigationEntry.type==='reload':performance.navigation?.type===1;
if(isReload){
  const previousRestoration=history.scrollRestoration;
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  // A section link such as #gallery would otherwise jump back to that section.
  if(location.hash)history.replaceState(history.state,'',location.pathname+location.search);
  const resetScroll=()=>window.scrollTo({left:0,top:0,behavior:'instant'});
  resetScroll();
  const finishReload=()=>{resetScroll();requestAnimationFrame(()=>{resetScroll();requestAnimationFrame(()=>{resetScroll();if('scrollRestoration' in history)history.scrollRestoration=previousRestoration||'auto'})})};
  if(document.readyState==='complete')finishReload();
  else window.addEventListener('pageshow',finishReload,{once:true});
}
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const store={get(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const profile=window.MAO_PROFILE||{fields:{},links:{}};let lang=store.get('mao-language','ja')==='en'?'en':'ja';const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let motion=store.get('mao-motion',!reduced),paused=!motion;let slide=0;
const photos=[['星空と望遠鏡','Stars and a telescope'],['夜のひととき','A moment at night'],['光の差し込むアトリエ','Sunlit atelier'],['雨の夜','Rainy night'],['笑顔の一枚','A smile'],['のんびり休憩','A relaxing break'],['暖かな部屋','A warm room'],['ぬいぐるみと一緒','With a plushie']];
const t=(ja,en)=>lang==='en'?en:ja;
function jstDate(now=new Date()){const a=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const x=Object.fromEntries(a.map(p=>[p.type,p.value]));return {y:+x.year,m:+x.month,d:+x.day}}
function activityDays(today){function parse(value){const match=String(value||'').match(/^(\d{4})(?:年|[.\/-])(\d{1,2})(?:月|[.\/-])(\d{1,2})日?$/);if(!match)return null;const [,y,m,d]=match.map(Number);const x=Date.UTC(y,m-1,d),dt=new Date(x);return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?x:null}for(const [id,k] of [['vrchat-days','start'],['booth-days','shopSince']]){const el=$('#'+id);if(!el)continue;const start=parse(profile.fields[k]?.ja);const n=start===null?null:Math.floor((today-start)/86400000);el.textContent=n===null||n<0?'—':t(`${n} 日`,`${n} day${n===1?'':'s'}`)}}
function newsStatus(){const rows=$$('[data-news]');if(!rows.length)return;let count=0;for(const e of rows){const i=e.dataset.news;const title=profile.fields[`news${i}Title`];e.hidden=!String(title?.[lang]||title?.ja||'').trim();if(!e.hidden)count++}const empty=$('#news-empty');if(empty)empty.hidden=count!==0}
function dateWidgets(){const {y,m,d}=jstDate(),today=Date.UTC(y,m-1,d);activityDays(today);const md=profile.fields.birthdayMD?.ja||'12-26';let [bm,bd]=md.split('-').map(Number);if(!bm||!bd||bm>12||bd>31){bm=12;bd=26}let target=Date.UTC(y,bm-1,bd);if(target<today)target=Date.UTC(y+1,bm-1,bd);const days=Math.round((target-today)/86400000);if($('#birthday-count')){$('#birthday-count').textContent=days===0?t('お誕生日おめでとう！','Happy birthday!'):t(`あと ${days} 日`,`${days} day${days===1?'':'s'} to go`);$('#birthday-date').textContent=profile.fields.birthday?.[lang]||t('12月26日','December 26')}
// Mean synodic month approximation, referenced to the 2000-01-06 new moon.
const syn=29.530588853,ref=Date.UTC(2000,0,6,18,14),age=(((Date.now()-ref)/86400000)%syn+syn)%syn,phase=age/syn,index=Math.floor(phase*8+.5)%8,names=[['新月','New moon'],['三日月頃','Waxing crescent'],['上弦の月','First quarter'],['満ちていく月','Waxing gibbous'],['満月','Full moon'],['欠けていく月','Waning gibbous'],['下弦の月','Last quarter'],['細い月','Waning crescent']];if($('#lunar-name')){$('#lunar-name').textContent=t(...names[index]);$('#lunar-age').textContent=t(`月齢 約${age.toFixed(1)}日（目安）`,`Approx. lunar age ${age.toFixed(1)} days`);const waxing=phase<.5,side=waxing?1:0,k=Math.cos(2*Math.PI*phase),rx=Math.max(.001,34*Math.abs(k)),sweep=waxing?(k>=0?0:1):(k>=0?1:0);$('#lunar-lit').setAttribute('d',`M40 6 A34 34 0 0 ${side} 40 74 A${rx} 34 0 0 ${sweep} 40 6 Z`);}}
function showSlide(i){slide=(i+photos.length)%photos.length;const img=$('#slide-image');if(!img)return;img.src=`images/memory-${String(slide+1).padStart(2,'0')}.webp`;img.alt=t(...photos[slide]);$('#slide-caption').textContent=img.alt;$('#slide-number').textContent=`${slide+1} / ${photos.length}`;$('#slide-pause').textContent=paused?'▶':'Ⅱ';$('#slide-pause').setAttribute('aria-label',paused?t('再生','Play slideshow'):t('一時停止','Pause slideshow'))}
function renderLang(){document.documentElement.lang=lang;$$('[data-ja][data-en]').forEach(e=>{e.textContent=e.dataset[lang]});$$('[data-profile]').forEach(e=>{const v=profile.fields[e.dataset.profile];if(v)e.textContent=v[lang]||v.ja||''});$$('[data-link]').forEach(e=>{try{const url=new URL(profile.links[e.dataset.link]);if(url.protocol==='https:')e.href=url.href}catch{}});for(const a of ['alt','aria-label'])$$(`[data-ja-${a}][data-en-${a}]`).forEach(e=>e.setAttribute(a,e.getAttribute(`data-${lang}-${a}`)));$('#lang-toggle').textContent=lang==='ja'?'EN / 日本語':'日本語 / EN';$('#motion-toggle').textContent=t(`演出 ${motion?'ON':'OFF'}`,`Motion ${motion?'ON':'OFF'}`);renderBgm();dateWidgets();newsStatus();showSlide(slide);rabbitStatus();}
const audio=$('#site-bgm');audio.volume=.25;
let wanted=store.get('mao-bgm-enabled',false)===true, pending=false;
const readPosition=()=>{try{return Number(sessionStorage.getItem('mao-bgm-position'))||0}catch{return 0}};
function savePosition(){try{sessionStorage.setItem('mao-bgm-position',String(audio.currentTime||0))}catch{}}
function renderBgm(){const b=$('#bgm-toggle');if(!b)return;b.textContent=!wanted?'♪ BGM OFF':!audio.paused?'♪ BGM ON':t('♪ BGM ON（再生待ち）','♪ BGM ON (waiting)');b.setAttribute('aria-pressed',String(wanted));b.title=wanted&&audio.paused?t('画面内の別の場所をクリックすると再開します。BGMボタンでOFFにできます。','Click elsewhere to resume. Click BGM to turn off.'):'';}
async function resumeBgm(){if(!wanted||pending||!audio.paused)return;pending=true;try{await audio.play()}catch{}finally{pending=false;if(!wanted)audio.pause();renderBgm()}}
function restorePosition(){const p=readPosition();if(Number.isFinite(audio.duration)&&audio.duration>0&&p>0)audio.currentTime=p%audio.duration}
if(audio.readyState>=1)restorePosition();else audio.addEventListener('loadedmetadata',restorePosition,{once:true});
for(const event of ['play','pause','playing','ended'])audio.addEventListener(event,renderBgm);
audio.addEventListener('timeupdate',savePosition);window.addEventListener('pagehide',savePosition);
document.addEventListener('click',e=>{if(wanted&&audio.paused&&!e.target.closest('#bgm-toggle'))resumeBgm()});
function renderMotion(){document.documentElement.classList.toggle('motion-off',!motion);$('#motion-toggle').setAttribute('aria-pressed',String(motion));$('#motion-toggle').textContent=t(`演出 ${motion?'ON':'OFF'}`,`Motion ${motion?'ON':'OFF'}`)}
let found=store.get('mao-rabbits',[]);if(!Array.isArray(found))found=[];const ids=['index.html','gallery.html','dull.html'];found=[...new Set(found.filter(x=>ids.includes(x)))];
function rabbitStatus(){const p=$('#rabbit-progress');if(p)p.textContent=`${found.length} / 3`;$$('[data-rabbit]').forEach(b=>b.classList.toggle('found',found.includes(b.dataset.rabbit)))}
function bindPhoto(){const d=$('#photo-viewer'),img=$('#viewer-image'),cap=$('#viewer-caption'),close=$('#viewer-close');if(!d||!img||!cap||!close)return;let trigger;$$('.photo-open').forEach(b=>b.addEventListener('click',()=>{const i=b.querySelector('img');trigger=b;img.src=i.currentSrc||i.src;img.alt=i.alt;cap.textContent=i.alt;d.showModal();close.focus()}));close.addEventListener('click',()=>d.close());d.addEventListener('click',e=>{if(e.target===d)d.close()});d.addEventListener('close',()=>{if(trigger)trigger.focus();img.removeAttribute('src')})}
function bindPage(newPage=false){
if(newPage)bindPhoto();
$('#lang-toggle').onclick=()=>{lang=lang==='ja'?'en':'ja';store.set('mao-language',lang);renderLang()};
if(!$('.v19-meteors')){const meteor=document.createElement('div');meteor.className='v19-meteors';meteor.setAttribute('aria-hidden','true');meteor.innerHTML='<i class="v19-meteor"></i><i class="v19-meteor"></i><i class="v19-meteor"></i>';document.body.prepend(meteor)}
$('#motion-toggle').onclick=()=>{motion=!motion;store.set('mao-motion',motion);paused=!motion;renderMotion();showSlide(slide)};renderMotion();
if($('#slide-image')){$('#slide-prev').onclick=()=>showSlide(slide-1);$('#slide-next').onclick=()=>showSlide(slide+1);$('#slide-pause').onclick=()=>{paused=!paused;showSlide(slide)}}
$('#bgm-toggle').onclick=()=>{wanted=!wanted;store.set('mao-bgm-enabled',wanted);if(wanted)resumeBgm();else audio.pause();renderBgm()};
$$('[data-rabbit]').forEach(b=>b.onclick=()=>{if(!found.includes(b.dataset.rabbit)){found.push(b.dataset.rabbit);store.set('mao-rabbits',found)}rabbitStatus();$('#rabbit-title').textContent=found.length===3?t('ぜんぶ見つけたね！','You found them all!'):t('見つかっちゃった！','You found me!');$('#rabbit-message').textContent=found.length===3?t('遊びに来てくれてありがとう♡','Thanks for visiting ♡'):t(`あと ${3-found.length} 匹、どこかにいるよ。`,`${3-found.length} more to find.`);$('#rabbit-dialog').showModal()});
$('#share-toggle').onclick=()=>{$('#copy-status').textContent='';$('#share-dialog').showModal()};$$('.dialog-close').forEach(b=>b.onclick=()=>b.closest('dialog').close());$('#copy-site').onclick=async()=>{const u='https://maonemu.github.io/mao-profile/';try{await navigator.clipboard.writeText(u);$('#copy-status').textContent=t('コピーしました','Copied')}catch{$('#copy-status').textContent=t('上のURLを選択してコピーしてください。','Select and copy the URL above.')}};
renderLang();}
// Keep the same audio element alive on internal navigation while music is enabled.
const base=new URL('.',location.href),pages=new Set(['index.html','dull.html','sunset.html','gallery.html','works.html']);
function pageKey(url){if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return null;const file=url.pathname.slice(base.pathname.length)||'index.html';return pages.has(file)?file:null}
let current=pageKey(new URL(location.href)),navSeq=0;
function scrollDestination(url){requestAnimationFrame(()=>{let id='';try{id=decodeURIComponent(url.hash.slice(1))}catch{}const el=id&&document.getElementById(id);if(el)el.scrollIntoView({behavior:'instant'});else window.scrollTo({top:0,behavior:'instant'})})}
async function navigate(url,push){const token=++navSeq;try{const key=pageKey(url);if(!key)throw Error('Unsupported page');const res=await fetch(url.href.split('#')[0],{credentials:'same-origin'});if(!res.ok)throw Error('Page load failed');const next=new DOMParser().parseFromString(await res.text(),'text/html');if(token!==navSeq)return;if(!next.querySelector('main')||!next.querySelector('#site-bgm')||!next.querySelector('#bgm-toggle'))throw Error('Invalid page');
if(push)history.pushState({maoNav:true},'',url.href);
for(const el of $$('head style'))el.remove();for(const el of next.querySelectorAll('head style'))document.head.insertBefore(document.importNode(el,true),$('link[href="lunar-v19.css"]'));
document.title=next.title;for(const el of Array.from(document.body.children))if(el!==audio)el.remove();for(const el of Array.from(next.body.children))if(!['SCRIPT','AUDIO'].includes(el.tagName))document.body.insertBefore(document.importNode(el,true),audio);
current=key;bindPage(true);scrollDestination(url);
}catch{if(token===navSeq){savePosition();if(push)location.assign(url.href);else location.reload()}}}
document.addEventListener('click',e=>{if(!wanted||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const a=e.target.closest('a[href]');if(!a||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;const url=new URL(a.href,location.href),key=pageKey(url);if(!key||key===current)return;e.preventDefault();navigate(url,true)});
window.addEventListener('popstate',()=>{const url=new URL(location.href),key=pageKey(url);if(key&&key!==current)navigate(url,false)});
bindPage();resumeBgm();setInterval(()=>{if($('#slide-image')&&!paused&&!document.hidden)showSlide(slide+1)},6500);setInterval(dateWidgets,60000);
})();
