// Scenes only persist an array of integers. All labels come from lesson data.
window.TinHocScenes = (() => {
  'use strict';
  const data = window.TinHocMissions;
  const list = n => Array.from({length:n},(_,i)=>i);
  const blank = n => Array(n).fill(-1);
  const button = (action,text,on=false,cls='',attrs='') =>
    `<button type="button" class="${cls}" data-act="${action}" aria-pressed="${on}" ${attrs}>${text}</button>`;
  const row = content => '<div class="row">'+content+'</div>';
  const options = (items,value,key=0) => row(items.map((t,i)=>button(key+'-'+i,t,i===value)).join(''));
  const table = (heads,rows) => '<table><thead><tr>'+heads.map(t=>'<th>'+t+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map(cells=>'<tr>'+cells.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const svg = (label,art,height=210) => `<svg class="art" viewBox="0 0 600 ${height}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${art}</svg>`;
  const amount = n => n.toLocaleString('vi-VN');
  const number = (key,label,v,max=20000) =>
    `<label>${label} <input type="number" min="0" max="${max}" inputmode="numeric" data-num="${key}" value="${v<0?'':v}"></label>`;
  const scenes = {};
  // Binary switches, labelled choices and numeric fields share the same edit logic.
  function scene(id,initial,view,check,edit=(v,k,i)=>{v[k]=i;}) {
    scenes[id]={...data[id],initial,view,check,edit};
  }
  for (const [id,q] of Object.entries(data)) {
    if (!q.groups) continue;
    const cards=q.rows.flatMap((group,g)=>group.map(text=>({g,text})));
    // Interleave cards to keep the source order different from the bins.
    const order=list(cards.length).reverse();
    order.push(order.splice(1,1)[0]);
    const picked=cards.length;
    const card=(v,i)=>button('card-'+i,cards[i].text,v[picked]===i,'card','draggable="true"');
    scene(id,blank(picked+1),v=>{
      const pool=order.filter(i=>v[i]===-1).map(i=>card(v,i)).join('');
      return (q.banner||'')+
        '<p class="instruction">Chọn thẻ rồi chạm vào nhóm, hoặc kéo thẻ vào nhóm. Chạm thẻ đã xếp để chuyển lại.</p>'+
        '<div class="pool">'+(pool||'<b>Đã xếp hết thẻ</b>')+'</div><div class="bins">'+
        q.groups.map((g,j)=>{
          const placed=order.filter(i=>v[i]===j).map(i=>card(v,i)).join('');
          return `<div class="bin" data-drop="${j}">${button('group-'+j,g+(placed?'':'<span>＋</span>'),false,'target')}${placed}</div>`;
        }).join('')+'</div>';
    },v=>{
      const left=cards.filter((_,i)=>v[i]<0).length;
      if(left) return 'Còn '+left+' thẻ chưa có nhóm.';
      const wrong=cards.findIndex((c,i)=>c.g!==v[i]);
      if(wrong>=0) return 'Xem lại thẻ “'+cards[wrong].text+'” trong nhóm “'+q.groups[v[wrong]]+'”. '+q.hint;
    },(v,k,i)=>{
      if(k==='card') v[picked]=v[picked]===i?-1:i;
      else if(k==='group' && v[picked]>=0) {v[v[picked]]=i;v[picked]=-1;}
      else return 'Chọn một thẻ trước khi chạm vào nhóm.';
    });
  }

  // Bài 1
  function street(n,done) {
    const x=[294,197,440][n];
    const light=n?'#64ffb4':'#ff7474';
    return svg(['Đèn đỏ, xe trên vạch','Đèn xanh, xe đang đi qua vạch','Đèn xanh, xe đã dừng trước vạch'][n],`
      <rect width="600" height="230" fill="#bbe6fe"/>
      <path fill="#fff" d="M45 37a16 16 0 0 1 21-17 24 24 0 0 1 44 6q18-2 18 11ZM355 42q0-15 22-14 25-43 48 0 20-2 19 14Z"/>
      ${[8,100,358,483].map((pos,i)=>`<g transform="translate(${pos} ${48-i%2*13})">
        <rect width="104" height="74" rx="4" fill="${['#ef996b','#ffcc77','#7eb1db','#98a1de'][i]}"/>
        ${list(4).map(j=>`<rect x="${12+23*j}" y="12" width="13" height="26" rx="2" fill="#fff5ce"/>`).join('')}</g>`).join('')}
      <path stroke="#5dbd91" stroke-width="24" d="M0 105h600"/><path stroke="#f8dbad" stroke-width="12" d="M0 115h600"/>
      <path fill="#485b75" d="M0 121h600v95H0z"/><path stroke="white" stroke-width="3" stroke-dasharray="28 18" d="M0 169h213m156 0h231"/>
      ${list(5).map(i=>`<rect x="${249-8*i}" y="${124+18*i}" width="${83+16*i}" height="11" rx="2" fill="#fff"/>`).join('')}
      <path stroke="#ffe4ad" stroke-width="20" d="M0 222h600"/>
      <g transform="translate(187 12)"><path stroke="#294867" stroke-width="8" d="M25 56v98"/>
      <rect width="54" height="75" rx="11" stroke="#ffc04a" stroke-width="5" fill="#142e48"/>
      <circle cx="27" cy="15" r="7" fill="${light}"/><path d="${n?'M13 37l14-10 14 9M27 27l-4 16-9 18M23 43l16 17':'M15 43V28h24v15M27 27v18l-6 17M27 45l6 17'}" fill="none" stroke="${light}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>
      <g transform="translate(${x} 127)"><path fill="#ea6345" d="M0 43q0-20 22-20L42 1h54l22 22q24 0 24 23v10H0Z"/>
      <path fill="#c7eeff" d="M32 22L47 6h16v16ZM70 6h21l16 16H70Z"/><rect y="35" width="18" height="9" rx="4" fill="#fff4c8"/>
      <circle cx="28" cy="54" r="13" fill="#183045"/><circle cx="112" cy="54" r="13" fill="#183045"/>
      ${n===2?'':'<path stroke="white" stroke-width="4" d="M146 27h27m-27 13h43"/>'}</g>
      <g transform="translate(287 ${done?78:173})"><path stroke="#203750" stroke-width="7" d="M-8 33l8-13 8 13"/><rect x="-10" width="20" height="23" rx="7" fill="#197ae1"/><circle cy="-6" r="11" fill="#f8b37a"/><path stroke="#263c58" stroke-width="9" stroke-linecap="round" d="M-9-10q8-12 18-1"/></g>`,232);
  }
  scene('street',[0],([n],done)=>street(n,done)+options(['7 giờ 10','7 giờ 11','7 giờ 12'],n)+
    '<p class="note">'+['Đèn đỏ · Xe đang đi qua','Đèn xanh · Xe còn trên vạch','Đèn xanh · Xe đã dừng, hai phía đều trống'][n]+'</p>',
    ([n])=>['Đèn dành cho người đi bộ còn đỏ. Hãy xem thời điểm tiếp theo.','Đèn đã xanh nhưng xe chưa ra khỏi vạch. Hãy chờ đường trống.'][n]);
  scene('sail',[-1,-1],([boat,cash])=>'<div class="board sign">ĐẢO CÒ &nbsp; • &nbsp; 35 phút / lượt &nbsp; • &nbsp; 40 000 đ / vé</div>'+
    options(['7 giờ 30','7 giờ 45','7 giờ 50','8 giờ 00'],boat)+
    row(number(1,'Tiền vé (nghìn đồng)',cash,999)),
    ([b,c])=>b!==2?['Nhóm chưa đến bến lúc này.','Kịp giờ, nhưng còn chuyến muộn hơn cũng kịp.','','Xuồng sẽ đến lúc 8 giờ 35. Đã trễ giờ hẹn.'][b]||'Chọn giờ rời bến.':
      c!==160?'Tính giá bốn vé theo đơn vị nghìn đồng.':'');
  const cities=['Hà Nội','Huế','Đà Nẵng','Vũng Tàu'];
  const mm=[[115,240],[84,90],[97,55],[132,210]];
  scene('rain',blank(2),v=>'<p class="note">Lượng mưa minh hoạ (mm)</p>'+
    table(['Địa phương','Tháng 5','Tháng 6'],cities.map((city,i)=>[city,...mm[i].map((m,j)=>
      button(j+'-'+i,m,v[j]===i,'measure',`aria-label="${city} tháng ${5+j}, ${m} mm"`))]))+
    '<div class="board">Nơi ít mưa nhất<br>'+v.map((x,j)=>'Tháng '+(5+j)+' · <b>'+(cities[x]||'…')+'</b>').join(' &nbsp; / &nbsp; ')+'</div>',
    v=>v.includes(-1)?'Mỗi tháng cần một số đo.':v[0]!==1?'Cột tháng 5 còn một số nhỏ hơn '+mm[v[0]][0]+'.':
      v[1]!==2?'So sánh lại cột tháng 6. Có số nhỏ hơn '+mm[v[1]][1]+'.':'');
  const toggle=(v,k,i)=>{v[i]=1-v[i];};
  const multiple=(labels,v)=>row(labels.map((t,i)=>button('toggle-'+i,(v[i]?'✓ ':'')+t,!!v[i])).join(''));
  scene('pack',[0,0,0,0,0],v=>'<div class="board">'+(v[4]?'Bản tin mới · Mưa suốt buổi<br>Giữ khô quần áo và có nước uống.':'Dự báo lúc 6 giờ · Trời nắng<br>Che nắng cho đầu và có nước uống.')+'</div>'+
    multiple(['Bình nước','Áo mưa','Mũ rộng vành','Khăn quàng cổ'],v)+
    '<p class="note">Ba lô · '+v.slice(0,4).filter(Boolean).length+'/2 món</p>',v=>{
      if(!v[0]) return 'Em cần mang nước uống trong cả hai tình huống.';
      if(v[3]||v[1]+v[2]!==1) return 'Ba lô cần đúng hai món phù hợp với dự báo.';
      if(v[1]!==v[4]) return v[4]?'Dự báo vừa đổi. Đổi món che nắng lấy món che mưa.':'Em cần che nắng cho đầu.';
      if(!v[4]) {v[4]=1;return {next:'Đã soạn xong lần đầu. Đài vừa báo mưa, em hãy đổi một món.'};}
    },toggle);

  // Bài 2
  scene('goal',[1,0],([pos,round],done)=>{
    const d=round?1:-1;
    const x=300+(pos-1)*145;
    return svg('Bóng đi từ giữa sân chếch sang '+(round?'phải':'trái')+'. Thủ môn ở '+['trái','giữa','phải'][pos],`
      <defs><pattern id="net" width="19" height="19" patternUnits="userSpaceOnUse"><path d="M0 19V0H19" fill="none" stroke="#fff" stroke-width="2" opacity=".65"/></pattern></defs>
      <rect width="600" height="240" fill="#42ad83"/><path d="M0 40h600M0 155h600" stroke="#339c78" stroke-width="52"/>
      <path fill="url(#net)" stroke="white" stroke-width="9" d="M75 95V10H525V95"/><path fill="none" stroke="white" stroke-width="3" d="M0 99h600M70 100l-60 123h580L530 100"/>
      <g transform="translate(${x} 49)" stroke-linecap="round"><path stroke="#193957" stroke-width="13" d="M-19 44L0 16l19 28"/>
      <path stroke="#ffbf40" stroke-width="13" d="M-12 8l-23-13M12 8l23-13"/><rect x="-15" width="30" height="30" rx="5" fill="#ffc447"/><circle cy="-8" r="14" fill="#e59158"/>
      <path stroke="#233257" stroke-width="9" d="M-12-14q11-11 24 1"/><path stroke="white" stroke-width="14" d="M-36-6h1M36-6h1"/></g>
      <path stroke="white" stroke-width="4" stroke-dasharray="8 6" d="M300 205l${72*d}-65"/>
      <circle cx="300" cy="205" r="17" fill="white" opacity=".5"/>
      <g transform="translate(${done?x:300+72*d} ${done?70:140})"><circle r="19" fill="white" stroke="#18334a" stroke-width="3"/><path d="M0-11L11-3 7 9H-7L-11-3Z" fill="#19354b"/></g>`,240)+
      '<p class="note">Cú sút '+(round+1)+'/2 · Thủ môn ở '+['bên trái','giữa','bên phải'][pos]+'</p>'+
      row(button('move-0','← Sang trái',false,'',pos===0?'disabled':'')+button('move-1','Sang phải →',false,'',pos===2?'disabled':''));
  },v=>{
    if(v[0]!==2*v[1]) return 'Bóng đi từ chấm mờ đến vị trí hiện tại. Hãy đón ở phía bóng đang hướng tới.';
    if(!v[1]) {v[0]=1; v[1]=1;return {next:'Đã cản được cú đầu! Hãy quan sát hướng của cú sút thứ hai.'};}
  },(v,k,i)=>{v[0]+=i?1:-1;});
  const studio=['Micrô','Bộ xử lí','Ổ cứng','Loa'];
  const status=['Chờ tín hiệu','Đã thu âm · Còn nhiễu','Đã lọc tiếng ồn','Đã lưu Binh-luan.wav','Đã phát thử bản sạch'];
  const trace=[9,14,25,24,11,12,20,38,29,19,10,12,7,19,26,40,23,15,8,7,17,36,21,8,12,5];
  scene('computer',[0],([stage])=>{
    const bars=trace.map((h,i)=>{
      const height=!stage?2:stage===1?(i%3?10:44):h;
      return `<rect x="${22*i+20}" y="${52-height}" width="11" height="${2*height}" rx="5" fill="${stage===1?'#ffcd68':'#7cf1c8'}"/>`;
    }).join('');
    return '<div class="night">'+svg('Dạng sóng mô phỏng. '+status[stage],bars,104)+
      '<b>'+status[stage]+'</b></div>'+
      '<div class="note">Quy trình &nbsp; '+(stage?studio.slice(0,stage).join(' → '):'…')+'</div>'+
      row([3,0,2,1].map(i=>button('tool-'+i,(i<stage?'✓ ':'')+studio[i],i<stage,'',i<stage?'disabled':'')).join(''));
  },([stage])=>stage===4?'':'Bản tin chưa sẵn sàng. '+status[stage]+'.',
  (v,k,i)=>{
    if(i===v[0]){v[0]++;return;}
    if(i===1)return 'Bộ xử lí chưa có dữ liệu âm thanh. Hãy thu lời bình trước.';
    if(i===2)return v[0]?'Tệp còn tiếng ồn. Hãy xử lí trước khi lưu.':'Ổ cứng chưa có bản thu nào để lưu.';
    return 'Chưa có tệp đã lưu để phát thử. Hãy hoàn tất bản thu trước.';
  });
  const totals=v=>[v[0]+v[1],v[2]+v[3]];
  scene('score',[-1,-1,-1,-1,0],v=>
    '<div class="board">Xanh – Cam &nbsp; • &nbsp; Trận 1 &nbsp; <b>3 – 2</b> &nbsp; • &nbsp; Trận 2 &nbsp; <b>1 – 4</b></div>'+
    table(['Đội','Trận 1','Trận 2','Tổng'],['Xanh','Cam'].map((t,i)=>[t,...[0,1].map(j=>
      number(2*i+j,'<span class="sr">'+t+' trận '+(j+1)+'</span>',v[2*i+j],9)),v[4]?totals(v)[i]:'…']))+
    row(button('calc-0','Tính tổng',v[4]>0)+button('save-0',v[4]===2?'✓ Đã lưu':'Lưu bảng',v[4]===2)),
    v=>v[4]!==2?'Cần tính tổng và lưu trước khi gửi.':totals(v).join()!=='4,6'||v[0]!==3||v[2]!==2?'Đối chiếu từng trận với phiếu. Tỉ số của Xanh luôn đứng trước.':'',
    (v,k,i)=>{
      if(k==='calc') {
        if(v.includes(-1))return 'Nhập đủ bốn số bàn thắng.';
        v[4]=1;
      } else if(k==='save') {
        if(!v[4]) return 'Tính tổng số bàn thắng trước khi lưu.';
        v[4]=2;
      } else {v[k]=i;v[4]=0;}
    });

  // Bài 3
  const switches=(v,lamp=false)=>'<div class="bits">'+v.map((bit,i)=>
    button('bit-'+i,(lamp?'<span class="bulb"></span>':'')+bit,!!bit,'bit',`aria-label="Bit ${i+1}, giá trị ${bit}"`)).join('')+'</div>';
  scene('lamp',[0,0,0],v=>'<div class="night">'+switches(v,true)+'<b>Mã gửi đi &nbsp; '+v.join('')+'</b></div>'+
    table(['Lời nhắn','Mã đèn'],[['Rời bến','011'],['Xin cập bến','101'],['Đứng chờ','110']]),
    v=>v.join('')!=='101'?'Đối chiếu mã '+v.join('')+' với hàng “Xin cập bến”. Sáng là 1, tắt là 0.':'',toggle);
  function range(v){
    let start=0, size=v[4]?16:8;
    for(const bit of v.slice(0,4)) {
      if(bit<0) break;
      size/=2;
      start+=size*bit;
    }
    return list(size).map(n=>n+start);
  }
  scene('halves',[-1,-1,-1,-1,0],v=>{
    const a=range(v);
    const halves=[a.slice(0,a.length/2),a.slice(a.length/2)];
    return '<div class="board">Số cần tìm &nbsp; <b>'+(v[4]?13:5)+'</b> &nbsp; • &nbsp; Mã &nbsp; <b>'+
      v.slice(0,3+v[4]).map(b=>b<0?'_':b).join(' ')+'</b></div>'+
      (a.length>1?row(halves.map((h,i)=>button('half-'+i,'Ghi '+i+'<br><strong>'+h.join(' · ')+'</strong>',false,'half')).join('')):
        '<div class="board">Còn lại số '+a[0]+'</div>')+row(button('back-0','↶ Lùi một lần'));
  },v=>{
    const a=range(v);
    if(a.length!==1)return 'Tiếp tục chia đôi đến khi còn một số.';
    if(a[0]!== (v[4]?13:5))return 'Số còn lại chưa đúng. Lùi đến khi thấy lại số cần tìm.';
    if(!v[4]){v.fill(-1);v[4]=1;return {next:'5 có mã 101. Bây giờ hãy thử tìm 13 trong dãy từ 0 đến 15.'};}
  },(v,k,i)=>{
    const n=v.slice(0,4).filter(x=>x>=0).length;
    if(k==='back'){if(n)v[n-1]=-1;}
    else if(n<3+v[4])v[n]=i;
  });
  const alpha=['–','A','B','C','D'];
  const decode=v=>alpha[parseInt(v.join(''),2)]||'?';
  scene('code',Array(8).fill(0),v=>'<div class="board">A = 0001 &nbsp; • &nbsp; B = 0010 &nbsp; • &nbsp; C = 0011 &nbsp; • &nbsp; D = 0100</div>'+
    switches(v)+'<div class="board">Máy nhận được &nbsp; <b>'+decode(v.slice(0,4))+' '+decode(v.slice(4))+'</b></div>'+
    '<p class="note">8 bit = 1 byte &nbsp; • &nbsp; B → KB → MB → GB → TB</p>',
    v=>decode(v.slice(0,4))!=='B'?'Xem lại bốn bit đầu cho chữ B.':decode(v.slice(4))!=='A'?'Xem lại bốn bit cuối cho chữ A.':'',toggle);
  const heart=['01100110','10011001','10000001','10000001','01000010','00100100','00011000','00000000'];
  const missing=[1,4,6];
  scene('pixels',Array(24).fill(0),v=>'<p class="note">1 = đen &nbsp; • &nbsp; 0 = trắng &nbsp; • &nbsp; Sửa hàng 2, 5 và 7</p><div class="pixels">'+
    heart.map((bits,r)=>{
      const index=missing.indexOf(r);
      return '<div class="line">'+[...bits].map((bit,c)=>{
        const p=index*8+c;
        return index<0?'<span class="fixed b'+bit+'"></span>':button('bit-'+p,v[p],!!v[p],'pixel b'+v[p],
          `aria-label="Hàng ${r+1} cột ${c+1}, ${v[p]}"`);
      }).join('')+'<code class="'+(index>=0?'active':'')+'">'+bits+'</code></div>';
    }).join('')+'</div>',v=>{
      const r=missing.find((r,i)=>v.slice(i*8,i*8+8).join('')!==heart[r]);
      if(r!==undefined) return 'Đọc lại hàng '+(r+1)+' từ trái sang phải. Cần khớp cả tám ô.';
    },toggle);
  scene('disk',[-1,0],([count,stage])=>{
    const free=stage?12000:16000;
    const size=Math.max(count,0)*12;
    return '<div class="board">Thẻ nhớ 16 GB &nbsp; • &nbsp; Video '+(stage?4:0)+' GB'+
      '<progress max="16000" value="'+Math.min(16000,16000-free+size)+'"></progress>'+
      'Chỗ dành cho ảnh &nbsp; <b>'+amount(free)+' MB</b></div>'+
      row(number(0,'Số ảnh muốn lưu',count))+
      '<p class="note">1 GB ≈ 1 000 MB &nbsp; • &nbsp; 1 ảnh = 12 MB</p>';
  },v=>{
    const left=(v[1]?12000:16000)-12*v[0];
    if(v[0]<0)return 'Điền số ảnh vào ô trống.';
    if(left<0)return 'Vượt quá '+amount(-left)+' MB. Hãy giảm số ảnh.';
    if(left>=12)return 'Vẫn còn '+amount(left)+' MB, đủ chỗ cho thêm ảnh.';
    if(!v[1]){v[0]=-1;v[1]=1;return {next:'Đúng, thẻ trống lưu được 1 333 ảnh. Nếu đã có 4 GB video thì sao?'};}
  });

  // Bài 4–5. Graphs use the same positions for the SVG links and the buttons.
  const pair=(a,b)=>Math.min(a,b)*10+Math.max(a,b);
  const ends=e=>[Math.floor(e/10),e%10];
  const icons={
    pc:'<rect x="4" y="4" width="32" height="20" rx="3"/><path d="M20 24v5m-9 0h18"/>',
    printer:'<rect x="4" y="11" width="32" height="14" rx="3"/><path d="M10 11V3h20v8m-20 9h20v10H10zM29 15h2"/>',
    switch:'<rect x="2" y="10" width="36" height="16" rx="3"/><path d="M8 16v4m8-4v4m8-4v4m8-4v4"/>',
    school:'<path d="M2 14L20 3l18 11M6 14v15h28V14M17 29V18h6v11M11 17v3m18-3v3"/>',
    park:'<path d="M20 2 9 15h5L6 24h28l-8-9h5ZM20 24v6"/>',
    mail:'<rect x="3" y="5" width="34" height="23" rx="3"/><path d="m4 7 16 13L36 7"/>',
    globe:'<circle cx="20" cy="16" r="14"/><ellipse cx="20" cy="16" rx="6" ry="14"/><path d="M6 16h28"/>'
  };
  function symbol(style,i,name) {
    const kind=style==='roads'?['school','school','park','school','mail'][i]:
      style==='world'?['pc','switch','globe','switch','pc','printer'][i]:
      name.includes('<br>')?'switch':name==='Máy in'?'printer':'pc';
    return `<svg viewBox="0 0 40 32" aria-hidden="true">${icons[kind]}</svg>`;
  }
  function map(labels,points,edges,active,selected,style=''){
    const lines=(links,cls)=>links.map(e=>{
      const [[x,y],[u,w]]=ends(e).map(i=>points[i]);
      return `<line class="${cls}" x1="${x}%" y1="${y}%" x2="${u}%" y2="${w}%"/>`;
    }).join('');
    return `<div class="map ${style}"><svg aria-hidden="true">${lines(edges,'base')}${lines(active,'wire')}${style==='roads'?lines([13],'broken'):''}</svg>`+
      labels.map((l,i)=>button('node-'+i,symbol(style,i,l)+l,i===selected,'node',
        `style="left:${points[i][0]}%;top:${points[i][1]}%"`)).join('')+'</div>';
  }
  const roadPoints=[[16,50],[48,16],[43,84],[84,45],[79,83]];
  function path(id,names,points,edges,route){
    scene(id,[0,...blank(names.length-1)],v=>{
      const nodes=v.filter(n=>n>=0);
      return map(names,points,edges,nodes.slice(1).map((n,i)=>pair(n,nodes[i])),nodes.at(-1),id)+
        '<div class="note">'+nodes.map(n=>names[n]).join(' → ')+'</div>';
    },v=>v.join()!==route.join()?'Chưa tới đích. '+data[id].hint:'',
    (v,k,i)=>{
      const n=v.indexOf(-1)<0?v.length:v.indexOf(-1);
      const e=pair(v[n-1],i);
      if(v[n-2]===i) v[n-1]=-1;
      else if(id==='roads'&&e===13) return 'Đường đang sửa. Quay về kho và thử hướng khác.';
      else if(!edges.includes(e)||v.includes(i))return 'Chọn một điểm kề với vị trí hiện tại theo đường nối.';
      else v[n]=i;
    });
  }
  path('roads',['Kho','Chợ','Công viên','Trường','Bưu điện'],roadPoints,[1,2,13,24,34],[0,2,4,3,-1]);
  path('world',['Lớp 6A','Cổng A','Internet','Cổng B','Lớp bạn','Máy in A'],
    [[16,16],[16,51],[50,51],[84,51],[84,16],[16,85]],[1,12,23,34,15],[0,1,2,3,4,-1]);
  function cables(id,labels,points,pcs,max) {
    const links=v=>v.slice(0,max).filter(x=>x>=0);
    const degree=(v,i)=>links(v).filter(e=>ends(e).includes(i)).length;
    const limit=i=>i<pcs?1:4;
    scene(id,blank(max+1),(v,done)=>{
      const display=labels.map((t,i)=>i<pcs?t:t+'<br>'+degree(v,i)+'/4');
      return '<p class="instruction">Chạm hai đầu để nối. Chạm lại cùng cặp để tháo. Số trên bộ chuyển mạch cho biết số cổng đã dùng.</p>'+
        map(display,points,[],links(v),v[max],'lan')+
        row('<b>'+links(v).length+'/'+max+' dây</b>'+button('undo-0','↶ Tháo dây cuối'))+
        (done?'<div class="board">'+(id==='printer'?'Máy in đã nhận 2 lệnh in.':'A → B, C, D, E &nbsp; • &nbsp; Đã nhận đủ 4 bản.')+'</div>':'');
    },v=>{
      const off=labels.findIndex((_,i)=>i<pcs&&!degree(v,i));
      if(off>=0)return labels[off]+' chưa được nối. Hãy chọn thiết bị này và một bộ chuyển mạch còn cổng.';
      if(id==='network'&&!links(v).includes(56))return 'Hai nhóm máy vẫn tách rời. Hãy nối hai bộ chuyển mạch.';
    },(v,k,i)=>{
      const edges=links(v);
      const a=v[max];
      v[max]=-1;
      if(k==='undo'){if(edges.length)v[edges.length-1]=-1;return;}
      if(a<0){v[max]=i;return;}
      if(i===a)return;
      const e=pair(a,i);
      if(edges.includes(e)){v.splice(v.indexOf(e),1);v.push(-1);return;}
      if(a<pcs&&i<pcs)return 'Trong phòng máy này, thiết bị đầu cuối cần nối vào bộ chuyển mạch.';
      if([i,a].some(p=>degree(v,p)>=limit(p)))return 'Một đầu đã hết cổng. Tháo dây cũ hoặc chọn cổng khác.';
      if(edges.length<max)v[edges.length]=e;
    });
  }
  cables('printer',['Máy A','Máy B','Máy in','Bộ chuyển mạch'],[[16,20],[84,20],[50,85],[50,44]],3,3);
  cables('network',['A','B','C','D','E','S1','S2'],[[12,14],[50,14],[88,14],[20,86],[80,86],[27,50],[73,50]],5,6);
  const devices=['Máy bàn','Điện thoại','Máy xách tay','Máy in'];
  scene('wifi',blank(4),v=>table(['Thiết bị','Cáp mạng','Wi-Fi'],devices.map((name,i)=>[name,
    ...['Cáp','Wi-Fi'].map((type,j)=>button(i+'-'+j,v[i]===j?'✓':'○',v[i]===j,'',`aria-label="${name}, ${type}"`))]))+
    '<p class="note">Cổng cáp đã dùng &nbsp; '+v.filter(x=>x===0).length+'/2</p>',v=>{
      const wrong=v.findIndex((n,i)=>n!==[0,1,1,0][i]);
      if(wrong>=0)return 'Xem lại kết nối của '+devices[wrong].toLowerCase()+'. '+data.wifi.hint;
    });
  // Bài 5
  const trains=['TN1 · 07:30 – 10:45','TN2 · 08:15 – 11:30','TN3 · 09:00 – 12:15'];
  const seats=['A1','A2','A3','A4','B1','B2','B3','B4'];
  const occupied=[[0,3,5],[1,2,4,7],[2,5,6]];
  scene('ticket',[-1,0,0,0,0,0,0,0,0],(v,done)=>{
    const booked=seats.filter((_,i)=>v[i+1]);
    return '<div class="rail">'+svg('Tàu khách',`
      <path d="M0 54L110 4 180 40 330 10 480 55 600 26V90H0" fill="#7fc6c1"/>
      <path d="M0 87H600" stroke="#224d62" stroke-width="9"/>
      <path d="M0 19H407Q463 20 499 69Q505 79 474 79H0" fill="#fffdf5"/>
      <path d="M0 64H493L498 70H0" fill="#ee7447"/><path d="M412 26H440L478 52H417Z" fill="#284f70"/>
      ${list(9).map(i=>`<rect x="${9+i*44}" y="30" width="31" height="21" rx="4" fill="#286387"/>`).join('')}`,92)+'</div>'+
      options(trains,v[0])+(v[0]<0?'<p class="note">Chọn chuyến để xem chỗ trống.</p>':
        '<div class="seats">'+seats.map((s,i)=>button('seat-'+(i+1),s,!!v[i+1],'',occupied[v[0]].includes(i)?'disabled aria-label="'+s+' đã đặt"':'')).join('')+
        '</div><div class="board">'+(done?'Vé mô phỏng · TN2 · ':'Ghế đã chọn · ')+(booked.join(' + ')||'…')+'</div>');
  },v=>{
    if(v[0]!==1)return v[0]===0?'Tàu khởi hành quá sớm.':v[0]===2?'Chuyến này đến sau 12 giờ.':'Hãy chọn một chuyến tàu.';
    const picked=seats.filter((_,i)=>v[i+1]);
    if(picked.length!==2||picked[0][0]!==picked[1][0]||Number(picked[1][1])-Number(picked[0][1])!==1)
      return 'Chọn đúng hai ghế liền nhau trong một hàng. Chạm lại để bỏ ghế.';
  },(v,k,i)=>{
    if(k==='seat')toggle(v,k,i);
    else if(v[0]!==i){v.fill(0);v[0]=i;}
  });
  scene('mail',[-1,-1,0,0,0],v=>'<div class="mail"><b>Người nhận</b>'+
    options(['Cả lớp 6A','Cô Lan','Nhóm bạn'],v[0])+'<b>Chủ đề</b>'+
    options(['Báo cáo lượng mưa tháng 6 – Lớp 6A','Gửi cô','Ảnh buổi dã ngoại'],v[1],1)+
    '<p>Thưa cô, em gửi cô báo cáo và biểu đồ của nhóm ạ.</p><b>Tệp đính kèm</b>'+
    multiple(['Bieu-do-T6.png','So-dien-thoai-lop.xlsx','Bao-cao-T6.pdf'],v.slice(2))+'</div>',
    v=>v[0]!==1?'Cô dặn nộp bài riêng. Hãy kiểm tra lại người nhận.':v[1]!==0?'Tiêu đề cần nêu rõ nội dung bài và lớp.':
      v[3]?'Bỏ tệp chứa số điện thoại của các bạn.':!v[2]||!v[4]?'Cô cần cả báo cáo và biểu đồ tháng 6.':'',
    (v,k,i)=>{if(k==='toggle')toggle(v,k,i+2);else v[k]=i;});
  return scenes;
})();
