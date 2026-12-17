import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Clock, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../utils/api.js';

const WATERMARK_POSITIONS = [
  { top: '8%', left: '4%', transform: 'translateX(0)' },
  { top: '8%', left: '96%', transform: 'translateX(-100%)' },
  { top: '72%', left: '96%', transform: 'translateX(-100%)' },
  { top: '72%', left: '4%', transform: 'translateX(0)' },
];

export function ProtectedPlayer({ streamSession, onPassLocked }) {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const [wmIndex, setWmIndex] = useState(0);
  const [progressPct, setProgressPct] = useState(streamSession?.pass?.maxWatchedPercent || 0);
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [statusError, setStatusError] = useState('');

  useEffect(() => {
    const wmTimer = window.setInterval(() => {
      setWmIndex((i) => (i + 1) % WATERMARK_POSITIONS.length);
    }, 18000);
    return () => window.clearInterval(wmTimer);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamSession?.streamUrl) return undefined;

    let hls = null;
    if (Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        xhrSetup: (xhr, url) => {
          // Send HttpOnly auth cookies only to our own API origin;
          // Cloudflare R2 presigned segment URLs reject credentialed cross-origin requests.
          try {
            const targetOrigin = new URL(url, window.location.origin).origin;
            xhr.withCredentials = targetOrigin === window.location.origin;
          } catch {
            xhr.withCredentials = false;
          }
        },
      });
      hlsRef.current = hls;
      hls.loadSource(streamSession.streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (streamSession.pass?.lastPositionSeconds > 4) {
          video.currentTime = streamSession.pass.lastPositionSeconds;
        }
      });
      hls.on(Hls.Events.ERROR, (_ev, data) => {
        if (data?.fatal && data?.response?.code === 403) {
          hls.destroy();
          onPassLocked?.('CONSUMED');
        } else if (data?.fatal && data?.response?.code === 409) {
          hls.destroy();
          onPassLocked?.('SESSION_SUPERSEDED');
        } else if (data?.fatal && data?.type === Hls.ErrorTypes.NETWORK_ERROR) {
          setStatusError(
            'Stream segment blocked or network dropped. If streaming via Cloudflare R2, check bucket CORS configuration and reload.'
          );
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = streamSession.streamUrl;
    } else {
      setStatusError('Your browser does not support encrypted HLS video playback.');
    }

    const sendHeartbeat = async () => {
      if (!video || !streamSession?.pass?.id) return;
      const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 24;
      const position = video.currentTime || 0;
      try {
        const res = await apiFetch('/api/watch/heartbeat', {
          method: 'POST',
          body: JSON.stringify({
            passId: streamSession.pass.id,
            sessionId: streamSession.sessionId,
            positionSeconds: position,
            durationSeconds: duration,
          }),
        });
        setProgressPct(res.maxWatchedPercent);
        setRemainingSeconds(res.remainingSeconds);
        if (res.consumed) {
          hls?.destroy();
          onPassLocked?.('CONSUMED');
        }
      } catch (err) {
        if (err.status === 409) {
          hls?.destroy();
          onPassLocked?.('SESSION_SUPERSEDED');
        } else if (err.status === 403) {
          hls?.destroy();
          onPassLocked?.('CONSUMED');
        }
      }
    };

    const hbTimer = window.setInterval(sendHeartbeat, 6000);
    const onEnded = () => sendHeartbeat();
    const onPause = () => sendHeartbeat();
    video.addEventListener('ended', onEnded);
    video.addEventListener('pause', onPause);

    return () => {
      window.clearInterval(hbTimer);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('pause', onPause);
      hls?.destroy();
    };
  }, [streamSession, onPassLocked]);

  const wmPos = WATERMARK_POSITIONS[wmIndex];
  const remainingHrs =
    remainingSeconds !== null
      ? `${Math.floor(remainingSeconds / 3600)}h ${Math.floor((remainingSeconds % 3600) / 60)}m`
      : '12h window';

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 12,
          padding: '12px 16px',
          borderRadius: 14,
          background: '#fff',
          border: '1.5px solid var(--border-warm)',
          fontSize: '0.86rem',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#047857', fontWeight: 700 }}>
          <ShieldCheck size={16} />
          AES-128 Encrypted One-Time Stream • Ticket {streamSession.pass.ticketCode}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, color: 'var(--bg-maroon)', fontWeight: 700 }}>
          <span>Watched: {progressPct}% (locks at 92%)</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Clock size={14} /> {remainingHrs} left
          </span>
        </span>
      </div>

      {statusError && (
        <div className="card" style={{ color: '#fca5a5', marginBottom: 12 }}>
          {statusError}
        </div>
      )}

      <div
        className="player-container"
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
      >
        <div
          className="forensic-watermark"
          style={{ top: wmPos.top, left: wmPos.left, transform: wmPos.transform }}
        >
          {streamSession.watermark?.maskedEmail} • {streamSession.watermark?.ticketCode} • NO DOWNLOAD
        </div>

        <video
          ref={videoRef}
          className="player-video"
          controls
          playsInline
          controlsList="nodownload noplaybackrate"
          disablePictureInPicture
          onContextMenu={(e) => e.preventDefault()}
        />
      </div>
    </div>
  );
}
