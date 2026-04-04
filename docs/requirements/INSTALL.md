# Cách cài đặt Chrome Extension

## Bước 1: Mở trang quản lý extensions
1. Mở Google Chrome
2. Nhập vào thanh địa chỉ: `chrome://extensions/`
3. Bật **Developer mode** (Chế độ nhà phát triển) góc phải trên cùng

## Bước 2: Load extension
1. Click nút **Load unpacked** (Tải unpacked)
2. Chọn thư mục chứa extension: `/Users/tanle/Documents/Projects/check-PAB`
3. Extension sẽ xuất hiện trong danh sách

## Bước 3: Sử dụng

### Thu thập dữ liệu
1. Truy cập trang web chứa dữ liệu sinh viên (có các element `.studentSeparator`, `.courseDetails`, ...)
2. Mở DevTools (F12) → Tab Console
3. Paste đoạn code sau để load content script:
   ```javascript
   // Tạo script element
   const script = document.createElement('script');
   script.src = 'chrome-extension://[EXTENSION_ID]/src/content/content.js';
   document.head.appendChild(script);
   ```
   Hoặc đơn giản hơn, refresh trang - content script sẽ tự chạy nếu được cấu hình đúng trong manifest

### Xem dữ liệu và Export
1. Click icon extension trên thanh công cụ Chrome
2. Popup hiển thị DataTable với dữ liệu đã scrape
3. Sử dụng các tính năng:
   - **Tìm kiếm**: ô search trên bảng
   - **Sắp xếp**: click vào tiêu đề cột
   - **Phân trang**: dùng các nút phân trang bên dưới bảng
4. Click **Export Excel** để tải file .xlsx

## Lưu ý
- Extension ID sẽ thay đổi mỗi lần load lại
- Nếu content script không chạy, có thể cần cấu hình lại `matches` trong manifest.json cho đúng URL của trang web
