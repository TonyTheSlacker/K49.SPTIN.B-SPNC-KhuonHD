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


async function load(file,user=null,storage=new Map()) {
  const {document,Event,CustomEvent,EventTarget}=parseHTML(read(file));
  const window=Object.assign(new EventTarget(),{
    document,location:{pathname:'/'+file},innerWidth:user?1366:360,scrollY:0,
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
    console,setTimeout,clearTimeout,innerHeight:900,requestAnimationFrame:fn=>fn()});
  const scripts=[...document.querySelectorAll('script[src]')].map(t=>t.getAttribute('src').split('?')[0]);
  assert.equal(scripts.filter(x=>x.endsWith('/mission.js')).length,1);
  assert.equal(document.querySelectorAll('link[href*="mission.css"]').length,1);
  for(const src of scripts) vm.runInContext(read(src),context,{filename:src});
  document.dispatchEvent(new Event('DOMContentLoaded'));
  await settle();
  const find=selector=>document.querySelector(selector);
  const steps=[...document.querySelectorAll('.lesson-section')];
  assert.deepEqual(steps.map(s=>s.id),['khoi-dong','kham-pha-1','kham-pha-2','luyen-tap','van-dung']);
  assert.deepEqual(steps.map(s=>s.querySelector('.section-pill').textContent),
    ['Hoạt động 1','Khám phá 1','Khám phá 2','Hoạt động 3','Hoạt động 4']);
  assert.deepEqual(steps.slice(3).map(s=>s.querySelector('h2').textContent),['Luyện tập','Vận dụng']);
  assert.equal(find('.rail-step-count').textContent,'(5 bước)');
  assert.equal(find('#btn-toggle-steps-list').getAttribute('aria-expanded'),'false');
  assert.equal(document.querySelectorAll('iframe').length,5);
  assert.equal(document.querySelectorAll('.lab-expand').length,5);
  assert.ok(steps[4].querySelector('.ms-report'));
  assert.ok(steps[4].querySelector('#btn-finish-lesson-kid'));
  assert.doesNotMatch(document.body.textContent,/Chơi thêm|Nghe đọc/i);
  const frames=steps.map(sec=>{
    const frame=sec.querySelector('iframe');
    const doc=parseHTML(frame.srcdoc).document;
    doc.defaultView.HTMLElement.prototype.scrollIntoView=()=>{};
    assert.ok(existsSync(doc.querySelector('link').getAttribute('href').split('?')[0]));
    Object.defineProperty(frame,'contentDocument',{value:doc});
    frame.dispatchEvent(new Event('load'));
    assert.ok(!doc.querySelector('[data-act^="tab-"]'));
    return doc;
  });
  const go=i=>find(`[data-step-idx="${i}"]`).click();
  const finish=find('#btn-finish-lesson-kid');
  return {window,steps,go,frames,finish,find,api,storage,context,Event};
}

// Solve by operating rendered controls, including input, reloading and moving between steps.
const solutions={
  street:'0-2',
  sail:'0-2 n1=160',
  rain:'0-1 1-2',
  pack:'toggle-0 toggle-2 check toggle-2 toggle-1',
  goal:'move-0 check move-1',
  computer:'tool-0 tool-1 tool-2 tool-3',
  score:'n0=3 n1=1 n2=2 n3=4 calc-0 save-0',
  lamp:'bit-0 bit-2',
  halves:'half-1 half-0 half-1 check half-1 half-1 half-0 half-1',
  code:'bit-2 bit-7',
  pixels:'bit-0 bit-3 bit-4 bit-7 bit-9 bit-14 bit-19 bit-20',
  disk:'n0=1333 check n0=1000',
  roads:'node-2 node-4 node-3',
  printer:'node-0 node-3 node-1 node-3 node-2 node-3',
  wifi:'0-0 1-1 2-1 3-0',
  network:'node-0 node-5 node-1 node-6 node-2 node-6 node-3 node-5 node-4 node-6 node-5 node-6',
  ticket:'0-1 seat-6 seat-7',
  world:'node-1 node-2 node-3 node-4',
  mail:'0-1 1-0 toggle-0 toggle-2'
};
for(const [l,file] of paths.entries()) {
  const user=l===1?{id:7,role:'student',fullName:'Test'}:null;
  const {window,steps,go,frames,finish,find,api,storage,context,Event}=await load(file,user);
  go(3);
  steps[3].querySelector('[data-go-step="4"]').click();
  assert.ok(!steps[4].classList.contains('is-hidden-step'));
  steps[4].querySelector('.kid-step-controls [data-go-step="3"]').click();
  assert.ok(!steps[3].classList.contains('is-hidden-step'));
  go(4);
  assert.ok(finish.disabled);
  assert.ok(!find('.kid-step-pill.is-done'));
  find('[data-resume]').click();
  assert.ok(!steps[0].classList.contains('is-hidden-step'));
  find('.lab-expand').click();
  await settle();
  assert.ok(find('.expanded'));
  find('.lab-expand').click();
  assert.ok(!find('.expanded'));
  for(const [i,section] of steps.entries()){
    go(i);
    assert.equal(steps.filter(s=>!s.classList.contains('is-hidden-step')).length,1);
    const doc=frames[i];
    const act=action=>{
      if(action.includes('=')) {
        const [key,value]=action.slice(1).split('=');
        const field=doc.querySelector(`[data-num="${key}"]`);
        field.valueAsNumber=Number(value);
        field.setCustomValidity=()=>{};
        field.dispatchEvent(new Event('input',{bubbles:true}));
        return;
      }
      const button=doc.querySelector(`[data-act="${action}"]`);
      assert.ok(button && !button.disabled,file+' '+action);
      button.click();
    };
    const id=section.dataset.games;
    assert.match(id,/^[a-z]+$/);
    assert.equal(doc.querySelector('.headline span').textContent,'Bước '+(i+1)+'/5');
    assert.ok(!ids.has(id));
    ids.add(id);
    const game=window.TinHocMissions[id];
    assert.equal(doc.querySelector('h1').textContent,game.title);
    assert.ok(finish.disabled);
    act('check');
    assert.ok(doc.querySelector('.feedback.error')?.textContent,id);
    api.blocked=true;
    act('hint');
    assert.ok(!find('.lab-alert').hidden);
    api.blocked=false;
    find('.lab-alert button').click();
    assert.ok(find('.lab-alert').hidden);
    act('reset');
    if(game.groups) {
      let n=0;
      for(const [g,row] of game.rows.entries())for(const item of row){
        if(!n){
          const drag=new Event('dragstart',{bubbles:true});
          drag.dataTransfer={setData(){}};
          doc.querySelector('[data-act=card-0]').dispatchEvent(drag);
          doc.querySelector('[data-drop="0"]').dispatchEvent(new Event('drop',{bubbles:true}));
        } else {
          act('card-'+n);act('group-'+g);
        }
        n++;
      }
    } else {
      const actions=solutions[id].split(' ');
      if(id==='network') {
        act('node-0');act('node-1');
        assert.match(doc.querySelector('.feedback').textContent,/chuyển mạch/);
        act('node-1');act('node-5');act('undo-0');
      }
      for(const a of actions)act(a);
    }
    if(id==='score'){
      act('n0=2');
      act('check');
      assert.ok(doc.querySelector('.feedback.error'));
      for(const action of ['n0=3','calc-0','save-0'])act(action);
    }
    if(id==='pixels'||id==='score'){
      const resumed=await load(file,user,storage);
      assert.ok(!resumed.steps[i].classList.contains('is-hidden-step'));
      assert.equal(resumed.frames[i].querySelector('h1').textContent,game.title);
      resumed.frames[i].querySelector('[data-act=check]').click();
      assert.ok(resumed.frames[i].querySelector('.feedback.ok'));
    }
    act('check');
    assert.equal(doc.querySelector('.feedback.ok')?.textContent,'✓ '+game.lesson,id);
    if(!i){
      act('reset');
      assert.ok(find('[data-step-idx="0"].is-done'));
    }
    assert.ok(find(`[data-step-idx="${i}"]`).classList.contains('is-done'));
  }
  // Restore every position from the three-section layout, including both old tab pairs.
  const key='tinhoc6:lab4:'+(l+1)+':'+(user?.id??'guest');
  const {steps:records}=JSON.parse(storage.get(key));
  for(const [index,[active,tab]] of [[0,0],[1,0],[1,1],[2,0],[2,1]].entries()){
    const tabs=[0,0,0];
    tabs[active]=tab;
    const previous=new Map([[key,JSON.stringify({active,tabs,steps:records})]]);
    const resumed=await load(file,user,previous);
    assert.ok(!resumed.steps[index].classList.contains('is-hidden-step'));
    assert.ok(!resumed.finish.disabled);
    const saved=JSON.parse(previous.get(key));
    assert.equal(saved.activeId,steps[index].dataset.games);
    assert.deepEqual(saved.steps,records);
  }
  assert.ok(!finish.disabled);
  if(user) {
    api.fail=true;
    finish.click();finish.click();
    await settle();
    assert.equal(api.calls,1);
    assert.ok(find('.ms-report [role=alert]')&&!finish.disabled);
    api.fail=false;
  }
  finish.click();
  await settle();
  assert.ok(finish.disabled);
  assert.equal(api.calls,user?2:0);
  if(user) {
    await vm.runInContext('applySignedInUser({id:8,role:"student"})',context);
    assert.ok(!find('.kid-step-pill.is-done'));
    assert.ok(finish.disabled);
  } else assert.deepEqual(JSON.parse(storage.get('hcmue_tinhoc6_completed_lessons')),[l+1]);
  console.log('OK',file);
}
assert.equal(ids.size,25);
console.log('OK',ids.size,'tasks');
