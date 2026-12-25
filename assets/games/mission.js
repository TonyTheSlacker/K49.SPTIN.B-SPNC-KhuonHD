'use strict';
// The parent owns the session. Embedded games keep the same document when expanded.
window.createTinHocLab = ({root,sections,pills,jump,completed,saveLesson}) => {
  const scenes=window.TinHocScenes;
  const finishBtn=root.querySelector('#btn-finish-lesson-kid');
  const report=root.querySelector('.ms-report');
  const notice=root.querySelector('.lab-alert');
  const lesson=root.dataset.lab;
  const groups=sections.map((section,i)=>({
    section,i,frame:section.querySelector('iframe'),title:section.querySelector('h2').textContent,
    ids:section.dataset.games.split(' '),tab:0
  }));
  const ids=groups.flatMap(g=>g.ids);
  let key,steps,active=0,saving=false,failed=false;

  const fresh=id=>({v:[...scenes[id].initial],mistakes:0,hint:false,done:false,first:null,tried:false});
  function restore(id,old) {
    const s=fresh(id);
    const count=x=>Number.isSafeInteger(x)&&x>=0;
    if(!Array.isArray(old?.v)||old.v.length!==s.v.length||
       !old.v.every(n=>Number.isInteger(n)&&n>=-1&&n<=20000)||
       !count(old.mistakes)||!['hint','done','tried'].every(k=>typeof old[k]==='boolean')||
       (old.first!==null&&(!count(old.first?.mistakes)||typeof old.first.hint!=='boolean'))||
       (old.done&&!old.first)) return s;
    try { scenes[id].view(old.v,old.done); } catch { return s; }
    return old;
  }
  function persist() {
    try {
      localStorage.setItem(key,JSON.stringify({active,tabs:groups.map(g=>g.tab),steps}));
      notice.hidden=true;
    } catch {
      notice.hidden=false;
      notice.innerHTML='Chưa lưu được trên thiết bị. Em vẫn có thể làm tiếp. <button type="button">Thử lưu lại</button>';
    }
  }
  notice.addEventListener('click',persist);
  function summary() {
    const count=ids.filter(id=>steps[id].first).length;
    const missing=groups.find(g=>g.ids.some(id=>!steps[id].first));
    groups.forEach(({i,ids})=>{
      const n=ids.filter(id=>steps[id].first).length;
      pills[i].classList.toggle('is-done',n===ids.length);
      if(i===active)pills[i].setAttribute('aria-current','step');
      else pills[i].removeAttribute('aria-current');
      pills[i].querySelector('.ms-state').textContent=n===ids.length?'✓ Đã xong':n+'/'+ids.length+' nhiệm vụ';
    });
    const saved=completed();
    finishBtn.disabled=!!missing||saved||saving;
    finishBtn.textContent=saving?'Đang lưu…':saved?'Bài đã được ghi nhận':failed?'Thử lưu lại':'Hoàn thành bài học';
    const open=report.querySelector('details')?.open;
    report.innerHTML=`<strong>Đã hoàn thành ${count}/${ids.length} nhiệm vụ trên thiết bị này.</strong>
      ${missing?`<button type="button" data-go-step="${missing.i}" data-resume>Làm tiếp · ${scenes[missing.ids.find(id=>!steps[id].first)].title} →</button>`:''}
      ${failed?'<p role="alert">Chưa lưu được bài học. Em hãy kiểm tra kết nối rồi thử lưu lại.</p>':''}
      <details ${open?'open':''}><summary>Kết quả lần đầu</summary><ul>${ids.map(id=>{
        const {first,tried}=steps[id];
        const detail=first?[(first.hint?'Có gợi ý':'Tự làm'),first.mistakes?'sửa '+first.mistakes+' lần':'đúng ngay'].join(', '):
          tried?'Đang làm':'Chưa làm';
        return '<li>'+scenes[id].title+' · '+detail+'</li>';
      }).join('')}</ul>Chơi lại vẫn giữ kết quả lần đầu.</details>`;
  }
  report.addEventListener('click',e=>{
    const b=e.target.closest('[data-resume]');
    if(!b)return;
    const g=groups[Number(b.dataset.goStep)];
    g.tab=g.ids.findIndex(id=>!steps[id].first);
    render(g);
    if(g.i===active)g.frame.scrollIntoView({block:'center'});
  });
  function visit(index) {
    if(!steps)return;
    active=index;
    persist();
    summary();
    fit(groups[index]);
  }
  function start(user) {
    const next='tinhoc6:lab4:'+lesson+':'+(user?.id??'guest');
    if(next===key)return summary();
    key=next;
    saving=failed=false;
    let saved;
    try {saved=JSON.parse(localStorage.getItem(key));} catch {}
    steps=Object.fromEntries(ids.map(id=>[id,restore(id,saved?.steps?.[id])]));
    active=[0,1,2].includes(saved?.active)?saved.active:0;
    groups.forEach(g=>{
      g.tab=saved?.tabs?.[g.i]===1&&g.ids.length>1?1:0;
      render(g);
    });
    jump(active);
  }
  async function finish(){
    if(!steps||saving||completed()||ids.some(id=>!steps[id].first))return;
    const session=steps;
    saving=true;
    summary();
    try {await saveLesson();if(session!==steps)return;failed=!completed();}
    catch {if(session!==steps)return;failed=true;}
    saving=false;
    summary();
    if(!failed&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)launchConfetti();
  }
  function fit(g){
    requestAnimationFrame(()=>g.frame.__updateHeightFn?.());
  }
  function render(g,msg='',kind='',focus='') {
    if(!g.doc||!steps)return;
    const id=g.ids[g.tab],q=scenes[id],s=steps[id];
    const labels=g.i===2?['Luyện tập','Vận dụng']:g.ids.map(x=>scenes[x].title);
    const tabs=g.ids.length===1?'':`<nav aria-label="Các phần">${g.ids.map((x,i)=>
      `<button type="button" data-act="tab-${i}" aria-pressed="${i===g.tab}">${i+1}. ${labels[i]}${steps[x].first?' ✓':''}</button>`).join('')}</nav>`;
    const doc=g.doc;
    doc.querySelector('header').innerHTML='<strong>Bài '+lesson+' · '+g.title+'</strong>'+tabs;
    const app=doc.querySelector('main');
    app.innerHTML=`<div class="headline"><span>${g.i===2?labels[g.tab]:'Nhiệm vụ '+(g.tab+1)+'/'+g.ids.length}</span><h1>${q.title}</h1></div>
      <article><p class="intro">${q.intro}</p>
        <fieldset ${s.done?'disabled':''} aria-label="${q.title}">${q.view(s.v,s.done)}</fieldset>
        <div class="feedback ${s.done?'ok':kind}" role="status">${s.done?'✓ '+q.lesson:msg}</div>
        <footer><button data-act="reset">${s.done?'Chơi lại':'Làm lại'}</button>
        ${s.done?(g.ids.length>1&&!steps[g.ids[1-g.tab]].first?
          '<button class="primary" data-act="tab-'+(1-g.tab)+'">Sang '+labels[1-g.tab]+' →</button>':'<b>✓ Đã hoàn thành</b>'):
          '<button data-act="hint">Gợi ý</button><button class="primary" data-act="check">'+q.submit+'</button>'}
        </footer></article>`;
    if(focus) {
      const dest=doc.querySelector('[data-act="'+focus+'"]:not(:disabled)')||doc.querySelector('.primary')||doc.querySelector('footer button');
      dest.focus({preventScroll:true});
    }
    fit(g);
  }
  function act(g,action,dragged) {
    if(!steps)return;
    const id=g.ids[g.tab],s=steps[id],q=scenes[id];
    const [k,index]=action.split('-'),i=Number(index);
    let msg='',kind='';
    if(k==='tab')g.tab=i;
    else if(k==='reset') {
      steps[id]={...fresh(id),first:s.first,hint:s.hint,mistakes:s.mistakes,tried:s.tried};
    } else if(s.done)return;
    else if(k==='hint'){s.hint=true;msg=q.hint;}
    else if(k==='check') {
      s.tried=true;
      const result=q.check(s.v);
      if(!result) {
        s.done=true;
        s.first??={hint:s.hint,mistakes:s.mistakes};
      } else if(result.next) {msg=result.next;kind='ok';}
      else {s.mistakes++;msg=result;kind='error';}
    } else {
      s.tried=true;
      if(dragged!==undefined)s.v[s.v.length-1]=dragged;
      msg=q.edit(s.v,k,i)||'';
    }
    active=g.i;
    render(g,msg,kind,action);
    persist();
    summary();
    if(['tab','reset'].includes(k)||msg||s.done){
      requestAnimationFrame(()=>{
        const dest=g.doc.querySelector(k==='tab'||k==='reset'?'.headline':'.feedback');
        const r=dest.getBoundingClientRect(),y=g.frame.getBoundingClientRect().top;
        if(y+r.top<100||y+r.bottom>innerHeight-10)dest.scrollIntoView({block:'center'});
      });
    }
  }
  function full(g){
    const wrap=g.frame.parentElement;
    const expand=wrap.querySelector('.lab-expand');
    const sync=()=>{
      const expanded=document.fullscreenElement===wrap||wrap.classList.contains('expanded');
      expand.textContent=expanded?'Thu nhỏ ↙':'Mở toàn màn hình ↗';
      expand.setAttribute('aria-expanded',String(expanded));
      fit(g);
    };
    g.close=()=>{wrap.classList.remove('expanded');sync();};
    expand.addEventListener('click',async()=>{
      if(document.fullscreenElement===wrap)return document.exitFullscreen();
      if(wrap.classList.contains('expanded'))return g.close();
      try {await wrap.requestFullscreen();}
      catch {wrap.classList.add('expanded');}
      sync();
    });
    document.addEventListener('fullscreenchange',sync);
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&wrap.classList.contains('expanded'))g.close();
    });
  }
  function bind(g){
    const doc=g.doc=g.frame.contentDocument;
    if(!doc?.querySelector('main')){g.doc=null;return;}
    doc.addEventListener('keydown',e=>{if(e.key==='Escape')g.close();});
    doc.addEventListener('click',e=>{
      const b=e.target.closest('[data-act]');
      if(b&&!b.matches(':disabled'))act(g,b.dataset.act);
      else if(!b&&e.target.closest('[data-drop]'))act(g,'group-'+e.target.closest('[data-drop]').dataset.drop);
    });
    doc.addEventListener('input',e=>{
      const field=e.target;
      if(!steps||!field.matches('[data-num]'))return;
      const id=g.ids[g.tab],s=steps[id];
      if(s.done)return;
      const n=field.valueAsNumber;
      const val=Number.isInteger(n)&&n>=0&&n<=Number(field.getAttribute('max'))?n:-1;
      field.setCustomValidity(val<0?'Nhập số nguyên từ 0 đến '+field.max:'');
      scenes[id].edit(s.v,field.dataset.num,val);
      s.tried=true;
      // Keep the same input node and caret while updating calculated values.
      const next=doc.createElement('template');
      next.innerHTML=scenes[id].view(s.v);
      for(const selector of ['progress','tbody td:last-child','[data-act^="calc"]','[data-act^="save"]']){
        const parts=next.content.querySelectorAll(selector);
        doc.querySelectorAll(selector).forEach((el,i)=>el.replaceWith(parts[i]));
      }
      doc.querySelector('.feedback').textContent='';
      persist();fit(g);
    });
    let dragged;
    doc.addEventListener('dragstart',e=>{
      const b=e.target.closest('.card');
      if(!b||b.matches(':disabled'))return e.preventDefault();
      dragged=Number(b.dataset.act.split('-')[1]);
      e.dataTransfer.setData('text/plain',b.textContent);
    });
    doc.addEventListener('dragover',e=>{if(dragged!==undefined&&e.target.closest('[data-drop]'))e.preventDefault();});
    doc.addEventListener('drop',e=>{
      const bin=e.target.closest('[data-drop]');
      if(dragged===undefined||!bin)return;
      e.preventDefault();act(g,'group-'+bin.dataset.drop,dragged);dragged=undefined;
    });
    doc.addEventListener('dragend',()=>{dragged=undefined;});
    if(window.ResizeObserver)new ResizeObserver(()=>fit(g)).observe(doc.body);
    render(g);
  }
  groups.forEach(g=>{
    const tag=document.createElement('small');
    tag.className='ms-state';
    pills[g.i].querySelector('.kid-step-text').append(tag);
    full(g);
    g.frame.addEventListener('load',()=>bind(g));
    g.frame.srcdoc=`<!doctype html><html lang="vi"><head><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <title>${g.title}</title>
      <link rel="stylesheet" href="assets/games/mission-board.css?v=4">
      </head><body><header></header><main>Đang mở hoạt động…</main></body></html>`;
  });
  window.addEventListener('tinhoc6:auth-changed',e=>start(e.detail.user));
  return {visit,finish};
};
