# 🌐 HƯỚNG DẪN DEPLOY LUNG 3D WEB APP LÊN INTERNET

## 📋 Tổng quan

Dự án này cho phép deploy web application lên internet với **link public** để người khác có thể:
- ✅ Truy cập từ bất kỳ đâu
- ✅ Train PCA models với dữ liệu từ máy của bạn
- ✅ Visualize 3D lung meshes
- ✅ Điều khiển PCA sliders realtime

Dữ liệu VTK vẫn được lưu **trên máy local của bạn** - chỉ expose web interface ra internet.

---

## 🚀 PHƯƠNG PHÁP 1: NGROK (KHUYẾN NGHỊ - DỄ NHẤT)

### Bước 1: Cài đặt ngrok

#### 1.1. Download ngrok
```
https://ngrok.com/download
```
Chọn **Windows 64-bit** → Download file `ngrok.zip`

#### 1.2. Giải nén
Giải nén file `ngrok.exe` vào thư mục:
```
E:\3D\3D_Lung\3D_Lung - Copy\Lung_meshes\web_app\
```
(Cùng thư mục với `deploy.bat`)

#### 1.3. Đăng ký tài khoản ngrok (MIỄN PHÍ)
```
https://dashboard.ngrok.com/signup
```

#### 1.4. Lấy authtoken
Sau khi đăng ký, vào:
```
https://dashboard.ngrok.com/get-started/your-authtoken
```
Copy authtoken (dạng: `2abc123XYZ...`)

#### 1.5. Kích hoạt ngrok
Mở PowerShell tại thư mục `web_app` và chạy:
```powershell
.\ngrok.exe authtoken YOUR_TOKEN_HERE
```

### Bước 2: Deploy lên Internet

#### Cách 1: Tự động (Khuyến nghị)
```powershell
.\deploy.bat
```

#### Cách 2: Thủ công
Terminal 1 - Khởi động server:
```powershell
python start_production.py
```

Terminal 2 - Tạo ngrok tunnel:
```powershell
ngrok http 5000
```

### Bước 3: Lấy Public URL

Sau khi chạy `ngrok`, bạn sẽ thấy:
```
Session Status                online
Account                       yourname@email.com
Region                        United States (us)
Forwarding                    https://abc123.ngrok-free.app -> http://localhost:5000
```

**Link public của bạn là:** `https://abc123.ngrok-free.app`

### Bước 4: Chia sẻ link

Gửi link `https://abc123.ngrok-free.app` cho người khác. Họ sẽ:
1. Click vào link
2. Nhấn nút **"Visit Site"** (ngrok security warning - bình thường)
3. Truy cập vào ứng dụng của bạn!

---

## 🔒 BẢO MẬT & LƯU Ý

### ⚠️ Quan trọng

1. **Dữ liệu trên máy bạn:** 
   - Toàn bộ VTK files và models được lưu trên máy của bạn
   - Người khác chỉ xem được qua web interface
   - KHÔNG ai có thể tải xuống dữ liệu thô

2. **Kết nối:**
   - Ngrok tạo encrypted tunnel (HTTPS)
   - Máy bạn PHẢI bật để người khác truy cập
   - Link ngrok sẽ ĐỔI mỗi lần restart (free plan)

3. **Giới hạn Free Plan:**
   - 1 tunnel cùng lúc
   - Link đổi mỗi lần restart
   - Giới hạn 40 requests/minute
   - Session timeout sau 8 giờ

### 🔐 Bật Authentication (Khuyến nghị)

Để bảo vệ app, chỉ cho người có password truy cập:

```powershell
ngrok http 5000 --basic-auth="username:password123"
```

Hoặc sửa file `ngrok.yml`:
```yaml
tunnels:
  lung3d:
    proto: http
    addr: 5000
    auth: "admin:lung3d2025"  # <-- Thêm dòng này
```

---

## 📊 NGROK WEB UI - MONITOR TRAFFIC

Khi ngrok đang chạy, mở:
```
http://localhost:4040
```

Bạn sẽ thấy:
- ✅ Tất cả HTTP requests
- ✅ Request/Response headers & body
- ✅ Timing information
- ✅ Replay requests

Rất hữu ích để debug!

---

## 🎯 PHƯƠNG PHÁP 2: NGROK PAID (LINK CỐ ĐỊNH)

### Nếu bạn nâng cấp lên **ngrok Pro** ($10/tháng):

#### Ưu điểm:
- ✅ Link KHÔNG đổi: `https://lung3d.ngrok.io`
- ✅ Custom domain: `https://lung3d.yourdomain.com`
- ✅ Không giới hạn requests
- ✅ Multiple tunnels

#### Cấu hình:
Sửa `ngrok.yml`:
```yaml
tunnels:
  lung3d:
    proto: http
    addr: 5000
    subdomain: lung3d  # <-- Tên tùy chọn
```

Chạy:
```powershell
ngrok start lung3d
```

Link cố định: `https://lung3d.ngrok.io`

---

## 🌍 PHƯƠNG PHÁP 3: DEPLOY LÊN CLOUD (DÀI HẠN)

Nếu muốn app chạy 24/7 mà không cần giữ máy bật:

### A. Deploy lên Railway.app (MIỄN PHÍ $5 credit/tháng)

```bash
# 1. Install Railway CLI
npm install -g @railway/cli

# 2. Login
railway login

# 3. Init project
railway init

# 4. Deploy
railway up
```

**Lưu ý:** Phải upload dữ liệu VTK lên cloud storage (S3, Google Drive) và sửa đường dẫn.

### B. Deploy lên Render.com (FREE tier)

1. Push code lên GitHub
2. Connect Render.com với GitHub repo
3. Chọn "Web Service"
4. Build command: `pip install -r requirements.txt`
5. Start command: `python start_production.py`

### C. Deploy lên Azure/AWS (PHÍ)

Cần cấu hình VM và upload dữ liệu lên cloud storage.

---

## 🛠️ TROUBLESHOOTING

### Lỗi: "ngrok not found"
**Giải pháp:**
```powershell
# Thêm ngrok vào PATH hoặc copy ngrok.exe vào thư mục web_app
```

### Lỗi: "connection refused"
**Giải pháp:**
```powershell
# Đảm bảo server đang chạy:
python start_production.py
```

### Lỗi: "Too many connections" (ngrok free)
**Giải pháp:**
- Đợi 1 phút để rate limit reset
- Hoặc upgrade lên paid plan

### Lỗi: "Large file upload failed"
**Giải pháp:**
Tăng timeout trong `start_production.py`:
```python
serve(app, host='0.0.0.0', port=5000, channel_timeout=300)  # 5 minutes
```

---

## 📱 TEST DEPLOYMENT

### Checklist kiểm tra:

1. **Local test:**
```powershell
# Terminal 1
python start_production.py

# Terminal 2
curl http://localhost:5000/api/patients
```

2. **Ngrok test:**
```powershell
# Sau khi chạy ngrok
curl https://abc123.ngrok-free.app/api/patients
```

3. **Browser test:**
- Mở link ngrok trên browser
- Kiểm tra Train functionality
- Kiểm tra Visualize functionality
- Test PCA sliders

---

## 💡 BEST PRACTICES

### 1. Security
```python
# Trong app.py, thêm rate limiting
from flask_limiter import Limiter

limiter = Limiter(
    app,
    default_limits=["100 per minute"]
)
```

### 2. Performance
- Compress VTK files trước khi truyền
- Cache PCA models
- Sử dụng CDN cho static files

### 3. Monitoring
- Kiểm tra ngrok web UI: http://localhost:4040
- Log tất cả requests trong `start_production.py`

---

## 📞 SUPPORT

### Ngrok Documentation:
```
https://ngrok.com/docs
```

### Railway Documentation:
```
https://docs.railway.app
```

### Issues?
Check logs trong terminal chạy `start_production.py`

---

## ✅ QUICK START COMMAND

```powershell
# Một lệnh để start everything
cd "E:\3D\3D_Lung\3D_Lung - Copy\Lung_meshes\web_app"
.\deploy.bat
```

🎉 Xong! Copy link ngrok và chia sẻ!

---

## 📊 TÓM TẮT SO SÁNH

| Phương pháp | Chi phí | Link cố định | Độ khó | 24/7 |
|------------|---------|--------------|--------|------|
| ngrok Free | $0 | ❌ | ⭐ | ❌ |
| ngrok Pro | $10/tháng | ✅ | ⭐ | ❌ |
| Railway | $5 credit | ✅ | ⭐⭐ | ✅ |
| Render | $0 | ✅ | ⭐⭐ | ✅ |
| AWS/Azure | ~$20/tháng | ✅ | ⭐⭐⭐⭐ | ✅ |

**Khuyến nghị:** Bắt đầu với **ngrok Free** để test, sau đó nâng cấp nếu cần.
