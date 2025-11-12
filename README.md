# Lung 3D Model Viewer - Web Application

Giao diện web để huấn luyện và trực quan hóa mô hình phổi 3D sử dụng PCA.

## 📋 Yêu cầu hệ thống

- Python 3.8+
- Các thư viện trong `requirements.txt`
- Dữ liệu phổi trong thư mục `4DMRI_moving_lung_meshes-master`

## 🚀 Cài đặt

1. **Cài đặt các dependencies:**
```bash
pip install -r requirements.txt
```

2. **Kiểm tra đường dẫn trong `app.py`:**
Đảm bảo biến `mainFolder` trong file `Full_lung.py` trỏ đúng đến thư mục dữ liệu.

3. **Chạy server:**
```bash
python app.py
```

4. **Mở trình duyệt:**
Truy cập: `http://localhost:5000`

## 📁 Cấu trúc thư mục

```
web_app/
├── app.py                 # Flask backend server
├── requirements.txt       # Python dependencies
├── templates/
│   └── index.html        # Giao diện HTML chính
└── static/
    ├── style.css         # CSS styling
    └── app.js            # JavaScript logic + Three.js
```

## 🎯 Hướng dẫn sử dụng

### 1. Training Model

1. Chọn bệnh nhân từ dropdown (VD: MRI1, MRI2, ...)
2. Chọn Phase:
   - **Both**: Train cả EndExhalation và EndInhalation
   - **EndExhalation**: Chỉ train giai đoạn thở ra
   - **EndInhalation**: Chỉ train giai đoạn thở vào
3. Nhấn **"🚀 Train Model"**
4. Đợi quá trình training hoàn tất
5. Kết quả sẽ hiển thị số lượng PCA components cho mỗi phổi

### 2. Visualization

1. Chọn bệnh nhân đã train
2. Chọn Phase (EndExhalation/EndInhalation)
3. Chọn chế độ hiển thị:
   - **Full**: Hiển thị cả 2 phổi
   - **Left**: Chỉ phổi trái
   - **Right**: Chỉ phổi phải
4. Nhấn **"📊 Load Model"**
5. Model 3D sẽ được render trong viewer
6. Sử dụng các thanh trượt (sliders) để điều chỉnh hình dạng phổi theo các PC

### 3. Điều khiển 3D Viewer

- **Xoay**: Click chuột trái và kéo
- **Pan**: Click chuột phải và kéo (hoặc Shift + Click trái)
- **Zoom**: Cuộn chuột
- **Auto Rotate**: Nhấn nút 🔄
- **Reset Camera**: Nhấn nút 🎯
- **Screenshot**: Nhấn nút 📷

### 4. PCA Controls (Sliders)

#### **Separate Left/Right Lung Controls**
- Mỗi lá phổi có bộ sliders riêng biệt (2 cột)
- **Left Lung**: Sliders bên trái điều khiển lá phổi trái
- **Right Lung**: Sliders bên phải điều khiển lá phổi phải

#### **Master Sliders**
- Mỗi lá phổi có 1 Master Slider để đồng bộ tất cả PC của lá đó
- **Global Sync**: Checkbox để liên kết 2 Master Sliders của Left và Right

#### **Individual Sliders**
- Mỗi slider đại diện cho 1 Principal Component cụ thể
- Hiển thị **Explained Variance** (% ảnh hưởng của PC đó)
- Range được tính theo ±N standard deviations từ dữ liệu thật
- Kéo slider để thay đổi hình dạng phổi real-time

#### **Controls**
- **Master Slider**: Điều khiển đồng bộ tất cả PC của 1 lá phổi
- **Global Sync**: Đồng bộ cả 2 Master Sliders (Left ⇄ Right)
- **Reset**: Đưa tất cả slider về giá trị 0

## 🔧 API Endpoints

### GET `/api/patients`
Lấy danh sách bệnh nhân

### POST `/api/train`
Train model cho bệnh nhân
```json
{
  "patient": "MRI1",
  "phase": "Both"
}
```

### POST `/api/load_model`
Load model đã train và trả về slider configs cho mỗi lá phổi
```json
{
  "patient": "MRI1",
  "phase": "EndExhalation",
  "mode": "Full"
}
```
Response:
```json
{
  "sliders_left": [
    {
      "pc_index": 0,
      "variance_explained": 0.85,
      "std_dev": 2.5,
      "min": -7.5,
      "max": 7.5
    }
  ],
  "sliders_right": [...],
  "model_info": {
    "left_vertices": 5000,
    "left_faces": 9000,
    "right_vertices": 4800,
    "right_faces": 8500
  }
}
```

### GET `/api/get_mesh?side=Left`
Lấy dữ liệu mesh để render

### POST `/api/update_mesh`
Cập nhật mesh với coefficients mới cho từng lá phổi
```json
{
  "coefficients": {
    "Left": [0.5, -0.3, 0.1, 0.0, 0.0],
    "Right": [0.2, 0.4, -0.1, 0.3, 0.0]
  }
}
```
Response:
```json
{
  "Left": {
    "vertices": [...],
    "faces": [...]
  },
  "Right": {
    "vertices": [...],
    "faces": [...]
  }
}
```

## 🎨 Tính năng

- ✅ Giao diện web hiện đại, responsive (650px control panel)
- ✅ Training model trực tiếp từ web
- ✅ Visualization 3D tương tác với Three.js + Post-processing
- ✅ **Separate sliders cho Left/Right lung với dữ liệu thật**
- ✅ **Master Sliders** để đồng bộ tất cả PC của mỗi lá phổi
- ✅ **Global Sync** để liên kết Left và Right Master Sliders
- ✅ Điều chỉnh real-time với smooth animations
- ✅ Hỗ trợ hiển thị từng phổi hoặc cả hai
- ✅ Hiển thị **Explained Variance**, **Std Dev** cho mỗi PC
- ✅ Auto-rotate, screenshot, reset camera
- ✅ Hiển thị thống kê chi tiết (vertices, faces) cho mỗi lá phổi
- ✅ Bloom effects, advanced materials (MeshPhysicalMaterial)

## 🐛 Troubleshooting

**Lỗi: "No model loaded"**
- Đảm bảo đã chạy Train trước khi Visualize

**Lỗi: "Cannot find patient data"**
- Kiểm tra đường dẫn `mainFolder` trong `Full_lung.py`
- Đảm bảo cấu trúc thư mục dữ liệu đúng

**3D không hiển thị**
- Kiểm tra console của trình duyệt (F12)
- Đảm bảo Three.js đã load (kiểm tra kết nối internet)

## 📝 Notes

- Model được lưu tại: `LungDeformationPCAModels/{patient}/{phase}/`
- Mỗi lần train sẽ ghi đè model cũ
- Sliders range được tính từ dữ liệu thật (±std_dev từ PCA model)
- Mỗi lá phổi có số lượng PC riêng (có thể khác nhau)
- **Left và Right lung** được xử lý hoàn toàn độc lập
- Data files lớn (*.vtk, *.mha, *.npy) không được push lên GitHub

## 👨‍💻 Development

Để phát triển thêm:
- Backend: Sửa `app.py` (Flask endpoints)
- Frontend UI: Sửa `templates/index.html` và `static/style.css`
- 3D Logic: Sửa `static/app.js` (Three.js code)

## 📄 License

Educational purpose - Lung deformation analysis using PCA
