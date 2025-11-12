from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import sys
import os
import numpy as np
import json

# Import backend helper
from lung_backend import (
    build_model, 
    load_model_assets, 
    mainFolder,
    readVTKMesh
)

app = Flask(__name__, 
            static_folder='static',
            template_folder='templates')
CORS(app)

# Store current model in memory
current_models = {
    "Left": {"pca": None, "scaler": None, "v_template": None, "faces": None},
    "Right": {"pca": None, "scaler": None, "v_template": None, "faces": None}
}

@app.route('/')
def index():
    """Trang chủ"""
    response = app.make_response(render_template('index.html'))
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    return response

@app.route('/debug')
def debug():
    """Trang debug"""
    return render_template('debug.html')

@app.route('/api/patients', methods=['GET'])
def get_patients():
    """Lấy danh sách bệnh nhân"""
    data_dir = os.path.join(mainFolder, "4DMRI_moving_lung_meshes-master", "EndExhalation")
    patients = []
    if os.path.exists(data_dir):
        patients = [d for d in os.listdir(data_dir) 
                   if os.path.isdir(os.path.join(data_dir, d)) and d.startswith('MRI')]
    return jsonify({"patients": sorted(patients)})

@app.route('/api/train', methods=['POST'])
def train_model():
    """
    Train model với parameters từ frontend
    Body: {"patient": "MRI1", "phase": "EndExhalation"/"EndInhalation"/"Both"}
    """
    try:
        data = request.get_json()
        patient = data.get('patient')
        phase = data.get('phase', 'Both')
        
        if not patient:
            return jsonify({"error": "Patient ID is required"}), 400
        
        # Xác định phases cần train
        phases_to_process = []
        if phase == 'Both':
            phases_to_process = ['EndExhalation', 'EndInhalation']
        else:
            phases_to_process = [phase]
        
        results = []
        for ph in phases_to_process:
            # Train Left lung
            n_comp_left = build_model(patient, mainFolder, ph, "Left")
            # Train Right lung
            n_comp_right = build_model(patient, mainFolder, ph, "Right")
            
            results.append({
                "phase": ph,
                "left_components": int(n_comp_left) if n_comp_left is not None else 0,
                "right_components": int(n_comp_right) if n_comp_right is not None else 0
            })
        
        return jsonify({
            "success": True,
            "message": f"Training completed for {patient}",
            "results": results
        })
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/load_model', methods=['POST'])
def load_model():
    """
    Load model đã train để visualize
    Body: {"patient": "MRI1", "phase": "EndExhalation", "mode": "Full/Left/Right"}
    """
    try:
        data = request.get_json()
        patient = data.get('patient')
        phase = data.get('phase', 'EndExhalation')
        mode = data.get('mode', 'Full')
        
        if not patient:
            return jsonify({"error": "Patient ID is required"}), 400
        
        # Clear old models
        current_models["Left"] = {"pca": None, "scaler": None, "v_template": None, "faces": None}
        current_models["Right"] = {"pca": None, "scaler": None, "v_template": None, "faces": None}
        
        response_data = {
            "success": True,
            "patient": patient,
            "phase": phase,
            "mode": mode,
            "sliders_left": [],
            "sliders_right": [],
            "model_info": {
                "left": {},
                "right": {}
            }
        }
        
        # Load Left lung model
        if mode in ['Left', 'Full']:
            pca, scaler, v_template, faces = load_model_assets(patient, phase, "Left")
            current_models["Left"] = {
                "pca": pca,
                "scaler": scaler,
                "v_template": v_template,
                "faces": faces
            }
            n_components = pca.n_components_
            std_devs = np.sqrt(pca.explained_variance_)
            total_variance = float(np.sum(pca.explained_variance_ratio_) * 100)
            
            # Store model info
            response_data["model_info"]["left"] = {
                "n_components": int(n_components),
                "n_vertices": int(v_template.shape[0]),
                "n_faces": int(faces.shape[0]),
                "total_variance_explained": total_variance
            }
            
            # Create slider configs for Left - RIÊNG BIỆT
            for i in range(min(5, int(n_components))):
                variance_explained = float(pca.explained_variance_ratio_[i] * 100)
                response_data["sliders_left"].append({
                    "name": f"PC_{i+1}",
                    "min": float(-3 * float(std_devs[i])),
                    "max": float(3 * float(std_devs[i])),
                    "std_dev": float(std_devs[i]),
                    "variance_explained": variance_explained,
                    "value": 0.0
                })
        
        # Load Right lung model
        if mode in ['Right', 'Full']:
            pca, scaler, v_template, faces = load_model_assets(patient, phase, "Right")
            current_models["Right"] = {
                "pca": pca,
                "scaler": scaler,
                "v_template": v_template,
                "faces": faces
            }
            n_components = pca.n_components_
            std_devs = np.sqrt(pca.explained_variance_)
            total_variance = float(np.sum(pca.explained_variance_ratio_) * 100)
            
            # Store model info
            response_data["model_info"]["right"] = {
                "n_components": int(n_components),
                "n_vertices": int(v_template.shape[0]),
                "n_faces": int(faces.shape[0]),
                "total_variance_explained": total_variance
            }
            
            # Create slider configs for Right - RIÊNG BIỆT
            for i in range(min(5, int(n_components))):
                variance_explained = float(pca.explained_variance_ratio_[i] * 100)
                response_data["sliders_right"].append({
                    "name": f"PC_{i+1}",
                    "min": float(-3 * float(std_devs[i])),
                    "max": float(3 * float(std_devs[i])),
                    "std_dev": float(std_devs[i]),
                    "variance_explained": variance_explained,
                    "value": 0.0
                })
        
        return jsonify(response_data)
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/get_mesh', methods=['GET'])
def get_mesh():
    """
    Lấy mesh data để render trong Three.js
    Params: ?side=Left/Right
    """
    try:
        side = request.args.get('side', 'Left')
        
        if current_models[side]["v_template"] is None:
            return jsonify({"error": f"No {side} model loaded"}), 400
        
        vertices = current_models[side]["v_template"]
        faces = current_models[side]["faces"]
        
        return jsonify({
            "vertices": vertices.flatten().tolist(),
            "faces": faces.flatten().tolist(),
            "side": side
        })
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/update_mesh', methods=['POST'])
def update_mesh():
    """
    Cập nhật mesh với coefficients từ sliders
    Body: {"coefficients": [0.5, -0.3, 0.1, ...], "side": "Left/Right"}
    """
    try:
        data = request.get_json()
        coefficients = np.array(data.get('coefficients', []))
        side = data.get('side', 'Left')
        
        if current_models[side]["pca"] is None:
            return jsonify({"error": f"No {side} model loaded"}), 400
        
        model = current_models[side]
        
        # Extend coefficients to full size
        full_coeffs = np.zeros(model["pca"].n_components_)
        full_coeffs[:len(coefficients)] = coefficients
        
        # Apply PCA inverse transform
        scaled_V = model["pca"].inverse_transform(full_coeffs.reshape(1, -1))
        V_new = model["scaler"].inverse_transform(scaled_V)
        V_new = V_new.reshape(model["v_template"].shape[0], 3)
        
        # Get new vertices
        P_new = model["v_template"] + V_new
        
        return jsonify({
            "vertices": P_new.flatten().tolist(),
            "side": side
        })
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    # Chỉ add thư mục hiện tại vào path để tránh conflict
    import sys
    current_dir = os.path.dirname(os.path.abspath(__file__))
    parent_dir = os.path.dirname(current_dir)
    
    # Remove parent dir if it's in path to avoid conflicts
    if parent_dir in sys.path:
        sys.path.remove(parent_dir)
    
    print("Starting Flask server...")
    print(f"Main folder: {mainFolder}")
    app.run(debug=True, host='127.0.0.1', port=5000)
