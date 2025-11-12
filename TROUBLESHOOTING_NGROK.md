# 🚨 LỖI: KHÔNG TẢI ĐƯỢC DATA KHI DÙNG NGROK

## ❌ Triệu chứng
- Giao diện web hiện bình thường
- Nhưng dropdown "Select Patient" trống
- Console log: "No patients found" hoặc "Failed to fetch"
- API requests bị lỗi CORS hoặc connection refused

## ✅ NGUYÊN NHÂN & GIẢI PHÁP

### ⚠️ ĐÃ SỬA XONG

Vấn đề: Frontend đang gọi API tới `http://localhost:5000/api` (máy local)
→ Khi người khác truy cập qua ngrok, browser của họ cố gọi localhost của họ (không có server)

**Đã sửa trong commit này:**
- `static/app.js`: Đổi `API_BASE` từ hardcode sang `window.location.origin/api`
- `templates/debug.html`: Tương tự

### 🔍 Cách hoạt động mới:

```javascript
// CŨ (SAI):
const API_BASE = 'http://localhost:5000/api';

// MỚI (ĐÚNG):
const API_BASE = `${window.location.origin}/api`;
```

**Kết quả:**
- Local: `http://localhost:5000/api` ✅
- Ngrok: `https://abc123.ngrok-free.app/api` ✅
- LAN: `http://192.168.1.100:5000/api` ✅

### 🧪 CÁCH KIỂM TRA

1. **Restart server production:**
```powershell
# Tắt server cũ (Ctrl+C)
python start_production.py
```

2. **Restart ngrok:**
```powershell
# Terminal mới
ngrok http 5000
```

3. **Test trong browser:**
- Mở link ngrok: `https://xxxxx.ngrok-free.app`
- Click "Visit Site" (bỏ qua cảnh báo ngrok)
- Mở Developer Tools (F12) → Console tab
- Reload trang
- Kiểm tra request URL trong Console:

```
GET https://xxxxx.ngrok-free.app/api/patients
```

**Phải thấy ngrok URL**, KHÔNG phải localhost!

### 🔧 NẾU VẪN LỖI

#### A. Kiểm tra CORS headers

Trong Console, xem response headers:
```
access-control-allow-origin: *
```

Nếu thiếu → Sửa `app.py`:
```python
CORS(app, resources={r"/api/*": {"origins": "*"}})
```

#### B. Kiểm tra ngrok security

Ngrok free có thể bị chặn bởi browser security. Test:
```powershell
# Tắt ngrok inspection (bypass security page)
ngrok http 5000 --inspect=false
```

#### C. Kiểm tra network tab

1. F12 → Network tab
2. Reload trang
3. Tìm request `/api/patients`
4. Click vào request
5. Xem:
   - Request URL: Phải là ngrok URL
   - Status Code: 200 (thành công) hoặc 4xx/5xx (lỗi)
   - Response: Data JSON hoặc error message

### 📊 DEBUG CHECKLIST

- [ ] `app.js` có `window.location.origin` (không phải localhost)
- [ ] Server production đang chạy (`python start_production.py`)
- [ ] Ngrok tunnel active (`ngrok http 5000`)
- [ ] Browser console không có CORS errors
- [ ] Network tab: requests đi tới ngrok URL (không phải localhost)
- [ ] Response status = 200
- [ ] Data JSON có `patients` array

### 🎯 QUICK FIX COMMAND

```powershell
# Terminal 1: Production server
cd "E:\3D\3D_Lung\3D_Lung - Copy\Lung_meshes\web_app"
python start_production.py

# Terminal 2: Ngrok tunnel
cd "E:\3D\3D_Lung\3D_Lung - Copy\Lung_meshes\web_app"
ngrok http 5000

# Reload browser với Ctrl+Shift+R (hard refresh)
```

### 💡 GHI CHÚ

**Tại sao dùng `window.location.origin`?**

```javascript
// User truy cập: https://abc123.ngrok-free.app
window.location.origin = "https://abc123.ngrok-free.app"

// API_BASE tự động = "https://abc123.ngrok-free.app/api"
// → Gọi đúng backend qua ngrok tunnel! ✅
```

**Tại sao không hardcode ngrok URL?**

Ngrok free plan → URL đổi mỗi lần restart
→ Phải sửa code mỗi lần? ❌
→ Auto-detect = Không cần sửa! ✅

---

✅ **Sau khi áp dụng fix này, mọi thứ sẽ hoạt động tự động cho cả local và ngrok!**
