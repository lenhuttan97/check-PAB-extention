# Yêu cầu Chrome Extension

## Thông tin chung
- **Tên extension**: Data Table Viewer
- **Mô tả**: Xem dữ liệu dạng datatable và export ra file Excel
- **Phiên bản**: 1.0.0

## Tính năng

### 1. Hiển thị DataTable
- Mô tả: Hiển thị dữ liệu dưới dạng bảng với các tính năng:
  - Phân trang (pagination)
  - Sắp xếp cột (sort)
  - Tìm kiếm/lọc (filter)
  - Điều chỉnh độ rộng cột
- Thư viện đề xuất: DataTables (jQuery) hoặc Tabulator
- Luồng hoạt động: 
  1. User click icon extension
  2. Popup hiển thị datatable với dữ liệu đã lưu
  3. User có thể tương tác với bảng

### 2. Export Excel
- Mô tả: Cho phép xuất dữ liệu hiện tại ra file Excel (.xlsx)
- Thư viện đề xuất: SheetJS (xlsx)
- Nút export đặt trong popup
- Luồng hoạt động:
  1. User click nút "Export Excel"
  2. Dữ liệu datatable được export
  3. File Excel được tải về máy

## Permissions cần thiết
- [x] storage - Lưu trữ dữ liệu datatable

## Giao diện (Popup)
- [x] DataTable hiển thị dữ liệu
- [x] Nút "Export Excel"
- [x] (Tùy chọn) Nút thêm dữ liệu mới

## Dữ liệu mẫu (Demo)
```javascript
const sampleData = [
  { id: 1, name: "John Doe", email: "john@example.com", date: "2024-01-01" },
  { id: 2, name: "Jane Smith", email: "jane@example.com", date: "2024-01-02" },
  // ...
];
```

## Cases đặc biệt
- Dữ liệu rỗng: Hiển thị thông báo "Không có dữ liệu"
- Dữ liệu lớn: Sử dụng server-side processing của DataTables

## Cần hỗ trợ thêm
- [x] Xác định nguồn dữ liệu: từ content script scrape trang web

---

## Content Script - Scrape Dữ Liệu Sinh Viên

### Mô tả
Content script chạy trên trang web chứa dữ liệu điểm sinh viên, thu thập và gửi về background/popup.

### Các element cần có trên trang web
- `.courseDetails` - Khối thông tin môn học
- `.studentSeparator` - Dòng chia sinh viên
- `.studentNameId` - Tên và mã sinh viên
- `.outcomeClassifEndorseProfbody` - Outcome và Classification
- `.courseGridDiv` - Ô chứa điểm số

### Logic xử lý
1. **Thu thập course codes**: Regex `/[A-Z]{4}\s\d{4}/` để lấy mã môn học (VD: COMP1000)
2. **Parse từng sinh viên**:
   - Tên: tách từ `.studentNameId` trước `[`
   - ID: extract từ `[(.*?)]`
   - Outcome/Classification: từ `div:nth-child(1)` và `div:nth-child(2)`
   - ASG/HDC: Regex `/(?:ASG|HDC)\s*([\d.]+)/`
   - Điểm các môn: regex `/^\d{1,3}$/` trong `.courseGridDiv`
3. **Gửi dữ liệu về storage** bằng `chrome.storage`

### Lưu ý
- Code hiện tại thiếu phần xuất file (chỉ có `console.clear()`)
- Cần thêm logic download file Excel (dùng SheetJS)

---

## Task Tracking

| ID | Task | Status | Priority |
|----|------|--------|----------|
| 0 | Tích hợp content script scrape dữ liệu sinh viên | completed | high |
| 1 | Setup thư viện DataTables (CDN) trong popup.html | completed | high |
| 2 | Setup thư viện SheetJS (xlsx) trong popup.html | completed | high |
| 3 | Tạo dữ liệu mẫu (sample data) trong popup.js | completed | medium |
| 4 | Khởi tạo DataTable với dữ liệu mẫu | completed | high |
| 5 | Implement chức năng Export Excel | completed | high |
| 6 | Kết nối content script với popup qua storage | completed | high |
| 7 | Test chức năng hiển thị và export | pending | medium |

## Progress
- [ ] 0%
- [x] 10% - Đã tạo cấu trúc cơ bản và ghi nhận yêu cầu
- [x] 20% - Đã ghi nhận logic scrape dữ liệu từ content script
- [x] 80% - Đã implement đầy đủ tính năng DataTable và Export Excel
- [ ] 100% - Hoàn thành
