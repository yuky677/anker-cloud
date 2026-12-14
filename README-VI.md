# ANKER Cloud Storage

Website lưu trữ cloud cho nhiều tài khoản, giao diện tiếng Việt, tối ưu điện thoại.

## Chức năng trong bản đầu
- Đăng ký / đăng nhập bằng email và mật khẩu.
- Tải lên nhiều tệp (giới hạn cấu hình ban đầu 50 MB/tệp).
- Danh sách tệp, tìm kiếm, phân loại theo hình ảnh/âm nhạc/video/tài liệu.
- Xem trước ảnh, nghe audio, xem video.
- Tải xuống và xóa tệp.
- Mỗi tài khoản chỉ xem/quản lý tệp của chính mình nhờ Row Level Security và Storage policies.
- Bucket riêng tư; đường dẫn xem trước được ký và hết hạn sau 1 giờ.

## Triển khai chỉ bằng điện thoại Android

### 1. Tạo Supabase
1. Mở https://supabase.com trên Chrome, đăng ký/đăng nhập.
2. Tạo project mới tên `anker-cloud`, chọn mật khẩu database mạnh và khu vực gần Việt Nam nếu có.
3. Vào **SQL Editor** > **New query**.
4. Mở tệp `supabase-setup.sql` trong bộ mã nguồn, sao chép toàn bộ nội dung và dán vào SQL Editor, bấm **Run**.
5. Vào **Project Settings** > **API** (hoặc **API Keys**). Sao chép Project URL và publishable key (hoặc anon key cũ). KHÔNG lấy `service_role` / secret key.

### 2. Đưa mã nguồn lên GitHub
1. Đăng nhập https://github.com bằng Chrome và tạo repository mới tên `anker-cloud`.
2. Giải nén ZIP trên điện thoại bằng ứng dụng quản lý tệp.
3. Tải toàn bộ tệp/thư mục trong dự án lên repository. Có thể dùng **Add file > Upload files** trên trang repository; nếu giao diện điện thoại khó thao tác, bật **Trang web cho máy tính** trong Chrome.
4. Đảm bảo `package.json`, `index.html`, `src/`, `supabase-setup.sql` nằm ở thư mục gốc repository.

### 3. Triển khai lên Vercel
1. Mở https://vercel.com và đăng nhập bằng GitHub.
2. Chọn **Add New > Project**, import repository `anker-cloud`.
3. Framework preset: **Vite**; Build command `npm run build`; Output directory `dist`.
4. Mở **Environment Variables**, thêm:
   - `VITE_SUPABASE_URL` = Project URL từ Supabase
   - `VITE_SUPABASE_ANON_KEY` = publishable/anon key từ Supabase
5. Bấm **Deploy**. Khi hoàn tất, Vercel cấp địa chỉ dạng `https://...vercel.app`.

### 4. Cấu hình xác nhận email
Trong Supabase: **Authentication > URL Configuration**.
- Site URL: dán địa chỉ Vercel.
- Redirect URLs: thêm địa chỉ Vercel, ví dụ `https://your-site.vercel.app/**`.
Trong **Authentication > Providers > Email**, quyết định có yêu cầu xác nhận email hay không. Khuyến nghị giữ xác nhận email bật khi website mở đăng ký công khai.

### 5. Cập nhật sau khi thay đổi
Sau khi sửa mã nguồn trên GitHub, Vercel tự build lại. Nếu đổi Environment Variables, vào Vercel Redeploy để áp dụng.

## Lưu ý quan trọng
- Bản khởi đầu giới hạn 50 MB/tệp. Có thể điều chỉnh `file_size_limit` trong SQL và giới hạn của gói Supabase; cần kiểm tra giới hạn gói hiện tại trước khi lưu trữ lớn.
- Dung lượng trong giao diện hiện là tổng dung lượng tệp của tài khoản, chưa phải hạn mức được cấp.
- Chưa có thanh toán, gói dung lượng, quản trị viên, chia sẻ liên kết công khai, khôi phục thùng rác hoặc mã hóa đầu cuối.
- Không đưa service-role key, mật khẩu database hay bất kỳ secret key nào vào frontend/GitHub.
- Dữ liệu lưu trên cloud không thay thế bản sao lưu. Hãy sao lưu tệp quan trọng.
