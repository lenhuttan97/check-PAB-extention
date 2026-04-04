# PAB Excel Exporter (Grade Checker)

Chrome Extension để scrape dữ liệu điểm sinh viên từ hệ thống PAB và xuất ra file Excel.

## Mô tả

PAB Excel Exporter là một Chrome Extension giúp thu thập và xuất dữ liệu điểm sinh viên một cách nhanh chóng và tiện lợi.

## Tính năng chính

- **Thu thập dữ liệu**: Tự động scrape thông tin sinh viên và điểm số từ trang PAB
- **Hiển thị dữ liệu**: Bảng với phân trang, sắp xếp, tìm kiếm
- **Xuất Excel**: Xuất dữ liệu ra file .xlsx với nhiều sheet

## Tech Stack

| Công nghệ | Mô tả |
|-----------|-------|
| Manifest V3 | Chrome Extension manifest |
| Vanilla JavaScript | Ngôn ngữ chính |
| SheetJS (xlsx) | Thư viện xuất Excel |
| DataTables | Thư viện hiển thị bảng |

## Cài đặt

1. **Clone source code**
   ```bash
   git clone https://github.com/your-repo/check-PAB.git
   ```

2. **Mở Chrome Extensions**
   - Truy cập: `chrome://extensions/`
   - Bật **Developer mode**

3. **Load extension**
   - Click **Load unpacked**
   - Chọn thư mục `check-PAB`

4. **Sử dụng**
   - Truy cập trang PAB
   - Click icon extension để mở popup
   - Click "Scrape Data" để thu thập dữ liệu
   - Click "Export Excel" để tải file Excel

## License

MIT License