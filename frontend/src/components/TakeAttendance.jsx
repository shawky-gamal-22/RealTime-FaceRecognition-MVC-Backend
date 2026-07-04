import React, { useRef, useState, useEffect } from 'react';
import { Scan, ScanFace, AlertCircle, CheckCircle, RefreshCw, X, Play, Square } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function TakeAttendance() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [hasPermission, setHasPermission] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState('Idle'); // 'Idle', 'Scanning...', 'Checking...', 'Cooldown'
  const [flash, setFlash] = useState(null); // 'success' | 'already' | 'error' | null
  const [result, setResult] = useState(null); // { type: 'success'|'already'|'error', name: '', message: '' }
  const scanIntervalRef = useRef(null);
  const isCooldownRef = useRef(false);

  // Initialize camera stream
  const startCamera = async () => {
    try {
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setHasPermission(true);
    } catch (err) {
      console.error("Camera access error:", err);
      setHasPermission(false);
    }
  };

  useEffect(() => {
    startCamera();
    return () => {
      stopScanning();
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, []);

  const startScanning = () => {
    if (!hasPermission) return;
    setIsScanning(true);
    setScanStatus('Scanning...');
    setResult(null);

    // Run scanning logic every 1.5 seconds
    scanIntervalRef.current = setInterval(captureAndCheck, 1500);
  };

  const stopScanning = () => {
    setIsScanning(false);
    setScanStatus('Idle');
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
  };

  const triggerFlash = (type) => {
    setFlash(type);
    setTimeout(() => setFlash(null), 300);
  };

  const captureAndCheck = async () => {
    // If in cooldown (e.g. showing a check-in success card), skip checking
    if (isCooldownRef.current || !videoRef.current || !canvasRef.current) return;

    setScanStatus('Analyzing frame...');
    
    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');

      // Draw video frame to hidden canvas
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageBase64 = canvas.toDataURL('image/jpeg', 0.8);

      // Call check attendance api
      const response = await fetch('http://localhost:8000/attendance/check-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_base64: imageBase64 })
      });

      const data = await response.json();

      if (response.ok) {
        // Success or Already Logged
        isCooldownRef.current = true; // Enter cooldown to stop polling
        setScanStatus('Face Matched!');

        if (data.status === 'success') {
          triggerFlash('success');
          setResult({
            type: 'success',
            name: data.user_name,
            message: `Welcome, check-in logged at ${new Date(data.time).toLocaleTimeString()}`
          });
          
          // Confetti explosion
          confetti({
            particleCount: 50,
            angle: 60,
            spread: 55,
            origin: { x: 0 }
          });
          confetti({
            particleCount: 50,
            angle: 120,
            spread: 55,
            origin: { x: 1 }
          });

        } else if (data.status === 'already_logged') {
          triggerFlash('already');
          setResult({
            type: 'already',
            name: data.user_name,
            message: 'Attendance already registered recently (5m cooldown).'
          });
        }

        // Pause for 3 seconds before next scan
        setTimeout(() => {
          isCooldownRef.current = false;
          setResult(null);
          setScanStatus('Scanning...');
        }, 3000);

      } else {
        // Failures (e.g. no face detected or face not recognized)
        if (data.detail === "No face detected in the image.") {
          setScanStatus('Scanning: No face detected');
        } else if (data.detail === "Face not recognized.") {
          isCooldownRef.current = true;
          triggerFlash('error');
          setResult({
            type: 'error',
            name: 'Unknown Face',
            message: 'Facial signature does not match any registered employee.'
          });
          setScanStatus('Scanning paused');

          // Pause for 2 seconds
          setTimeout(() => {
            isCooldownRef.current = false;
            setResult(null);
            setScanStatus('Scanning...');
          }, 2000);
        } else {
          setScanStatus('Error checking');
        }
      }

    } catch (err) {
      console.error(err);
      setScanStatus('Offline');
    }
  };

  return (
    <div className="dashboard-grid">
      {/* Real-time Scanner Card */}
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ScanFace style={{ color: isScanning ? 'var(--secondary-color)' : 'var(--text-muted)' }} />
            Attendance Scanner
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Status:</span>
            <span style={{
              fontSize: '13px',
              fontWeight: 600,
              color: scanStatus.includes('Match') || scanStatus.includes('success') ? 'var(--success)' : 
                     scanStatus.includes('Scanning') ? '#a855f7' : 'var(--text-muted)'
            }}>
              {scanStatus}
            </span>
          </div>
        </div>

        <div className="camera-container">
          {hasPermission === false && (
            <div className="camera-placeholder">
              <AlertCircle size={48} style={{ color: 'var(--error)' }} />
              <p>Camera access denied. Please check your browser webcam permissions.</p>
              <button className="btn btn-outline" onClick={startCamera}>
                Retry Access
              </button>
            </div>
          )}

          {hasPermission === null && (
            <div className="camera-placeholder">
              <RefreshCw className="loader" size={32} />
              <p>Initializing camera module...</p>
            </div>
          )}

          {hasPermission && (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="camera-stream"
              />
              
              {/* Screen Flash Indicator */}
              <div className={`flash-effect ${flash ? 'trigger' : ''}`} style={{
                background: flash === 'success' ? 'rgba(16, 185, 129, 0.4)' : 
                            flash === 'already' ? 'rgba(245, 158, 11, 0.4)' : 
                            flash === 'error' ? 'rgba(239, 68, 68, 0.4)' : 'white'
              }} />

              {/* Scanning Overlay (Laser Scan) */}
              {isScanning && (
                <div className="camera-overlay">
                  <div className="scanner-frame">
                    <div className="scanner-corner corner-tl" />
                    <div className="scanner-corner corner-tr" />
                    <div className="scanner-corner corner-bl" />
                    <div className="scanner-corner corner-br" />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div style={{ display: 'flex', gap: '16px' }}>
          {!isScanning ? (
            <button
              className="btn btn-primary"
              onClick={startScanning}
              disabled={!hasPermission}
              style={{ flexGrow: 1, background: 'linear-gradient(135deg, #a855f7, #6366f1)' }}
            >
              <Play size={18} /> Start Scanning
            </button>
          ) : (
            <button
              className="btn"
              onClick={stopScanning}
              style={{ flexGrow: 1, backgroundColor: 'rgba(239, 68, 68, 0.2)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.4)' }}
            >
              <Square size={16} /> Stop Scanning
            </button>
          )}
        </div>
      </div>

      {/* Results and Stats Panel */}
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <h3 style={{ fontSize: '20px', fontWeight: 600 }}>Scan Results</h3>

        <div className="scanner-results">
          {/* Active detection alert cards */}
          {result ? (
            <div className={`result-card ${result.type}`} style={{
              display: 'flex',
              padding: '24px',
              borderRadius: '16px',
              borderWidth: '2px',
              boxShadow: result.type === 'success' ? '0 8px 30px var(--success-glow)' : 
                         result.type === 'already' ? '0 8px 30px rgba(245, 158, 11, 0.15)' : 
                         '0 8px 30px var(--error-glow)'
            }}>
              {result.type === 'success' ? (
                <CheckCircle size={32} style={{ color: 'var(--success)', flexShrink: 0, marginTop: '2px' }} />
              ) : result.type === 'already' ? (
                <AlertCircle size={32} style={{ color: 'var(--warning)', flexShrink: 0, marginTop: '2px' }} />
              ) : (
                <X size={32} style={{ color: 'var(--error)', flexShrink: 0, marginTop: '2px' }} />
              )}
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {result.type === 'success' ? 'Match Identified' : 
                   result.type === 'already' ? 'Already Checked-in' : 'Access Denied'}
                </span>
                <span style={{ fontSize: '24px', fontWeight: 700 }}>
                  {result.name}
                </span>
                <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                  {result.message}
                </span>
              </div>
            </div>
          ) : (
            <div className="glass-panel" style={{
              textAlign: 'center',
              padding: '40px 20px',
              color: 'var(--text-muted)',
              borderStyle: 'dashed',
              borderWidth: '2px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px'
            }}>
              <Scan size={36} style={{ strokeWidth: 1.5 }} />
              <div>
                <p style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {isScanning ? 'Awaiting detection...' : 'Scanner Offline'}
                </p>
                <p style={{ fontSize: '13px', marginTop: '4px' }}>
                  {isScanning ? 'Stand in front of the camera to check your attendance.' : 'Click "Start Scanning" to boot up the scanner.'}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="glass-panel" style={{ padding: '16px', background: 'rgba(255,255,255,0.01)' }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>Scanning Protocol</h4>
          <ul style={{ paddingLeft: '16px', fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <li>Stand 0.5m to 1m away from the camera.</li>
            <li>Look directly at the camera lens.</li>
            <li>Once recognized, system enters a 3-second freeze delay to display status, then resumes scanning.</li>
            <li>Logs are immediately persisted to PostgreSQL.</li>
          </ul>
        </div>
      </div>

      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
}
