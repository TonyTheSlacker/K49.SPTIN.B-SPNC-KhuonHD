// npm install --no-save --package-lock=false linkedom && node tests/lessons-1-5.mjs
// Run the real client scripts with an isolated DOM, storage and simulated progress API.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import {parseHTML} from 'linkedom';

const read = path=>readFileSync(path,'utf8');
const settle = ()=>new Promise(resolve=>setImmediate(resolve));
const paths = readdirSync('.').filter(f=>/^bai-[1-5]-.*\.html$/.test(f)).sort();
assert.equal(paths.length,5);
const ids = new Set();
let total=0;

async function load(file,user=null,storage=new Map()) {
  const {document,Event,CustomEvent,EventTarget}=parseHTML(read(file));
  const window=Object.assign(new EventTarget(),{
    document,location:{pathname:'/'+file},innerWidth:360,scrollY:0,
    matchMedia:()=>({matches:true}),scrollTo(){}
  });
  const api={calls:0,fail:false,blocked:false};
  const localStorage={
    getItem:k=>storage.get(k)??null,
    setItem(k,v){if(api.blocked) throw Error('quota');storage.set(k,v)}
  };
  async function fetch(url,options) {
    let data={user,completedLessons:[]},ok=true;
    if(url==='/api/progress/toggle') {
      api.calls++;
      const {lessonId,forceDone}=JSON.parse(options.body);
      assert.equal(forceDone,true);
      ok=!api.fail;
      data=ok?{completed:true,completedLessons:[lessonId]}:{error:'Offline'};
    }
    return {ok,status:ok?200:503,headers:{get:()=>'application/json'},json:async()=>data};
  }
  const context=vm.createContext({window,document,Event,CustomEvent,localStorage,fetch,
    console,setTimeout,clearTimeout,requestAnimationFrame:fn=>fn()});
  const scripts=[...document.querySelectorAll('script[src]')].map(t=>t.getAttribute('src').split('?')[0]);
  assert.equal(scripts.filter(x=>x.endsWith('/mission.js')).length,1);
  assert.equal(document.querySelectorAll('link[href*="mission.css"]').length,1);
  for(const src of scripts) vm.runInContext(read(src),context,{filename:src});
  document.dispatchEvent(new Event('DOMContentLoaded'));
  await settle();
  const find=selector=>document.querySelector(selector);
  const steps=[...document.querySelectorAll('.lesson-section')];
  assert.equal(steps.length,5);
  for(const a of document.querySelectorAll('a[href]')) {
    const href=a.getAttribute('href');
    if(href.startsWith('#')) assert.ok(document.getElementById(href.slice(1)),href);
    if(href.startsWith('assets/games/') || href.startsWith('bai-')) assert.ok(existsSync(href),href);
  }
  const go=i=>find(`[data-step-idx="${i}"]`).click();
  const button=(i,action)=>steps[i].querySelector(`[data-do="${action}"]`);
  const click=(i,action)=>{
    const b=button(i,action);
    assert.ok(b && !b.disabled,`${file} step ${i+1} ${action}`);
    b.click();
  };
  const finish=find('#btn-finish-lesson-kid');
  return {window,steps,go,button,click,finish,find,api,storage,context};
}

for(const [l,file] of paths.entries()) {
  const user=l===1?{id:7,role:'student',fullName:'Test'}:null;
  const {window,steps,go,button,click,finish,find,api,storage,context}=await load(file,user);
  const before=find('.ms-probe');
  assert.ok(!before.hidden);
  before.querySelector('button').click();
  assert.ok(before.querySelector('button').disabled);
  go(4);
  assert.ok(finish.disabled);
  for(const j of [1,2,3]) assert.equal(find(`[data-step-idx="${j}"] .ms-state`).textContent,'Chưa xem');
  assert.ok(!find('.kid-step-pill.is-done'));
  go(0);
  api.blocked=true;
  click(0,'hint');
  assert.equal(find('.lab-alert').hidden,false);
  api.blocked=false;
  find('[data-do="retry"]').click();
  assert.equal(find('.lab-alert').hidden,true);

  for(const [i,section] of steps.entries()) {
    go(i);
    assert.equal(steps.filter(s=>!s.classList.contains('is-hidden-step')).length,1);
    assert.ok(!section.classList.contains('is-hidden-step'));
    const id=section.querySelector('.mission').dataset.game;
    assert.ok(!ids.has(id));
    ids.add(id);
    const items=window.TinHocMissions[id];
    assert.ok(items?.length && section.querySelector('.ms-prompt')?.textContent);
    const act=a=>click(i,a);
    for(const [j,q] of items.entries()) {
      if(j>0) act('next');
      total++;
      if(id==='world') act('open');
      if(q.options) {
        const right=q.options.indexOf(q.answer);
        if(j===0) {
          act('pick-'+((right+1)%q.options.length));
          assert.ok(section.querySelector('.ms-hint')?.textContent);
          assert.ok(!button(i,'next'));
        }
        act('pick-'+right);
      } else if(q.kind==='network') {
        act('node-A');act('node-B');act('check');
        assert.ok(!button(i,'next'));
        act('undo');
        for(const edge of j===0?['AB','BC']:['AB','BC','CD','DE','EA']) {
          for(const node of edge) act('node-'+node);
        }
        act('check');
      } else if(q.kind==='bits') {
        for(const bit of q.answer) act('half-'+bit);
      } else if(q.kind==='order') {
        act('unit-2');
        q.answer.forEach((_,n)=>act('unit-'+n));
      } else {
        const answer=q.kind==='byte'?'11111111':q.answer;
        for(const [n,v] of [...answer].entries()) {
          if((button(i,'bit-'+n).getAttribute('aria-pressed')==='true')!==(v==='1')) act('bit-'+n);
        }
        if(q.kind==='pixels' && j===1) {
          const resumed=await load(file,user,storage);
          assert.ok(!resumed.steps[i].classList.contains('is-hidden-step'));
          resumed.click(i,'check');
          assert.ok(resumed.button(i,'next'));
        }
        act('check');
      }
      assert.ok(section.querySelector('.ms-ok')?.textContent,`${id} ${j}`);
    }
    assert.equal(section.querySelector('.ms-recap').hidden,false);
    assert.ok(find(`[data-step-idx="${i}"]`).classList.contains('is-done'));
    if(i<4) assert.ok(finish.disabled);
    if(id==='pixels'||id==='lamp') act('expand');
  }
  assert.ok(!finish.disabled);
  const probes=steps[4].querySelectorAll('.ms-probe');
  assert.equal(probes.length,2);
  for(const probe of probes) {
    assert.ok(!probe.hidden);
    probe.querySelector('button').click();
    assert.ok(probe.querySelector('button').disabled);
  }
  if(user) {
    api.fail=true;
    finish.click();finish.click();
    await settle();
    assert.equal(api.calls,1);
    assert.ok(find('.ms-report [role=alert]') && !finish.disabled);
    api.fail=false;
  }
  finish.click();
  await settle();
  assert.ok(finish.disabled);
  assert.equal(api.calls,user?2:0);
  click(4,'again');
  assert.ok(finish.disabled && find('[data-step-idx="4"].is-done'));
  if(user) {
    await vm.runInContext('applySignedInUser({id:8,role:"student"})',context);
    assert.ok(!find('.kid-step-pill.is-done'));
    assert.ok(finish.disabled);
  } else assert.deepEqual(JSON.parse(storage.get('hcmue_tinhoc6_completed_lessons')),[l+1]);
  console.log('OK',file);
}
console.log(ids.size,'activities,',total,'rounds');

const activity=parseHTML(read('assets/games/bai-1-luyen-tap.html')).document;
vm.runInNewContext(activity.querySelector('script').textContent,{document:activity});
for(let round=0; round<3; round++) {
  const cards=activity.querySelectorAll('.card');
  assert.equal(cards.length,4);
  for(const card of cards) {
    card.click();
    activity.querySelector('.zone[data-bin="'+card.dataset.bin+'"]').click();
  }
  assert.equal(activity.querySelector('#score').textContent,String(4*(round+1)));
  if(round<2) activity.querySelector('#next').click();
}
console.log('OK 3 × 4 cards');
