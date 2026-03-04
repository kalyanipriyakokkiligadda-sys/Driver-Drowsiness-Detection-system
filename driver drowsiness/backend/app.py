"""
DrowseGuard AI - Driver Drowsiness Detection System
Flask Backend with ML-based drowsiness detection
"""

import os
import io
import uuid
import sqlite3
import random
import math
from datetime import datetime, timedelta
from contextlib import contextmanager

import numpy as np
from PIL import Image
from flask import Flask, request, jsonify, g
from flask_cors import CORS

# ─── App Configuration ───────────────────────────────────────────────────────

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "drowsiness.db")

# ─── Database Helpers ─────────────────────────────────────────────────────────

def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA journal_mode=WAL")
    return g.db


@app.teardown_appcontext
def close_db(exception):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    conn = sqlite3.connect(DB_PATH)
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            driver_name TEXT NOT NULL,
            started_at TEXT NOT NULL,
            ended_at TEXT,
            status TEXT DEFAULT 'active'
        );

        CREATE TABLE IF NOT EXISTS detection_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            driver_name TEXT NOT NULL,
            drowsiness_level REAL NOT NULL,
            eye_aspect_ratio REAL NOT NULL,
            yawn_detected INTEGER DEFAULT 0,
            head_pose TEXT DEFAULT 'forward',
            alert_triggered INTEGER DEFAULT 0,
            session_id TEXT,
            FOREIGN KEY (session_id) REFERENCES sessions(id)
        );

        CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON detection_logs(timestamp);
        CREATE INDEX IF NOT EXISTS idx_logs_session ON detection_logs(session_id);
    """)
    conn.commit()
    conn.close()


# ─── ML / Detection Engine ───────────────────────────────────────────────────

class DrowsinessDetector:
    """
    Simulated drowsiness detection using image analysis.
    Computes features from uploaded images (brightness, contrast, edge density)
    and maps them to realistic drowsiness metrics.
    """

    EAR_THRESHOLD = 0.25          # Below this → eyes likely closed
    YAWN_THRESHOLD = 0.6          # Mouth aspect ratio threshold
    DROWSINESS_THRESHOLD = 0.55   # Score above this → drowsy alert

    def __init__(self):
        # Pre-trained weights (simulated logistic-regression-style)
        self.weights = np.array([0.35, -0.25, 0.20, 0.15, 0.05])
        self.bias = 0.12

    # ── image feature extraction ──────────────────────────────────────────

    @staticmethod
    def _extract_features(image: Image.Image) -> dict:
        """Extract meaningful features from a PIL image."""
        img = image.convert("RGB").resize((128, 128))
        arr = np.array(img, dtype=np.float64)

        gray = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]

        brightness = gray.mean() / 255.0
        contrast = gray.std() / 128.0

        # Sobel-like edge magnitude (horizontal + vertical)
        gx = np.abs(np.diff(gray, axis=1)).mean() / 255.0
        gy = np.abs(np.diff(gray, axis=0)).mean() / 255.0
        edge_density = (gx + gy) / 2.0

        # Colour variance (skin-tone detection proxy)
        colour_var = arr.std(axis=(0, 1)).mean() / 128.0

        # Spatial frequency via FFT energy in upper quadrant
        fft = np.fft.fft2(gray)
        fft_shift = np.fft.fftshift(fft)
        h, w = gray.shape
        high_freq_energy = (
            np.abs(fft_shift[: h // 4, :]).mean()
            + np.abs(fft_shift[:, : w // 4]).mean()
        ) / (np.abs(fft_shift).mean() + 1e-8)

        return {
            "brightness": float(brightness),
            "contrast": float(contrast),
            "edge_density": float(edge_density),
            "colour_var": float(colour_var),
            "high_freq_energy": float(min(high_freq_energy, 1.0)),
        }

    # ── Eye Aspect Ratio estimation ───────────────────────────────────────

    def _estimate_ear(self, features: dict) -> float:
        """
        Estimate Eye Aspect Ratio from image features.
        Low brightness + low contrast ≈ closed eyes.
        """
        base_ear = 0.30
        bright_factor = (features["brightness"] - 0.5) * 0.15
        contrast_factor = (features["contrast"] - 0.5) * 0.10
        edge_factor = (features["edge_density"] - 0.3) * 0.08
        ear = base_ear + bright_factor + contrast_factor + edge_factor
        # Add slight noise for realism
        ear += random.gauss(0, 0.015)
        return float(np.clip(ear, 0.10, 0.42))

    # ── Yawn detection estimation ─────────────────────────────────────────

    def _estimate_yawn(self, features: dict) -> tuple:
        """Return (yawn_detected: bool, mouth_ratio: float)."""
        mouth_ratio = 0.35 + (1.0 - features["brightness"]) * 0.25 + random.gauss(0, 0.08)
        mouth_ratio = float(np.clip(mouth_ratio, 0.15, 0.95))
        return mouth_ratio > self.YAWN_THRESHOLD, mouth_ratio

    # ── Head pose estimation ──────────────────────────────────────────────

    @staticmethod
    def _estimate_head_pose(features: dict) -> dict:
        """Estimate pitch/yaw from image spatial features."""
        yaw = (features["colour_var"] - 0.5) * 30 + random.gauss(0, 3)
        pitch = (features["brightness"] - 0.5) * 25 + random.gauss(0, 3)
        yaw = float(np.clip(yaw, -35, 35))
        pitch = float(np.clip(pitch, -30, 30))

        if abs(pitch) > 15:
            direction = "down" if pitch > 0 else "up"
        elif abs(yaw) > 15:
            direction = "right" if yaw > 0 else "left"
        else:
            direction = "forward"

        return {"yaw": round(yaw, 1), "pitch": round(pitch, 1), "direction": direction}

    # ── Main inference ────────────────────────────────────────────────────

    def analyse(self, image: Image.Image) -> dict:
        features = self._extract_features(image)
        x = np.array([
            features["brightness"],
            features["contrast"],
            features["edge_density"],
            features["colour_var"],
            features["high_freq_energy"],
        ])
        logit = float(np.dot(self.weights, x) + self.bias)
        drowsiness_score = 1.0 / (1.0 + math.exp(-logit))  # sigmoid
        # Add realistic variance
        drowsiness_score += random.gauss(0, 0.06)
        drowsiness_score = float(np.clip(drowsiness_score, 0.0, 1.0))

        ear = self._estimate_ear(features)
        yawn_detected, mouth_ratio = self._estimate_yawn(features)
        head_pose = self._estimate_head_pose(features)

        # Compound alert logic
        is_drowsy = (
            drowsiness_score >= self.DROWSINESS_THRESHOLD
            or ear < self.EAR_THRESHOLD
            or (yawn_detected and drowsiness_score > 0.4)
        )

        if drowsiness_score >= 0.60:
            alert_level = "drowsy"
        elif drowsiness_score >= 0.55:
            alert_level = "warning"
        elif drowsiness_score >= 0.35:
            alert_level = "caution"
        else:
            alert_level = "normal"

        return {
            "drowsiness_score": round(drowsiness_score, 4),
            "eye_aspect_ratio": round(ear, 4),
            "is_drowsy": is_drowsy,
            "yawn_detected": yawn_detected,
            "mouth_ratio": round(mouth_ratio, 4),
            "head_pose": head_pose,
            "alert_level": alert_level,
            "features": {k: round(v, 4) for k, v in features.items()},
        }


detector = DrowsinessDetector()

# ─── Seed Data ────────────────────────────────────────────────────────────────

DRIVER_NAMES = ["Alex Johnson", "Maria Garcia", "James Smith", "Priya Patel", "Chen Wei"]
HEAD_POSES = ["forward", "down", "left", "right", "up"]


def seed_data():
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    count = cur.execute("SELECT COUNT(*) FROM detection_logs").fetchone()[0]
    if count > 0:
        conn.close()
        return

    now = datetime.utcnow()
    sessions = []

    for i in range(12):
        sid = str(uuid.uuid4())
        driver = random.choice(DRIVER_NAMES)
        start = now - timedelta(days=random.randint(0, 13), hours=random.randint(0, 12))
        duration_hrs = random.uniform(1, 6)
        end = start + timedelta(hours=duration_hrs)
        status = "completed" if i < 10 else "active"
        ended_at = end.isoformat() if status == "completed" else None
        sessions.append((sid, driver, start.isoformat(), ended_at, status))

    cur.executemany(
        "INSERT INTO sessions (id, driver_name, started_at, ended_at, status) VALUES (?,?,?,?,?)",
        sessions,
    )

    logs = []
    for sid, driver, started_str, ended_str, status in sessions:
        started = datetime.fromisoformat(started_str)
        ended = datetime.fromisoformat(ended_str) if ended_str else now
        num_records = random.randint(20, 45)
        total_seconds = (ended - started).total_seconds()

        for j in range(num_records):
            t = started + timedelta(seconds=random.uniform(0, total_seconds))
            # Simulate increasing drowsiness toward end of session
            progress = (t - started).total_seconds() / max(total_seconds, 1)
            base = 0.15 + progress * 0.45
            drowsiness = np.clip(base + random.gauss(0, 0.12), 0.0, 0.98)
            ear = np.clip(0.32 - drowsiness * 0.18 + random.gauss(0, 0.02), 0.10, 0.42)
            yawn = 1 if (drowsiness > 0.5 and random.random() < 0.4) else 0
            pose = random.choices(
                HEAD_POSES, weights=[60, 15, 8, 8, 9] if drowsiness < 0.5 else [30, 35, 12, 12, 11]
            )[0]
            alert = 1 if drowsiness > 0.55 or ear < 0.25 else 0
            logs.append((
                t.isoformat(), driver, round(float(drowsiness), 4),
                round(float(ear), 4), yawn, pose, alert, sid,
            ))

    cur.executemany(
        """INSERT INTO detection_logs
           (timestamp, driver_name, drowsiness_level, eye_aspect_ratio,
            yawn_detected, head_pose, alert_triggered, session_id)
           VALUES (?,?,?,?,?,?,?,?)""",
        logs,
    )
    conn.commit()
    conn.close()
    print(f"[seed] Inserted {len(sessions)} sessions and {len(logs)} detection logs.")


# ─── API Routes ───────────────────────────────────────────────────────────────

@app.route("/api/dashboard", methods=["GET"])
def dashboard():
    db = get_db()
    total_sessions = db.execute("SELECT COUNT(*) FROM sessions").fetchone()[0]
    total_alerts = db.execute("SELECT COUNT(*) FROM detection_logs WHERE alert_triggered=1").fetchone()[0]
    total_logs = db.execute("SELECT COUNT(*) FROM detection_logs").fetchone()[0]
    avg_row = db.execute("SELECT AVG(drowsiness_level) as avg_d FROM detection_logs").fetchone()
    avg_drowsiness = round(avg_row["avg_d"] or 0, 4)
    alert_rate = round(total_alerts / max(total_logs, 1), 4)

    recent = db.execute(
        """SELECT timestamp, driver_name, drowsiness_level, eye_aspect_ratio,
                  alert_triggered, yawn_detected, head_pose, session_id
           FROM detection_logs ORDER BY timestamp DESC LIMIT 20"""
    ).fetchall()

    return jsonify({
        "total_sessions": total_sessions,
        "total_alerts": total_alerts,
        "total_detections": total_logs,
        "avg_drowsiness": avg_drowsiness,
        "alert_rate": alert_rate,
        "recent_detections": [dict(r) for r in recent],
    })


@app.route("/api/detect", methods=["POST"])
def detect():
    if "image" not in request.files:
        return jsonify({"error": "No image file provided. Send as 'image' field."}), 400

    file = request.files["image"]
    try:
        img = Image.open(io.BytesIO(file.read()))
    except Exception:
        return jsonify({"error": "Invalid image file."}), 400

    result = detector.analyse(img)

    # Persist to database if a session_id is provided
    session_id = request.form.get("session_id")
    driver_name = request.form.get("driver_name", "Unknown Driver")
    db = get_db()
    db.execute(
        """INSERT INTO detection_logs
           (timestamp, driver_name, drowsiness_level, eye_aspect_ratio,
            yawn_detected, head_pose, alert_triggered, session_id)
           VALUES (?,?,?,?,?,?,?,?)""",
        (
            datetime.utcnow().isoformat(),
            driver_name,
            result["drowsiness_score"],
            result["eye_aspect_ratio"],
            int(result["yawn_detected"]),
            result["head_pose"]["direction"],
            int(result["is_drowsy"]),
            session_id,
        ),
    )
    db.commit()

    return jsonify(result)


@app.route("/api/logs", methods=["GET"])
def logs():
    db = get_db()
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)
    driver = request.args.get("driver")
    alert_only = request.args.get("alert_only", "false").lower() == "true"
    session_id = request.args.get("session_id")

    where, params = [], []
    if driver:
        where.append("driver_name = ?")
        params.append(driver)
    if alert_only:
        where.append("alert_triggered = 1")
    if session_id:
        where.append("session_id = ?")
        params.append(session_id)

    where_sql = ("WHERE " + " AND ".join(where)) if where else ""

    total = db.execute(f"SELECT COUNT(*) FROM detection_logs {where_sql}", params).fetchone()[0]
    rows = db.execute(
        f"""SELECT * FROM detection_logs {where_sql}
            ORDER BY timestamp DESC LIMIT ? OFFSET ?""",
        params + [per_page, (page - 1) * per_page],
    ).fetchall()

    return jsonify({
        "logs": [dict(r) for r in rows],
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": math.ceil(total / per_page),
    })


@app.route("/api/session/start", methods=["POST"])
def session_start():
    data = request.get_json(force=True) if request.is_json else {}
    driver_name = data.get("driver_name", "Unknown Driver")
    sid = str(uuid.uuid4())
    db = get_db()
    db.execute(
        "INSERT INTO sessions (id, driver_name, started_at, status) VALUES (?,?,?,?)",
        (sid, driver_name, datetime.utcnow().isoformat(), "active"),
    )
    db.commit()
    return jsonify({"session_id": sid, "driver_name": driver_name, "status": "active"})


@app.route("/api/session/end", methods=["POST"])
def session_end():
    data = request.get_json(force=True) if request.is_json else {}
    sid = data.get("session_id")
    if not sid:
        return jsonify({"error": "session_id is required"}), 400
    db = get_db()
    db.execute(
        "UPDATE sessions SET ended_at=?, status='completed' WHERE id=?",
        (datetime.utcnow().isoformat(), sid),
    )
    db.commit()
    return jsonify({"session_id": sid, "status": "completed"})


@app.route("/api/sessions", methods=["GET"])
def sessions_list():
    db = get_db()
    sessions = db.execute("SELECT * FROM sessions ORDER BY started_at DESC").fetchall()
    result = []
    for s in sessions:
        s_dict = dict(s)
        stats = db.execute(
            """SELECT COUNT(*) as total, SUM(alert_triggered) as alerts,
                      AVG(drowsiness_level) as avg_drowsiness
               FROM detection_logs WHERE session_id=?""",
            (s_dict["id"],),
        ).fetchone()
        s_dict["total_detections"] = stats["total"] or 0
        s_dict["alert_count"] = stats["alerts"] or 0
        s_dict["avg_drowsiness"] = round(stats["avg_drowsiness"] or 0, 4)

        if s_dict["started_at"] and s_dict["ended_at"]:
            start = datetime.fromisoformat(s_dict["started_at"])
            end = datetime.fromisoformat(s_dict["ended_at"])
            s_dict["duration_minutes"] = round((end - start).total_seconds() / 60, 1)
        else:
            s_dict["duration_minutes"] = None
        result.append(s_dict)

    return jsonify({"sessions": result})


@app.route("/api/analytics", methods=["GET"])
def analytics():
    db = get_db()

    # Hourly drowsiness pattern
    hourly = db.execute(
        """SELECT CAST(strftime('%H', timestamp) AS INTEGER) as hour,
                  AVG(drowsiness_level) as avg_drowsiness,
                  COUNT(*) as count,
                  SUM(alert_triggered) as alerts
           FROM detection_logs GROUP BY hour ORDER BY hour"""
    ).fetchall()

    # Daily trend (last 14 days)
    daily = db.execute(
        """SELECT DATE(timestamp) as date,
                  AVG(drowsiness_level) as avg_drowsiness,
                  COUNT(*) as detections,
                  SUM(alert_triggered) as alerts
           FROM detection_logs
           WHERE timestamp >= DATE('now', '-14 days')
           GROUP BY date ORDER BY date"""
    ).fetchall()

    # Drowsiness distribution buckets
    dist = db.execute(
        """SELECT
              SUM(CASE WHEN drowsiness_level < 0.3 THEN 1 ELSE 0 END) as alert_level,
              SUM(CASE WHEN drowsiness_level >= 0.3 AND drowsiness_level < 0.55 THEN 1 ELSE 0 END) as moderate,
              SUM(CASE WHEN drowsiness_level >= 0.55 AND drowsiness_level < 0.75 THEN 1 ELSE 0 END) as warning,
              SUM(CASE WHEN drowsiness_level >= 0.75 THEN 1 ELSE 0 END) as critical
           FROM detection_logs"""
    ).fetchone()

    # Head pose distribution
    pose_dist = db.execute(
        """SELECT head_pose, COUNT(*) as count
           FROM detection_logs GROUP BY head_pose"""
    ).fetchall()

    # Driver fatigue per driver
    driver_stats = db.execute(
        """SELECT driver_name,
                  AVG(drowsiness_level) as avg_drowsiness,
                  COUNT(*) as total,
                  SUM(alert_triggered) as alerts
           FROM detection_logs GROUP BY driver_name"""
    ).fetchall()

    return jsonify({
        "hourly_pattern": [dict(r) for r in hourly],
        "daily_trend": [dict(r) for r in daily],
        "drowsiness_distribution": {
            "normal": dist["alert_level"] or 0,
            "moderate": dist["moderate"] or 0,
            "warning": dist["warning"] or 0,
            "critical": dist["critical"] or 0,
        },
        "head_pose_distribution": [dict(r) for r in pose_dist],
        "driver_stats": [dict(r) for r in driver_stats],
    })


# ─── Health ───────────────────────────────────────────────────────────────────

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "DrowseGuard AI Backend"})


   
# ─── Entrypoint ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    init_db()
    seed_data()
    print("🚀 DrowseGuard AI backend running on http://localhost:5001")
    app.run(host="0.0.0.0", port=5001, debug=True)
