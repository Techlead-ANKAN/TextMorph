

import React, { useRef, useState } from "react";

// Set to true to use a cloud AI OCR API (Google Vision)
const USE_AI_OCR = true;

// Use Vite env variable for the API key
const GOOGLE_VISION_API_KEY = import.meta.env.VITE_GOOGLE_VISION_API_KEY;
const GOOGLE_VISION_API_URL = `https://vision.googleapis.com/v1/images:annotate?key=${GOOGLE_VISION_API_KEY}`;

async function aiOcrRequest(imageBase64) {
  // Remove the data URL prefix
  const base64 = imageBase64.replace(/^data:image\/(png|jpeg);base64,/, "");
  const body = {
    requests: [
      {
        image: { content: base64 },
        features: [{ type: "DOCUMENT_TEXT_DETECTION" }],
      },
    ],
  };
  const res = await fetch(GOOGLE_VISION_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return (
    data?.responses?.[0]?.fullTextAnnotation?.text || "No text found."
  );
}

export default function App() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [image, setImage] = useState(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [facingMode, setFacingMode] = useState("environment");

  // Start camera
  const startCamera = async () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: false,
      });
      setStream(newStream);
      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
      }
    } catch (err) {
      alert("Camera access denied or not available.");
    }
  };

  // Switch camera
  const switchCamera = () => {
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
    setTimeout(startCamera, 200);
  };

  // Capture image
  const capture = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/png");
    setImage(dataUrl);
    setShowResult(false);
    setText("");
    processImage(dataUrl);
  };

  // OCR processing
  const processImage = async (img) => {
    setLoading(true);
    setText("");
    setShowResult(false);
    try {
      let resultText = "";
      if (USE_AI_OCR) {
        resultText = await aiOcrRequest(img);
      } else {
        const Tesseract = await import("tesseract.js");
        const result = await Tesseract.recognize(img, "eng", { logger: () => {} });
        resultText = result.data.text;
      }
      setText(resultText);
      setShowResult(true);
    } catch (e) {
      setText("Failed to extract text.");
      setShowResult(true);
    }
    setLoading(false);
  };

  // Copy to clipboard
  const copyText = async () => {
    if (text) {
      await navigator.clipboard.writeText(text);
    }
  };

  React.useEffect(() => {
    startCamera();
    return () => {
      if (stream) stream.getTracks().forEach((track) => track.stop());
    };
    // eslint-disable-next-line
  }, [facingMode]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-950 to-gray-900 text-white px-2">
      <div className="w-full max-w-sm flex flex-col items-center mt-4 mb-8">
        {/* Camera Preview */}
        {!showResult && (
          <div className="relative w-full aspect-[3/4] rounded-3xl overflow-hidden bg-black flex items-center justify-center shadow-xl border border-gray-800">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
              style={{ borderRadius: '1.5rem' }}
            />
            <button
              onClick={switchCamera}
              className="absolute top-3 right-3 bg-gray-900 bg-opacity-70 rounded-full p-2 hover:bg-gray-800 transition border border-gray-700 shadow"
              title="Switch Camera"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L18 21.75m0 0l2.25-2.25M18 21.75V15.75m-12-7.5L6 2.25m0 0L3.75 4.5M6 2.25v6.75" />
              </svg>
            </button>
          </div>
        )}
        {/* Canvas (hidden) */}
        <canvas ref={canvasRef} className="hidden" />
        {/* Capture Button */}
        {!showResult && (
          <button
            onClick={capture}
            className="mt-6 w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center shadow-lg hover:bg-blue-700 transition text-3xl border-4 border-blue-400/30"
            title="Capture"
            aria-label="Capture"
          >
            <span role="img" aria-label="Capture">📸</span>
          </button>
        )}
        {/* Loading Spinner */}
        {loading && (
          <div className="mt-8 flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="mt-2 text-blue-400">Scanning...</span>
          </div>
        )}
        {/* Result Box */}
        {showResult && (
          <div className="w-full mt-8 bg-gray-900/90 rounded-3xl p-4 shadow-2xl flex flex-col items-center border border-gray-800 transition-all duration-500">
            <img src={image} alt="Captured" className="w-full rounded-xl mb-4 border border-gray-800" />
            <div className="w-full max-h-48 overflow-y-auto bg-gray-950 rounded-lg p-3 text-base whitespace-pre-wrap font-mono mb-4 border border-gray-800">
              {text || "No text found."}
            </div>
            <button
              onClick={copyText}
              className="w-full py-2 bg-blue-600 rounded-lg text-white font-semibold hover:bg-blue-700 transition mb-2 shadow"
            >
              Copy Text
            </button>
            <button
              onClick={() => { setShowResult(false); setText(""); startCamera(); }}
              className="w-full py-2 bg-gray-800 rounded-lg text-white font-semibold hover:bg-gray-700 transition border border-gray-700"
            >
              Scan Again
            </button>
          </div>
        )}
      </div>
      <footer className="mt-auto mb-4 text-gray-500 text-xs text-center opacity-80">
        TextMorph &copy; {new Date().getFullYear()}<br />
        <span className="text-gray-600">Handwriting OCR powered by Google Vision API</span>
      </footer>
    </div>
  );
}
