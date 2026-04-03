# TASK-0002-[INFRA] - Code Review Fixes

**Created:** 01/04/2026  
**Status:** completed  
**Priority:** high  
**Scope:** INFRA  
**Related:** [CODE_REVIEW.md](../reports/CODE_REVIEW.md)

---

## Issues from Code Review

| Priority | Issue ID | Description | Severity | Status |
|----------|----------|-------------|----------|--------|
| P0 | #1 | Duplicate message listener (content.js:590-693) | Critical | ✅ Verified |
| P0 | #2 | Undeclared variable currentTabId (content.js:594) | Critical | ✅ Verified |
| P1 | #3 | XSS vulnerability - thiếu escapeHtml (popup.js:178-183) | High | ⏳ Pending |
| P1 | #4 | host_permissions quá rộng (manifest.json) | High | ⏳ Pending |
| P1 | #5 | Content scripts inject mọi trang (manifest.json) | High | ⏳ Pending |
| P1 | #6 | web_accessible_resources expose (manifest.json) | High | ⏳ Pending |
| P2 | #7 | Dead code - buildSchema orphan (popup.js:7-37) | Medium | ⏳ Pending |
| P2 | #8 | buildFileName không validate input | Medium | ⏳ Pending |
| P2 | #9 | console.log leak dữ liệu nhạy cảm | Medium | ⏳ Pending |
| P2 | #10 | Assessment extraction boundary check | Medium | ⏳ Pending |
| P2 | #11 | Background onSuspend không reliable | Medium | ⏳ Pending |
| P2 | #12 | Duplicate message handlers | Medium | ⏳ Pending |
| P2 | #13 | getCourseColLabels logic không nhất quán | Medium | ⏳ Pending |
| P2 | #19 | exportToExcel uses stale data - misleading check | Medium | ⏳ Pending |
| P2 | #20 | IIFE without strict mode (content.js:1-3) | Medium | ⏳ Pending |
| P2 | #21 | Magic Numbers - STAGE_COLORS & COURSE_COLORS hardcoded | Medium | ⏳ Pending |
| P3 | #22 | Performance - nested loops content.js:165-186 | Low | ⏳ Pending |
| P3 | #23 | UI/UX - popup.css fixed width 900px | Low | ⏳ Pending |
| P3 | #24 | UI/UX - overflow-x/y non-standard usage | Low | ⏳ Pending |
| P3 | #14 | Thiếu icon sizes | Low | ⏳ Pending |
| P3 | #15 | Thiếu default_popup trong manifest | Low | ⏳ Pending |
| P3 | #16 | Mixed language comments | Low | ⏳ Pending |
| P3 | #17 | escapeHtml tạo DOM mỗi lần gọi | Low | ⏳ Pending |
| P3 | #18 | Không có error handling cho XLSX | Low | ⏳ Pending |

---

## Phase 1: Critical Fixes (Ngay)

| ID | Subtask | Description | Status |
|----|---------|-------------|--------|
| 1.1 | fix-duplicate-listener | Xóa duplicate code content.js:662-693 | ✅ Verified |
| 1.2 | fix-undeclared-variable | Thêm let currentTabId = null ở đầu IIFE | ✅ Verified |

---

## Phase 2: Security Fixes (Sớm)

| ID | Subtask | Description | Status |
|----|---------|-------------|--------|
| 2.1 | fix-xss-vulnerability | Thêm escapeHtml cho student fields trong popup.js | ⏳ Pending |
| 2.2 | fix-host-permissions | Giới hạn host_permissions vào domain PAB cụ thể | ⏳ Pending |
| 2.3 | fix-content-scripts-match | Giới hạn content_scripts matches | ⏳ Pending |
| 2.4 | fix-web-accessible | Giới hạn hoặc xóa web_accessible_resources | ⏳ Pending |

---

## Phase 3: Medium Priority

| ID | Subtask | Description | Status |
|----|---------|-------------|--------|
| 3.1 | fix-dead-code | Xóa orphan code popup.js:7-37 | ⏳ Pending |
| 3.2 | fix-build-filename | Thêm validation cho boardDate | ⏳ Pending |
| 3.3 | fix-console-log | Xóa hoặc conditional console.log(data) | ⏳ Pending |
| 3.4 | fix-assessment-boundary | Thêm boundary check trong assessment extraction | ⏳ Pending |
| 3.5 | fix-message-handler | Xóa duplicate download handler trong content.js | ⏳ Pending |
| 3.6 | fix-get-course-labels | Sửa getCourseColLabels logic | ⏳ Pending |

---

## Phase 4: Low Priority (Nice to have)

| ID | Subtask | Description | Status |
|----|---------|-------------|--------|
| 4.1 | add-icon-sizes | Thêm 32, 48, 128px icons | ⏳ Pending |
| 4.2 | add-default-popup | Thêm default_popup hoặc cleanup | ⏳ Pending |
| 4.3 | standardize-comments | Chọn 1 ngôn ngữ cho comments | ⏳ Pending |
| 4.4 | optimize-escape-html | Dùng string replacement thay vì DOM | ⏳ Pending |
| 4.5 | add-xlsx-error-handling | Thêm try-catch cho XLSX operations | ⏳ Pending |

---

## Summary

| Phase | Priority | Tasks | Status |
|-------|----------|-------|--------|
| Phase 1 | Critical | 2 | ✅ Done (2/2) |
| Phase 2 | High | 4 | ⏳ Pending |
| Phase 3 | Medium | 6 | ⏳ Pending |
| Phase 4 | Low | 5 | ⏳ Pending |

---

## Notes

- Chi tiết từng issue: xem [CODE_REVIEW.md](../reports/CODE_REVIEW.md)
- Accessibility issues (popup UI): cần review riêng
