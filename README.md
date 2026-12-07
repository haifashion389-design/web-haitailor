# HAI Tailor

Chạy `npm install` và `npm run dev` để mở bản phát triển tại `http://127.0.0.1:4173`.

Để triển khai, nhập kho Git vào Vercel. Cấu hình build và định tuyến nằm trong `vercel.json`. Danh mục và ảnh đã chuyển từ ChatGPT Sites nằm trong `vercel-data/` và được dùng để hiển thị website ngay khi triển khai.

Để bật chỉnh sửa danh mục, kết nối một cơ sở dữ liệu Neon Postgres với dự án Vercel và đặt hai biến môi trường Production.

| Biến | Giá trị |
| --- | --- |
| `DATABASE_URL` | Chuỗi kết nối Neon Postgres có quyền tạo và cập nhật bảng trong cơ sở dữ liệu dành riêng cho website |
| `CATALOG_ADMIN_PASSWORD` | Mật khẩu riêng do chủ website đặt |

Triển khai lại, sau đó mở `/admin` và đăng nhập bằng tên `admin` cùng mật khẩu đã đặt. Lần kết nối đầu tiên tạo bảng và nhập danh mục đã chuyển. Những lần triển khai sau giữ các cập nhật lưu trong Postgres.

## Yêu cầu tư vấn

Hai biến quản trị và cơ sở dữ liệu ở trên cũng bật chức năng tiếp nhận yêu cầu. Xem các yêu cầu tại `/admin#yeu-cau-tu-van`.

Để nhận bản sao qua email, xác minh tên miền gửi trong [Resend](https://resend.com/docs/dashboard/domains/introduction) và đặt các biến Production dưới đây trên Vercel.

| Biến | Giá trị |
| --- | --- |
| `RESEND_API_KEY` | Khóa có quyền gửi email từ tên miền đã xác minh |
| `CONSULTATION_EMAIL_FROM` | Địa chỉ gửi thuộc tên miền đã xác minh |
| `CONSULTATION_EMAIL_TO` | Địa chỉ nhận thông báo của cửa hàng |

Mỗi yêu cầu được lưu vào trang quản trị trước khi gửi bản sao qua email. Nếu dịch vụ email không nhận yêu cầu gửi, bấm **Gửi lại email** cạnh yêu cầu đã lưu. Bản phát triển trên máy mô phỏng gửi email bằng dữ liệu thử.
