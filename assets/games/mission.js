// Tin học 6 • Kết nối tri thức. SGV, phần hai, trang 14–39.
// All activity state belongs to one board. No accounts or external services.
(() => {
  'use strict';
  const shuffle = list => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Prompt, correct answer, alternatives, explanation.
  const stories = {
    rain: ['Thám tử mùa mưa', 'Chọn nơi tổ chức chuyến đi của lớp.', [
      ['Các số đo ghi trong bảng là gì?', 'Dữ liệu', ['Thông tin rút ra từ bảng','Vật mang tin'], 'Các con số là dữ liệu. Tờ giấy in bảng là vật mang tin.'],
      ['Tháng 6, nơi nào ít mưa nhất trong bảng?', 'Đà Nẵng', ['Hà Nội','Huế','Vũng Tàu'], 'So sánh các số trong cột tháng 6. Giá trị nhỏ nhất là 55 mm.'],
      ['“Tháng 6, Đà Nẵng ít mưa nhất trong bốn nơi” là gì?', 'Thông tin', ['Vật mang tin','Một số đo riêng lẻ'], 'Nhận xét là điều em hiểu được sau khi so sánh dữ liệu.'],
      ['Đi Huế vào tháng nào trong bảng để có lượng mưa thấp nhất?', 'Tháng 3', ['Tháng 6','Tháng 10'], 'Tháng 3 có lượng mưa thấp nhất trong ba tháng. Trước chuyến đi vẫn cần xem dự báo mới.']
    ]],
    printer: ['Kĩ sư mạng nhí', 'Đưa bản vẽ của lớp đến máy in.', [
      ['Máy in mạng ở bàn cô giáo. Làm sao để cả lớp in từ chỗ ngồi?', 'Kết nối các máy và chia sẻ máy in qua mạng', ['Mua thêm máy in cho từng bạn','Chỉ cắm điện cho máy in'], 'Một máy in dùng chung giúp tiết kiệm chi phí.'],
      ['Lắp từ còn thiếu. Mạng máy tính giúp các thiết bị … dữ liệu và dùng chung tài nguyên.', 'trao đổi', ['xoá hết','che giấu'], 'Trao đổi dữ liệu là gửi và nhận tệp, tin nhắn hoặc hình ảnh.'],
      ['Em cầm máy tính bảng đi giữa các bàn để chụp sản phẩm. Kết nối nào tiện nhất?', 'Wi-Fi của lớp', ['Cáp mạng ngắn cố định','Dây nguồn máy in'], 'Kết nối không dây giúp em di chuyển trong vùng phủ sóng.'],
      ['Mạng lớp vẫn hoạt động nhưng mất đường ra Internet. Em có thể làm gì?', 'In qua máy in đã chia sẻ trong mạng lớp', ['Gọi video cho trường ở xa qua Internet','Tải ảnh mới từ một trang web bên ngoài'], 'Các thiết bị trong cùng mạng vẫn có thể trao đổi dữ liệu nội bộ.']
    ]],
    ticket: ['Chuyến tàu xuyên mạng', 'Giúp An đặt vé cùng mẹ trước giờ tàu chạy.', [
      ['Mẹ An đang ở nhà. Cách nào giúp mẹ xem giờ tàu mà không cần ra ga?', 'Tra lịch trên trang chính thức của đường sắt', ['Mở ứng dụng máy tính bỏ túi','Xem lại một tấm vé cũ'], 'Thông tin trên web giúp gia đình xem lịch từ xa và tiết kiệm thời gian.'],
      ['Điền vào vé. Internet là mạng … các mạng máy tính trên toàn thế giới.', 'liên kết', ['tách rời','thay thế'], 'Internet kết nối nhiều mạng. Web là một dịch vụ trên Internet.'],
      ['Muốn có đường truyền Internet tại nhà, gia đình cần làm gì?', 'Đăng kí với nhà cung cấp dịch vụ Internet', ['Chỉ bật Bluetooth','Chỉ cài trình duyệt'], 'Nhà cung cấp hỗ trợ kết nối và cấp quyền truy cập Internet.'],
      ['Mẹ cần nhận vé điện tử trong hộp thư. Dịch vụ nào phù hợp?', 'Thư điện tử', ['Bản đồ số','Máy tìm kiếm'], 'Thư điện tử giúp nhận vé và tệp đính kèm. Hãy giữ kín mã vé của gia đình.']
    ]],
    internet: ['Ai hiểu Internet hơn?', 'Tìm đặc điểm nổi bật nhất trong từng câu chuyện.', [
      ['Một thư viện ở Việt Nam chia sẻ tư liệu với lớp học ở châu Phi. Khoảng cách gợi đến điều gì?', 'Tính toàn cầu', ['Tính tương tác','Không có chủ sở hữu duy nhất'], 'Internet kết nối các mạng trên khắp thế giới.'],
      ['Minh hỏi trong buổi học trực tuyến, cô trả lời và Minh phản hồi ngay.', 'Tính tương tác', ['Tính dễ tiếp cận','Tính toàn cầu'], 'Hai bên vừa nhận vừa gửi thông tin.'],
      ['Khi có kết nối, em có thể đọc học liệu bằng điện thoại, máy tính bảng hoặc máy tính ở nhiều nơi.', 'Tính dễ tiếp cận', ['Không có chủ sở hữu duy nhất','Tính tương tác'], 'Nhiều loại thiết bị giúp ta tiếp cận tài nguyên thuận tiện. Một số dịch vụ vẫn thu phí.'],
      ['Một công ty sở hữu trang web. Công ty đó có sở hữu toàn bộ Internet không?', 'Không, Internet không có chủ sở hữu duy nhất', ['Có, nếu trang web rất nổi tiếng','Có, nếu công ty cung cấp Wi-Fi'], 'Mỗi đơn vị có thể quản lí một phần mạng và cùng tuân theo các quy ước chung.'],
      ['Vì sao Internet được nhiều người sử dụng?', 'Dễ tiếp cận, hỗ trợ trao đổi và học tập từ xa', ['Mọi tin trên mạng đều đúng','Mọi dịch vụ đều miễn phí'], 'Hãy đối chiếu nguồn, chọn hoạt động phù hợp và dành thời gian nghỉ ngơi.']
    ]],
    storage: ['Thẻ nhớ của nhiếp ảnh gia', 'Ước lượng trước khi lên đường. Dùng 1 GB ≈ 1 000 MB.', [
      ['Chọn dãy đơn vị từ nhỏ đến lớn.', 'B → KB → MB → GB → TB', ['B → MB → KB → GB → TB','TB → GB → MB → KB → B'], 'Một byte (B) gồm 8 bit. Mỗi bậc tiếp theo lớn gấp khoảng 1 000 lần.'],
      ['1 GB xấp xỉ bao nhiêu byte?', '1 000 000 000 B', ['1 000 B','1 000 000 B'], 'Từ GB về B qua ba bậc, mỗi bậc khoảng 1 000 lần.'],
      ['Thẻ trống 16 GB. Mỗi ảnh khoảng 12 MB. Làm tròn đến hàng trăm, em lưu được khoảng bao nhiêu ảnh?', '1 300 ảnh', ['130 ảnh','4 000 ảnh','13 000 ảnh'], '16 000 ÷ 12 ≈ 1 333. Ước lượng khoảng 1 300 ảnh là phù hợp.'],
      ['Thẻ còn trống 600 MB. Có thể lưu thêm bao nhiêu ảnh 12 MB nếu bỏ qua phần dung lượng phụ?', '50 ảnh', ['5 ảnh','500 ảnh'], '600 ÷ 12 = 50. Khi xem ổ đĩa, hãy đọc phần dung lượng còn trống.']
    ]]
  };

  // Category index, card text and a clue for a second attempt.
  const stages = ['Thu nhận','Lưu trữ','Xử lí','Truyền'];
  const sorting = {
    brain: ['Bộ não thông minh', stages, [
      [0,'Mắt thủ môn nhìn hướng bóng','Giác quan đang tiếp nhận tín hiệu.'],
      [1,'Thủ môn ghi nhớ những cú sút trước','Kinh nghiệm được giữ lại trong trí nhớ.'],
      [2,'Não dự đoán điểm bóng sẽ tới','Não phân tích để quyết định.'],
      [3,'Não gửi lệnh đến tay thủ môn','Tín hiệu đi từ não đến cơ.'],
      [0,'Camera ghi nhận hình ảnh sân bóng','Camera là thiết bị vào.'],
      [1,'Lưu đoạn phim vào ổ cứng','Ổ cứng giữ tệp để xem lại.'],
      [2,'Bộ xử lí tính tốc độ bóng','Máy tính biến đổi dữ liệu.'],
      [3,'Màn hình hiển thị tỉ số cho khán giả','Thiết bị ra đưa kết quả đến người xem.']
    ]],
    tasks: ['Phân loại hoạt động', stages, [
      [0,'Quan sát đường đi của tàu biển','Mắt đang nhận tín hiệu.'],
      [1,'Ghi sự kiện chuyến đi vào sổ tay','Cuốn sổ là vật mang tin.'],
      [2,'Chuyển bài văn xuôi thành thơ','Nội dung được biến đổi.'],
      [3,'Thuyết trình về tình bạn trước lớp','Các bạn đang nghe em chia sẻ.'],
      [0,'Đọc lịch xe cho chuyến dã ngoại','Em tìm hiểu giờ khởi hành.'],
      [1,'Lưu lịch xe vào USB','USB là vật mang tin để xem lại.'],
      [2,'So sánh các chuyến để chọn giờ đi','Em cân nhắc dữ liệu để ra quyết định.'],
      [3,'Gửi kế hoạch dã ngoại cho lớp','Kế hoạch được chuyển đến các bạn.']
    ]],
    devices: ['Kho thiết bị thất lạc', ['Thiết bị đầu cuối','Thiết bị kết nối và đường truyền','Phần mềm mạng'], [
      [0,'Máy in mạng','Máy in nhận dữ liệu và in ra giấy.'],
      [0,'Máy tính xách tay','Người dùng làm việc trực tiếp trên máy.'],
      [0,'Điện thoại thông minh','Đây là nơi gửi hoặc nhận tin.'],
      [1,'Bộ chuyển mạch (switch)','Nó nối nhiều thiết bị trong mạng.'],
      [1,'Bộ định tuyến Wi-Fi','Thiết bị này chuyển tiếp dữ liệu giữa các mạng.'],
      [1,'Dây cáp mạng','Tín hiệu đi qua đường truyền này.'],
      [2,'Ứng dụng gửi thư điện tử','Đây là chương trình chạy trên thiết bị.'],
      [2,'Chương trình truyền tệp','Đây là ứng dụng giúp trao đổi dữ liệu.']
    ]],
    services: ['Bưu cục Internet', ['Học tập và làm việc','Giải trí và mua sắm','Giao tiếp và kết nối','Hoạt động trực tiếp ngoài mạng'], [
      [0,'Học ngoại ngữ trực tuyến','Mục đích chính là học một ngôn ngữ.'],
      [0,'Tra cứu tư liệu cho bài thuyết trình','Em tìm kiến thức cho bài tập.'],
      [1,'Xem phim hoạt hình trực tuyến','Em đang thư giãn.'],
      [1,'Cùng bố mẹ đặt mua sách trên mạng','Mục đích là mua hàng.'],
      [2,'Gửi thư điện tử hỏi thăm ông bà','Em giữ liên lạc với gia đình.'],
      [2,'Gọi video chúc mừng sinh nhật bạn','Em kết nối với bạn ở xa.'],
      [3,'Chạy trên sân để đá bóng','Em cần vận động trực tiếp trên sân.'],
      [3,'Tưới cây bằng bình cầm tay','Công việc này diễn ra ngoài đời thực.']
    ]]
  };

  const titles = {goal:'Đổi vai trên sân cỏ', bits:'Giải mã cánh cửa bí mật', pixels:'Xưởng tranh bit', network:'Kết nối phòng máy'};
  const el = (tag, cls, text) => {
    const element = document.createElement(tag);
    if (cls) element.className = cls;
    if (text != null) element.textContent = text;
    return element;
  };
  function button(label, action, cls = '') {
    const b = el('button', cls, label);
    b.type = 'button';
    b.addEventListener('click', action);
    return b;
  }

  function mount(root) {
    const id = root.dataset.game;
    const title = titles[id] || (stories[id] || sorting[id])[0];
    const head = el('div','ms-head');
    const label = el('h3','',title);
    label.tabIndex = -1;
    const counter = el('strong','ms-score');
    const bar = el('progress');
    bar.setAttribute('aria-label', 'Tiến độ ' + title);
    const scene = el('div','ms-scene');
    const note = el('div','ms-note');
    note.setAttribute('role','status');
    const controls = el('div','ms-controls');
    const reset = button('↻ Chơi lại', () => { start(); label.focus({preventScroll:true}); },'ms-reset');
    head.append(label,counter,reset);
    root.append(head,bar,scene,note,controls);
    function score(n, total) {
      bar.max = total;
      bar.value = n;
      counter.textContent = n + ' / ' + total;
      root.classList.toggle('ms-complete', n === total);
    }
    function say(message, kind = '') {
      note.className = 'ms-note ' + kind;
      note.textContent = message;
    }
    const retry = message => say('Thử lại nhé! ' + message, 'ms-retry');
    function done(message) {
      say('★ Hoàn thành! ' + message, 'ms-good');
      controls.replaceChildren();
    }
    function next(action, text = 'Tiếp tục →') {
      const b = button(text, () => {
        controls.replaceChildren();
        say('');
        action();
        label.focus({preventScroll:true});
      },'ms-next');
      controls.replaceChildren(b);
      b.focus({preventScroll:true});
    }
    function start() {
      scene.replaceChildren();
      controls.replaceChildren();
      say('');
      if (stories[id]) return story();
      if (sorting[id]) return sortCards();
      ({goal, bits, pixels, network})[id]();
    }

    function story() {
      const [,intro,questions] = stories[id];
      let index = 0, perfect = 0;
      const art = el('div', 'ms-art');
      const body = el('div','ms-story');
      scene.append(art, body);
      scene.className = 'ms-scene ms-split';
      function render() {
        let tried = false;
        const [prompt,correct,others,why] = questions[index];
        score(index, questions.length);
        drawScene(art, id, index, questions.length);
        const choices = el('div','ms-choices');
        body.replaceChildren(el('p','ms-kicker',intro),el('h4','',prompt),choices);
        for (const answer of shuffle([correct,...others])) {
          const b = button(answer, () => {
            if (answer !== correct) {
              tried = true;
              b.disabled = true;
              b.classList.add('ms-incorrect');
              retry('Đọc lại tình huống và chọn phương án khác.');
              return;
            }
            if (!tried) perfect++;
            for (const other of choices.children) other.disabled = true;
            b.classList.add('ms-right');
            score(++index, questions.length);
            if (index === questions.length) {
              done(why + ' Đúng ngay lần đầu ' + perfect + '/' + index + ' câu.');
            } else {
              say('✓ ' + why, 'ms-good');
              next(render);
            }
          });
          choices.append(b);
        }
      }
      render();
    }

    function sortCards() {
      const [,groups,cards] = sorting[id];
      let current = null, count = 0;
      const pool = el('div','ms-pool');
      const bins = el('div','ms-bins');
      score(0,cards.length);
      scene.append(el('p','ms-guide','Kéo thẻ đến đúng nhóm hoặc chạm vào một thẻ rồi chọn nhóm. Xét mục đích chính của từng hoạt động.'), pool, bins);
      for (const [category, text, clue] of shuffle(cards)) {
        const select = () => {
          if (current) current.b.setAttribute('aria-pressed','false');
          current = {b, category, text, clue};
          b.setAttribute('aria-pressed','true');
          say('Đã chọn “' + text + '”. Hãy chọn nhóm phù hợp.');
        };
        const b = button(text, select);
        b.setAttribute('aria-pressed','false');
        b.draggable = true;
        b.addEventListener('dragstart', e => {
          select();
          e.dataTransfer.setData('text/plain',text);
        });
        pool.append(b);
      }
      groups.forEach((group,i) => {
        const bin = el('div','ms-bin');
        const accept = () => {
          if (!current) return say('Em chọn một thẻ trước nhé.');
          if (current.category !== i) return retry(current.clue);
          bin.append(el('span','', '✓ ' + current.text));
          current.b.remove();
          say('✓ ' + current.clue, 'ms-good');
          current = null;
          score(++count,cards.length);
          if (count === cards.length) done('Em đã đưa đúng cả ' + count + ' thẻ. Hãy giải thích một lựa chọn cho bạn bên cạnh.');
        };
        bin.append(button(group,accept));
        bin.addEventListener('dragover', e => { if (current) e.preventDefault(); });
        bin.addEventListener('drop', e => { e.preventDefault(); accept(); });
        bins.append(bin);
      });
    }

    function goal() {
      let round = 0;
      const directions = ['Trái','Giữa','Phải'];
      const turns = shuffle([0,2]).concat(shuffle([0,1,2]));
      function kick() {
        const shooting = round < 2;
        const target = turns[round];
        const field = el('div','ms-field');
        const keeper = el('span','ms-keeper','🧤');
        const ball = el('span','ms-ball','⚽');
        const place = n => (20 + 30*n) + '%';
        keeper.style.left = place(shooting ? 2-target : 1);
        field.append(keeper,ball);
        const clue = shooting
          ? 'Thủ môn đứng lệch sang ' + directions[2-target].toLowerCase() + '. Sút về phía xa thủ môn nhất!'
          : 'Máy quay dự báo bóng đi vào ' + ['góc trái','chính giữa','góc phải'][target] + '. Em sẽ đón ở đâu?';
        const options = el('div','ms-row');
        scene.replaceChildren(el('p','ms-kicker',shooting ? 'Vai cầu thủ · Chọn hướng sút' : 'Vai thủ môn · Chọn hướng đón'),field,el('h4','',clue),options);
        score(round,turns.length);
        directions.forEach((dir,i) => {
          options.append(button(dir, () => {
            if (i !== target) return retry(shooting ? 'Nhìn khoảng trống ở phía đối diện.' : 'Đối chiếu hướng dự báo với vị trí trên màn hình.');
            for (const b of options.children) b.disabled = true;
            if (!shooting) keeper.style.left = place(i);
            ball.style.left = place(i);
            ball.classList.add('ms-fly');
            score(++round,turns.length);
            if (round === turns.length) return done('Cản phá thành công! Mắt quan sát, não dùng kinh nghiệm để phán đoán rồi truyền lệnh cho cơ thể.');
            say(shooting ? '✓ Vào rồi! Em đã dùng vị trí thủ môn để chọn hướng sút.' : '✓ Bắt được bóng! Não đã truyền lệnh cho tay đón bóng.', 'ms-good');
            next(kick,round === 2 ? 'Đổi vai →' : 'Lượt tiếp →');
          }));
        });
      }
      kick();
    }

    // Each choice halves the current interval. Keep all 16 results visible.
    function bits() {
      const targets = [...shuffle([0,1,2,3,4,5,6,7]), ...shuffle([8,9,10,11,12,13,14,15])];
      let turn = 0, low = 0, high = 7, code = '';
      const prompt = el('h4');
      const path = el('div','ms-code');
      const halves = el('div','ms-halves');
      const book = el('div','ms-book');
      scene.append(prompt,path,halves,book);
      for (let i=0; i<16; i++) book.append(el('span','',i + ' · ?'));
      function split() {
        const target = targets[turn];
        const width = turn < 8 ? 3 : 4;
        prompt.textContent = 'Tìm số ' + target + ' · Chọn nửa chứa số này để nhận một bit.';
        path.textContent = code.padEnd(width,'_').split('').join(' ');
        halves.replaceChildren();
        score(turn,targets.length);
        if (low === high) {
          book.children[target].textContent = target + ' · ' + code;
          book.children[target].className = 'ms-found';
          score(++turn,targets.length);
          if (turn === targets.length) return done('Tám số cần 3 bit. Khi có 16 số để phân biệt, ta cần 4 bit.');
          say('✓ Số ' + target + ' có mã ' + code + '.' + (turn === 8 ? ' Mở rộng miền lên 0–15, em cần thêm một lần chia đôi.' : ''),'ms-good');
          next(() => { low = 0; high = turn < 8 ? 7 : 15; code = ''; split(); }, turn === 8 ? 'Mở khoá 4 bit →' : 'Số tiếp theo →');
          return;
        }
        const mid = Math.floor((low+high)/2);
        [[low,mid],[mid+1,high]].forEach(([a,z],bit) => {
          const numbers = Array.from({length:z-a+1},(_,i) => i+a);
          const b = button('Bit ' + bit, () => {
            if (!numbers.includes(target)) return retry('Số ' + target + ' nằm ở nửa kia.');
            low = a;
            high = z;
            code += bit;
            say('');
            split();
          });
          b.append(el('span','',numbers.join('  ')));
          halves.append(b);
        });
      }
      split();
    }

    function pixels() {
      const pictures = [
        ['Chữ O', ['011110','100001','100001','100001','100001','011110']],
        ['Trái tim', ['01100110','10011001','10000001','01000010','01000010','00100100','00011000','00000000']]
      ];
      let level = 0;
      function paint() {
        const [name,rows] = pictures[level];
        const width = rows[0].length;
        const grid = el('div','ms-grid');
        const stream = el('code','ms-stream');
        const work = el('div','ms-paint');
        let row = 0;
        grid.style.setProperty('--size',width);
        const keys = el('div','ms-keys');
        const heading = el('h4');
        const editor = el('div','ms-editor');
        editor.append(heading,el('p','','Đọc từ trái sang phải. Ô đen là 1, ô trắng là 0. Bật các bit ứng với ô đen rồi gửi từng hàng từ trên xuống.'),keys);
        rows.forEach((line,i) => {
          const strip = el('div');
          strip.setAttribute('role','img');
          strip.setAttribute('aria-label','Hàng ' + (i+1) + ' ' + [...line].map(bit => bit==='1'?'đen':'trắng').join(', '));
          for (const value of line) strip.append(el('i',value==='1'?'ms-black':''));
          grid.append(strip);
        });
        function selectRow() {
          grid.children[row].classList.add('ms-current');
          heading.textContent = name + ' · Hàng ' + (row+1) + '/' + rows.length;
          keys.replaceChildren();
          for(let i=0; i<width; i++) {
            const b = button('0', () => {
              b.textContent = b.textContent === '1' ? '0' : '1';
              b.setAttribute('aria-pressed',b.textContent === '1');
            });
            b.setAttribute('aria-label','Bit cột ' + (i+1));
            b.setAttribute('aria-pressed','false');
            keys.append(b);
          }
        }
        const check = button('Gửi hàng →', () => {
          const result = keys.textContent;
          if (result !== rows[row]) {
            const pos = [...result].findIndex((v,i)=>v!==rows[row][i]);
            return retry('Kiểm tra ô thứ ' + (pos+1) + ' từ trái sang ở hàng đang viền màu.');
          }
          grid.children[row].className = 'ms-sent';
          stream.textContent += result;
          row++;
          score((level ? 6 : 0)+row,14);
          if (row < rows.length) {
            say('✓ Đã nối thêm ' + width + ' bit vào dãy.', 'ms-good');
            selectRow();
          } else {
            heading.textContent = name + ' · ' + stream.textContent.length + ' bit';
            keys.remove();
            check.remove();
            if (level) return done('Đã gửi trọn trái tim bằng 64 bit. Người nhận cần biết chiều rộng mỗi hàng để dựng lại ảnh.');
            say('✓ Em đã gửi chữ O bằng 36 bit.', 'ms-good');
            next(() => { level++; paint(); }, 'Vẽ trái tim 8 × 8 →');
          }
        }, 'ms-next');
        editor.append(check);
        work.append(grid,editor);
        scene.replaceChildren(work,el('b','','Dãy bit đã gửi'),stream);
        selectRow();
      }
      score(0,14);
      paint();
    }

    function network() {
      const xy = [[50,15],[84,41],[72,83],[28,83],[16,41]];
      const names = 'ABCDE';
      const board = el('div','ms-net');
      const help = el('div','ms-net-help');
      scene.className = 'ms-scene ms-split';
      scene.append(board,help);
      const edges = [];
      let selected = null;
      const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 100 100');
      svg.setAttribute('preserveAspectRatio','none');
      board.append(svg);
      const pcs = xy.map(([x,y],i) => {
        const pc = button(names[i], () => connect(i),'ms-pc');
        pc.style.left = x+'%';
        pc.style.top = y+'%';
        pc.setAttribute('aria-label','Máy ' + names[i]);
        board.append(pc);
        return pc;
      });
      const count = el('h4');
      const undo = button('↶ Tháo dây vừa nối', () => {
        edges.pop();
        selected = null;
        draw();
        say('Hãy thử một đường khác.');
      });
      help.append(el('p','ms-kicker','Mô hình đường liên lạc'), count,
        el('p','','Chọn hai máy để nối một đường. Tin từ A có thể đi qua các máy trung gian. Làm sáng cả năm máy bằng bốn đường.'),
        el('p','','Chọn lại máy đang sáng viền để bỏ chọn. Hai đường cắt nhau không tạo điểm nối.'), undo);
      function connect(i) {
        if (selected === null || selected === i) {
          selected = selected === i ? null : i;
          say(selected === null ? '' : 'Máy ' + names[i] + ' đã được chọn. Chọn máy thứ hai.');
        } else {
          const a = selected;
          selected = null;
          if (edges.some(pair => pair.includes(i) && pair.includes(a))) retry('Hai máy đã nối trực tiếp.');
          else if (edges.length === 4) retry('Đã hết dây. Tháo một dây trước khi nối lại.');
          else {
            edges.push([a,i]);
            say('Đã nối ' + names[a] + ' với ' + names[i] + '.');
          }
        }
        draw();
      }
      function draw() {
        const reached = new Set([0]);
        for (const node of reached) {
          for (const [a,b] of edges) {
            if (node === a) reached.add(b);
            if (node === b) reached.add(a);
          }
        }
        svg.replaceChildren();
        for (const [a,b] of edges) {
          const line = document.createElementNS(svg.namespaceURI,'line');
          [a,b].forEach((p,i) => {
            line.setAttribute('x'+(i+1),xy[p][0]);
            line.setAttribute('y'+(i+1),xy[p][1]);
          });
          if (reached.has(a)) line.classList.add('ms-live');
          svg.append(line);
        }
        pcs.forEach((pc,i) => {
          pc.classList.toggle('ms-online',reached.has(i));
          pc.setAttribute('aria-pressed',selected===i);
          pc.disabled = reached.size === 5;
        });
        count.textContent = 'Còn ' + (4-edges.length) + ' đường · Tin đã tới ' + [...reached].map(i=>names[i]).join(', ');
        score(reached.size,5);
        undo.disabled = !edges.length;
        if (reached.size === 5) done('Cả năm máy đã nhận tin từ A! Thử chơi lại với một sơ đồ khác.');
        else if (edges.length === 4) retry('Có vòng khép kín. Tháo một đường và nối sang nhóm máy còn tối.');
      }
      draw();
    }
    start();
  }

  function drawScene(art, id, step, total) {
    if (id === 'rain') {
      art.innerHTML = `<table><caption>Lượng mưa (mm) · Số liệu minh hoạ</caption>
        <thead><tr><th>Nơi</th><th>T3</th><th>T6</th><th>T10</th></tr></thead>
        <tbody>${[['Hà Nội',46,240,130],['Huế',48,90,720],['Đà Nẵng',30,55,610],['Vũng Tàu',20,210,235]]
          .map(([name,...values])=>`<tr><th>${name}</th>${values.map(n=>`<td>${n}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      return;
    }
    const title = {ticket:'Hà Nội → Huế', internet:'Kết nối toàn cầu', storage:'Thẻ nhớ 16 GB',printer:'Phòng máy lớp 6'};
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
    art.innerHTML = `<svg viewBox="0 0 280 170" aria-hidden="true">${drawings[id]}<path d="M44 149H236" stroke="#6492ba" stroke-width="2"/>${dots}</svg><strong>${title[id]}</strong>`;
  }

  for (const frame of document.querySelectorAll('.mission-legacy iframe')) {
    frame.addEventListener('load', () => {
      const game = frame.contentDocument?.querySelector('main');
      if (!game) return;
      const fit = () => {
        const style = getComputedStyle(game.ownerDocument.body);
        frame.style.height = Math.ceil(game.offsetHeight + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + 8) + 'px';
      };
      new ResizeObserver(fit).observe(game);
      fit();
    });
  }
  document.querySelectorAll('.mission').forEach(mount);
})();
