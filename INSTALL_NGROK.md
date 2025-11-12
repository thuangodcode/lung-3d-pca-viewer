# 📥 HƯỚNG DẪN CÀI ĐẶT NGROK (CHI TIẾT)

## ⚡ CÁCH 1: DOWNLOAD TRỰC TIẾP (KHUYẾN NGHỊ)

### Bước 1: Download ngrok
Mở trình duyệt và truy cập:
```
https://ngrok.com/download
```

Hoặc download trực tiếp:
```
https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-windows-amd64.zip
```

### Bước 2: Giải nén file
1. Mở file `ngrok-v3-stable-windows-amd64.zip` vừa tải
2. Kéo file `ngrok.exe` vào thư mục:
```
E:\3D\3D_Lung\3D_Lung - Copy\Lung_meshes\web_app\
```

### Bước 3: Kiểm tra
Mở PowerShell tại thư mục `web_app` và chạy:
```powershell
.\ngrok.exe version
```

Nếu thấy output như:
```
ngrok version 3.x.x
```
→ Thành công!

### Bước 4: Đăng ký tài khoản (MIỄN PHÍ)
```
https://dashboard.ngrok.com/signup
```

### Bước 5: Lấy authtoken
Sau khi đăng ký, vào:
```
https://dashboard.ngrok.com/get-started/your-authtoken
```

Copy authtoken (dạng: `2abc123XYZ...`)

### Bước 6: Kích hoạt
```powershell
.\ngrok.exe authtoken YOUR_TOKEN_HERE
```

---

## ⚡ CÁCH 2: DÙNG CHOCOLATEY (TỰ ĐỘNG)

### Bước 1: Cài Chocolatey (nếu chưa có)
Mở PowerShell **với quyền Administrator** và chạy:
```powershell
Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
```

### Bước 2: Cài ngrok
```powershell
choco install ngrok
```

### Bước 3: Verify
```powershell
ngrok version
```

### Bước 4: Authtoken
```powershell
ngrok authtoken YOUR_TOKEN_HERE
```

---

## ⚡ CÁCH 3: DOWNLOAD BẰNG POWERSHELL

### Tự động download và giải nén:
```powershell
# Chạy từng dòng
cd "E:\3D\3D_Lung\3D_Lung - Copy\Lung_meshes\web_app"

# Download
Invoke-WebRequest -Uri "https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-windows-amd64.zip" -OutFile "ngrok.zip"

# Giải nén
Expand-Archive -Path "ngrok.zip" -DestinationPath "." -Force

# Xóa file zip
Remove-Item "ngrok.zip"

# Kiểm tra
.\ngrok.exe version
```

---

## ✅ SAU KHI CÀI XONG

### Test ngrok:
```powershell
.\ngrok.exe version
```

### Kích hoạt với token của bạn:
```powershell
.\ngrok.exe authtoken 35LGuW7A21txQlBd4oPyp8xTlfk_56dxdi7GiMaguvUJKMWqn
```

### Chạy deployment:
```powershell
.\deploy.bat
```

---

## 🐛 TROUBLESHOOTING

### Lỗi: "ngrok.exe is not recognized"
**Nguyên nhân:** File không ở đúng thư mục

**Giải pháp:**
```powershell
# Kiểm tra file có tồn tại
Test-Path ".\ngrok.exe"

# Nếu False → download lại
```

### Lỗi: "Access denied"
**Nguyên nhân:** Windows Defender chặn

**Giải pháp:**
1. Mở Windows Security
2. Virus & threat protection
3. Allow this file: `ngrok.exe`

### Lỗi: "Invalid authtoken"
**Nguyên nhân:** Token sai hoặc hết hạn

**Giải pháp:**
1. Vào https://dashboard.ngrok.com/get-started/your-authtoken
2. Copy token mới
3. Chạy lại lệnh authtoken

---

## 📞 HỖ TRỢ

Nếu gặp vấn đề, check:
- Windows Defender không chặn ngrok.exe
- Đường dẫn thư mục đúng
- Token copy đầy đủ (không có khoảng trắng thừa)

---

## 🎯 QUICK CHECKLIST

- [ ] Download ngrok.zip
- [ ] Giải nén ngrok.exe vào thư mục web_app
- [ ] Chạy `.\ngrok.exe version` → thành công
- [ ] Đăng ký tài khoản ngrok.com
- [ ] Copy authtoken
- [ ] Chạy `.\ngrok.exe authtoken YOUR_TOKEN`
- [ ] Chạy `.\deploy.bat`
- [ ] Nhận được link public: `https://xxxxx.ngrok-free.app`

✅ Xong! Chia sẻ link cho người khác test!
