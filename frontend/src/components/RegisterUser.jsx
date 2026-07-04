import React, { useRef, useState, useEffect } from 'react';
import { Camera, UserPlus, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function RegisterUser() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [name, setName] = useState('');
  const [hasPermission, setHasPermission] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'success'|'error', message: '' }
  const [flash, setFlash] = useState(false);

  // Initialize webcam
  const startCamera = async () => {
    try {
      if (videoRef.current && videoRef.current.srcObject) {
        // Stop current stream if any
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
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setStatus({ type: 'error', message: 'Please enter a valid employee name.' });
      return;
    }

    if (!videoRef.current || !canvasRef.current) return;

    setIsLoading(true);
    setStatus(null);
    setFlash(true);
    setTimeout(() => setFlash(false), 300);

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');

      // Draw mirrored frame to canvas
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Convert to base64 jpeg
      const imageBase64 = canvas.toDataURL('image/jpeg', 0.9);

      // Call API
      const response = await fetch('http://localhost:8000/users/register-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), image_base64: imageBase64 }),
      });

      const data = await response.json();

      if (response.ok) {
        // Success
        setStatus({ type: 'success', message: `Successfully registered ${name}!` });
        setName('');
        
        // Trigger confetti
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      } else {
        // Fail (e.g. no face detected)
        setStatus({ type: 'error', message: data.detail || 'Registration failed.' });
      }
    } catch (err) {
      console.error(err);
      setStatus({ type: 'error', message: 'Backend connection failure. Please check if the server is running.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="dashboard-grid">
      {/* Camera View Card */}
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <h3 style={{ fontSize: '20px', fontWeight: 600 }}>Webcam Capture</h3>
        
        <div className="camera-container">
          {hasPermission === false && (
            <div className="camera-placeholder">
              <AlertCircle size={48} style={{ color: 'var(--error)' }} />
              <p>Camera access denied. Please allow camera permissions in your browser.</p>
              <button className="btn btn-outline" onClick={startCamera}>
                Try Accessing Camera Again
              </button>
            </div>
          )}
          
          {hasPermission === null && (
            <div className="camera-placeholder">
              <RefreshCw className="loader" size={32} />
              <p>Requesting camera access...</p>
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
              <div className={`flash-effect ${flash ? 'trigger' : ''}`} />
              <div className="camera-overlay">
                <div style={{
                  border: '2px dashed rgba(255, 255, 255, 0.3)',
                  borderRadius: '50%',
                  width: '240px',
                  height: '240px',
                  boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.4)'
                }} />
              </div>
            </>
          )}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            Position the user's face in the center circle. Ensure proper lighting.
          </p>
          {hasPermission && (
            <button className="btn btn-outline" onClick={startCamera} style={{ padding: '8px 16px', fontSize: '13px' }}>
              <RefreshCw size={14} /> Restart Stream
            </button>
          )}
        </div>
      </div>

      {/* Registration Details Form Card */}
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <h3 style={{ fontSize: '20px', fontWeight: 600 }}>Registration Form</h3>

        <form onSubmit={handleRegister}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className="text-input"
              placeholder="e.g. John Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isLoading || !hasPermission}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={isLoading || !name.trim() || !hasPermission}
          >
            {isLoading ? (
              <>
                <RefreshCw className="loader" size={16} /> Enrolling Face...
              </>
            ) : (
              <>
                <Camera size={18} /> Capture & Enroll User
              </>
            )}
          </button>
        </form>

        {status && (
          <div className={`result-card ${status.type}`}>
            {status.type === 'success' ? (
              <CheckCircle size={20} style={{ color: 'var(--success)', flexShrink: 0 }} />
            ) : (
              <AlertCircle size={20} style={{ color: 'var(--error)', flexShrink: 0 }} />
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontWeight: 600, fontSize: '14px' }}>
                {status.type === 'success' ? 'Onboarding Successful' : 'Error Occurred'}
              </span>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{status.message}</span>
            </div>
          </div>
        )}

        <div className="glass-panel" style={{ padding: '16px', border: '1px solid rgba(99, 102, 241, 0.15)', background: 'rgba(99, 102, 241, 0.02)' }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#a5b4fc', marginBottom: '8px' }}>Registration Instructions</h4>
          <ol style={{ paddingLeft: '16px', fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <li>Enter the complete name of the user.</li>
            <li>Stand centered directly in front of the camera.</li>
            <li>Avoid blocking features (sunglasses, hats, masks).</li>
            <li>Click <strong>Capture & Enroll</strong> to extract embeddings.</li>
          </ol>
        </div>
      </div>

      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
}
