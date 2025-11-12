# 🔍 HƯỚNG DẪN DEBUG VÀ SỬ DỤNG

## ✅ Kiểm tra Backend đã hoạt động

### Bước 1: Chạy test verification
```bash
cd "e:\3D\3D_Lung\3D_Lung - Copy\Lung_meshes\web_app"
python test_backend.py
```

**Kết quả mong đợi:**
- ✓ mainFolder tồn tại
- ✓ Tìm thấy 5 bệnh nhân (MRI1-MRI5)
- ✓ Đọc được file VTK mẫu
- ✓ (Tùy chọn) Có models đã train

### Bước 2: Khởi động server
```bash
python app.py
```

**Kiểm tra:**
- Dòng "Main folder: E:\3D\3D_Lung\3D_Lung - Copy\Lung_meshes" xuất hiện
- Server chạy tại http://127.0.0.1:5000

### Bước 3: Test API trong trình duyệt

Mở: http://127.0.0.1:5000/debug

**Kết quả mong đợi:**
```json
{
  "patients": ["MRI1", "MRI2", "MRI3", "MRI4", "MRI5"]
}
```

---

## 🎯 Workflow sử dụng

### 1. TRAINING

1. Mở http://127.0.0.1:5000
2. Trong phần "Training Model":
   - **Chọn bệnh nhân**: MRI1, MRI2, MRI3, MRI4, hoặc MRI5
   - **Chọn Phase**: 
     - `Both` - Train cả EndExhalation và EndInhalation (khuyên dùng)
     - `EndExhalation` - Chỉ phase thở ra
     - `EndInhalation` - Chỉ phase thở vào
3. Nhấn **"🚀 Train Model"**
4. Đợi progress bar (có thể mất 1-3 phút)
5. Kết quả hiển thị số PCA components cho mỗi phổi

**Lưu ý:**
- Mỗi bệnh nhân có ~1500 file VTK/phase
- Model được lưu tại: `LungDeformationPCAModels/{patient}/{phase}/`
- Files: `Left_PCAModel.npy`, `Left_Scaler.npy`, `Left_RefMesh.vtk` (tương tự cho Right)

### 2. VISUALIZATION

1. Trong phần "Visualization":
   - **Chọn bệnh nhân**: Phải đã train trước
   - **Chọn Phase**: EndExhalation hoặc EndInhalation
   - **Chế độ hiển thị**:
     - `Full` - Hiển thị cả 2 phổi (xanh lá + xanh dương)
     - `Left` - Chỉ phổi trái (xanh lá)
     - `Right` - Chỉ phổi phải (xanh dương)
2. Nhấn **"📊 Load Model"**
3. Model 3D sẽ xuất hiện trong viewer
4. Sử dụng sliders (PC_1, PC_2, ...) để điều chỉnh hình dạng

### 3. Tương tác 3D

- **Xoay**: Click chuột trái + kéo
- **Pan**: Click chuột phải + kéo (hoặc Shift + Click trái)
- **Zoom**: Cuộn chuột
- **Auto Rotate**: Nút 🔄
- **Reset Camera**: Nút 🎯
- **Screenshot**: Nút 📷

### 4. Sliders (PCA Components)

Mỗi slider đại diện cho 1 Principal Component:
- **PC_1**: Component quan trọng nhất (variance lớn nhất)
- **PC_2, PC_3...**: Components tiếp theo
- Range: ±3 standard deviations
- Giá trị 0 = mesh gốc

**Tip**: Thử từng slider riêng lẻ để hiểu ảnh hưởng của mỗi component

---

## 🐛 Troubleshooting

### Vấn đề 1: Dropdown "Chọn bệnh nhân" trống

**Nguyên nhân**: `mainFolder` sai hoặc dữ liệu không tồn tại

**Giải pháp:**
1. Chạy: `python test_backend.py`
2. Kiểm tra dòng "mainFolder: ..."
3. Nếu sai, sửa trong `lung_backend.py`:
   ```python
   mainFolder = r"E:\3D\3D_Lung\3D_Lung - Copy\Lung_meshes"
   ```
4. Restart server

### Vấn đề 2: "No model loaded" khi visualize

**Nguyên nhân**: Chưa train model

**Giải pháp:**
1. Chọn bệnh nhân trong phần Training
2. Train trước khi visualize

### Vấn đề 3: Training bị lỗi

**Nguyên nhân**: Thiếu file VTK hoặc file bị hỏng

**Giải pháp:**
1. Kiểm tra thư mục: `4DMRI_moving_lung_meshes-master/EndExhalation/{patient}/MovingMRmesh/Left`
2. Phải có ít nhất 1 file .vtk
3. Test đọc file: `python test_backend.py`

### Vấn đề 4: 3D không hiển thị

**Nguyên nhân**: Three.js chưa load hoặc lỗi mesh data

**Giải pháp:**
1. Mở Developer Tools (F12)
2. Xem tab Console
3. Kiểm tra có lỗi Three.js không
4. Test debug page: http://127.0.0.1:5000/debug

### Vấn đề 5: Sliders không có tác dụng

**Nguyên nhân**: Backend không nhận được coefficients

**Giải pháp:**
1. Mở Console (F12)
2. Di chuyển slider và xem logs
3. Kiểm tra request POST /api/update_mesh
4. Nếu có lỗi, xem terminal Python

---

## 📊 Cấu trúc dữ liệu

```
E:\3D\3D_Lung\3D_Lung - Copy\Lung_meshes\
├── 4DMRI_moving_lung_meshes-master/
│   ├── EndExhalation/
│   │   ├── MRI1/
│   │   │   └── MovingMRmesh/
│   │   │       ├── Left/
│   │   │       │   ├── state_0000.vtk
│   │   │       │   ├── state_0001.vtk
│   │   │       │   └── ... (1500 files)
│   │   │       └── Right/
│   │   │           └── ... (1500 files)
│   │   ├── MRI2/...
│   │   └── MRI3/...
│   └── EndInhalation/
│       └── ... (cấu trúc tương tự)
├── LungDeformationPCAModels/  # Được tạo sau training
│   ├── MRI1/
│   │   ├── EndExhalation/
│   │   │   ├── Left_PCAModel.npy
│   │   │   ├── Left_Scaler.npy
│   │   │   ├── Left_RefMesh.vtk
│   │   │   └── Right_* (tương tự)
│   │   └── EndInhalation/
│   │       └── ... (tương tự)
│   └── MRI2/...
└── web_app/
    ├── app.py
    ├── lung_backend.py
    ├── test_backend.py
    ├── templates/
    │   ├── index.html
    │   └── debug.html
    └── static/
        ├── app.js
        └── style.css
```

---

## 🚀 Quick Start (Đầy đủ từ đầu)

```bash
# 1. Kiểm tra backend
cd "e:\3D\3D_Lung\3D_Lung - Copy\Lung_meshes\web_app"
python test_backend.py

# 2. Khởi động server
python app.py

# 3. Mở trình duyệt
# http://127.0.0.1:5000

# 4. Train model cho MRI1
# - Chọn MRI1
# - Phase: Both
# - Click Train

# 5. Visualize
# - Chọn MRI1
# - Phase: EndExhalation
# - Mode: Full
# - Click Load Model

# 6. Điều chỉnh với sliders!
```

---

## 📝 Notes

- **Python version**: 3.13 (không hỗ trợ open3d, dùng VTK thay thế)
- **Browser**: Chrome, Edge, Firefox (cần hỗ trợ WebGL)
- **RAM**: Tối thiểu 4GB (8GB khuyên dùng cho training)
- **Training time**: ~1-3 phút/bệnh nhân (tùy CPU)
- **Model size**: ~2-5MB/bệnh nhân/phase

---

## 🎓 Giải thích kỹ thuật

### PCA (Principal Component Analysis)

- Phân tích biến dạng phổi thành các thành phần độc lập
- Component 1: Biến dạng chính (breathing motion)
- Component 2-5: Biến dạng phụ (local deformations)
- 95% variance được giữ lại

### Deformation Vectors

- Mỗi mesh phase: `P_target = P_reference + V_deformation`
- PCA áp dụng trên tất cả `V_deformation` vectors
- Reconstruction: `V_new = PCA.inverse_transform(coefficients)`

### Visualization

- Three.js: WebGL-based 3D rendering
- BufferGeometry: Hiệu suất cao cho meshes lớn
- OrbitControls: Tương tác camera mượt mà
- Real-time update: Mesh vertices updated khi slider change

---

Có vấn đề? Mở issue hoặc check console logs!
