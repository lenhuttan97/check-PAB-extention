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

## Latest Code Review Summary (April 2026 - Updated)

### Critical Issues
- **manifest.json** - Overly broad permissions (`<all_urls>`) - should restrict to PAB domain
- **Duplicate handlers** - Download handler exists in both background.js and content.js (#19)
- **Missing data validation** - No validation before saving to storage (#20)
- **Duplicate code** - Lines 662-693 in content.js are orphan code (#1)
- **Undeclared variable** - `currentTabId` in content.js not declared (#2)
- **XSS vulnerability** - Missing escapeHtml in popup.js (#3)

### Warnings
- Unreliable tab tracking in background.js
- Potential XSS in popup.js (unescaped student info)
- Magic numbers without documentation
- exportToExcel has misleading data check
- Missing strict mode in IIFE
- **Event listeners not cleaned up** in popup.js (#22)
- **No input validation** for DOM queries (#21)
- **Hardcoded colors** - no design system (#23)
- **No loading states** for async operations (#24)
- **Unreachable code** - getTabId handler in content.js (#25)

### Suggestions
- Code duplication between background.js and content.js
- Inconsistent error handling (use alert() in popup.js)
- Performance concerns with nested DOM queries
- UI: fixed width 900px may be too wide
- Missing icon sizes (16, 32, 48, 128px)
- Missing default_popup in manifest

**Full details:** [CODE_REVIEW.md](reports/CODE_REVIEW.md)

---

## Issue Tracking Summary

| Severity | Total | Fixed | Pending |
|----------|-------|-------|---------|
| Critical | 5 | 3 | 2 |
| High | 4 | 0 | 4 |
| Medium | 7 | 1 | 6 |
| Warning/Low | 9 | 1 | 8 |

**Recently Fixed:**
- Issue #1: Duplicate message listener in content.js
- Issue #19: Duplicate download handler in background.js
- Issue #25: Unreachable getTabId handler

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
