# Hướng dẫn Cài đặt lên Hosting (Tĩnh)

Ứng dụng này là một ứng dụng **Static React App** (Frontend Only), vì vậy bạn có thể cài đặt nó lên bất kỳ hosting nào hỗ trợ file tĩnh (HTML, CSS, JS) như Vercel, Netlify, Github Pages, hoặc hosting thông thường (cPanel, DirectAdmin) sử dụng Apache/Nginx.

## Bước 1: Lấy file cài đặt

1. Trên giao diện Replit, bạn hãy tìm thư mục `dist`. Đây là thư mục chứa toàn bộ mã nguồn đã được đóng gói.
2. Tải thư mục này về máy tính của bạn (Trên Replit có thể bạn cần dùng tính năng "Download as Zip" cho toàn bộ project rồi giải nén và lấy thư mục `dist`).

## Bước 2: Upload lên Hosting

### Cách 1: Upload lên Hosting thông thường (cPanel/DirectAdmin...)
1. Truy cập vào File Manager (Quản lý tệp tin) trên hosting của bạn.
2. Vào thư mục `public_html` (hoặc thư mục gốc của tên miền).
3. Upload toàn bộ các file và thư mục **bên trong** thư mục `dist` lên đó.
   - Lưu ý: Upload các file `index.html`, `assets/`, `vite.svg`... chứ không phải upload cả thư mục `dist`.
4. Truy cập tên miền của bạn để kiểm tra.

### Cách 2: Upload lên Vercel / Netlify (Khuyên dùng - Miễn phí & Nhanh)
1. Tạo tài khoản Vercel hoặc Netlify.
2. Kéo thả thư mục `dist` vào giao diện deploy của họ.
3. Ứng dụng sẽ chạy ngay lập tức.

## Lưu ý quan trọng về Routing

Ứng dụng này đã được cấu hình sử dụng **Hash Routing** (`/#/dashboard`, `/#/login`) thay vì Browser Routing (`/dashboard`, `/login`). 

**Tại sao?**
Điều này giúp ứng dụng chạy tốt trên các hosting tĩnh thông thường mà không cần cấu hình rewrite URL phức tạp (tránh lỗi 404 khi f5 lại trang).

Nếu bạn thấy đường dẫn có dấu `#` (ví dụ: `domain.com/#/dashboard`), đó là tính năng bình thường và giúp cài đặt dễ dàng hơn.

## Cập nhật thông tin công ty
Sau khi cài đặt xong, bạn có thể đăng nhập bằng tài khoản admin (user: `admin`, pass: `admin`) để vào cấu hình lại tên và logo công ty trong phần cài đặt.
