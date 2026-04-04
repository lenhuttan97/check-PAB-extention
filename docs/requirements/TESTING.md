# Hướng dẫn Test PAB Excel Exporter Extension

## Bước 1: Reload Extension trong Chrome

1. Mở Chrome, truy cập: `chrome://extensions/`
2. Tìm "PAB Excel Exporter"
3. Click **Reload** (biểu tượng 🔄) để apply thay đổi mới nhất

## Bước 2: Mở trang PAB và kiểm tra

1. Mở trang: **http://127.0.0.1:5500/samples/index.html**
2. Đợi trang load xong (khoảng 2-3 giây)
3. Right-click → **Inspect** → tab **Console**
4. Tìm các log bắt đầu bằng `[PAB Extension]`

## Bước 3: Debug nếu không thấy log

Nếu không thấy log `[PAB Extension]` trong Console:

### Cách 1: Kiểm tra Content Script đã được inject chưa

1. Trong Console, click tab **Elements**
2. Tìm kiếm `studentSeparator` hoặc `xlsx-js-style`
3. Nếu không có → Extension chưa được load đúng

### Cách 2: Kiểm tra Service Worker

1. Vào `chrome://extensions/`
2. Click "Service Worker" link dưới extension (nếu có)
3. Xem Console trong cửa sổ Service Worker

### Cách 3: Xem Errors

1. Trong Console, filter bằng cách click dropdown "Default levels"
2. Chọn hiển thị cả **Errors** và **Warnings**
3. Tìm bất kỳ lỗi nào liên quan đến extension

## Bước 4: Sử dụng Extension

Khi đã thấy log `[PAB Extension] PAB page detected!`:

1. Click icon extension trong Chrome toolbar
2. Popup sẽ hiện ra
3. Click **Scrape Data** để thu thập dữ liệu
4. Click **Export Excel** để tải file

---

## Troubleshooting

### Lỗi: "Cannot read property of undefined"

→ Kiểm tra Console để xem chi tiết lỗi ở dòng nào trong content.js

### Lỗi: "No data found"

→ HTML có thể khác với cấu trúc mà content.js expect

### Lỗi: Extension icon không click được

→ Đảm bảo extension đã được enable và có quyền truy cập

---

**Lưu ý quan trọng:** Mỗi khi thay đổi code trong `src/content/content.js`, cần **Reload extension** trong Chrome (`chrome://extensions/` → click 🔄) để áp dụng thay đổi.