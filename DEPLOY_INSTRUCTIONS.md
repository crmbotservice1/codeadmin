# Hướng dẫn Cài đặt & Triển khai AgencyFlow

Dưới đây là hướng dẫn chi tiết để triển khai hệ thống lên máy chủ của bạn (VPS, Server riêng, hoặc Cloud như Render/Railway/Heroku).

## 1. Yêu cầu hệ thống

*   **Node.js**: Phiên bản 20.x trở lên
*   **PostgreSQL**: Cơ sở dữ liệu chính
*   **NPM** hoặc **Yarn**: Trình quản lý gói

## 2. Chuẩn bị Cơ sở dữ liệu (PostgreSQL)

Bạn cần tạo một database PostgreSQL và lấy chuỗi kết nối (Connection String).
Cấu trúc chuỗi kết nối:
`postgresql://username:password@host:port/database_name`

Ví dụ: `postgresql://postgres:mysecretpassword@localhost:5432/agency_db`

## 3. Cấu hình Môi trường (.env)

Tạo file `.env` tại thư mục gốc của dự án với nội dung sau:

```env
# Kết nối Database (BẮT BUỘC)
DATABASE_URL=postgresql://username:password@host:port/database_name

# Cổng chạy ứng dụng (Mặc định 5000)
PORT=5000

# Bí mật cho Session (Tạo một chuỗi ngẫu nhiên dài)
SESSION_SECRET=your_super_secret_session_key_change_this
```

## 4. Chạy ứng dụng

Sau khi tải source code về:

1.  **Cài đặt thư viện:**
    ```bash
    npm install
    ```

2.  **Đẩy cấu trúc bảng vào Database:**
    ```bash
    npm run db:push
    ```

3.  **Build ứng dụng (Client & Server):**
    ```bash
    npm run build
    ```

4.  **Khởi chạy:**
    ```bash
    npm start
    ```

Ứng dụng sẽ chạy tại: `http://localhost:5000`

## 5. Tài khoản Admin mặc định

Sau khi khởi chạy, bạn cần đăng ký tài khoản đầu tiên. Tài khoản này nên được set quyền quản lý trong database nếu cần, hoặc bạn có thể chỉnh sửa code seed dữ liệu.

## Lưu ý quan trọng

*   Hệ thống sử dụng **Hash Routing** (`/#/login`) nên tương thích tốt với hầu hết các môi trường hosting static hoặc server.
*   Đảm bảo PostgreSQL cho phép kết nối từ server của bạn.
