// Tin học 6, Kết nối tri thức • SGV tr. 14–39 và các phiếu học tập của nhóm.
// Each item carries a cue, an action, a hint and a short explanation.
(() => {
  'use strict';
  const q = (cue, prompt, answer, others, hint, why) =>
    ({ cue, prompt, answer, options: [answer, ...others], hint, why });
  const sort = (groups, cards) => cards.map(([cue,index,hint,why]) =>
    ({cue, prompt:'Thẻ này thuộc nhóm nào?', options:groups, answer:groups[index], hint, why, sort:true}));
  const steps = ['Thu nhận','Lưu trữ','Xử lí','Truyền'];
  const roles = ['Dữ liệu','Thông tin','Vật mang tin'];
  const traits = ['Toàn cầu','Tương tác','Dễ tiếp cận','Không có chủ sở hữu duy nhất'];
  const uses = ['Học tập và làm việc','Giải trí và mua sắm','Giao tiếp và kết nối','Ngoài mạng'];
  const hardware = ['Thiết bị đầu cuối','Thiết bị kết nối và đường truyền'];
  const pc = ['Camera','Ổ cứng','Bộ xử lí','Màn hình'];
  const row = (name, pattern, initial, number) => ({
    kind:'pixels', cue:name, answer:pattern, initial,
    prompt:'Gửi hàng ' + number + ' của ' + name.toLowerCase() + '.',
    hint:'Bật các ô ứng với màu đen. Giữ số 0 ở ô trắng.',
    why:'Đọc từng ô từ trái qua phải được ' + pattern + '.'
  });
  const code = (target,answer) => ({
    kind:'bits', cue:String(target),answer, prompt:'Tìm số ' + target + ' bằng cách chia đôi.',
    hint:'Chọn nhóm còn chứa số ' + target + '. Mỗi lần chọn sẽ thêm một bit.',
    why:'Số ' + target + ' có mã ' + answer + ' trong dãy này.'
  });
  const lamp = answer => ({
    kind:'lamp',cue:'Mẫu ' + answer,answer,prompt:'Tạo mẫu ' + answer + ' rồi kiểm tra.',
    hint:'Bóng sáng là 1. Bóng tắt là 0. Đọc mẫu từ trái sang phải.',
    why:'Em đã tạo được ' + answer + ' bằng ' + answer.length + ' bóng đèn.'
  });
  const net = n => ({
    kind:'network',cue:String(n),prompt:n===3?'Nối A với B, B với C rồi gửi tin.':'Nối để tin từ A đến được bốn máy còn lại.',
    hint:'Chạm hai máy để nối. Có thể gửi qua máy trung gian.',
    why:'Tất cả ' + n + ' máy đã nhận được tin từ A.'
  });
  window.TinHocMissions = {
    light:[
      q('Đèn đi bộ màu đỏ','Mắt Minh nhìn thấy gì?', 'Hình người màu đỏ',['Minh cần chờ'],'Chỉ chọn thứ nhìn được trực tiếp trên đèn.','Màu và hình trên đèn là dữ liệu mắt nhận được.'),
      q('Đèn đi bộ màu đỏ','Minh hiểu điều gì?', 'Phải chờ trên vỉa hè',['Có thể đi ngay'],'Đèn đỏ báo chưa được qua đường.','Minh hiểu rằng cần chờ. Đó là thông tin.'),
      q('Đèn đi bộ màu xanh','Đâu là dữ liệu Minh nhìn thấy?', 'Hình người màu xanh',['Minh cần quan sát trước khi qua đường'],'Tìm màu và hình của tín hiệu mới.','Hình màu xanh là dữ liệu. Minh vẫn cần quan sát trước khi qua đường.')
    ],
    match:sort(roles,[
      ['30 °C',0,'Hãy tìm nhóm dành cho các con số.','Số đo được ghi bằng chữ số và kí hiệu.'],
      ['Trời nóng',1,'Đây là điều em hiểu khi đọc số đo.','Em đã rút ra nhận xét từ số đo.'],
      ['Tờ giấy ghi nhiệt độ',2,'Em cầm được vật nào trên tay?','Tờ giấy giữ lại số đo để em xem sau.']
    ]),
    bag:[
      q('Sắp có mưa','Em cần gì để giữ quần áo khô?', 'Áo mưa',['Mũ lưỡi trai','Quạt giấy'],'Chọn vật che được cả người khi mưa.','Áo mưa giúp quần áo ít bị ướt.'),
      q('Trời chuyển nắng','Em cần gì để che nắng cho đầu?', 'Mũ rộng vành',['Ủng đi mưa','Bình nước'],'Tìm vật có vành che đầu và mặt.','Dự báo thay đổi nên món đồ em chọn cũng thay đổi.'),
      q('Trời lạnh','Em muốn giữ ấm khi ra ngoài. Chọn thêm gì?', 'Áo khoác',['Quạt giấy','Kính râm'],'Tìm món đồ giữ nhiệt cho cơ thể.','Em dùng thông tin về thời tiết để chuẩn bị phù hợp.')
    ],
    rain:[
      q('Tháng 6','Chạm số nhỏ nhất trong cột tháng 6.','55',['240','90','210'],'Hai số có hai chữ số là 55 và 90. So sánh hàng chục.','55 mm ở dòng Đà Nẵng là số đo thấp nhất trong cột.'),
      q('Tháng 6','Đâu là thông tin rút ra khi so sánh?', 'Đà Nẵng ít mưa nhất trong bốn nơi',['55, 90, 210, 240'],'Tìm câu nhận xét về các số.','Các số là dữ liệu. Nhận xét sau khi so sánh là thông tin.'),
      q('Tháng 3','Thử với cột tháng 3. Chạm số nhỏ nhất.','20',['46','48','30'],'So sánh hàng chục của bốn số trong cột mới.','Trong tháng 3, Vũng Tàu có số đo nhỏ nhất trong bảng minh hoạ.')
    ],
    sign:[
      q('Thư viện · Tầng 2','Vật nào mang tin?', 'Tấm biển',['Dòng chữ','Em biết nơi đến'],'Em cầm hay treo được vật nào?','Tấm biển là nơi ghi chỉ dẫn.'),
      q('Thư viện · Tầng 2','Chọn dữ liệu trên biển.', 'Chữ “Thư viện” và số 2',['Khung kim loại','Em quyết định đi lên'],'Đọc điều mắt em thấy trên bề mặt biển.','Chữ và số là dữ liệu.'),
      q('Thư viện · Tầng 2','Minh ở tầng 1. Bạn làm gì để đến thư viện?', 'Lên tầng 2',['Ở lại tầng 1'],'Số nào chỉ tầng của thư viện?','Minh dùng thông tin trên biển để chọn đường.'),
      q('Phòng nhạc →','Nói lí do với bạn rồi chọn hướng đến phòng nhạc.','Rẽ phải',['Rẽ trái'],'Nhìn đầu nhọn của mũi tên.','Mũi tên chỉ phải. Đọc đúng tín hiệu giúp em chọn đúng hướng.')
    ],
    goal:[q('Thủ môn đứng lệch','Sút về phía nào xa thủ môn hơn?', 'Phải',['Trái'],'Nhìn vị trí găng tay. Tìm nửa khung thành trống hơn.','Mắt nhận vị trí thủ môn. Não so sánh hai phía rồi ra lệnh cho chân sút.')],
    brain:sort(steps,[
      ['Mắt nhìn đường bóng',0,'Mắt đang nhận hay gửi tín hiệu?','Mắt thu nhận hình ảnh.'],
      ['Ghi nhớ những cú sút cũ',1,'Kinh nghiệm được giữ lại để dùng sau.','Trí nhớ giúp lưu trữ kinh nghiệm.'],
      ['Dự đoán điểm bóng rơi',2,'Thủ môn kết hợp điều nhìn thấy và kinh nghiệm.','Não phân tích để đưa ra quyết định mới.'],
      ['Não gửi lệnh cho tay đỡ bóng',3,'Tín hiệu đi từ não đến tay.','Gửi lệnh là truyền thông tin.']
    ]),
    replay:sort(pc,[
      ['Thu hình cầu thủ',0,'Tìm thiết bị có ống kính.','Camera đưa hình ảnh vào máy tính.'],
      ['Giữ đoạn phim để mai xem',1,'Tìm nơi lưu được tệp cả khi tắt máy.','Ổ cứng lưu đoạn phim.'],
      ['Tính tốc độ quả bóng',2,'Bộ phận nào thực hiện phép tính?','Bộ xử lí biến dữ liệu thành kết quả.'],
      ['Hiện pha ghi bàn cho lớp xem',3,'Tìm thiết bị đưa hình ảnh ra cho mắt nhìn.','Màn hình truyền kết quả đến người xem.']
    ]),
    tasks:sort(steps,[
      ['Quan sát đường đi của tàu biển',0,'Mắt đang nhận tín hiệu từ con tàu.','Em thu nhận hình ảnh qua mắt.'],
      ['Ghi sự kiện vào sổ tay',1,'Việc nào giúp em xem lại vào ngày mai?','Ghi vào sổ là lưu trữ. Sổ là vật mang tin.'],
      ['Chuyển bài văn xuôi thành thơ',2,'Em đã biến đổi cách diễn đạt.','Biến đổi nội dung là xử lí thông tin.'],
      ['Thuyết trình về tình bạn',3,'Cả lớp đang nghe em chia sẻ.','Em truyền thông tin đến người nghe.']
    ]),
    trip:[
      q('Tìm giờ khởi hành','Làm sao biết xe chạy lúc nào?', 'Đọc lịch xe',['Gửi lời chào','Chụp ảnh lớp'],'Tìm nguồn cho biết giờ xe chạy.','Đọc lịch là thu nhận thông tin.'),
      q('Giữ lịch trên máy','Em muốn mai mở lại lịch. Chọn cách làm.','Lưu tệp lịch xe',['Đóng trang và quên địa chỉ'],'Chọn cách để thông tin còn lại.','Tệp đã lưu giúp em xem lại lịch.'),
      q('Xe A đến 8 giờ • Xe B đến 9 giờ','Lớp cần đến trước 8 giờ 30. Chọn xe nào?','Xe A',['Xe B'],'So sánh từng giờ đến với 8 giờ 30.','So sánh giờ để chọn xe là xử lí thông tin.'),
      q('Báo cho các bạn','Cách nào truyền kế hoạch đến cả lớp?', 'Gửi lịch vào nhóm lớp',['Lưu thêm một bản trên máy'],'Các bạn cần nhận được lịch.','Máy tính giúp truyền kế hoạch nhanh đến nhiều người.')
    ],
    lamp:[lamp('1'),lamp('0'),lamp('01'),lamp('10')],
    bits:[code(5,'101'),code(3,'011'),code(6,'110'),code(12,'1100')],
    units:[
      {kind:'byte',cue:'1 byte',answer:'8',prompt:'Chọn tám ô bit để ghép thành một byte.',hint:'Mỗi ô là một bit. Ghép hai nhóm bốn ô.',why:'8 bit tạo thành 1 byte, viết tắt là B.'},
      {kind:'order',cue:'Từ nhỏ đến lớn',answer:['B','KB','MB','GB','TB'],prompt:'Chọn lần lượt từ đơn vị nhỏ nhất.',hint:'Bắt đầu bằng byte (B), rồi đến kilobyte (KB).',why:'B → KB → MB → GB → TB. Mỗi bậc lớn gấp khoảng 1 000 lần.'},
      q('Một tệp ảnh và một thẻ nhớ','Dung lượng nào lớn hơn?', '1 GB',['12 MB'],'1 GB xấp xỉ 1 000 MB.','1 000 MB lớn hơn 12 MB.')
    ],
    pixels:[row('Chữ O','100001','100000',2),row('Trái tim','01100110','00000000',1),row('Trái tim','10011001','00000000',2)],
    storage:[
      q('Thẻ trống 16 GB','Thẻ còn khoảng bao nhiêu MB?', '16 000 MB',['1 600 MB','160 MB'],'Tính 16 × 1 000.','Đổi cả thẻ và ảnh về MB để so sánh.'),
      q('16 000 MB • 12 MB mỗi ảnh','Làm tròn đến hàng trăm, thẻ lưu được khoảng bao nhiêu ảnh?', '1 300 ảnh',['130 ảnh','4 000 ảnh'],'Lấy 16 000 chia 12. Kết quả nằm giữa 1 300 và 1 400.','16 000 chia 12 được khoảng 1 333. Làm tròn đến hàng trăm được 1 300.'),
      q('16 000 MB • 4 MB mỗi ảnh','Nếu mỗi ảnh chỉ còn 4 MB thì sao?', '4 000 ảnh',['1 300 ảnh','400 ảnh'],'Mỗi ảnh nhỏ đi ba lần nên số ảnh lưu được tăng khoảng ba lần.','16 000 chia 4 bằng 4 000. Ảnh nhỏ hơn nên lưu được nhiều hơn.')
    ],
    repair:[
      q('Máy tính → Bộ chuyển mạch → Máy in','Tệp dừng trước máy in. Chọn đoạn dây cần nối lại.', 'Đoạn B',['Đoạn A'],'Tệp đã qua đoạn A. Tìm đường dây có khoảng hở.','Đường nối đến máy in đã thông. Máy in nhận được tệp.')
    ],
    printer:[
      q('Cả lớp có một máy in','Chọn cách để cả lớp in bài mà tiết kiệm chi phí.', 'Chia sẻ máy in qua mạng',['Mua máy in cho từng bạn'],'Một thiết bị có thể phục vụ nhiều người.','Các bạn dùng chung phần cứng.'),
      q('Bạn An cần tệp tranh của em','Chọn cách trao đổi dữ liệu qua mạng.', 'Gửi tệp tranh cho An',['Chỉ đổi tên tệp','Tắt máy in'],'An cần nhận được một bản của tệp.','Gửi tệp qua mạng là trao đổi dữ liệu.'),
      q('Mạng lớp vẫn hoạt động','Đường ra Internet bị ngắt. Em vẫn làm được gì?','In qua máy in trong mạng lớp',['Gọi video qua Internet'],'Máy in và máy tính vẫn liên lạc trong lớp.','Dùng chung máy in trong mạng nội bộ không nhất thiết cần Internet.')
    ],
    devices:[
      ...sort(hardware,[
        ['Máy in mạng',0,'Đây là nơi nhận dữ liệu để in.','Máy in là thiết bị đầu cuối.'],
        ['Bộ chuyển mạch',1,'Thiết bị này nối nhiều máy trong lớp.','Bộ chuyển mạch chuyển tiếp dữ liệu.']
      ]),
      ...sort([...hardware,'Phần mềm mạng'],[
        ['Ứng dụng gửi thư điện tử',2,'Đây là chương trình em mở trên máy.','Phần mềm mạng giúp gửi và nhận thư.'],
        ['Cáp mạng',1,'Tín hiệu đi dọc theo dây này.','Cáp là đường truyền dữ liệu.'],
        ['Máy tính xách tay',0,'Người dùng trực tiếp tạo và nhận tệp ở đây.','Máy tính xách tay là thiết bị đầu cuối.'],
        ['Bộ định tuyến Wi-Fi',1,'Thiết bị này chuyển tiếp dữ liệu giữa các mạng.','Bộ định tuyến là thiết bị kết nối.']
      ])
    ],
    route:[
      q('Máy bàn chỉ có cổng mạng, không có Wi-Fi','Gửi bài đến máy in bằng cách nào?', 'Dùng cáp mạng',['Kết nối Wi-Fi trực tiếp'],'Tìm cách dùng cổng cắm dây có sẵn.','Tệp đi qua cáp mạng đến bộ chuyển mạch rồi tới máy in.'),
      q('Máy tính bảng đang di chuyển trong lớp','Chọn cách kết nối thuận tiện hơn.', 'Wi-Fi',['Dây mạng ngắn cố định'],'Em cần di chuyển mà không vướng dây.','Tệp đến máy in qua mạng không dây của lớp.'),
      q('Máy xách tay có cả hai cách kết nối','Vì sao em chọn Wi-Fi khi đi giữa các bàn?', 'Dễ di chuyển trong vùng phủ sóng',['Máy tính luôn phải dùng Wi-Fi'],'Chú ý việc thay đổi chỗ ngồi.','Khi ngồi cố định, em cũng có thể dùng cáp nếu máy hỗ trợ.')
    ],
    network:[net(3),net(5)],
    ticket:[
      q('Hà Nội → Huế','An muốn xem giờ tàu mới nhất ở nhà. Em chọn gì?', 'Điện thoại có Internet',['Máy tính bỏ túi'],'Chọn thiết bị tra được thông tin trên mạng.','Qua Internet, An có thể xem lịch tàu từ xa.'),
      q('Hai nguồn tin','Em sẽ kiểm tra giờ tàu ở đâu?', 'Trang chính thức của đường sắt',['Ảnh vé cũ trong nhóm chat'],'Lịch có thể thay đổi. Chọn nơi công bố lịch mới.','An kiểm tra đúng nguồn và tiết kiệm chuyến đi ra ga.')
    ],
    world:sort(traits,[
      ['Trường ở Việt Nam kết nối với trường ở châu Phi',0,'Hai mạng cách nhau rất xa.','Các mạng ở nhiều châu lục có thể liên kết.'],
      ['An hỏi, cô trả lời, An phản hồi',1,'Cả hai phía cùng gửi và nhận.','Trao đổi hai chiều thể hiện tính tương tác.'],
      ['Có kết nối, em đọc tài liệu từ nhiều thiết bị',2,'Chú ý sự thuận tiện khi truy cập.','Dễ tiếp cận không có nghĩa là mọi dịch vụ đều miễn phí.'],
      ['Nhiều tổ chức quản lí từng phần của mạng',3,'Một công ty chỉ quản lí một phần.','Không một tổ chức nào sở hữu toàn bộ Internet.']
    ]),
    services:sort(uses,[
      ['Học ngoại ngữ trực tuyến',0,'Em muốn học một ngôn ngữ.','Học trực tuyến giúp em tiếp thu kiến thức.'],
      ['Xem phim để thư giãn',1,'Mục đích là nghỉ ngơi.','Xem phim phù hợp lứa tuổi là một cách giải trí.'],
      ['Gửi thư điện tử hỏi thăm bà',2,'Em muốn giữ liên lạc.','Thư điện tử giúp em kết nối với bà.'],
      ['Đá bóng trên sân trường',3,'Em trực tiếp chạy trên sân.','Em tham gia trên sân, không cần Internet.'],
      ['Cùng mẹ đặt mua sách trên mạng',1,'Em đang mua một món hàng.','Đặt mua sách là mua sắm trực tuyến.'],
      ['Tìm tư liệu làm bài thuyết trình',0,'Em cần kiến thức cho bài tập.','Tra cứu tư liệu phục vụ học tập.'],
      ['Gọi video chúc mừng bạn',2,'Em muốn trò chuyện với bạn.','Cuộc gọi giúp em giao tiếp từ xa.'],
      ['Dùng bình cầm tay tưới cây',3,'Em trực tiếp cầm bình tưới.','Việc tưới cây này diễn ra ngoài mạng.']
    ]),
    internet:[
      q('Lớp em xem triển lãm ở nước khác','Khoảng cách giữa hai nơi gợi lên đặc điểm nào?',traits[0],[traits[1],traits[2]],'Chú ý hai quốc gia.','Internet kết nối các mạng trên phạm vi toàn cầu.'),
      q('Em đặt câu hỏi và nhận phản hồi','Điều gì giúp em và cô trao đổi hai chiều?',traits[1],[traits[0],traits[2]],'Em có gửi câu hỏi lại cho cô được không?','Cả hai bên đều gửi và nhận thông tin.'),
      q('Máy báo có Wi-Fi nhưng không vào được web','Có Wi-Fi đã chắc chắn có Internet chưa?', 'Chưa chắc',['Chắc chắn rồi'],'Wi-Fi có thể chỉ nối máy với mạng trong nhà.','Còn cần đường kết nối từ mạng trong nhà ra Internet.'),
      q('Gia đình cần lắp Internet','Gia đình liên hệ với ai?', 'Nhà cung cấp dịch vụ Internet',['Cửa hàng văn phòng phẩm'],'Tìm đơn vị cung cấp đường truyền.','Nhà cung cấp hỗ trợ đăng kí và kết nối Internet.')
    ],
    send:[
      q('Vé minh hoạ • Hà Nội → Huế','Trước khi gửi vé, An kiểm tra giờ ở đâu?', 'Trang chính thức của đường sắt',['Bài đăng không ghi ngày'],'Tìm nguồn có lịch tàu cập nhật.','Hãy đối chiếu giờ trên vé với thông báo chính thức.'),
      q('Vé của bà • Dữ liệu giả lập','Mẹ nhờ An gửi vé cho bà. Chọn nơi gửi.', 'Tin nhắn riêng sau khi kiểm tra người nhận',['Nhóm công khai'],'Ai thực sự cần xem tấm vé?','Gửi riêng giúp tránh để người lạ nhìn thấy vé.'),
      q('Tàu SE • Mã vé MẪU-06','Chi tiết nào cần che khi chia sẻ ảnh minh hoạ?', 'Mã vé',['Biểu tượng đoàn tàu'],'Tìm phần dành riêng cho người có vé.','Không đăng mã vé hoặc thông tin cá nhân lên chỗ công khai.'),
      q('Bạn rủ đăng vé cả nhóm','Nói lí do với bạn rồi chọn cách giải thích phù hợp.', 'Chỉ người nhận mới cần xem mã vé',['Mọi người đều nên biết mã vé'],'Nếu vé bị đăng công khai, người lạ có xem được không?','Gửi riêng cho đúng người giúp bảo vệ thông tin trên vé.')
    ]
  };
})();

// Parallel, optional questions for a teacher-led session. No hints before the first choice.
window.TinHocChecks = {
  1: [
    ['Lan đọc giờ vào lớp trên một tấm bảng. Vật nào mang tin?', 'Tấm bảng', 'Con số 7', 0, 'Bảng là vật giữ lại chữ và số.'],
    ['Em đọc tên sách trên bìa. Đâu là vật mang tin?', 'Dòng chữ', 'Bìa sách', 1, 'Bìa sách mang dòng chữ ghi tên sách.'],
    ['Nam ghi điểm vào vở. Vật nào mang tin?', 'Quyển vở', 'Số điểm', 0, 'Vở giữ lại các con số để Nam tra cứu.']
  ],
  2: [
    ['Em ghi số điện thoại vào sổ để xem lại. Em đang làm gì?', 'Truyền', 'Lưu trữ', 1, 'Sổ giúp em giữ lại số điện thoại.'],
    ['Em lưu ảnh vào USB để mai dùng. Hoạt động chính là gì?', 'Lưu trữ', 'Truyền', 0, 'USB giữ lại ảnh cho lần dùng sau.'],
    ['Em giữ bản ghi âm trong thẻ nhớ để nghe lại. Hoạt động chính là gì?', 'Truyền', 'Lưu trữ', 1, 'Thẻ nhớ giữ lại bản ghi âm.']
  ],
  3: [
    ['Bóng sáng là 1, tắt là 0. Sáng rồi tắt có mã nào?', '10', '01', 0, 'Đọc từ trái sang phải được 1 rồi 0.'],
    ['Ô đen là 1, trắng là 0. Trắng rồi đen có mã nào?', '10', '01', 1, 'Ô trắng đứng trước nên mã bắt đầu bằng 0.'],
    ['Công tắc bật là 1, tắt là 0. Tắt rồi bật có mã nào?', '01', '10', 0, 'Công tắc đầu tắt, công tắc sau bật.']
  ],
  4: [
    ['Cả lớp cùng in qua một máy in mạng. Lợi ích chính là gì?', 'Dùng chung thiết bị', 'Gửi thư', 0, 'Nhiều máy cùng sử dụng máy in.'],
    ['Hai máy cùng dùng một máy quét qua mạng. Lợi ích chính là gì?', 'Gọi video', 'Dùng chung thiết bị', 1, 'Cả hai máy dùng chung máy quét.'],
    ['Hai phòng cùng dùng một ổ đĩa mạng. Lợi ích chính là gì?', 'Dùng chung thiết bị', 'Gọi video', 0, 'Hai phòng cùng sử dụng một ổ đĩa.']
  ],
  5: [
    ['An hỏi và cô trả lời qua mạng. Điểm nào nổi bật?', 'Toàn cầu', 'Tương tác', 1, 'Cả hai phía đều gửi và nhận tin.'],
    ['Em gửi ý kiến và bạn phản hồi trên diễn đàn. Đặc điểm nào nổi bật?', 'Tương tác', 'Toàn cầu', 0, 'Em và bạn trao đổi hai chiều.'],
    ['Em trò chuyện qua video với bà ở nhà bên. Điểm nào nổi bật?', 'Toàn cầu', 'Tương tác', 1, 'Hai bên đều có thể hỏi và đáp.']
  ]
};
