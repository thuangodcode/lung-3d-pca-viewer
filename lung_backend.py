"""
Backend helper cho web app - không cần open3d
Chỉ sử dụng VTK và numpy
"""
import os
import numpy as np
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler
import vtk

mainFolder = r"E:\3D\3D_Lung\3D_Lung - Copy\Lung_meshes"

def readVTKMesh(vtkFilePath):
    """Đọc file VTK và trả về vertices và faces"""
    if not os.path.isfile(vtkFilePath):
        raise FileNotFoundError(f"File VTK không tồn tại: {vtkFilePath}")
    
    reader = vtk.vtkPolyDataReader()
    reader.SetFileName(vtkFilePath)
    reader.Update()
    polydata = reader.GetOutput()
    
    # Get vertices
    points = polydata.GetPoints()
    num_points = points.GetNumberOfPoints()
    vertices = np.array([points.GetPoint(i) for i in range(num_points)])
    
    # Get faces
    cells = polydata.GetPolys()
    triangles_list = []
    ids = vtk.vtkIdList()
    cells.InitTraversal()
    while cells.GetNextCell(ids):
        if ids.GetNumberOfIds() == 3:
            triangles_list.append([ids.GetId(0), ids.GetId(1), ids.GetId(2)])
    triangles = np.array(triangles_list, dtype=np.int32)
    
    return vertices, triangles

def writeVTKMesh(vtkFilePath, vertices, faces):
    """Ghi file VTK với vertices và faces"""
    polydata = vtk.vtkPolyData()
    
    # Set vertices
    points_vtk = vtk.vtkPoints()
    for v in vertices:
        points_vtk.InsertNextPoint(v)
    polydata.SetPoints(points_vtk)
    
    # Set faces
    triangles_vtk = vtk.vtkCellArray()
    for f in faces:
        triangle = vtk.vtkTriangle()
        triangle.GetPointIds().SetId(0, int(f[0]))
        triangle.GetPointIds().SetId(1, int(f[1]))
        triangle.GetPointIds().SetId(2, int(f[2]))
        triangles_vtk.InsertNextCell(triangle)
    polydata.SetPolys(triangles_vtk)
    
    # Write file
    writer = vtk.vtkPolyDataWriter()
    writer.SetFileName(vtkFilePath)
    writer.SetInputData(polydata)
    writer.Write()

def read_and_flatten_vectors(subjectID, phase_name, lungSide):
    """Đọc dữ liệu của 1 bệnh nhân, 1 phase, 1 bên phổi"""
    print(f"--- Đang đọc dữ liệu: {subjectID} / {phase_name} / {lungSide} ---")
    allDeformationVectors = []
    
    dataRoot = os.path.join(mainFolder, "4DMRI_moving_lung_meshes-master", phase_name)
    movingMeshDir = os.path.join(dataRoot, subjectID, "MovingMRmesh", lungSide)
    
    if not os.path.isdir(movingMeshDir):
        print(f"\tCẢNH BÁO: Không tìm thấy thư mục: {movingMeshDir}")
        return np.array([]), None, None

    allPhaseFiles = sorted([f for f in os.listdir(movingMeshDir) if f.endswith('.vtk')])
    if not allPhaseFiles:
        print(f"\tCẢNH BÁO: Không có file .vtk nào")
        return np.array([]), None, None

    refMeshPath = os.path.join(movingMeshDir, allPhaseFiles[0])
    print(f"\tSử dụng file tham chiếu: {allPhaseFiles[0]}")
    
    P_ref, templateFaces = readVTKMesh(refMeshPath)
    
    for i, phaseFile in enumerate(allPhaseFiles):
        targetMeshPath = os.path.join(movingMeshDir, phaseFile)
        P_target, _ = readVTKMesh(targetMeshPath)
        
        if P_target.shape[0] != P_ref.shape[0]:
            print(f"\tLỖI: Số đỉnh không khớp. Bỏ qua file {phaseFile}")
            continue

        V = P_target - P_ref
        allDeformationVectors.append(V.flatten())
        
        # Progress bar
        percent = (i + 1) / len(allPhaseFiles) * 100
        print(f"\rProgress: {percent:.1f}%", end='')
    
    print()  # New line
    
    if not allDeformationVectors:
        return np.array([]), None, None
    
    return np.array(allDeformationVectors), P_ref, templateFaces

def build_model(subjectID, mainFolder, phase_name, lungSide):
    """Xây dựng và lưu mô hình PCA"""
    print(f"\n--- Bắt đầu xây dựng model: {subjectID} / {phase_name} / {lungSide} ---")

    trainingXData, P_ref_vertices, template_faces = read_and_flatten_vectors(subjectID, phase_name, lungSide)
    
    if trainingXData.shape[0] == 0:
        print(f"\tLỖI: Không tìm thấy dữ liệu. Bỏ qua.")
        return None
    
    print(f"\tHoàn thành đọc. Tổng số mẫu (pha): {trainingXData.shape[0]}")

    outputDir = os.path.join(mainFolder, "LungDeformationPCAModels", subjectID, phase_name)
    os.makedirs(outputDir, exist_ok=True)
    
    print("Bắt đầu chuẩn hóa và huấn luyện PCA...")
    scaler = StandardScaler()
    trainingXDataScaled = scaler.fit_transform(trainingXData)
    pca = PCA(n_components=0.95) 
    pca.fit(trainingXDataScaled)
    print(f"\tHuấn luyện hoàn tất. Số PC được chọn: {pca.n_components_}")

    model_filename = f"{lungSide}_PCAModel.npy"
    scaler_filename = f"{lungSide}_Scaler.npy"
    ref_mesh_filename = f"{lungSide}_RefMesh.vtk"
    
    np.save(os.path.join(outputDir, model_filename), pca, allow_pickle=True)
    np.save(os.path.join(outputDir, scaler_filename), scaler, allow_pickle=True)
    
    print(f"\tĐang lưu mesh tham chiếu (với {P_ref_vertices.shape[0]} đỉnh, {template_faces.shape[0]} mặt)...")
    writeVTKMesh(os.path.join(outputDir, ref_mesh_filename), P_ref_vertices, template_faces)

    print(f"--- Đã lưu thành công model và mesh tham chiếu tại: {outputDir} ---")
    return pca.n_components_

def load_model_assets(patient_id, phase_name, lungSide):
    """Tải 1 bộ model (PCA, Scaler, RefMesh)"""
    print(f"Đang tải assets: {patient_id} / {phase_name} / {lungSide}...")
    model_dir = os.path.join(mainFolder, "LungDeformationPCAModels", patient_id, phase_name)
    
    pca_path = os.path.join(model_dir, f"{lungSide}_PCAModel.npy")
    pca = np.load(pca_path, allow_pickle=True).item()
    
    scaler_path = os.path.join(model_dir, f"{lungSide}_Scaler.npy")
    scaler = np.load(scaler_path, allow_pickle=True).item()
    
    ref_mesh_path = os.path.join(model_dir, f"{lungSide}_RefMesh.vtk")
    v_template, faces = readVTKMesh(ref_mesh_path)
    
    print(f"\t...Tải thành công {lungSide}")
    return pca, scaler, v_template, faces
