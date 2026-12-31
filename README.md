# Website The Thrive Hub (thethrivehubca.com)

- Website chạy trên Cloudflare, Worker `thethrivehub-website`.
- **Nhánh `cloudflare` là bản đang chạy.** Đẩy commit lên nhánh này là website thật tự cập nhật trong khoảng một phút, không cần deploy tay. Chỉ đẩy lên sau khi Steven đã duyệt bản xem trước.
- Nhánh `main` là bản cũ trên Netlify, không còn dùng cho website.
- Mã nguồn: các file `.html` và `assets/` ở nhánh này. Nếu dựng trang từ nơi khác, lấy bản mới nhất ở đây trước để không làm mất thay đổi (ví dụ nút Đăng nhập trên thanh đầu trang).
- Không xoá hoặc sửa nếu không cần: `src/index.js` (nhận 4 form), `wrangler.jsonc`, `_headers`, `.assetsignore`.
- Xem kết quả deploy: dấu kiểm cạnh commit trên GitHub, hoặc Cloudflare > Workers & Pages > thethrivehub-website > Deployments.
