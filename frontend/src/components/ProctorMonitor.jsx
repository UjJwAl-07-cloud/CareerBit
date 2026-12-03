import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { getDownloadURL, ref as storageRef, uploadBytes } from "firebase/storage";
import { storage } from "../utils/firebase";
import { FaExclamationTriangle, FaEye, FaVideo, FaVideoSlash } from "react-icons/fa";

const MODEL_ASSET_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

const PENALTIES = {
  FACE_MISSING: 10,
  MULTIPLE_FACES: 15,
  LOOKING_AWAY: 5,
  TAB_SWITCH: 10,
};

const ALERT_LABELS = {
  FACE_MISSING: "Face not detected — stay inside the camera frame",
  MULTIPLE_FACES: "Multiple faces detected on camera",
  LOOKING_AWAY: "Eyes off screen — please look toward the screen",
  TAB_SWITCH: "Tab switch detected — stay on the interview tab",
  CENTER_FACE: "Please center your face inside the camera frame",
};

function computeEyeAndHeadStatus(landmarks) {
  if (!landmarks || landmarks.length < 455) {
    return { lookingAway: false, offCenter: false };
  }

  const nose = landmarks[1];
  const offCenter =
    nose.x < 0.12 || nose.x > 0.88 || nose.y < 0.10 || nose.y > 0.90;

  // Head pose proxy using outer cheeks, forehead, and chin
  const leftCheek = landmarks[234];
  const rightCheek = landmarks[454];
  const forehead = landmarks[10];
  const chin = landmarks[152];

  const faceWidth = Math.max(0.01, Math.abs(rightCheek.x - leftCheek.x));
  const faceHeight = Math.max(0.01, Math.abs(chin.y - forehead.y));
  const yawRatio = (nose.x - Math.min(leftCheek.x, rightCheek.x)) / faceWidth;
  const pitchRatio = (nose.y - forehead.y) / faceHeight;

  const headTurned =
    yawRatio < 0.25 || yawRatio > 0.75 || pitchRatio < 0.30 || pitchRatio > 0.80;

  let gazeOff = false;
  if (landmarks.length >= 478) {
    const leftEyeWidth = Math.max(0.005, Math.abs(landmarks[133].x - landmarks[33].x));
    const rightEyeWidth = Math.max(0.005, Math.abs(landmarks[263].x - landmarks[362].x));

    // Skip iris gaze check during natural blinks (eyelid height / eye width < 0.12)
    const leftOpenRatio = Math.abs(landmarks[145].y - landmarks[159].y) / leftEyeWidth;
    const rightOpenRatio = Math.abs(landmarks[374].y - landmarks[386].y) / rightEyeWidth;
    const isBlinking = leftOpenRatio < 0.12 && rightOpenRatio < 0.12;

    if (!isBlinking) {
      const leftRatio =
        (landmarks[468].x - Math.min(landmarks[33].x, landmarks[133].x)) / leftEyeWidth;
      const rightRatio =
        (landmarks[473].x - Math.min(landmarks[362].x, landmarks[263].x)) / rightEyeWidth;

      const avgGazeX = (leftRatio + rightRatio) / 2;
      gazeOff = avgGazeX < 0.29 || avgGazeX > 0.71;
    }
  }

  return { lookingAway: headTurned || gazeOff, offCenter };
}

const ProctorMonitor = forwardRef(function ProctorMonitor(
  { currentIndex, isActive, onAlertChange },
  ref
) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const landmarkerRef = useRef(null);

  const violationsRef = useRef([]);
  const currentIndexRef = useRef(currentIndex);
  const isActiveRef = useRef(isActive);

  // Sustained violation timers & cooldowns
  const missingSinceRef = useRef(null);
  const multiSinceRef = useRef(null);
  const gazeSinceRef = useRef(null);
  const lastLoggedRef = useRef({});

  const [cameraState, setCameraState] = useState("initializing"); // initializing | active | error
  const [visionReady, setVisionReady] = useState(false);
  const [liveStatus, setLiveStatus] = useState("Starting proctoring...");
  const [activeAlert, setActiveAlert] = useState("");
  const [counts, setCounts] = useState({
    FACE_MISSING: 0,
    MULTIPLE_FACES: 0,
    LOOKING_AWAY: 0,
    TAB_SWITCH: 0,
  });

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  const updateAlert = (msg) => {
    setActiveAlert(msg);
    if (onAlertChange) onAlertChange(msg);
  };

  const recordViolation = (type, durationSec = 0, cooldownMs = 7000) => {
    const now = Date.now();
    const last = lastLoggedRef.current[type] || 0;
    if (now - last < cooldownMs) return;

    lastLoggedRef.current[type] = now;
    violationsRef.current.push({
      type,
      questionIndex: currentIndexRef.current,
      durationSec: Number(durationSec.toFixed(1)),
      timestamp: new Date().toISOString(),
    });
    setCounts((prev) => ({ ...prev, [type]: (prev[type] || 0) + 1 }));
  };

  useEffect(() => {
    let cancelled = false;
    let detectTimer = null;

    async function initProctoring() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraState("error");
        setLiveStatus("Camera API unavailable in this browser");
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: "user" },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraState("active");
        setLiveStatus("Camera active — loading AI tracker...");

        // Start MediaRecorder for face video recording
        if (typeof MediaRecorder !== "undefined") {
          const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
            ? "video/webm;codecs=vp8"
            : MediaRecorder.isTypeSupported("video/webm")
              ? "video/webm"
              : "";
          const recorder = mimeType
            ? new MediaRecorder(stream, { mimeType })
            : new MediaRecorder(stream);

          recorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) {
              chunksRef.current.push(e.data);
            }
          };
          recorder.start(2000);
          recorderRef.current = recorder;
        }

        // Load MediaPipe FaceLandmarker (local WASM in /mediapipe/wasm), GPU with CPU fallback
        try {
          const vision = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
          const createLandmarker = (delegate) =>
            FaceLandmarker.createFromOptions(vision, {
              baseOptions: {
                modelAssetPath: MODEL_ASSET_URL,
                delegate,
              },
              runningMode: "VIDEO",
              numFaces: 2,
              minFaceDetectionConfidence: 0.5,
              minFacePresenceConfidence: 0.5,
              minTrackingConfidence: 0.5,
            });

          let landmarker;
          try {
            landmarker = await createLandmarker("GPU");
          } catch {
            landmarker = await createLandmarker("CPU");
          }

          if (cancelled) {
            landmarker.close();
            return;
          }

          landmarkerRef.current = landmarker;
          setVisionReady(true);
          setLiveStatus("Proctoring Active");

          // Throttled 5 FPS detection loop
          let lastVideoTime = -1;
          detectTimer = setInterval(() => {
            const video = videoRef.current;
            const lm = landmarkerRef.current;
            if (!video || !lm || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return;
            if (video.currentTime === lastVideoTime) return;
            lastVideoTime = video.currentTime;

            let results;
            try {
              results = lm.detectForVideo(video, performance.now());
            } catch {
              return;
            }
            const faces = results?.faceLandmarks || [];
            const now = Date.now();

            if (faces.length === 0) {
              multiSinceRef.current = null;
              gazeSinceRef.current = null;
              if (!missingSinceRef.current) missingSinceRef.current = now;

              const elapsed = (now - missingSinceRef.current) / 1000;
              if (elapsed >= 2.2) {
                setLiveStatus("Face Out of Screen");
                updateAlert(ALERT_LABELS.FACE_MISSING);
                if (isActiveRef.current) {
                  recordViolation("FACE_MISSING", elapsed, 7000);
                }
              }
              return;
            }

            missingSinceRef.current = null;

            if (faces.length > 1) {
              gazeSinceRef.current = null;
              if (!multiSinceRef.current) multiSinceRef.current = now;

              const elapsed = (now - multiSinceRef.current) / 1000;
              if (elapsed >= 1.2) {
                setLiveStatus("Multiple Faces");
                updateAlert(ALERT_LABELS.MULTIPLE_FACES);
                if (isActiveRef.current) {
                  recordViolation("MULTIPLE_FACES", elapsed, 8000);
                }
              }
              return;
            }

            multiSinceRef.current = null;
            const { lookingAway, offCenter } = computeEyeAndHeadStatus(faces[0]);

            if (lookingAway) {
              if (!gazeSinceRef.current) gazeSinceRef.current = now;
              const elapsed = (now - gazeSinceRef.current) / 1000;
              if (elapsed >= 2.5) {
                setLiveStatus("Eyes Off Screen");
                updateAlert(ALERT_LABELS.LOOKING_AWAY);
                if (isActiveRef.current) {
                  recordViolation("LOOKING_AWAY", elapsed, 7000);
                }
                return;
              }
            } else {
              gazeSinceRef.current = null;
            }

            if (offCenter) {
              setLiveStatus("Center Face");
              updateAlert(ALERT_LABELS.CENTER_FACE);
            } else {
              setLiveStatus("Proctoring Active");
              updateAlert("");
            }
          }, 200);
        } catch (err) {
          console.warn("MediaPipe FaceLandmarker init failed, running basic camera recording:", err);
          setVisionReady(false);
          setLiveStatus("Recording Active (Basic)");
        }
      } catch (err) {
        console.warn("Webcam access denied or unavailable:", err);
        setCameraState("error");
        setLiveStatus("Camera access denied");
      }
    }

    initProctoring();

    const handleVisibility = () => {
      if (document.hidden && isActiveRef.current) {
        updateAlert(ALERT_LABELS.TAB_SWITCH);
        recordViolation("TAB_SWITCH", 1, 5000);
      }
    };

    const handleBlur = () => {
      if (isActiveRef.current) {
        updateAlert(ALERT_LABELS.TAB_SWITCH);
        recordViolation("TAB_SWITCH", 1, 5000);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);

    return () => {
      cancelled = true;
      if (detectTimer) clearInterval(detectTimer);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useImperativeHandle(ref, () => ({
    async finalizeProctoring(interviewId) {
      // Stop MediaRecorder cleanly and collect video blob (with 1.5s safety timeout)
      const blob = await new Promise((resolve) => {
        const rec = recorderRef.current;
        const collectBlob = () =>
          chunksRef.current.length
            ? new Blob(chunksRef.current, { type: "video/webm" })
            : null;

        if (!rec || rec.state === "inactive") {
          resolve(collectBlob());
          return;
        }

        const timeoutId = setTimeout(() => resolve(collectBlob()), 1500);
        rec.onstop = () => {
          clearTimeout(timeoutId);
          resolve(collectBlob());
        };
        try {
          rec.stop();
        } catch {
          clearTimeout(timeoutId);
          resolve(collectBlob());
        }
      });

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }

      const violations = [...violationsRef.current];
      const penalty = violations.reduce(
        (sum, v) => sum + (PENALTIES[v.type] || 5),
        0
      );
      const integrityScore = Math.max(0, Math.min(100, 100 - penalty));

      let recordingUrl = "";
      if (blob && blob.size > 0 && storage) {
        try {
          const videoStorageRef = storageRef(
            storage,
            `proctoring_recordings/${interviewId || "session"}_${Date.now()}.webm`
          );
          const uploadPromise = uploadBytes(videoStorageRef, blob, {
            contentType: "video/webm",
          }).then((snap) => getDownloadURL(snap.ref));

          // Never block interview completion longer than 6 seconds on upload
          recordingUrl = await Promise.race([
            uploadPromise,
            new Promise((resolve) => setTimeout(() => resolve(""), 6000)),
          ]);
        } catch (err) {
          console.warn("Proctoring video upload skipped:", err);
        }
      }

      return {
        enabled: true,
        integrityScore,
        recordingUrl,
        violations,
      };
    },
  }));

  const totalAlerts =
    counts.FACE_MISSING +
    counts.MULTIPLE_FACES +
    counts.LOOKING_AWAY +
    counts.TAB_SWITCH;

  return (
    <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-sm p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {cameraState === "active" ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              REC
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full">
              <FaVideoSlash size={11} />
              Offline
            </span>
          )}
          <span className="text-xs font-semibold text-gray-700 flex items-center gap-1">
            <FaEye className="text-emerald-600" />
            {visionReady ? "AI Gaze & Face Proctor" : "Camera Proctor"}
          </span>
        </div>

        <span
          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
            activeAlert
              ? "bg-red-100 text-red-700"
              : "bg-emerald-100 text-emerald-700"
          }`}
        >
          Alerts: {totalAlerts}
        </span>
      </div>

      <div className="relative w-full aspect-video bg-gray-900 rounded-xl overflow-hidden border border-gray-200">
        {cameraState === "error" ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-gray-300 text-xs px-4 text-center gap-2">
            <FaVideo className="text-xl text-gray-400" />
            <p>Webcam unavailable or permission denied. Tab-switch proctoring remains active.</p>
          </div>
        ) : (
          <video
            ref={videoRef}
            muted
            playsInline
            className="w-full h-full object-cover scale-x-[-1]"
          />
        )}

        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none">
          <span
            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md backdrop-blur-sm ${
              activeAlert
                ? "bg-red-600/90 text-white"
                : "bg-black/60 text-white"
            }`}
          >
            {liveStatus}
          </span>
        </div>
      </div>

      {activeAlert && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-xl text-xs font-medium">
          <FaExclamationTriangle className="shrink-0 text-red-600" />
          <span>{activeAlert}</span>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 text-center text-[11px] text-gray-500 pt-1">
        <div className="bg-gray-50 rounded-lg py-1.5 px-1">
          <p className="font-bold text-gray-800">{counts.FACE_MISSING}</p>
          <p>Out of Frame</p>
        </div>
        <div className="bg-gray-50 rounded-lg py-1.5 px-1">
          <p className="font-bold text-gray-800">{counts.LOOKING_AWAY}</p>
          <p>Gaze Away</p>
        </div>
        <div className="bg-gray-50 rounded-lg py-1.5 px-1">
          <p className="font-bold text-gray-800">{counts.TAB_SWITCH}</p>
          <p>Tab Switch</p>
        </div>
      </div>
    </div>
  );
});

export default ProctorMonitor;
