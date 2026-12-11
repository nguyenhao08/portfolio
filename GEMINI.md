# Antigravity Working Memory — Võ Nguyên Hào Portfolio & CV

Tài liệu này là bộ nhớ làm việc chuẩn của Antigravity cho repository `nguyenhao08/portfolio`. Mọi chỉnh sửa giao diện, nội dung và kiến trúc phải tuân thủ đồng bộ với `CLAUDE.md`, `DESIGN.md`, `PRODUCT.md`, `docs/antislop.md` và cấu trúc dữ liệu thực tế trong `cv_data.json`.

---

## 1. Tổng quan Sản phẩm & Nguyên tắc Nội dung (`PRODUCT.md`)

- **Chủ thể hồ sơ:** **Võ Nguyên Hào** (luôn viết **"Nguyên"** không dấu ngã, tuyệt đối không viết "Nguyễn").
- **Định vị:** `Enterprise Pre-Sales & Solution Consulting` (`BOD Sales Assistant | Business Development | Enterprise Solutions`) tại **Arito Solutions**. Nền tảng Kỹ sư Công nghệ Phần mềm làm ở mảng kinh doanh giải pháp B2B (ERP, e-Procurement, WMS, Bank APIs, SSO SAML 2.0, eKYC) và từng là PM dẫn dắt dự án chứng nhận ISO/IEC 27001:2022.
- **Nền tảng & Triển khai:** Web tĩnh thuần (HTML/CSS viết tay + native ES modules, không build step, không package manager, không test runner). Triển khai qua GitHub Pages (classic Jekyll build từ nhánh `main`) -> `https://nguyenhao08.github.io/portfolio/`. Toàn bộ nội dung và UI copy dùng tiếng Việt.
- **Đối tượng đọc:** Nhà tuyển dụng (Recruiter, HR, Hiring Manager) tuyển vị trí Pre-Sales / Solution Consultant / BD tại doanh nghiệp phần mềm B2B/ERP ở Việt Nam; thường mở link lạnh trên điện thoại hoặc tải bản CV A4 2 trang để lưu vào ATS / chuyển tiếp quản lý.
- **Cam kết trung thực & thương hiệu:**
  - **Tách bạch 2 thông tin ISO 27001:2022:** (1) Vai trò PM dẫn dắt dự án chứng nhận ISO/IEC 27001:2022 của công ty Arito, và (2) Chứng chỉ đào tạo cá nhân KNA ("Nhận thức chung & Đánh giá viên nội bộ ISMS", mã `KAT259070013`). Tuyệt đối không gộp chung hai ý này trong copy hoặc nhãn nút.
  - **Bằng chứng thay cho tính từ (Evidence over Claims):** Chỉ dùng tên khách hàng, tích hợp thực tế và số liệu có trong `cv_data.json`. Không bịa đặt testimonials, người tham chiếu, ảnh chụp dự án hay số liệu không tồn tại trong dữ liệu.
  - **Copy & Ký tự:** Không dùng dấu gạch ngang dài (`—` / em dash) trong UI copy. Không dùng từ ngữ AI sáo rỗng.
  - **Tính bền vững bố cục:** Hào tự chỉnh sửa nội dung qua `admin.html`, nên mọi layout phải chịu được tiêu đề dài, số lượng dự án/kinh nghiệm/metrics thay đổi hoặc trường tùy chọn bị trống.

---

## 2. Chạy Local & Kiểm thử

Vì các trang dùng ES modules và `fetch('cv_data.json')`, mở trực tiếp bằng `file://` sẽ không chạy. Phục vụ thư mục gốc repo:

```bash
python3 -m http.server 5180 --bind 127.0.0.1
```

- Mở `http://127.0.0.1:5180/` (kiểm tra viewport desktop `1440px`, mobile `390px` trên trình duyệt thật).
- Xem trước bản nháp từ Admin: `/?preview=1` và `/cv.html?preview=1`.
- Bản in CV (`cv.html`): kiểm tra print preview (hoặc headless Chrome `--print-to-pdf`), phải giữ gọn trong **2 trang A4**.

---

## 3. Kiến trúc Dự án & Luồng Render Động (`CLAUDE.md`)

### 3.1. Các trang chính (tại thư mục gốc repo)
- `index.html` — Trang Portfolio chính (render bởi `assets/js/render-portfolio.js`). File `portfolio.html` chỉ là trang chuyển hướng cho các link cũ.
- `cv.html` — Bản CV khổ A4 in ấn (render bởi `assets/js/render-cv.js`, style tại `assets/css/cv.css`). Toàn bộ kích thước dùng `rem` để scale theo `:root` khi in.
- `admin.html` — Trình biên tập nội dung (`assets/js/admin.js`, `assets/js/github.js`), gắn `noindex, nofollow`, không đặt link từ các trang công khai.

### 3.2. Dữ liệu Single Source of Truth (`cv_data.json`) & Data Flow
- **`cv_data.json`** chứa toàn bộ nội dung hồ sơ (HTML chỉ giữ bộ khung chrome; ngoại lệ `<head>` meta/OG/JSON-LD trong `index.html` và `cv.html` lặp lại tên & chức danh cho crawler nên phải cập nhật song song khi thay đổi):
  - `profile`: `name`, `avatar`, `initials`, `title`, `subTitle`, `headline?`, `company`, `summary`, `contact { location, phone, email, linkedin }`, `education { degree, school, details, english }`, `certifications[] { name, organization, course, code, image, pdf }`, `metrics[] { number, label, highlight? }`, `skills[] { title, desc, icon, highlight? }`.
  - `experiences[]`: `id`, `role`, `company`, `period`, `active`, `hasCert?`, `duties[]`.
  - `projects[]`: `id`, `client`, `domain`, `logo`, `featured`, `description`, `tags[]`.
- **`assets/js/data.js`:**
  - `loadCvData()` chỉ đọc file `cv_data.json` đã publish trên các trang công khai (không bao giờ đụng vào GitHub token).
  - Khi URL có `?preview`, đọc bản nháp từ `localStorage['cv_data_draft']` + ảnh chờ tải lên trong `localStorage['cv_data_draft_assets']` (phân giải qua `assetUrl()`), hiện thanh preview banner, và tự render lại khi tab Admin lưu nháp qua `onDraftChange()`.
  - `validateCvData()` kiểm tra schema chung cho cả trang công khai lẫn Admin; cần mở rộng hàm này khi thêm trường bắt buộc.
- **`assets/js/admin.js` & `assets/js/github.js`:**
  - Tự động lưu mọi chỉnh sửa vào `cv_data_draft`. Khi bấm "Đăng lên GitHub", upload các ảnh pending trước rồi mới `PUT` file `cv_data.json` (có kiểm tra `baseSha`/`baseText` để cảnh báo tránh ghi đè bản remote).
  - Token chỉ lưu trong `sessionStorage['cvAdminToken']` (tự xóa khi đóng tab); cấu hình repo nằm trong `localStorage['cvAdminConfig']`. `migrateLegacyStorage()` dọn dẹp key cũ tiền-2026-11 (`cv_data_live`, token trong `localStorage`).
  - Vì Admin commit trực tiếp lên `main`, luôn `git pull` trước khi sửa `cv_data.json` từ local.
- **Tự động build CV PDF:** `.github/workflows/cv-pdf.yml` dùng headless Chrome render `cv.html` thành `assets/cv/vo-nguyen-hao-cv.pdf` và tự commit (`chore: rebuild CV PDF`) mỗi khi push làm thay đổi dữ liệu/markup/CSS/JS/font/avatar của CV.

### 3.3. Module dùng chung & Quy chuẩn Code
- **`assets/js/dom.js`:** Xây DOM bằng `h()` (chỉ dùng text node, **tuyệt đối không dùng `innerHTML`**), `icon()`, `safeUrl()`, `avatarImage()`. Không thêm inline event handler `on*`.
- **`assets/js/ui.js`:** Quản lý certificate `<dialog>` (kèm hiệu ứng bay thumbnail -> khung scan), scroll-spy, preview banner, thông báo lỗi tải có nút thử lại, và helper motion (`EASE_OUT`, `reducedMotion()`).
- **Thứ tự nạp CSS:** `assets/css/fonts.css` (font tự host trong `assets/fonts/` hỗ trợ đủ `latin`, `latin-ext`, `vietnamese`) -> `tokens.css` -> `base.css` -> CSS riêng của trang (`portfolio.css` / `cv.css` / `admin.css`).
- **Icon Sprite:** Dùng Lucide SVG sprite tại `assets/icons.svg` dạng `<svg class="icon"><use href="assets/icons.svg#name"/></svg>`. Thêm `<symbol>` khi cần icon mới.
- **Ảnh:** Lưu tại `assets/img/` (`avatar.jpg`, `iso-27001.webp`, `iso-27001.pdf`, logo dự án tại `assets/img/logos/`).
- **Loại trừ khi deploy (`_config.yml`):** Đã exclude `docs/`, `CLAUDE.md`, `GEMINI.md`, `PRODUCT.md`, `DESIGN.md`, `README.md`, `.claude/`, `.impeccable/`, `.github/`. Cần thêm mọi file nội bộ mới vào đây.

---

## 4. Hệ thống Thiết kế: "The Kiln Shelf" & Anti-Slop (`DESIGN.md` & `docs/antislop.md`)

Hệ thống thiết kế hiện hành là **The Kiln Shelf** (Executive/Document Editorial sáng, phong cách sổ gốm men lam trên nền sứ — đã thay thế hoàn toàn các bản Navy tối/Slate cũ).

### 4.1. Bảng màu & Quy tắc Màu sắc
- **Chỉ chế độ sáng (`color-scheme: light`, `theme-color: #e4e3de`):** Không có dark mode, không có nút chuyển đổi theme.
- **The One Glaze Rule:** **Cobalt Glaze (`#2b45b2`)** là màu nhấn có tiếng nói duy nhất (hover `#20348a`, wash `#d8dcef`, chữ trên nền cobalt `#ffffff`). Không thêm màu nhấn thứ hai, không thêm xanh lá trạng thái, không gradient, không glow (ngoại lệ duy nhất là mask mờ mép cuộn ngang trên mobile).
- **Kiln Red (`#9f2a1c`):** Chỉ dùng cho lỗi, thông báo lỗi và trạng thái hover nút xóa trong Admin; không dùng trang trí.
- **The Tonal Layer Rule (4 tầng phẳng sáng dần):**
  - Ground (nền trang/rail): `#e4e3de`
  - Sheet (panel/readout/strip/ledger/dialog): `#efeeea`
  - Sheet-2 (project record/input/tag/item): `#f7f6f3`
  - Paper (tờ CV/ảnh chứng chỉ): `#ffffff`
- **Màu chữ & Đường kẻ:** Ink `#1b2040`, Body Ink `#33395a`, Muted Ink `#525870`; Hairline Rule `rgba(43, 69, 178, 0.28)` và Strong Rule `rgba(43, 69, 178, 0.6)`.

### 4.2. Hệ thống Typography (Tự host trong `assets/fonts/`)
- **Display:** `Archivo` (variable width) — **The Two Widths Rule:** chỉ dùng độ rộng `66%` (`'wdth' 66`, weight `800`) cho tiêu đề chính/section và `76%` (`'wdth' 76`, weight `700`/`800`) cho figures & titles. Chữ in hoa chỉ dùng cho name mark (rail, tên CV, tiêu đề Admin).
- **Body & Labels:** `Be Vietnam Pro` (hỗ trợ đầy đủ dấu tiếng Việt, bật `tnum`). Nhãn dùng **sentence case** (`12px`, `600`, không in hoa, không kéo giãn chữ).
- **Mono (`JetBrains Mono`) — The Codes-Only Mono Rule:** Chỉ dùng cho giai đoạn thời gian, mã chứng chỉ, thẻ hệ thống (system tags), input kỹ thuật/JSON trong Admin. Tuyệt đối không dùng cho heading, label hay số liệu readout.
- **The Twelve Floor Rule & The Ramp Rule:** Không có chữ nào nhỏ hơn `0.75rem` (`12px`) trên cả màn hình lẫn bản in CV; tuân thủ thang kích thước chuẩn (`0.75`, `0.875`, `1`, `1.125`, `1.5rem` và các clamp display/headline/figure).

### 4.3. Hình khối, Chiều sâu, Thành phần & Chuyển động
- **The Square Ware Rule:** `border-radius: 0px` trên toàn bộ hệ thống (nút, ô nhập, tag, avatar, panel, dialog, focus ring).
- **The Flat Shelf Rule:** Không đổ bóng lên panel, cell hay nút; chỉ các lớp nổi thực sự (`<dialog>` và toast) có một bóng đổ đơn xuống dưới.
- **The Rem Sheet Rule:** Mọi kích thước trên `cv.html` dùng `rem` để bản in A4 tự co giãn đồng bộ từ `:root` (`12px`, lề `12mm`).
- **Thành phần đặc trưng của Portfolio:**
  - Shell 2 cột: Left Rail cố định `248px` (dưới `960px` chuyển thành top bar trượt ẩn/hiện khi cuộn) + cột chính tối đa `1280px`.
  - Hero: H1 là tên, dưới là `profile.headline` (mỗi câu một dòng), vai trò, dòng thông tin tự tính thâm niên qua `tenureSince()`, tóm tắt, nút hành động, nút Certificate Proof 1 dòng, bên cạnh lưới Readout Ledger 2x2.
  - Project Strip (`#projectStrip`): ARIA tablist các ô dự án có con trỏ cobalt trượt, điều khiển 1 bảng Record chi tiết bên dưới. Con số mỗi ô lấy từ tag đầu tiên bắt đầu bằng chữ số (`projectFigure()`), nếu không có thì lấy tag hệ thống đầu tiên khác domain — không tự bịa số liệu.
  - Capabilities dạng Ledger Cells kẻ hairline (mọi ô bình đẳng, không nổi bật riêng lẻ); Kinh nghiệm dạng Log Rows kẻ ngang với dấu gạch đầu dòng hairline 10px; Liên hệ/Chứng chỉ dạng Definition Rows (có nút "Chép" cho email/SĐT).
- **The Settle Rule (Chuyển động):** Dùng WAAPI với một đường cong expo-out duy nhất (`cubic-bezier(0.16, 1, 0.3, 1)`), thời lượng `140–460ms`, chỉ phản hồi hành động người đọc, không nảy, không lặp, không chạy hiệu ứng khi tải trang; luôn kiểm tra `reducedMotion()` (bỏ dịch chuyển, giữ phản hồi màu/opacity).
- **Kiểm soát Anti-Slop & Impeccable:** Áp dụng bộ tiêu chí `R-01`…`R-38` trong `docs/antislop.md` và bộ skill Impeccable (`.claude/skills/impeccable`, cấu hình `.impeccable/config.json`, bản thiết kế `.impeccable/design.json`, surface contract `.impeccable/surfaces/index-html.md`). Tuyệt đối cấm vá UI/CSS bằng script thay chuỗi ngoài mã nguồn (`R-33`).

---

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, or code comments work, read `docs/antislop.md` (core) and then the skill for the task:
- Core Rules & Quality Gates: `docs/antislop.md` / `.gemini/skills/antislop/SKILL.md`

Before starting, follow the core's "Two Usage Modes" section in strict order: explicit session instruction first, then global preference, then ask. A session instruction always wins. For a resolved mode, say `antislop active: <mode> (session override).` or `antislop active: <mode> (global preference).` once before presenting findings or making edits, using the actual mode and source.
<!-- antislop:end -->
