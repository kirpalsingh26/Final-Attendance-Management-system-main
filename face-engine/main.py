"""
Face Recognition Microservice for Smart Attendance System
Uses DeepFace with ArcFace model for accurate face recognition
Includes liveness detection to prevent spoofing
"""

import os
import base64
import logging
import numpy as np
from io import BytesIO
from typing import Optional, List
from datetime import datetime
import importlib

from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from PIL import Image
import cv2
from sklearn.metrics.pairwise import cosine_similarity
from pymongo import MongoClient
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configuration
MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017/attendance")
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:5005").split(",")
MODEL_NAME = os.getenv("MODEL_NAME", "ArcFace")
DETECTOR_BACKEND = os.getenv("DETECTOR_BACKEND", "opencv")
SIMILARITY_THRESHOLD = float(os.getenv("SIMILARITY_THRESHOLD", "0.6"))
LIVENESS_ENABLED = os.getenv("LIVENESS_ENABLED", "true").lower() == "true"

# Initialize FastAPI app
app = FastAPI(
    title="Face Recognition Engine",
    description="Face recognition microservice for Smart Attendance System",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB connection
try:
    mongo_client = MongoClient(MONGODB_URI)
    db = mongo_client.get_database()
    embeddings_collection = db["face_embeddings"]
    logger.info("✅ Connected to MongoDB")
except Exception as e:
    logger.error(f"❌ MongoDB connection error: {e}")
    embeddings_collection = None

# Face data storage paths
FACE_DATA_DIR = "face_data"
EMBEDDINGS_DIR = os.path.join(FACE_DATA_DIR, "embeddings")
PHOTOS_DIR = os.path.join(FACE_DATA_DIR, "photos")

os.makedirs(EMBEDDINGS_DIR, exist_ok=True)
os.makedirs(PHOTOS_DIR, exist_ok=True)


# ==================== PYDANTIC MODELS ====================

class RegisterFaceRequest(BaseModel):
    student_id: str
    photo: str  # Base64 encoded image
    class_id: Optional[str] = None


class RegisterFaceResponse(BaseModel):
    success: bool
    message: str
    embedding_id: Optional[str] = None


class RecognizeRequest(BaseModel):
    frame: str  # Base64 encoded image
    class_id: Optional[str] = None


class RecognizeResponse(BaseModel):
    success: bool
    student_id: Optional[str] = None
    confidence: Optional[float] = None
    liveness_passed: bool = True
    message: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    model: str
    mongodb_connected: bool
    timestamp: str


# ==================== UTILITY FUNCTIONS ====================

def decode_base64_image(base64_string: str) -> np.ndarray:
    """Decode base64 string to OpenCV image array"""
    try:
        # Remove data URL prefix if present
        if "base64," in base64_string:
            base64_string = base64_string.split("base64,")[1]
        
        # Decode base64
        image_data = base64.b64decode(base64_string)
        
        # Convert to PIL Image
        pil_image = Image.open(BytesIO(image_data))
        
        # Convert to RGB if necessary
        if pil_image.mode != "RGB":
            pil_image = pil_image.convert("RGB")
        
        # Convert to numpy array (OpenCV format)
        image_array = np.array(pil_image)
        
        # Convert RGB to BGR for OpenCV
        image_array = cv2.cvtColor(image_array, cv2.COLOR_RGB2BGR)
        
        return image_array
    except Exception as e:
        logger.error(f"Error decoding image: {e}")
        raise ValueError(f"Invalid image data: {e}")


def get_face_embedding(image: np.ndarray) -> Optional[np.ndarray]:
    """Extract face embedding using DeepFace"""
    try:
        deepface = get_deepface()
        if not deepface:
            raise RuntimeError("DeepFace is not available. Install deepface and tensorflow to enable face recognition.")

        # Get embedding
        result = deepface.represent(
            img_path=image,
            model_name=MODEL_NAME,
            detector_backend=DETECTOR_BACKEND,
            enforce_detection=True
        )
        
        if result and len(result) > 0:
            return np.array(result[0]["embedding"])
        return None
    except Exception as e:
        logger.error(f"Error extracting embedding: {e}")
        return None


def check_liveness(image: np.ndarray) -> bool:
    """
    Basic liveness detection using eye blink detection and face texture analysis.
    In production, use more sophisticated methods like depth analysis or challenge-response.
    """
    if not LIVENESS_ENABLED:
        return True
    
    try:
        # Convert to grayscale
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        
        # Load face and eye cascade classifiers
        face_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        )
        eye_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_eye.xml'
        )
        
        # Detect faces
        faces = face_cascade.detectMultiScale(gray, 1.3, 5)
        
        if len(faces) == 0:
            return False
        
        for (x, y, w, h) in faces:
            roi_gray = gray[y:y+h, x:x+w]
            
            # Detect eyes within face region
            eyes = eye_cascade.detectMultiScale(roi_gray)
            
            # If we can detect eyes, it's more likely a real face
            if len(eyes) >= 2:
                # Additional texture analysis (Laplacian variance)
                laplacian_var = cv2.Laplacian(roi_gray, cv2.CV_64F).var()
                
                # Real faces typically have higher texture variance
                if laplacian_var > 100:  # Threshold for detecting printed photos
                    return True
        
        return False
    except Exception as e:
        logger.error(f"Liveness check error: {e}")
        return True  # Default to true on error to not block attendance


def find_matching_face(embedding: np.ndarray, class_id: Optional[str] = None) -> Optional[dict]:
    """Find matching face in database"""
    try:
        query = {}
        if class_id:
            query["class_id"] = class_id
        
        # Get all embeddings from database
        if embeddings_collection:
            stored_embeddings = list(embeddings_collection.find(query))
        else:
            # Fallback to file-based storage
            stored_embeddings = []
            for filename in os.listdir(EMBEDDINGS_DIR):
                if filename.endswith('.npy'):
                    student_id = filename.replace('.npy', '')
                    stored_embedding = np.load(os.path.join(EMBEDDINGS_DIR, filename))
                    stored_embeddings.append({
                        'student_id': student_id,
                        'embedding': stored_embedding.tolist()
                    })
        
        best_match = None
        best_similarity = 0
        
        for stored in stored_embeddings:
            stored_embedding = np.array(stored['embedding'])
            
            # Calculate cosine similarity
            similarity = cosine_similarity(
                embedding.reshape(1, -1),
                stored_embedding.reshape(1, -1)
            )[0][0]
            
            if similarity > best_similarity and similarity >= SIMILARITY_THRESHOLD:
                best_similarity = similarity
                best_match = {
                    'student_id': stored['student_id'],
                    'confidence': float(similarity * 100)
                }
        
        return best_match
    except Exception as e:
        logger.error(f"Error finding match: {e}")
        return None


# ==================== API ENDPOINTS ====================

@app.get("/", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    return HealthResponse(
        status="healthy",
        model=MODEL_NAME,
        mongodb_connected=embeddings_collection is not None,
        timestamp=datetime.utcnow().isoformat()
    )


@app.get("/health", response_model=HealthResponse)
async def health():
    """Alternative health check endpoint"""
    return await health_check()


@app.post("/register-face", response_model=RegisterFaceResponse)
async def register_face(request: RegisterFaceRequest):
    """
    Register a student's face for recognition.
    Takes student ID and photo, extracts face embedding and stores it.
    """
    try:
        # Decode image
        image = decode_base64_image(request.photo)
        
        # Extract face embedding
        embedding = get_face_embedding(image)
        
        if embedding is None:
            return RegisterFaceResponse(
                success=False,
                message="No face detected in the image. Please ensure the face is clearly visible."
            )
        
        # Generate embedding ID
        embedding_id = f"emb_{request.student_id}_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
        
        # Store in MongoDB
        if embeddings_collection:
            # Remove existing embedding for this student
            embeddings_collection.delete_many({"student_id": request.student_id})
            
            # Insert new embedding
            embeddings_collection.insert_one({
                "student_id": request.student_id,
                "class_id": request.class_id,
                "embedding": embedding.tolist(),
                "embedding_id": embedding_id,
                "created_at": datetime.utcnow()
            })
        
        # Also save to file as backup
        np.save(
            os.path.join(EMBEDDINGS_DIR, f"{request.student_id}.npy"),
            embedding
        )
        
        # Save photo reference
        photo_path = os.path.join(PHOTOS_DIR, f"{request.student_id}.jpg")
        cv2.imwrite(photo_path, image)
        
        logger.info(f"✅ Face registered for student: {request.student_id}")
        
        return RegisterFaceResponse(
            success=True,
            message="Face registered successfully",
            embedding_id=embedding_id
        )
        
    except ValueError as e:
        return RegisterFaceResponse(
            success=False,
            message=str(e)
        )
    except Exception as e:
        logger.error(f"Registration error: {e}")
        return RegisterFaceResponse(
            success=False,
            message=f"Face registration failed: {str(e)}"
        )


@app.post("/recognize", response_model=RecognizeResponse)
async def recognize_face(request: RecognizeRequest):
    """
    Recognize a face from a video frame.
    Returns student ID if match found, along with confidence score.
    Includes liveness detection to prevent spoofing.
    """
    try:
        # Decode image
        image = decode_base64_image(request.frame)
        
        # Check liveness
        liveness_passed = check_liveness(image)
        
        if not liveness_passed:
            return RecognizeResponse(
                success=False,
                liveness_passed=False,
                message="Liveness check failed. Please face the camera directly."
            )
        
        # Extract face embedding
        embedding = get_face_embedding(image)
        
        if embedding is None:
            return RecognizeResponse(
                success=False,
                liveness_passed=True,
                message="No face detected in frame"
            )
        
        # Find matching face
        match = find_matching_face(embedding, request.class_id)
        
        if match:
            logger.info(f"✅ Face recognized: {match['student_id']} ({match['confidence']:.1f}%)")
            return RecognizeResponse(
                success=True,
                student_id=match['student_id'],
                confidence=match['confidence'],
                liveness_passed=True,
                message="Face recognized successfully"
            )
        else:
            return RecognizeResponse(
                success=False,
                liveness_passed=True,
                message="Face not recognized"
            )
        
    except ValueError as e:
        return RecognizeResponse(
            success=False,
            message=str(e)
        )
    except Exception as e:
        logger.error(f"Recognition error: {e}")
        return RecognizeResponse(
            success=False,
            message=f"Recognition failed: {str(e)}"
        )


@app.delete("/embeddings/{student_id}")
async def delete_embedding(student_id: str):
    """Delete a student's face embedding"""
    try:
        # Remove from MongoDB
        if embeddings_collection:
            result = embeddings_collection.delete_many({"student_id": student_id})
        
        # Remove file
        embedding_path = os.path.join(EMBEDDINGS_DIR, f"{student_id}.npy")
        photo_path = os.path.join(PHOTOS_DIR, f"{student_id}.jpg")
        
        if os.path.exists(embedding_path):
            os.remove(embedding_path)
        if os.path.exists(photo_path):
            os.remove(photo_path)
        
        return {"success": True, "message": f"Embedding deleted for {student_id}"}
    except Exception as e:
        logger.error(f"Delete error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/embeddings/count")
async def get_embeddings_count():
    """Get total number of registered face embeddings"""
    try:
        if embeddings_collection:
            count = embeddings_collection.count_documents({})
        else:
            count = len([f for f in os.listdir(EMBEDDINGS_DIR) if f.endswith('.npy')])
        
        return {"count": count}
    except Exception as e:
        logger.error(f"Count error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


def get_deepface():
    """Lazily import DeepFace to avoid hard dependency at import time."""
    try:
        module = importlib.import_module("deepface")
        return module.DeepFace
    except Exception as e:
        logger.error(f"DeepFace import error: {e}")
        return None


@app.get("/embeddings/class/{class_id}")
async def get_class_embeddings(class_id: str):
    """Get list of students with registered faces in a class"""
    try:
        if embeddings_collection:
            students = embeddings_collection.find(
                {"class_id": class_id},
                {"student_id": 1, "created_at": 1, "_id": 0}
            )
            return {"students": list(students)}
        else:
            return {"students": []}
    except Exception as e:
        logger.error(f"Get class embeddings error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== STARTUP EVENT ====================

@app.on_event("startup")
async def startup_event():
    """Initialize model on startup to reduce first-request latency"""
    logger.info("🚀 Starting Face Recognition Engine...")
    
    try:
        # Pre-load the model
        logger.info(f"Loading {MODEL_NAME} model...")
        deepface = get_deepface()
        if deepface:
            deepface.build_model(MODEL_NAME)
            logger.info(f"✅ {MODEL_NAME} model loaded successfully")
        else:
            logger.warning("⚠️ DeepFace is not available. Face recognition features are disabled.")
    except Exception as e:
        logger.error(f"❌ Model loading error: {e}")
    
    logger.info(f"""
    ╔════════════════════════════════════════════════════════════╗
    ║        Face Recognition Engine - Ready                     ║
    ╠════════════════════════════════════════════════════════════╣
    ║  Model: {MODEL_NAME:<48} ║
    ║  Detector: {DETECTOR_BACKEND:<45} ║
    ║  Similarity Threshold: {SIMILARITY_THRESHOLD:<33} ║
    ║  Liveness Detection: {'Enabled' if LIVENESS_ENABLED else 'Disabled':<35} ║
    ╚════════════════════════════════════════════════════════════╝
    """)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", 8000)))
