'use strict';
// One state per activity. Navigation never awards credit. Keep first-pass evidence
// separate from practice and from the existing lesson-completion API.
window.createTinHocLab = ({root,sections,pills,jump,completed,saveLesson}) => {
  const {btn,play,reached,bonus} = window.TinHocScenes;
  const games = sections.map(section=>{
    const el = section.querySelector('.mission');
    const id = el.dataset.game;
    return {el,id,items:window.TinHocMissions[id],board:el.querySelector('.ms-board')};
  });
  const finishBtn = root.querySelector('#btn-finish-lesson-kid');
  const report = root.querySelector('.ms-report');
  const notice = root.querySelector('.lab-alert');
  const speech = window.speechSynthesis;
  const labels = ['Chưa xem','Đã xem','Đã thử','Làm được có gợi ý','Tự làm được'];
  let key, progress, saving=false, failed=false;

  function round(q,i=0) {
    let draft = q.initial || '';
    if(q.kind==='lamp') draft = ['0','1','00','01'][i];
    if(q.kind==='byte') draft = '00000000';
    return {i,draft,done:false,level:0,errors:0,opened:false,edges:[],selected:'',sent:false,
      limit:false,extra:'00000000',expanded:false,attempted:false};
  }

  function fresh(game) {
    return {...round(game.items[0]),seen:false,records:[],first:[]};
  }

  function restore(raw,game) {
    const q = game.items[raw?.i];
    if (!q || !Number.isInteger(raw.i) || typeof raw.done!=='boolean') return fresh(game);
    const nodes = 'ABCDE'.slice(0,Number(q.cue));
    const valid = typeof raw.draft==='string' && /^[01]{0,8}$/.test(raw.draft)
      && (['bits','order'].includes(q.kind) ? raw.draft.length<=q.answer.length
        : raw.draft.length===round(q,raw.i).draft.length)
      && typeof raw.extra==='string' && /^[01]{8}$/.test(raw.extra)
      && Array.isArray(raw.edges) && raw.edges.every(pair=>typeof pair==='string' && pair.length===2
        && nodes.includes(pair[0]) && nodes.includes(pair[1]) && pair[0]!==pair[1])
      && typeof raw.selected==='string' && raw.selected.length<=1 && nodes.includes(raw.selected)
      && [0,1,2].includes(raw.level) && Number.isInteger(raw.errors)
      && (raw.first?.length===0 || raw.first?.length===game.items.length)
      && raw.records?.length===raw.i+Number(raw.done)
      && [raw.first,raw.records].every(list=>Array.isArray(list) && list.length<=game.items.length
        && list.every(r=>r && Number.isInteger(r.errors) && [0,1,2].includes(r.level)));
    return valid ? raw : fresh(game);
  }

  function persist() {
    try {
      localStorage.setItem(key,JSON.stringify(progress));
      notice.hidden=true;
    } catch {
      notice.hidden=false;
      notice.innerHTML='Chưa lưu được lượt chơi trên thiết bị. Em vẫn có thể chơi tiếp. '+btn('retry','Thử lưu lại');
    }
  }
  notice.addEventListener('click',persist);

  function status(s) {
    if(s.first.length) return s.first.some(r=>r.level || r.errors) ? 3 : 4;
    if(s.attempted || s.i>0) return 2;
    return s.seen ? 1 : 0;
  }

  // A pre-question is available only before any hint or attempt. It never gates play.
  const checks=window.TinHocChecks[root.dataset.lab];
  const probes=checks.map((q,i)=>{
    const box=document.createElement('details');
    box.className='ms-probe';
    box.innerHTML=`<summary>${['Thử sức trước khi học','Tự kiểm tra sau bài','Ôn vào buổi sau'][i]}</summary>
      <div>${q[0]}</div><div class="ms-options">${btn('a',q[1])}${btn('b',q[2])}</div>
      <div role="status"></div>`;
    box.querySelectorAll('button').forEach((button,n)=>button.addEventListener('click',()=>{
      if(!progress || box.hidden || progress.checks[i]!=null) return;
      progress.checks[i]=n;
      persist();
      summary();
    }));
    box.hidden=true;
    if(!i) games[0].el.before(box);
    else report.before(box);
    return box;
  });

  function updateChecks(finished) {
    const begun=progress.steps.some(s=>s.attempted || s.level || s.i || s.first.length);
    probes.forEach((box,i)=>{
      const answer=progress.checks[i];
      const q=checks[i];
      box.hidden=i===0 ? begun && answer==null : !finished;
      const locked=answer!=null;
      box.querySelectorAll('button').forEach(button=>button.disabled=locked);
      box.querySelector('[role=status]').textContent=locked
        ? 'Em chọn “'+q[1+answer]+'”. '+(q[3]===answer?'Đúng rồi! ':'Cùng xem lại nhé. ')+q[4]+' Em hãy nói lí do với bạn.'
        : 'Chọn một lần và giải thích bằng lời của em.';
    });
  }


  function summary() {
    const open=report.querySelector("details")?.open;
    const states = progress.steps.map(status);
    const missing = states.findIndex(n=>n<3);
    const total = states.filter(n=>n>=3).length;
    pills.forEach((pill,i)=>{
      const state = states[i];
      const forward=sections[i].querySelector('.kid-step-controls .btn-primary[data-go-step]');
      if(forward) forward.textContent=(state>=3?'Tiếp theo: bước ':'Xem trước bước ')+(i+2)+' →';
      pill.classList.toggle('is-done',state>=3);
      pill.querySelector('.ms-state').textContent=(state>=3?'✓ ':'')+labels[state];
      if (i===progress.active) pill.setAttribute('aria-current','step');
      else pill.removeAttribute('aria-current');
    });
    updateChecks(missing<0);
    const saved = completed();
    finishBtn.disabled = missing>=0 || saving || saved;
    finishBtn.textContent = saving?'Đang lưu…':saved?'Bài đã được ghi nhận':failed?'Thử lưu lại':'Hoàn thành bài học';
    const rows = progress.steps.map((s,i)=>{
      const first=s.first.length?s.first:s.records;
      const count=first.filter(r=>!r.errors && !r.level).length;
      const detail=first.map((r,j)=>{
        const q=games[i].items[j];
        let error='';
        if(r.errors) {
          const pick=typeof r.firstError==='string' && r.firstError.match(/^pick-([0-9])$/);
          error=pick?' · Lần đầu chọn “'+q.options[Number(pick[1])]+'”':' · Số lần thử sai: '+r.errors;
        }
        return 'Lượt '+(j+1)+' · '+['Tự làm','Có gợi ý','Xem mẫu'][r.level]+error;
      });
      return `<li>${i+1}. ${games[i].el.closest('section').querySelector('h2').textContent}
        · ${labels[states[i]]}${first.length?' · Tự làm đúng ngay '+count+'/'+first.length+' lượt':''}${detail.length?'<br><small>'+detail.join('<br>')+'</small>':''}</li>`;
    });
    report.innerHTML = `<strong>Em đã làm xong ${total}/5 bước trên thiết bị này.</strong>
      ${missing>=0?`<button type="button" data-go-step="${missing}">Làm tiếp bước ${missing+1} →</button>`:''}
      ${failed?'<div role="alert">Chưa lưu được kết quả bài học. Kiểm tra kết nối rồi nhấn “Thử lưu lại”.</div>':''}
      <details ${open?"open":""}><summary>Xem kết quả lần đầu</summary><ul>${rows.join('')}</ul>
      Kết quả từng lượt chỉ lưu trên trình duyệt này. Chơi lại không thay đổi kết quả lần đầu.</details>`;
  }

  function visit(index) {
    if(!progress) return;
    if(progress.active!==index) speech?.cancel();
    progress.active=index;
    progress.steps[index].seen=true;
    persist();
    summary();
  }

  function start(user) {
    speech?.cancel();
    const nextKey = 'tinhoc6:lab3:'+root.dataset.lab+':'+(user?.id ?? 'guest');
    if(key===nextKey) return summary();
    key=nextKey;
    saving=false;
    failed=false;
    let stored;
    try { stored=JSON.parse(localStorage.getItem(key)); } catch { stored=null; }
    progress = {
      checks:checks.map((_,i)=>[0,1].includes(stored?.checks?.[i])?stored.checks[i]:null),
      active:Number.isInteger(stored?.active) && games[stored.active] ? stored.active : 0,
      steps:games.map((game,i)=>restore(stored?.steps?.[i],game))
    };
    probes.forEach(box=>box.open=false);
    games.forEach((_,i)=>render(i));
    jump(progress.active);
  }

  async function finish() {
    if (!progress || saving || completed() || progress.steps.some(s=>status(s)<3)) return;
    const session = progress;
    saving=true;
    summary();
    try {
      await saveLesson();
      if(session!==progress) return;
      failed=!completed();
    } catch {
      if(session!==progress) return;
      failed=true;
    }
    saving=false;
    summary();
    if(!failed && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) launchConfetti();
  }

  function example(q,s) {
    switch(q.kind) {
      case 'network': return 'Thử nối A với B, rồi B với C. Gửi lại để tìm máy còn thiếu.';
      case 'order': return 'Thước đơn vị: B → KB → MB → GB → TB.';
      case 'bits': return 'Nửa trái cho 0, nửa phải cho 1. Lần này chọn bit '+q.answer[s.draft.length]+'.';
      case 'lamp': case 'pixels': {
        const i=[...q.answer].findIndex((v,j)=>v!==s.draft[j]);
        return i<0?'Các ô đã khớp, hãy kiểm tra.':'Đặt ô thứ '+(i+1)+' thành '+q.answer[i]+'.';
      }
      case 'byte': return 'Chạm từng ô còn dấu +. Đếm đủ 8 dấu ✓.';
      default: return 'Xem mẫu: '+q.answer+'. '+q.why;
    }
  }

  function prompt(id,q,s) {
    if(id==='network' && s.i===1 && s.limit && s.edges.length>4) return 'Em đã nối hơn 4 dây. Hãy tháo bớt dây rồi thử gửi lại.';
    if(id==='world') return s.opened?'Điểm nào nổi bật nhất trong tình huống này?':'Chạm để mở một kết nối mới.';
    if(id==='replay') return 'Thiết bị nào làm việc này?';
    if(id==='devices' && s.i===2) return 'Có thêm nhóm phần mềm. Em xếp thẻ này vào đâu?';
    if(id==='bits' && !s.i) return 'Tìm số 5. Chọn nửa trái để ghi 0, nửa phải để ghi 1.';
    if(id==='services') return 'Mục đích chính của hoạt động là gì?';
    return q.prompt;
  }

  function render(index,action) {
    const {board,el,id,items} = games[index];
    const s=progress.steps[index], q=items[s.i];
    const last=s.i===items.length-1;
    const end=s.done && last;
    const waiting=id==='world' && !s.opened;
    const counter=id==='services'?'Túi '+(s.i<4?1:2)+'/2 · Thẻ '+(s.i%4+1)+'/4':'Lượt '+(s.i+1)+'/'+items.length;
    const result=s.done?'✓ Đúng rồi! '+q.why:s.level?(s.errors?'Thử lại nhé. ':'')+(s.level===1?q.hint:example(q,s)):'';
    const help=waiting || s.done || s.level===2?'':btn('hint',s.level?'Xem mẫu':'Gợi ý');
    const ruler=id==='units' && s.i>0 && !s.done ? btn('ruler',s.ruler?'Ẩn thước':'Thước đơn vị'):'';
    const next=end?btn('again','↻ Chơi lại'):s.done?btn('next',id==='services'&&s.i===3?'Mở túi thứ hai →':'Lượt tiếp →','class="ms-primary"'):'';
    const extend=end && ['lamp','pixels'].includes(id);
    board.innerHTML=`<div class="ms-tools"><strong>${counter}${s.first.length&&!end?' · Ôn lại':''}</strong>
      <div class="ms-actions">${btn('read','Nghe đọc')}${help}${ruler}</div></div>
      <div class="ms-prompt" tabindex="-1">${prompt(id,q,s)}</div>
      ${s.ruler?'<div class="ms-hint">B → KB → MB → GB → TB · Mỗi bậc lớn gấp khoảng 1 000 lần.</div>':''}
      ${play(id,items,s)}
      <div class="ms-outcome ${s.done?'ms-ok':'ms-hint'}" role="status" tabindex="-1">${result}</div>
      <div class="ms-actions">${next}${extend?btn('expand',s.expanded?'Thu gọn':id==='lamp'?'Thử 8 bóng':'Mở cả hình 8 × 8'):''}</div>
      ${extend && s.expanded?`<div class="ms-bonus">${bonus(id,s)}</div>`:''}`;
    el.querySelector('.ms-recap').hidden=!end;
    if (!action) return;
    const same=board.querySelector(`[data-do="${action}"]:not([disabled])`);
    const target = ['again','next','open','limit'].includes(action)?'.ms-prompt'
      : s.done && action!=='expand' && !action.startsWith('extra-')?'[data-do="next"],[data-do="again"]'
      : ['hint','check'].includes(action)||action.startsWith('pick-')?'.ms-outcome':null;
    (target?board.querySelector(target):same || board.querySelector('.ms-prompt'))?.focus();
  }

  function read(index) {
    const {board,items,id}=games[index], s=progress.steps[index], q=items[s.i];
    const feedback=board.querySelector('.ms-outcome');
    const label = id==='goal'?'Thủ môn đứng bên trái.':id==='world'&&!s.opened?'':q.cue;
    const options=[...board.querySelectorAll('[data-do^="pick-"],[data-do^="half-"]')]
      .map(b=>b.getAttribute('aria-label')||b.textContent).join('. ');
    const text = [label,prompt(id,q,s),s.done?'':options,q.kind==='network'?'Chạm lần lượt hai máy để nối.':'',feedback.textContent].join(' ');
    if(!speech || !window.SpeechSynthesisUtterance) {
      if(feedback.textContent.startsWith('Thiết bị chưa')) return;
      feedback.textContent='Thiết bị chưa hỗ trợ đọc. '+text;
      return;
    }
    speech.cancel();
    const msg=new window.SpeechSynthesisUtterance(text);
    msg.lang='vi-VN';
    msg.rate=0.88;
    msg.onerror=e=>{
      if(!['canceled','interrupted'].includes(e.error)) feedback.textContent='Chưa phát được tiếng. '+text;
    };
    speech.speak(msg);
  }

  function judge(game,s,correct,action) {
    s.attempted=true;
    if(!correct) {
      s.level=Math.min(2,s.level+1);
      s.errors++;
      s.firstError ??= action==='check' ? s.draft || s.edges.join(',') : action;
      return;
    }
    s.done=true;
    s.records.push({errors:s.errors,level:s.level,firstError:s.firstError});
    if(s.records.length===game.items.length && !s.first.length) s.first=s.records.slice();
  }

  function toggle(value,j) {
    return value.slice(0,j)+(value[j]==='1'?'0':'1')+value.slice(j+1);
  }

  function act(index,action) {
    const game=games[index], {items}=game;
    const s=progress.steps[index], q=items[s.i];
    const [command,arg]=action.split('-');
    const j=Number(arg);
    if(command==='read') return read(index);
    speech?.cancel();
    s.seen=true;
    if(command==='again') {
      progress.steps[index]={...fresh(game),seen:true,first:s.first};
    } else if(command==='next' && s.done) {
      progress.steps[index]={...round(items[s.i+1],s.i+1),seen:true,records:s.records,first:s.first};
    } else if(command==='expand') {
      s.expanded=!s.expanded;
    } else if(command==='extra') {
      s.extra=toggle(s.extra,j);
    } else if(command==='limit') {
      Object.assign(s,{limit:!s.limit,done:false,edges:[],selected:'',sent:false,level:0,errors:0});
      s.records=s.records.slice(0,s.i);
    } else if(!s.done) {
      const check=correct=>judge(game,s,correct,action);
      switch(command) {
        case 'hint': s.level=Math.min(2,s.level+1); break;
        case 'ruler': s.ruler=!s.ruler; s.level=Math.max(1,s.level); break;
        case 'open': s.opened=true; break;
        case 'pick': check(q.options[j]===q.answer); break;
        case 'bit': s.draft=toggle(s.draft,j); s.attempted=true; break;
        case 'unit':
        case 'half': {
          const valid = command==='unit'?j===s.draft.length:arg===q.answer[s.draft.length];
          if(!valid) check(false);
          else {
            s.attempted=true;
            s.draft+=command==='unit'?'1':arg;
            if(s.draft.length===q.answer.length) check(true);
          }
          break;
        }
        case 'node':
          s.sent=false;
          s.attempted=true;
          if(!s.selected) s.selected=arg;
          else {
            const edge=[s.selected,arg].sort().join('');
            if(s.selected!==arg && !s.edges.includes(edge)) s.edges.push(edge);
            s.selected='';
          }
          break;
        case 'undo': s.edges.pop(); s.sent=false; s.selected=''; break;
        case 'check':
          if(q.kind==='network') {
            s.sent=true;
            s.selected='';
            check(reached(s.edges).size===Number(q.cue) && (!s.limit || s.edges.length===4));
          } else if(q.kind==='byte') check(s.draft==='11111111');
          else check(s.draft===q.answer);
          break;
      }
    }
    render(index,action);
    persist();
    summary();
  }

  pills.forEach(pill=>{
    const label=document.createElement('small');
    label.className='ms-state';
    pill.querySelector('.kid-step-text').appendChild(label);
  });
  games.forEach(({board},index)=>board.addEventListener('click',event=>{
    const button=event.target.closest('[data-do]');
    if(button && !button.disabled && progress) act(index,button.dataset.do);
  }));
  window.addEventListener('tinhoc6:auth-changed',e=>start(e.detail.user));
  return {visit,finish};
};
