import { useEffect, useRef, useState } from "react";
import axios from "axios";
import alarmSound from "../assets/alarm.mp3";

export default function Detection() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const alarmRef = useRef(null);

  // Live states
  const [streaming, setStreaming] = useState(false);
  const [status, setStatus] = useState("Waiting...");
  const [score, setScore] = useState(0);

  // Upload states
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadResult, setUploadResult] = useState(null);

  // Initialize alarm once
  useEffect(() => {
    alarmRef.current = new Audio(alarmSound);
    alarmRef.current.loop = true;
  }, []);

  // 🎥 Start Camera
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      setStreaming(true);
      setStatus("Monitoring...");
    } catch (err) {
      alert("Camera access denied!");
    }
  };

  // 📸 Capture Frame (Live Detection)
  const captureFrame = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || video.videoWidth === 0) return;

    const ctx = canvas.getContext("2d");

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg")
    );

    if (!blob) return;

    const formData = new FormData();
    formData.append("image", blob);

    try {
      const response = await axios.post("/api/detect", formData);
      const data = response.data;

      setScore(data.drowsiness_score * 100);
      setStatus(data.alert_level);

      // 🚨 Alarm for Live
      if (data.alert_level === "drowsy") {
        await alarmRef.current.play().catch(() => {});
      } else {
        alarmRef.current.pause();
        alarmRef.current.currentTime = 0;
      }
    } catch (error) {
      console.error("Detection error:", error);
    }
  };

  // 🔄 Monitor every 3 seconds
  useEffect(() => {
    let interval;
    if (streaming) {
      interval = setInterval(captureFrame, 3000);
    }
    return () => clearInterval(interval);
  }, [streaming]);

  // 📁 Upload Image Detection
  const analyseUpload = async () => {
    if (!uploadFile) return alert("Select image first");

    const formData = new FormData();
    formData.append("image", uploadFile);

    try {
      const response = await axios.post("/api/detect", formData);
      setUploadResult(response.data);

      // 🚨 Alarm for Upload
      if (response.data.alert_level === "drowsy") {
        await alarmRef.current.play().catch(() => {});
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert("Backend not connected!");
    }
  };

  return (
    <div className="space-y-8">

      {/* ================= LIVE MONITORING ================= */}
      <div className="glass-card p-6 space-y-4">
        <h2 className="text-xl font-bold gradient-text">
          🎥 Live Detection
        </h2>

        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="rounded-xl w-full border border-gray-700"
        />

        <canvas ref={canvasRef} className="hidden" />

        <button onClick={startCamera} className="btn-gradient">
          Start Monitoring
        </button>

        <div className="mt-4 space-y-3">
          <p><strong>Status:</strong> {status}</p>
          <p><strong>Drowsiness Score:</strong> {score.toFixed(1)}%</p>

          <div className="progress-bar">
            <div
              className={`progress-bar-fill ${
                status === "normal"
                  ? "bg-green-500 glow-green"
                  : status === "warning"
                  ? "bg-orange-500 glow-orange"
                  : "bg-red-500 glow-red"
              }`}
              style={{ width: `${score}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* ================= IMAGE UPLOAD ================= */}
      <div className="glass-card p-6 space-y-4">
        <h2 className="text-xl font-bold gradient-text">
          📁 Upload Image Detection
        </h2>

        <input
          type="file"
          accept="image/*"
          onChange={(e) => setUploadFile(e.target.files[0])}
          className="text-sm"
        />

        <button onClick={analyseUpload} className="btn-gradient">
          Analyse Uploaded Image
        </button>

        {uploadResult && (
          <div className="mt-4 space-y-2">
            <p><strong>Status:</strong> {uploadResult.alert_level}</p>
            <p>
              <strong>Drowsiness Score:</strong>{" "}
              {(uploadResult.drowsiness_score * 100).toFixed(1)}%
            </p>
          </div>
        )}
      </div>

    </div>
  );
}