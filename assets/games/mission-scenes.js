// Templates use lesson-authored labels only. Learner choices are indices or bit strings.
window.TinHocScenes = (() => {
  'use strict';
  const btn = (action,label,attrs='') => `<button type="button" data-do="${action}" ${attrs}>${label}</button>`;
  const icon = text => `<span aria-hidden="true">${text}</span>`;
  const letters = 'ABCDE';
  const heart = ['01100110','10011001','10000001','01000010','01000010','00100100','00011000','00000000'];
  const places = ['Hà Nội','Huế','Đà Nẵng','Vũng Tàu'];
  const months = [[46,48,30,20],[240,90,55,210]];
  const symbols = {
    match:['🌡️','🥵','📝'],bag:['🌧️','☀️','❄️'],brain:['👀','💭','🧠','🧤'],
    replay:['⚽','🎞️','⏱️','🏟️'],tasks:['🚢','📒','✍️','🎤'],trip:['📅','📂','🚌','💬'],
    devices:['🖨️','🔀','📧','🔌','💻','📡'],services:['🎧','🎬','✉️','⚽','📚','🔎','📱','🌱']
  };
  const pictograms = {
    'Áo mưa':'🧥','Mũ rộng vành':'👒','Quạt giấy':'🪭','Áo khoác':'🧥','Kính râm':'🕶️',
    'Mũ lưỡi trai':'🧢','Ủng đi mưa':'🥾','Bình nước':'💧','Camera':'📹','Ổ cứng':'💽',
    'Bộ xử lí':'🧮','Màn hình':'🖥️','Điện thoại có Internet':'📱','Máy tính bỏ túi':'🔢',
    'Trang chính thức của đường sắt':'🚆','Ảnh vé cũ trong nhóm chat':'🖼️'
  };

  function illustration(id,step,total) {
    const dots = Array.from({length:total},(_,i)=>`<circle cx="${44+i*192/(total-1)}" cy="149" r="6" fill="${i<=step?'#ffd268':'#6492ba'}"/>`).join('');
    const drawings = {
      printer: `<path d="M52 46H140V90H230M52 116H140V90" fill="none" stroke="#72e5cd" stroke-dasharray="5 4" stroke-width="3"/>
        <g fill="#8cdbff" stroke="#e3f6ff" stroke-width="4"><rect x="24" y="22" width="62" height="40" rx="5"/><rect x="24" y="85" width="62" height="40" rx="5"/></g>
        <rect x="114" y="72" width="52" height="29" rx="6" fill="#ffcf63"/><path stroke="#153555" stroke-width="5" d="M122 86h8m6 0h8m6 0h8"/>
        <rect x="205" y="29" width="48" height="55" fill="white"/><rect x="189" y="56" width="80" height="47" rx="8" fill="#6cd9c6"/><path d="M202 88h54v38h-54z" fill="white"/><path d="M210 99h38m-38 10h28" stroke="#98abc3" stroke-width="4"/>`,
      ticket: `<circle cx="214" cy="44" r="25" fill="#ffce68"/><path d="M0 94L65 20l50 65 46-51 76 70 43-50v70H0" fill="#36809b"/>
        <path d="M0 117H280" stroke="#c5e8fa" stroke-width="5"/><path d="M24 106V55h157q31 0 63 51Z" fill="#ffcd58"/>
        <path d="M24 94h213" stroke="#e36c4a" stroke-width="7"/><path fill="#173658" d="M39 66h28v16H39zm40 0h28v16H79zm40 0h28v16h-28zm45 0h26l16 16h-42Z"/>
        <circle cx="60" cy="108" r="9" fill="#102948"/><circle cx="183" cy="108" r="9" fill="#102948"/>`,
      storage: `<path d="M100 18h58l25 25v84H98Z" fill="#73dfcb"/><path d="M110 29v21m13-21v21m13-21v21m13-21v21" stroke="#183354" stroke-width="7"/>
        <path d="M98 65h85v49H98Z" fill="white"/><text x="140" y="97" text-anchor="middle" font-size="23" fill="#16385e" font-weight="bold">16 GB</text>`,
      internet: `<g stroke="#74e6cf" fill="none" stroke-width="2.5"><circle cx="140" cy="73" r="55"/><ellipse cx="140" cy="73" rx="26" ry="55"/><path d="M85 73h110M93 45q47 18 94 0M93 101q47-18 94 0"/></g>
        <ellipse cx="140" cy="73" rx="106" ry="22" transform="rotate(-20 140 73)" stroke="white" stroke-width="2" fill="none"/>
        <g fill="#ffcc58"><circle cx="65" cy="116" r="8"/><circle cx="220" cy="32" r="8"/><circle cx="160" cy="52" r="6"/></g>`
    };
    return `<svg class="ms-illustration" viewBox="0 0 280 170" aria-hidden="true">${drawings[id]}<path d="M44 149H236" stroke="#6492ba" stroke-width="2"/>${dots}</svg>`;
  }

  function choice(q,s,value,extra='') {
    const pos = q.options.indexOf(value);
    const mark = s.done && q.answer===value ? '✓ ' : '';
    const image = pictograms[value] ? icon(pictograms[value])+' ' : '';
    return btn('pick-'+pos,mark+image+value,`${extra} ${s.done?'disabled':''} class="${mark?'ms-right':''}"`);
  }

  function rain(q,s) {
    const col = s.i===2 ? 0 : 1;
    const cell = (n,j,name) => `<td>${j===col && s.i!==1
      ? choice(q,s,String(n),`aria-label="${name}, ${n} mm"`) : n}</td>`;
    return `<table class="ms-rain"><caption>Lượng mưa (mm) · Số liệu minh hoạ</caption>
      <colgroup><col><col class="${col===0?'lit':''}"><col class="${col===1?'lit':''}"></colgroup>
      <thead><tr><th>Nơi</th><th>Tháng 3</th><th>Tháng 6</th></tr></thead>
      <tbody>${places.map((name,i)=>`<tr><th scope="row">${name}</th>${months.map((values,j)=>cell(values[i],j,name)).join('')}</tr>`).join('')}</tbody></table>`;
  }

  function pathScene(id,s) {
    const broken = id==='repair' && !s.done;
    const wireless = id==='route' && s.i>0;
    if(id==='route' && !s.done) return `<div class="ms-icon">${icon(['🖥️','📱','💻'][s.i]+' → ? → 🖨️')}</div>`;
    return `<div class="ms-path ${broken?'broken':s.done?'sent':''}">
      <div>${icon(wireless?'📱':'🖥️')}<small>Máy gửi</small></div>
      <b>${wireless?'⋯':'A'}</b>
      <div>${icon(wireless?'📡':'🔀')}<small>${wireless?'Điểm phát':'Bộ chuyển mạch'}</small></div>
      <b>${broken?'B ×':wireless?'⋯':'B'}</b><div>${icon('🖨️')}<small>Máy in</small></div>
      ${broken||s.done?icon('✉️'):''}</div>`;
  }

  function stage(id,q,s,items) {
    const label = `<strong>${q.cue}</strong>`;
    if (id==='rain') return rain(q,s);
    if (id==='goal') return `<div class="ms-pitch" role="img" aria-label="Thủ môn ở phía trái khung thành">
      <div>${icon('🧤🧍🧤')}<small>Thủ môn</small></div><div>${s.level?'Sơ hở nhất':''}</div>
      <b class="${s.done?'ms-shot':''}">⚽</b></div>`;
    if (id==='light') return `<svg width="84" height="102" viewBox="0 0 84 102" aria-hidden="true">
      <rect x="3" y="3" width="78" height="96" rx="19" fill="#162e45" stroke="${s.level?'#ffa819':'#71889c'}" stroke-width="6"/>
      <g stroke="${s.i===2?'#53efa4':'#ff625e'}" stroke-width="9" stroke-linecap="round">
      <circle cx="42" cy="24" r="5"/><path d="${s.i===2?'M42 39l-5 21-13 21m13-21 19 21M23 50l19-12 18 13':'M42 40v20m-7 21V59h14v22M25 55V40h34v15'}" fill="none"/></g></svg>${label}`;
    if (id==='sign') return `<div class="ms-sign">${label}</div>`;
    if (id==='send') return `<div class="ms-ticket">${icon('🚆')} Vé mẫu<br>${s.i===2 && s.done?'Tàu SE · Mã vé ▪▪▪▪▪':label}</div>`;
    if (id==='world') return `<div class="ms-world">${icon('🏫')}${s.opened?'━━━━':'┄┄┄┄'}${illustration('internet',s.i,items.length)}${s.opened?'━━━━':'┄┄┄┄'}${icon(['🏫','👩‍🏫','📚','🏢'][s.i])}</div>` + (s.opened
      ? label : btn('open','Nối trường em với '+['trường ở châu Phi','lớp học trực tuyến','thư viện số','các mạng khác'][s.i]));
    if (['ticket','printer','storage','internet'].includes(id)) return illustration(id,s.i,items.length)+label;
    if (['route','repair'].includes(id)) return pathScene(id,s)+(id==='route'?label:'');
    if (id==='trip' && s.done && s.i===items.length-1) return `<strong>Kế hoạch của lớp</strong><ol>${items.map(item=>`<li>${item.answer}</li>`).join('')}</ol>`;
    const filled = items.slice(0,s.i+Number(s.done));
    const track = ['replay','match','bag'].includes(id) && filled.length
      ? `<small>${filled.map(x=>id==='replay'?x.answer:x.cue+' → '+x.answer).join(' · ')}</small>` : '';
    return `${track}<div class="ms-icon">${icon(symbols[id]?.[s.i] || '💾')}</div>${label}`;
  }

  // Reachability from A, including indirect paths and cycles.
  function reached(edges) {
    const found = new Set(['A']);
    for (const node of found) {
      for (const pair of edges) if (pair.includes(node)) found.add(pair.replace(node,''));
    }
    return found;
  }

  function network(q,s) {
    const nodes = letters.slice(0,Number(q.cue)).split('');
    const coords = nodes.length===3 ? [[13,65],[50,25],[87,65]] : [[50,15],[87,40],[74,84],[26,84],[13,40]];
    const found = reached(s.edges);
    const missing = nodes.filter(n=>!found.has(n));
    const lines = s.edges.map(pair=>{
      const [x,y]=coords[nodes.indexOf(pair[0])], [u,v]=coords[nodes.indexOf(pair[1])];
      return `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" />`;
    }).join('');
    const controls = nodes.map((n,i)=>{
      const [x,y]=coords[i];
      return btn('node-'+n,n+(s.sent && found.has(n)?' ✓':''),`aria-pressed="${s.selected===n}" style="left:${x}%;top:${y}%" ${s.done?'disabled':''}`);
    }).join('');
    return `<small>Chọn lần lượt hai máy để nối. Sau đó nhấn “Gửi tin từ A”.</small><div class="ms-map"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${controls}</div>
      <div role="status">${s.sent && missing.length?'Chưa nhận tin: '+missing.join(', '):s.selected?'Đã chọn '+s.selected+'. Chọn máy tiếp theo.':'Đường nối: '+(s.edges.join(', ')||'chưa có')}</div>
      <div class="ms-actions">${s.done?'':btn('undo','Tháo dây cuối',s.edges.length?'':'disabled')+btn('check','Gửi tin từ A','class="ms-primary"')}
      ${s.i===1?btn('limit',s.limit?'Về chế độ tự do':'Thử thách 4 dây'):''}</div>
      ${s.limit?'Dùng đúng 4 dây để nối 5 máy.':''}`;
  }

  function bitRow(value,action='',focus=-1,bulbs=false) {
    return `<div class="ms-bits ${bulbs?'bulbs':''}">${[...value].map((v,i)=>{
      const attr = `class="ms-bit ${v==='1'?'on':''} ${focus===i?'lit':''}"`;
      return action?btn(action+'-'+i,(bulbs?icon(v==='1'?'💡':'⚫'):'')+v,
        `${attr} aria-label="Ô ${i+1}, ${v}" aria-pressed="${v==='1'}"`):`<b ${attr}>${v}</b>`;
    }).join('')}</div>`;
  }

  function binary(q,s) {
    const check = s.done?'':btn('check','Kiểm tra','class="ms-primary"');
    const active = s.done?'':'bit';
    if (q.kind==='bits') {
      const width = 2**(q.answer.length-s.draft.length);
      const start = parseInt(s.draft||'0',2)*width;
      const halves = [0,1].map(n=>{
        const list = Array.from({length:width/2},(_,i)=>start+n*width/2+i).join(' · ');
        return btn('half-'+n,`${list}<br><small>Ghi bit ${n}</small>`);
      });
      return `<strong>Mã của ${q.cue} → ${s.draft + ' _'.repeat(q.answer.length-s.draft.length)}</strong>
        ${s.done?'':`<div class="ms-options">${halves.join('')}</div>`}`;
    }
    if (q.kind==='order') return `<strong>${q.answer.slice(0,s.draft.length).join(' → ')||'Bắt đầu ở đây'}</strong>
      <div class="ms-actions">${[2,4,0,3,1].filter(j=>j>=s.draft.length).map(j=>btn('unit-'+j,q.answer[j])).join('')}</div>`;
    if (q.kind==='byte') return `<strong>Đã ghép ${s.draft.split('1').length-1} bit</strong>
      <div class="ms-byte">${[...s.draft].map((v,i)=>btn('bit-'+i,v==='1'?'✓ bit':'+ bit',`aria-pressed="${v==='1'}" ${s.done?'disabled':''}`)).join('')}</div>${check}`;
    const wrong = [...q.answer].findIndex((v,i)=>v!==s.draft[i]);
    const lamp = q.kind==='lamp';
    return `${lamp?'':(s.i===0?'Mẫu hàng 1'+bitRow('011110'):'')+'Hàng cần gửi'+bitRow(q.answer)+'Hàng của em'}
      ${bitRow(s.draft,active,s.level?wrong:-1,lamp)}
      ${s.level && wrong>=0?'Hãy xem ô '+(wrong+1)+'.':''}${check}`;
  }

  function play(id,items,s) {
    const q = items[s.i];
    if(q.kind==='network') return network(q,s);
    if(q.kind) return `<div class="ms-stage">${binary(q,s)}</div>`;
    const scene = `<div class="ms-stage">${stage(id,q,s,items)}</div>`;
    if ((id==='world' && !s.opened) || (id==='rain' && s.i!==1)) return scene;
    const choices = q.options.slice();
    if (id==='goal') choices.reverse();
    else if (!q.sort) {
      // Stable for a retry. Rotate the correct choice across situations.
      const j = (s.i + id.length + id.charCodeAt(0)) % choices.length;
      [choices[0],choices[j]]=[choices[j],choices[0]];
    }
    return scene+`<div class="ms-options">${choices.map(v=>choice(q,s,v)).join('')}</div>`;
  }

  function bonus(id,s) {
    if (id==='lamp') {
      const value = parseInt(s.extra,2);
      const ascii = value>=32 && value<=126 ? ' · ASCII '+String.fromCharCode(value).replace(/[<>&]/g,c=>'&#'+c.charCodeAt(0)+';') : '';
      return `<strong>Thử tám bóng</strong> · Bật tắt để tạo 01000001 (chữ A).
        ${bitRow(s.extra,'extra')}<div role="status">Giá trị ${value}${ascii}</div>`;
    }
    return `<strong>Trái tim 8 × 8</strong>${heart.map(x=>bitRow(x)).join('')}`;
  }
  return {play,bonus,btn,reached};
})();
