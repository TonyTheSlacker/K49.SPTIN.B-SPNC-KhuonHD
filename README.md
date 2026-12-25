# Học Liệu Số Tương Tác Môn Tin Học Lớp 6
**Học phần:** Hồ sơ Tốt nghiệp – Ngành Sư phạm Tin học (Khóa 49)  
**Đơn vị:** Khoa Công nghệ Thông tin – Trường Đại học Sư phạm Thành phố Hồ Chí Minh (HCMUE)

---

## 1. Đặt vấn đề và Mục tiêu nghiên cứu
Chương trình Giáo dục phổ thông môn Tin học năm 2018 ở cấp Trung học cơ sở chú trọng phát triển năng lực giải quyết vấn đề, tư duy thuật toán và học vấn số thông qua các hoạt động học tập tích cực. Đối với học sinh lớp 6 (lứa tuổi 11–12), việc chuyển các khái niệm trừu tượng như *biểu diễn dữ liệu nhị phân*, *mạng máy tính*, *cấu trúc điều khiển* hay *sơ đồ khối* thành các hoạt động thao tác trực quan đóng vai trò quyết định đến hiệu quả tiếp thu.

Dự án này xây dựng bộ học liệu web tĩnh (Static Educational Web Platform) bám sát sách giáo khoa **Tin học 6 – Bộ sách Kết nối tri thức với cuộc sống**, phục vụ hai mục đích:
1. **Hỗ trợ giáo viên trên lớp:** Cung cấp các phiếu hoạt động khởi động, mô phỏng sơ đồ khối và trò chơi củng cố kiến thức để trình chiếu trực tiếp trên bảng tương tác hoặc máy chiếu phòng máy.
2. **Hỗ trợ học sinh tự học:** Cung cấp hệ thống lý thuyết cô đọng theo 4 bước sư phạm (*Khởi động – Khám phá – Luyện tập – Vận dụng*), từ điển thuật ngữ chuẩn hóa và hệ thống lưu tiến độ học tập cá nhân trên trình duyệt.

---

## 2. Cấu trúc Chương trình và Phân bổ Mạch kiến thức
Toàn bộ 17 bài học được tổ chức theo 6 chủ đề, phản ánh đầy đủ 3 mạch kiến thức cốt lõi của Chương trình GDPT 2018:
- **CS (Computer Science – Khoa học máy tính):** Tập trung ở Chủ đề 1 (Bài 1–3) và Chủ đề 6 (Bài 15–17).
- **ICT (Information and Communication Technology – Định hướng ứng dụng):** Tập trung ở Chủ đề 2 (Bài 4–5), Chủ đề 3 (Bài 6–8) và Chủ đề 5 (Bài 10–14).
- **DL (Digital Literacy – Học vấn số hóa phổ thông):** Trọng tâm ở Chủ đề 4 (Bài 9) và lồng ghép xuyên suốt các bài học về Internet.

---

## 3. Kiến trúc Thư mục Dự án

```text
K49.SPTIN.B-SPNC-KhuonHD/
├── index.html                                # Trang chủ: Mục lục 6 chủ đề, lọc bài học & theo dõi tiến độ
├── dictionary.html                           # Từ điển tra cứu thuật ngữ Tin học 6 theo chủ đề
├── crossword.html                            # Trò chơi ô chữ ôn tập thuật ngữ theo từng bài học
├── admin.html                                # Trang Quản trị Giáo viên (tạo mã học sinh, xem tiến độ & điểm)
├── algorithm.html                            # Công cụ mô phỏng từng bước Sơ đồ khối & Cấu trúc điều khiển
├── bai-1-thong-tin-va-du-lieu.html           # Hệ thống 17 trang bài học chi tiết (Bài 1 -> Bài 17)
├── ...
├── bai-17-chuong-trinh-may-tinh.html
├── server.js                                 # Máy chủ Node.js phục vụ tệp tĩnh & REST API
├── api/index.js                              # Entrypoint Serverless (tương thích Vercel)
├── backend/
│   ├── app.js                                # Các API Auth, Tiến độ bài học, Điểm ô chữ & Admin
│   ├── auth.js                               # Xác thực bằng mã (không mật khẩu) & Cookie HMAC
│   ├── google.js                             # Xác minh Google ID token cho học sinh
│   ├── db.js                                 # Khởi tạo schema & truy vấn Turso / Local fallback
│   ├── turso-client.js                       # Wrapper @libsql/client hoặc HTTP pipeline
│   └── turso-http.js                         # Client Hrana v2 HTTP thuần Node 20 (zero-dep)
└── assets/
    ├── css/
    │   └── style.css                         # Hệ thống thiết kế chung (Editorial Textbook Design System)
    ├── js/
    │   ├── main.js                           # Chương trình học, đăng nhập & đồng bộ tiến độ
    │   ├── admin.js                          # Logic trang Quản trị Giáo viên
    │   ├── glossary-data.js                  # Cơ sở dữ liệu thuật ngữ chuẩn SGK Tin học 6
    │   ├── dictionary.js                     # Logic tìm kiếm & phân nhóm từ điển
    │   ├── crossword.js                      # Trò chơi ô chữ & đồng bộ điểm cao nhất
    │   └── algorithm.js                      # Bộ máy thực thi từng bước cho sơ đồ khối
    ├── games/
    │   ├── game-shared.css                   # Stylesheet đồng bộ giao diện cho toàn bộ phiếu bài tập nhúng
    │   └── bai-*.html                        # Các hoạt động tương tác nhúng trong bài học
    └── images/
        └── Logo Tu Tin.png                   # Huy hiệu dự án
```

---

## 4. Tích hợp Turso Database, Đăng nhập & Admin Panel

Hệ thống hỗ trợ lưu trữ trực tiếp lên **Turso (LibSQL)** cho 2 nhóm dữ liệu chính:
1. **Tiến độ hoàn thành bài học** (`lesson_progress`: 17 bài học).
2. **Điểm cao nhất trò chơi ô chữ** (`crossword_scores`: theo từng bài 1–17).

Cơ chế xác thực đơn giản, **không cần mật khẩu**:
- **Giáo viên / Admin:** Đăng nhập bằng mã giáo viên cấu hình ở biến môi trường `ADMIN_CODE` (mặc định `GV-TINHOC6`), sau đó truy cập mục **Quản trị** (`admin.html`) để:
  - Tạo sẵn tài khoản cho từng học sinh hoặc tạo hàng loạt theo danh sách lớp.
  - Theo dõi số bài đã hoàn thành, điểm ô chữ từng bài và xuất danh sách CSV.
  - Khóa/mở khóa, sửa thông tin, đặt lại tiến độ hoặc xóa tài khoản.
- **Học sinh:** Đăng nhập bằng mã giáo viên cấp hoặc bằng tài khoản Google đã liên kết với mã đó. Học sinh không tự tạo hồ sơ mới.

---

## 5. Hướng dẫn Cài đặt & Khởi chạy

1. Tạo tệp `.env` từ mẫu `.env.example` và điền thông tin database Turso của bạn:

```shell
cp .env.example .env
```

Nội dung `.env`:
```env
TURSO_DATABASE_URL=libsql://your-database-name-your-org.turso.io
TURSO_AUTH_TOKEN=your-turso-auth-token
ADMIN_CODE=GV-TINHOC6
ADMIN_NAME=Giáo viên Tin học
SESSION_SECRET=
GOOGLE_CLIENT_ID=
PORT=3000
```

2. Cài đặt phụ thuộc và khởi chạy với Node.js >= 18. Muốn thử với dữ liệu cục bộ, để trống cả `TURSO_DATABASE_URL` và `TURSO_AUTH_TOKEN`.

```shell
npm install
npm start
```

3. Mở trình duyệt tại `http://localhost:3000`.
4. Chạy kiểm thử tự động:

```shell
npm test
```

## 6. Bật đăng nhập Google cho học sinh

1. Mở [Google Auth Platform → Clients](https://console.cloud.google.com/auth/clients), chọn dự án và tạo OAuth client loại **Web application**. Hoàn tất phần thông tin ứng dụng và chọn đối tượng được phép dùng ứng dụng.
2. Trong **Authorized JavaScript origins**, thêm địa chỉ website, ví dụ `https://ten-mien-cua-truong.edu.vn`. Chỉ nhập giao thức, tên miền và cổng nếu có. Khi thử trên máy, thêm cả `http://localhost` và `http://localhost:3000`. Nếu dùng địa chỉ Vercel Preview, thêm chính xác địa chỉ của bản xem trước.
3. Gán Client ID kết thúc bằng `.apps.googleusercontent.com` cho `GOOGLE_CLIENT_ID` trong `.env` hoặc **Vercel → Settings → Environment Variables** của môi trường tương ứng. Khởi động lại máy chủ hoặc triển khai lại. Luồng này dùng cửa sổ chọn tài khoản và JavaScript callback, không cần Client Secret hay URL chuyển hướng.
4. Trước khi dùng với lớp, đặt `SESSION_SECRET` ngẫu nhiên và `ADMIN_CODE` riêng. Nếu cơ sở dữ liệu đã có tài khoản giáo viên dùng mã mặc định, hãy đổi hoặc khóa tài khoản cũ trong Quản trị. Việc đổi biến môi trường chỉ thêm tài khoản mới khi mã chưa tồn tại.
5. Vào **Đăng nhập → Học sinh → Đăng nhập bằng Google**. Lần đầu, kiểm tra tài khoản vừa chọn rồi nhập mã học sinh và bấm **Liên kết và vào học**. Đăng xuất rồi thử chọn lại Google để kiểm tra tên, lớp, tiến độ và điểm ô chữ. Trên máy dùng chung, nhớ đăng xuất cả tài khoản Google sau buổi học.

Nếu để trống `GOOGLE_CLIENT_ID`, trang chỉ cho đăng nhập bằng mã. Giáo viên luôn dùng mã. Nếu trình duyệt chặn Google, học sinh vẫn có thể dùng mã.

Mỗi hồ sơ học sinh chỉ liên kết với một tài khoản Google và ngược lại. Máy chủ [xác minh Google ID token](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) và dùng định danh `sub` để nhận diện tài khoản. Email chỉ dùng để học sinh kiểm tra khi liên kết. Hệ thống không lưu email hay ID token vào cơ sở dữ liệu. Bảng `student_google_links` được tạo tự động khi khởi động.

Nếu chọn nhầm tài khoản, giáo viên mở **Quản trị → Chi tiết → Gỡ liên kết**. Các phiên Google của hồ sơ đó sẽ mất hiệu lực, tiến độ và điểm vẫn còn. Nếu mã học sinh bị lộ, hãy đổi mã trong **Sửa** trước khi gỡ liên kết.
