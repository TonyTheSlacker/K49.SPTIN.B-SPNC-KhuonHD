# Hỗ trợ Tin học 6

<p align="center">
  <img src="assets/images/Logo%20Tu%20Tin.png" alt="Nhóm Tứ Tin" width="240">
</p>

Website hỗ trợ học sinh lớp 6 gặp khó khăn trong việc tiếp thu kiến thức môn Tin học, được xây dựng dựa trên nội dung sách giáo khoa Tin học 6, bộ Kết nối tri thức với cuộc sống.

**Ngành:** Sư phạm Tin học  
**Đơn vị:** Khoa Công nghệ Thông tin, Trường Đại học Sư phạm Thành phố Hồ Chí Minh (HCMUE)

## Giới thiệu

Khi học Tin học ở lớp 6, học sinh bắt đầu làm quen với nhiều khái niệm như dữ liệu, dãy bit, mạng máy tính hay thuật toán. Một số nội dung tương đối khó hình dung nếu chỉ đọc phần giải thích trong sách.

Nhóm xây dựng website này để học sinh có thể tìm hiểu từng nội dung thông qua các tình huống quen thuộc và trực tiếp thao tác trên máy tính.

Chẳng hạn, ở Bài 1, học sinh đọc bảng số liệu về lượng mưa để rút ra thông tin. Sang Bài 4, các em thử kết nối những máy tính trong phòng học để dùng chung máy in.

Các hoạt động được chia thành từng bước nhỏ. Học sinh có thể xem gợi ý, làm lại hoặc quay về bước trước khi cần.

## Nội dung bài học

Danh mục gồm 17 bài thuộc 6 chủ đề trong sách giáo khoa Tin học 6.

| Chủ đề | Nội dung | Bài học |
|---|---|---|
| 1 | Máy tính và cộng đồng | 1–3 |
| 2 | Mạng máy tính và Internet | 4–5 |
| 3 | Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin | 6–8 |
| 4 | Đạo đức, pháp luật và văn hóa trong môi trường số | 9 |
| 5 | Ứng dụng tin học | 10–14 |
| 6 | Giải quyết vấn đề với sự trợ giúp của máy tính | 15–17 |

Nội dung và hoạt động tương tác của một số bài vẫn đang được hoàn thiện.

## Các chức năng

### Dành cho học sinh

- Tìm kiếm bài học và xem nội dung theo từng chủ đề.
- Học từng bước thông qua trò chơi, mô phỏng và bài tập thực hành.
- Xem gợi ý và làm lại các hoạt động.
- Tra cứu thuật ngữ Tin học theo từng bài.
- Ôn tập kiến thức bằng trò chơi ô chữ.
- Theo dõi số bài đã hoàn thành và điểm ô chữ cao nhất.

Học sinh có thể sử dụng website mà chưa cần đăng nhập. Khi đó, tiến độ và điểm ô chữ được lưu trên trình duyệt đang sử dụng.

Để lưu kết quả vào tài khoản và xem lại trên thiết bị khác, học sinh đăng nhập bằng mã do giáo viên cấp. Kết quả đã lưu khi chưa đăng nhập hiện chưa được tự động chuyển sang tài khoản.

### Dành cho giáo viên

- Tạo tài khoản cho từng học sinh hoặc tạo hàng loạt theo danh sách lớp.
- Tìm kiếm và lọc danh sách học sinh.
- Xem tiến độ học tập và kết quả trò chơi ô chữ của từng em.
- Chỉnh sửa thông tin, khóa hoặc mở khóa tài khoản.
- Đặt lại tiến độ học tập và điểm ô chữ.
- Xuất danh sách và kết quả học tập dưới dạng CSV.

## Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| Giao diện | HTML, CSS, JavaScript |
| Máy chủ | Node.js |
| Cơ sở dữ liệu | Turso (libSQL) |
| Lưu trữ trên trình duyệt | localStorage |
| Triển khai | Vercel |

## Chạy dự án trên máy cá nhân

### Yêu cầu

- Node.js phiên bản 18 trở lên
- npm
- Git

### 1. Tải mã nguồn

```bash
git clone https://github.com/TonyTheSlacker/K49.SPTIN.B-SPNC-KhuonHD.git
cd K49.SPTIN.B-SPNC-KhuonHD
```

### 2. Cài đặt thư viện

```bash
npm install
```

### 3. Khởi động website

```bash
npm start
```

Mở [http://localhost:3000](http://localhost:3000) trên trình duyệt.

Nếu chưa cấu hình Turso, chương trình sẽ tạo tệp `.local-db.json` để lưu dữ liệu trên máy cá nhân. Có thể sử dụng chế độ này khi phát triển và chạy thử website.

Nên khởi động dự án bằng Node.js để sử dụng được các chức năng đăng nhập, quản trị và lưu kết quả học tập.

## Cấu hình cơ sở dữ liệu

Dự án sử dụng Turso để lưu thông tin tài khoản, tiến độ bài học và điểm trò chơi ô chữ.

Tạo tệp `.env` tại thư mục gốc của dự án.

```env
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=

ADMIN_CODE=
ADMIN_NAME=Giáo viên Tin học
SESSION_SECRET=

PORT=3000
```

| Biến môi trường | Ý nghĩa |
|---|---|
| `TURSO_DATABASE_URL` | Địa chỉ cơ sở dữ liệu Turso |
| `TURSO_AUTH_TOKEN` | Token truy cập cơ sở dữ liệu |
| `ADMIN_CODE` | Mã đăng nhập của giáo viên được khởi tạo ban đầu |
| `ADMIN_NAME` | Tên hiển thị của giáo viên |
| `SESSION_SECRET` | Chuỗi bí mật dùng để ký phiên đăng nhập |
| `PORT` | Cổng chạy website trên máy cá nhân |

Khi chạy thử bằng dữ liệu cục bộ, để trống cả hai biến `TURSO_DATABASE_URL` và `TURSO_AUTH_TOKEN`. Điền mã giáo viên và chuỗi bí mật riêng trước khi khởi động.

Khi sử dụng Turso, điền đầy đủ thông tin kết nối. Chương trình sẽ tự tạo các bảng dữ liệu cần thiết trong lần khởi động đầu tiên.

Không đưa tệp `.env` và dữ liệu học sinh lên GitHub.

## Quản lý lớp học

1. Chọn **Đăng nhập** trên thanh điều hướng.
2. Chuyển sang mục **Giáo viên** và nhập mã đăng nhập.
3. Mở trang **Quản trị**.
4. Chọn **Tạo hàng loạt theo lớp**.
5. Nhập tên lớp và danh sách học sinh, mỗi dòng một họ tên.
6. Tạo tài khoản và gửi mã đăng nhập tương ứng cho từng học sinh.

Mỗi lần có thể tạo tối đa 100 tài khoản học sinh.

## Cấu trúc mã nguồn

| Tệp hoặc thư mục | Nội dung |
|---|---|
| `index.html` | Trang chủ và danh sách bài học |
| `bai-*.html` | Nội dung từng bài học |
| `dictionary.html` | Trang tra cứu thuật ngữ |
| `crossword.html` | Trò chơi ô chữ |
| `algorithm.html` | Mô phỏng thuật toán bằng sơ đồ khối |
| `admin.html` | Trang quản trị dành cho giáo viên |
| `assets/css/` | Giao diện chung của website |
| `assets/js/` | Xử lí giao diện, đăng nhập và các chức năng học tập |
| `assets/games/` | Trò chơi và hoạt động tương tác |
| `assets/images/` | Hình ảnh sử dụng trong bài học |
| `assets/videos/` | Video bài học |
| `backend/` | Xử lí tài khoản, phiên đăng nhập và cơ sở dữ liệu |
| `api/` | Điểm tiếp nhận yêu cầu API khi triển khai trên Vercel |
| `tests/` | Các bộ kiểm thử |
| `server.js` | Khởi động máy chủ Node.js |

### Chỉnh sửa nội dung bài học

Danh sách bài học và chủ đề được khai báo trong `assets/js/main.js`. Nội dung tra cứu thuật ngữ và dữ liệu dùng cho trò chơi ô chữ nằm trong `assets/js/glossary-data.js`.

Đối với Bài 1 đến Bài 5, các hoạt động tương tác sử dụng chung ba tệp chính.

- `mission-data.js` chứa nội dung nhiệm vụ, lời giải thích và gợi ý.
- `mission-scenes.js` xử lí các tình huống và thao tác trong trò chơi.
- `mission.js` quản lý trạng thái, kết quả và tiến độ của từng nhiệm vụ.

## Kiểm thử

Bộ kiểm thử phía máy chủ sử dụng Node.js và Python 3.

```bash
npm test
```

Để kiểm tra riêng các hoạt động tương tác của Bài 1 đến Bài 5, cài thêm `linkedom` và chạy các lệnh sau.

```bash
npm install --no-save --package-lock=false linkedom
node tests/lessons-1-5.mjs
```

## Tài liệu tham khảo

- Sách giáo khoa Tin học 6, bộ Kết nối tri thức với cuộc sống.
- Sách giáo viên Tin học 6, bộ Kết nối tri thức với cuộc sống.
- Kế hoạch bài dạy và phiếu học tập sử dụng trong quá trình xây dựng học liệu.

---

Sản phẩm thuộc đề tài *Thiết kế công cụ hỗ trợ học sinh lớp 6 gặp khó khăn trong việc tiếp thu kiến thức môn Tin học* của nhóm Tứ Tin, lớp K49.SPTIN.B, Trường Đại học Sư phạm Thành phố Hồ Chí Minh.
