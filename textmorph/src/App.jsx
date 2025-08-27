
import React, { useRef, useState } from "react";
import Tesseract from "tesseract.js";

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
      const result = await Tesseract.recognize(img, "eng", {
        logger: (m) => {},
      });
      setText(result.data.text);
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
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-900 text-white transition-all duration-500">
      <div className="w-full max-w-md flex flex-col items-center">
        {/* Camera Preview */}
        {!showResult && (
          <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden bg-black flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
            <button
              onClick={switchCamera}
              className="absolute top-3 right-3 bg-gray-800 bg-opacity-60 rounded-full p-2 hover:bg-gray-700 transition"
              title="Switch Camera"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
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
            className="mt-6 w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center shadow-lg hover:bg-blue-700 transition text-2xl"
            title="Capture"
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
          <div className="w-full mt-8 bg-gray-800 rounded-xl p-4 shadow-lg flex flex-col items-center transition-all duration-500">
            <img src={image} alt="Captured" className="w-full rounded-lg mb-4" />
            <div className="w-full max-h-48 overflow-y-auto bg-gray-900 rounded-lg p-3 text-base whitespace-pre-wrap font-mono mb-4">
              {text || "No text found."}
            </div>
            <button
              onClick={copyText}
              className="w-full py-2 bg-blue-600 rounded-lg text-white font-semibold hover:bg-blue-700 transition mb-2"
            >
              Copy Text
            </button>
            <button
              onClick={() => { setShowResult(false); setText(""); startCamera(); }}
              className="w-full py-2 bg-gray-700 rounded-lg text-white font-semibold hover:bg-gray-600 transition"
            >
              Scan Again
            </button>
          </div>
        )}
      </div>
      <footer className="mt-10 text-gray-500 text-xs text-center opacity-80">
        TextMorph &copy; {new Date().getFullYear()} | Powered by Tesseract.js
      </footer>
    </div>
  );
}
