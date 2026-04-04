# Documentation Index

## Overview

Chrome Extension để scrape dữ liệu PAB từ trang web và export ra Excel.

---

## Structure

| Folder | Description |
|--------|-------------|
| `requirements/` | Project requirements và installation guide |
| `guides/` | Technical documentation |
| `tasks/` | Task tracking |

---

## Documents

### Requirements

| Document | Description |
|----------|-------------|
| [REQUIREMENTS.md](requirements/REQUIREMENTS.md) | Yêu cầu chi tiết của extension |
| [INSTALL.md](requirements/INSTALL.md) | Hướng dẫn cài đặt Chrome Extension |

### Guides

| Document | Description |
|----------|-------------|
| [excel_mapping_guide.md](guides/excel_mapping_guide.md) | Hướng dẫn xây dựng file Excel từ JSON |
| [field_extraction_guide.md](guides/field_extraction_guide.md) | Hướng dẫn trích xuất dữ liệu từ HTML PAB |

### Reports

| Document | Description |
|----------|-------------|
| [CODE_REVIEW.md](reports/CODE_REVIEW.md) | Code review report |
| [review-feedback.md](reports/review-feedback.md) | Detailed review feedback (April 2026) |

---

## Latest Code Review Summary (April 2026)

### Critical Issues
- **manifest.json** - Overly broad permissions (`<all_urls>`) - should restrict to PAB domain
- **Duplicate handlers** - Download handler exists in both background.js and content.js
- **Missing data validation** - No validation before saving to storage

### Warnings
- Unreliable tab tracking in background.js
- Potential XSS in popup.js (unescaped student info)
- Magic numbers without documentation
- exportToExcel has misleading data check
- Missing strict mode in IIFE

### Suggestions
- Code duplication between background.js and content.js
- Inconsistent error handling (use alert() in popup.js)
- Performance concerns with nested DOM queries
- UI: fixed width 900px may be too wide

**Full details:** [review-feedback.md](reports/review-feedback.md)

---

## Task Tracking

| ID | Task | Status |
|----|------|--------|
| TASK-0001-[INFRA] | Fix PAB Excel Exporter issues | completed |
| TASK-0002-[INFRA] | Code Review Fixes | pending |

Xem chi tiết: [tasks/INDEX.md](tasks/INDEX.md)

---

## Samples

Sample HTML files và Excel output trong thư mục `../samples/`
