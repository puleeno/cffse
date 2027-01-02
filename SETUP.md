# Hướng dẫn thiết lập & triển khai cffse (`cffse.pages.dev`)

Tài liệu này hướng dẫn từng bước từ chạy thử trên máy local đến triển khai bản chạy thật trên **Cloudflare Pages** tại `https://cffse.pages.dev` với đầy đủ binding **D1**, **KV**, **R2** và **Pages Functions**.

---

## 1. Yêu cầu trước khi bắt đầu

- **Node.js 22+** và **npm 10+**
- Tài khoản **Cloudflare** (gói miễn phí hỗ trợ đủ D1, KV, R2 và Pages)
- Tài khoản **GitHub** (để kết nối CI/CD tự động build hoặc host thêm trang tài liệu GitHub Pages)

---

## 2. Chạy thử trên máy local (không cần tài khoản Cloudflare)

```bash
git clone https://github.com/puleeno/cffse.git
cd cffse
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.

Ở chế độ local:
- `server.ts` cung cấp stub in-memory cho `/api/d1/site`, `/api/kv`, `/api/r2`, `/api/health` và `/edge/:slug`.
- Trình duyệt đồng bộ dữ liệu vào `localStorage` nên các thay đổi được giữ lại khi reload trang.

---

## 3. Tạo tài nguyên trên Cloudflare

Đăng nhập Wrangler CLI một lần:

```bash
npx wrangler login
```

### Cách A: Tạo nhanh bằng Wrangler CLI (khuyến nghị)

```bash
# 1. Tạo database D1
npx wrangler d1 create cffse-d1

# 2. Tạo namespace KV cho HTML/JSON cache
npx wrangler kv namespace create PAGE_CACHE

# 3. Tạo bucket R2 cho media
npx wrangler r2 bucket create cffse-r2
```

Lưu lại 2 mã ID in ra màn hình:
- `database_id` của D1 (`cffse-d1`)
- `id` của KV (`PAGE_CACHE`)

### Cách B: Tạo trên Cloudflare Dashboard

1. **Account ID**: vào **dash.cloudflare.com** → **Workers & Pages** → **Overview** → copy **Account ID** ở cột bên phải.
2. **D1**: vào **Storage & Databases** → **D1 SQL database** → **Create** → đặt tên `cffse-d1` → copy **Database ID**.
3. **KV**: vào **Storage & Databases** → **KV** → **Create a namespace** → đặt tên `PAGE_CACHE` → copy **ID**.
4. **R2**: vào **R2 Object Storage** → **Create bucket** → đặt tên `cffse-r2`.

---

## 4. Khởi tạo schema database D1

Chạy file `schema.sql` có sẵn trong thư mục gốc:

```bash
npx wrangler d1 execute cffse-d1 --remote --file=schema.sql
```

Kiểm tra các bảng đã được tạo:

```bash
npx wrangler d1 execute cffse-d1 --remote --command="SELECT name FROM sqlite_master WHERE type='table';"
```

Kết quả cần có đủ 4 bảng: `sites`, `pages`, `media`, `deployments`.

---

## 5. Cấu hình `wrangler.toml` (và `.env` nếu cần)

Mở file `wrangler.toml` ở thư mục gốc và thay thế 2 dòng placeholder bằng ID thật vừa tạo:

```toml
name = "cffse"
compatibility_date = "2025-01-01"
pages_build_output_dir = "./dist"

[vars]
SITE_DOMAIN = "cffse.pages.dev"

[[d1_databases]]
binding = "DB"
database_name = "cffse-d1"
database_id = "<DATABASE_ID_CUA_BAN>"

[[kv_namespaces]]
binding = "PAGE_CACHE"
id = "<KV_NAMESPACE_ID_CUA_BAN>"

[[r2_buckets]]
binding = "MEDIA_BUCKET"
bucket_name = "cffse-r2"
```

Nếu lưu biến môi trường ở máy local (tùy chọn), copy từ file mẫu:

```bash
cp .env.example .env
```

```env
PORT=3000
CLOUDFLARE_ACCOUNT_ID=<ACCOUNT_ID>
CLOUDFLARE_D1_DATABASE_ID=<DATABASE_ID>
CLOUDFLARE_KV_NAMESPACE_ID=<KV_NAMESPACE_ID>
CLOUDFLARE_R2_BUCKET=cffse-r2
```

---

## 6. Triển khai lên `https://cffse.pages.dev`

### Cách A: Tự động qua GitHub + Cloudflare Pages (khuyến nghị)

1. Push code lên nhánh `main` của GitHub repository.
2. Vào **Cloudflare Dashboard** → **Workers & Pages** → **Create** → chọn tab **Pages** → **Connect to Git**.
3. Chọn repo `puleeno/cffse`.
4. Điền thông số build:
   - **Project name**: `cffse` *(để có subdomain `cffse.pages.dev`)*
   - **Production branch**: `main`
   - **Framework preset**: `Vite` (hoặc `None`)
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
5. Bấm **Save and Deploy**.
6. Sau khi deploy xong, vào project **`cffse`** → **Settings** → **Bindings** và đảm bảo đã gắn đủ 3 binding (giống `wrangler.toml`):
   - **D1 database**: Variable name `DB` → `cffse-d1`
   - **KV namespace**: Variable name `PAGE_CACHE` → `PAGE_CACHE`
   - **R2 bucket**: Variable name `MEDIA_BUCKET` → `cffse-r2`
7. Vào **Settings** → **Variables and Secrets** → thêm `SITE_DOMAIN = cffse.pages.dev`.
8. Vào tab **Deployments** → **Retry deployment** để binding mới có hiệu lực.

### Cách B: Deploy trực tiếp bằng Wrangler CLI

```bash
npm run lint
npm run build
npx wrangler pages deploy dist --project-name=cffse
```

---

## 7. Kiểm tra sau khi triển khai

1. Mở **`https://cffse.pages.dev/api/health`**
   Kết quả đúng sẽ trả về:
   ```json
   {
     "ok": true,
     "mode": "cloudflare-pages",
     "domain": "cffse.pages.dev",
     "bindings": {
       "d1": true,
       "kv": true,
       "r2": true
     }
   }
   ```
2. Mở **`https://cffse.pages.dev`**, vào **Editor**, chỉnh sửa thử một block rồi bấm **Publish**.
3. Mở **`https://cffse.pages.dev/edge/index`** để kiểm tra HTML đã được cache và phục vụ trực tiếp từ Cloudflare KV.
4. Vào tab **Data** để kiểm tra các bảng D1 và key KV (`page:html:/`, `page:json:/`, `site:template-parts`).

---

## 8. Bảo mật xác thực (`PASETO v4.local` + `bcrypt`)

cffse tích hợp sẵn cơ chế xác thực hiện đại trên cả Node.js lẫn Cloudflare Pages Functions:

- **Lần chạy đầu (`/setup`)**: Nếu chưa có tài khoản thật (chưa có `.data/admin.json` ở local hoặc chưa đặt `ADMIN_EMAIL` / `ADMIN_PASSWORD` hợp lệ tối thiểu 8 ký tự), hệ thống tự chuyển thẳng sang `/setup` để khởi tạo **thông tin website** và **tài khoản quản trị** đầu tiên.
- **Trang đăng nhập rời (`/login`)**: Các route `/admin` và `/editor` tự động chuyển hướng sang `/login?next=/editor` khi chưa đăng nhập.
- **Mã hóa & băm mật khẩu**: Mật khẩu được băm bằng `bcrypt` (cost 12); phiên làm việc mã hóa bằng **PASETO v4.local** (`XChaCha20` + `BLAKE2b-256`, khóa `k4.local`) lưu trong `HttpOnly` cookie (`cffse_paseto`).

| Màn hình khởi tạo (`/setup`) | Trang đăng nhập (`/login`) |
| :---: | :---: |
| ![Màn hình thiết lập lần đầu](docs/screenshots/setup-page.jpg) | ![Trang đăng nhập PASETO v4](docs/screenshots/login-page.jpg) |

Biến môi trường bổ sung trên Cloudflare Pages (**Settings → Variables and Secrets**):

```env
ADMIN_EMAIL=admin@cffse.pages.dev
ADMIN_PASSWORD=<chuoi_mat_khau_>=8_ky_tu_hoac_bcrypt_hash>
PASETO_KEY=<k4.local.base64url_hoac_secret_ngau_nhien>
```

---

## 9. Giao diện các tính năng chính

| Visual Editor (4 Breakpoint + Markdown/HTML) | Master Slider Studio |
| :---: | :---: |
| ![Visual Editor](docs/screenshots/editor-studio.jpg) | ![Master Slider Builder](docs/screenshots/slider-builder.jpg) |

| Menu Builder (Mega Menu & Flyout 3 cấp) | D1 Tables & KV Cache Inspector |
| :---: | :---: |
| ![Menu Builder](docs/screenshots/menu-builder.jpg) | ![Data & KV Inspector](docs/screenshots/data-inspector.jpg) |

---

## 10. Cấu hình SEO & trang tài liệu GitHub Pages

1. Trên GitHub, mở **Settings** → **Pages** → chọn **Source: GitHub Actions**.
2. Workflow `.github/workflows/pages.yml` sẽ tự động publish thư mục `docs/` (kèm toàn bộ thư mục ảnh `docs/screenshots/`) lên `https://puleeno.github.io/cffse/`.
3. Vào **Google Search Console** và **Bing Webmaster Tools**, submit 2 sitemap:
   - App chính: `https://cffse.pages.dev/sitemap.xml`
   - Trang tài liệu: `https://puleeno.github.io/cffse/sitemap.xml`

---

## 11. Khắc phục lỗi thường gặp

| Triệu chứng | Nguyên nhân | Cách xử lý |
| :--- | :--- | :--- |
| `/api/health` trả về `d1: false` hoặc `kv: false` | Chưa gắn binding trên Cloudflare Pages | Kiểm tra **Settings → Bindings**, đặt đúng tên `DB`, `PAGE_CACHE`, `MEDIA_BUCKET` rồi **Retry deployment**. |
| `PUT /api/d1/site` trả lỗi 500 `no such table: sites` | Chưa chạy schema trên D1 remote | Chạy `npx wrangler d1 execute cffse-d1 --remote --file=schema.sql`. |
| `PUT /api/d1/site` trả lỗi 401 | Chưa đăng nhập hoặc cookie `cffse_paseto` hết hạn | Đăng nhập lại tại `/login` rồi lưu hoặc xuất bản. |
| `/edge/index` trả về 404 | KV cache chưa được warm | Mở studio và bấm **Publish** hoặc vào tab **Data → KV cache → Rebuild cache**. |
| Build lỗi trên Cloudflare Pages | Node version cũ | Vào **Settings → Environment variables**, thêm `NODE_VERSION = 22`. |
| Thay đổi `wrangler.toml` không áp dụng | Đã cấu hình binding trên Dashboard | Dashboard ưu tiên hoặc cần redeploy sau khi cập nhật file/binding. |

