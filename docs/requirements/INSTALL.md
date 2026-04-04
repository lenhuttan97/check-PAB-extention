# Cách cài đặt Chrome Extension - PAB Excel Exporter

Hướng dẫn chi tiết cách cài đặt và sử dụng PAB Excel Exporter Chrome Extension.

## Yêu cầu hệ thống

- **Google Chrome** phiên bản 88 trở lên (hỗ trợ Manifest V3)
- Hoặc trình duyệt Chromium-based: Microsoft Edge, Brave, Opera, etc.

## Bước 1: Clone source code

```bash
git clone https://github.com/your-repo/check-PAB.git
cd check-PAB
```

Hoặc tải file ZIP từ GitHub và giải nén.

## Bước 2: Mở Chrome Extensions

1. Mở Google Chrome
2. Nhập vào thanh địa chỉ: `chrome://extensions/`
3. Bật **Developer mode** (Chế độ nhà phát triển) bằng cách gạt công tắc ở góc phải trên cùng

## Bước 3: Load extension

1. Click nút **Load unpacked** (Tải unpacked)
2. Chọn thư mục gốc của project: `check-PAB`
3. Extension sẽ xuất hiện trong danh sách với tên **"PAB Excel Exporter"**

> **Lưu ý:** Extension ID sẽ thay đổi mỗi lần bạn reload extension. Đây là hành vi bình thường khi load unpacked.

## Bước 4: Cấp quyền (nếu cần)

Sau khi cài đặt, extension sẽ yêu cầu các quyền sau:
- **storage** - Lưu trữ dữ liệu
- **activeTab** - Truy cập tab hiện tại
- **scripting** - Chạy scripts
- **downloads** - Tải file về

Click **Add extension** để xác nhận.

## Cách sử dụng

### Chuẩn bị: Chạy test server (tùy chọn)

Nếu bạn muốn test với dữ liệu mẫu:

```bash
cd test-server
npm install
node server.js
```

Server sẽ chạy tại `http://localhost:8080`

### Thu thập dữ liệu (Scrape)

1. Truy cập trang PAB:
   - Test server: `http://localhost:8080/index.html` hoặc `http://localhost:8080/before-index.html`
   - Hoặc trang PAB thực tế của FPT University

2. Click icon extension **"PAB Excel Exporter"** trên thanh công cụ Chrome

3. Trong popup hiện ra, click **Scrape Data**

4. Đợi quá trình hoàn thành. Dữ liệu sẽ hiển thị trong bảng

### Xuất Excel

1. Sau khi đã scrape dữ liệu, click **Export Excel**

2. File Excel sẽ được tải về máy với tên: `pab_{PAB_CODE}_{DATE}.xlsx`

### Xem dữ liệu đã lưu

1. Click icon extension
2. Dữ liệu sẽ hiển thị trong bảng DataTable
3. Sử dụng các tính năng:
   - **Tìm kiếm**: Nhập vào ô search
   - **Sắp xếp**: Click vào tiêu đề cột
   - **Phân trang**: Dùng các nút phân trang

### Xóa dữ liệu

Click **Xóa dữ liệu** để xóa dữ liệu đã lưu trong storage.

## Cấu hình mở rộng (Options)

Để thay đổi cách hoạt động khi click icon extension:

1. Chuột phải vào icon extension → Chọn **Options**
2. Hoặc vào `chrome://extensions/`, tìm extension, click **Extension options**

Các tùy chọn:
- **Download immediately**: Click icon sẽ tải ngay file Excel
- **View popup** (mặc định): Click icon mở popup để xem dữ liệu

## Troubleshooting

### Content script không chạy

Kiểm tra:
1. Đã bật Developer mode trong `chrome://extensions/`
2. Đã load đúng thư mục gốc của project
3. URL trang web có khớp với `host_permissions` trong manifest.json

### Export không tải file

Kiểm tra:
1. Đã click "Scrape Data" trước khi Export
2. Trang có dữ liệu sinh viên (.studentSeparator elements tồn tại)
3. Mở DevTools (F12) → Console để xem log lỗi

### Extension bị lỗi sau khi reload

Xóa extension và load lại:
1. Vào `chrome://extensions/`
2. Click biểu tượng thùng rác để xóa
3. Load unpacked lại từ đầu

## File mẫu (Samples)

Project bao gồm các file mẫu trong thư mục `samples/`:

| File | Mô tả |
|------|-------|
| `before-index.html` | Trang danh sách cohort |
| `index.html` | Trang chi tiết PAB |
| `pab_X202500426_20260307.xlsx` | File Excel mẫu xuất ra |

## Cập nhật Extension

Khi có code mới:

1. Vào `chrome://extensions/`
2. Click **Reload** (biểu tượng mũi tên xoay) bên cạnh extension
3. Hoặc xóa và load lại để áp dụng thay đổi lớn

## Gỡ cài đặt

1. Vào `chrome://extensions/`
2. Tìm **PAB Excel Exporter**
3. Click **Remove**

---

## Liên hệ

Nếu gặp vấn đề, vui lòng tạo issue trên GitHub hoặc liên hệ qua email.
