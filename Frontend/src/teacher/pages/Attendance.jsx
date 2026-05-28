import { useState, useEffect, useRef, useCallback } from 'react'
import * as faceapi from 'face-api.js'
import api from '../../services/api'
import { useAuthStore } from '../../stores/authStore'
import {
  Camera, Play, Square, CheckCircle, XCircle, Clock, Users, AlertCircle,
  Loader2, RefreshCw, BookOpen, Radio, UserCheck, ScanFace, UserPlus, Zap, X,
} from 'lucide-react'

// ─── Face descriptor helpers (localStorage) ───────────────────────────────────
const STORAGE_KEY = (id) => `face_desc_${id}`

function saveFaceDescriptor(studentId, descriptor) {
  try { localStorage.setItem(STORAGE_KEY(studentId), JSON.stringify(Array.from(descriptor))) } catch {}
}
function loadFaceDescriptor(studentId) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY(studentId))
    return raw ? new Float32Array(JSON.parse(raw)) : null
  } catch { return null }
}

// ─── Keyframe CSS for "Present" banner animation ──────────────────────────────
const BANNER_CSS = `
@keyframes presentPop {
  0%   { opacity: 0; transform: translateX(-50%) translateY(30px) scale(0.85); }
  55%  { opacity: 1; transform: translateX(-50%) translateY(-6px) scale(1.04); }
  75%  { transform: translateX(-50%) translateY(0px) scale(0.98); }
  100% { opacity: 1; transform: translateX(-50%) translateY(0px) scale(1); }
}
@keyframes presentGlow {
  0%, 100% { box-shadow: 0 0 0 0 rgba(34,197,94,0.0), 4px 4px 0 0 rgba(21,128,61,0.9); }
  50%       { box-shadow: 0 0 24px 8px rgba(34,197,94,0.5), 4px 4px 0 0 rgba(21,128,61,0.9); }
}
@keyframes presentFadeOut {
  0%   { opacity: 1; transform: translateX(-50%) translateY(0px) scale(1); }
  100% { opacity: 0; transform: translateX(-50%) translateY(-14px) scale(0.92); }
}
@keyframes checkDraw {
  0%   { stroke-dashoffset: 50; }
  100% { stroke-dashoffset: 0; }
}
.present-banner-enter {
  animation: presentPop 0.45s cubic-bezier(0.34,1.56,0.64,1) forwards,
             presentGlow 1.6s ease-in-out 0.5s 2;
}
.present-banner-exit { animation: presentFadeOut 0.35s ease-in forwards; }
`

// ─── Present Banner Component ─────────────────────────────────────────────────
function PresentBanner({ match, onDone }) {
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    const t1 = setTimeout(() => setExiting(true), 2800)
    const t2 = setTimeout(() => onDone(), 3200)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [onDone])

  return (
    <div
      className={exiting ? 'present-banner-exit' : 'present-banner-enter'}
      style={{
        position: 'absolute',
        bottom: 18,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 30,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        background: 'linear-gradient(135deg, #14532d 0%, #166534 60%, #15803d 100%)',
        border: '2px solid #4ade80',
        borderRadius: 16,
        padding: '12px 22px',
        minWidth: 240,
        maxWidth: 360,
        pointerEvents: 'none',
        color: '#fff',
        fontFamily: 'Space Grotesk, sans-serif',
      }}
    >
      {/* Animated checkmark circle */}
      <div style={{
        width: 42, height: 42, borderRadius: '50%',
        background: 'rgba(74,222,128,0.18)',
        border: '2px solid #4ade80',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline
            points="4,13 9,18 20,7"
            strokeDasharray="50"
            style={{ animation: 'checkDraw 0.4s ease 0.25s forwards', strokeDashoffset: 50 }}
          />
        </svg>
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', color: '#86efac', textTransform: 'uppercase', marginBottom: 3 }}>
          ✓ Marked Present
        </div>
        <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {match.name}
        </div>
        <div style={{ fontSize: 11, color: '#bbf7d0', marginTop: 2 }}>
          Confidence: {match.confidence}% · Face Recognition
        </div>
      </div>
    </div>
  )
}

// ─── Main Attendance Component ────────────────────────────────────────────────
export default function Attendance() {
  const [selectedClass, setSelectedClass] = useState('')
  const [subject, setSubject] = useState('')
  const [students, setStudents] = useState([])
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(false)
  const [endingSession, setEndingSession] = useState(false)
  const [error, setError] = useState('')
  const [markingId, setMarkingId] = useState(null)
  const [modelsLoaded, setModelsLoaded] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [detectionStatus, setDetectionStatus] = useState('idle')
  const [lastMatch, setLastMatch] = useState(null)
  const [enrollMode, setEnrollMode] = useState(null)
  const [enrollStatus, setEnrollStatus] = useState('')
  const [enrolledIds, setEnrolledIds] = useState(new Set())
  const [seeding, setSeeding] = useState(false)
  // Banner queue: array of { name, confidence, id, key }
  const [banners, setBanners] = useState([])

  const videoRef = useRef(null)
  const overlayRef = useRef(null)
  const streamRef = useRef(null)
  const loopRef = useRef(null)
  const matchCooldown = useRef({})
  // Tracks student IDs already confirmed present this session — prevents duplicate marks
  const recognizedSet = useRef(new Set())
  const seededRef = useRef(false)
  // Stable refs so detection loop always has fresh data without re-creating the callback
  const studentsRef = useRef([])
  const sessionRef = useRef(null)

  useEffect(() => { studentsRef.current = students }, [students])
  useEffect(() => { sessionRef.current = session }, [session])

  const { user } = useAuthStore()
  const assignedClasses = user?.assignedClasses || ['10-A', '10-B', '11-A', '11-B', '12-A', '12-B']

  useEffect(() => {
    const load = async () => {
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
          faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
          faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
        ])
        setModelsLoaded(true)
      } catch (e) { console.error('face-api models failed', e) }
    }
    load()
    return () => stopCamera()
  }, [])

  useEffect(() => {
    const ids = new Set(students.filter(s => !!loadFaceDescriptor(s._id)).map(s => s._id))
    setEnrolledIds(ids)
  }, [students])

  useEffect(() => { if (selectedClass) fetchStudents() }, [selectedClass])

  // Seed face descriptors from DB avatars once models + students are both ready
  useEffect(() => {
    if (!modelsLoaded || students.length === 0 || seededRef.current) return
    seededRef.current = true
    const run = async () => {
      const needsSeed = students.filter(s => s.avatar && !loadFaceDescriptor(s._id))
      if (needsSeed.length === 0) return
      setSeeding(true)
      for (const s of needsSeed) {
        try {
          const img = new Image()
          await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = s.avatar })
          const det = await faceapi
            .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.4 }))
            .withFaceLandmarks()
            .withFaceDescriptor()
          if (det) {
            saveFaceDescriptor(s._id, det.descriptor)
            setEnrolledIds(prev => new Set([...prev, s._id]))
          }
        } catch {}
      }
      setSeeding(false)
    }
    run()
  }, [modelsLoaded, students])

  const fetchStudents = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/teacher/students', { params: { class: selectedClass } })
      const list = Array.isArray(data.data) ? data.data : (data.data?.students ?? [])
      const mapped = list.map(s => ({ ...s, status: null }))
      setStudents(mapped)
      seededRef.current = false // reset so seeding runs again for this class
    } catch { setStudents([]) }
    finally { setLoading(false) }
  }

  const startSession = async () => {
    if (!selectedClass) { setError('Please select a class first'); return }
    if (!subject.trim()) { setError('Please enter a subject name'); return }
    setError('')
    recognizedSet.current = new Set()
    matchCooldown.current = {}
    try {
      const { data } = await api.post('/teacher/attendance/start-session', {
        class: selectedClass, subject: subject.trim(), sessionType: 'regular',
      })
      const att = data.data.attendance
      setSession(att)
      setStudents(prev => prev.map(s => {
        const rec = att.records?.find(r => r.student === s._id || r.student?._id === s._id)
        // Only restore non-absent statuses (DB starts everyone as absent; we treat that as "unmarked" visually)
        return rec ? { ...s, status: rec.status === 'absent' ? null : rec.status } : s
      }))
    } catch (e) { setError(e.response?.data?.message || 'Failed to start session') }
  }

  const endSession = async () => {
    if (!session) return
    setEndingSession(true)
    stopCamera()
    try {
      // Explicitly mark all still-unmarked students as absent before ending
      const unmarked = studentsRef.current.filter(s => !s.status)
      await Promise.allSettled(
        unmarked.map(s =>
          api.post('/teacher/attendance/mark', {
            attendanceId: session._id,
            studentId: s._id,
            status: 'absent',
            markedBy: 'system',
          })
        )
      )
      await api.post('/teacher/attendance/end-session', { attendanceId: session._id })

      // Update UI — all unmarked become absent
      setStudents(prev => prev.map(s => ({ ...s, status: s.status || 'absent' })))
      setSession(null)
      setSubject('')
      recognizedSet.current = new Set()
      matchCooldown.current = {}
    } catch (e) { setError(e.response?.data?.message || 'Failed to end session') }
    finally { setEndingSession(false) }
  }

  const markAttendance = useCallback(async (studentId, status, markedBy = 'manual') => {
    const sess = sessionRef.current
    if (!sess) return

    if (markedBy === 'face_recognition') {
      // Skip if already confirmed present this session
      if (recognizedSet.current.has(studentId)) return
      // Cooldown: prevent rapid re-fires within 10s
      const now = Date.now()
      if (matchCooldown.current[studentId] && now - matchCooldown.current[studentId] < 10000) return
      matchCooldown.current[studentId] = now
    }

    setMarkingId(studentId)
    try {
      await api.post('/teacher/attendance/mark', {
        attendanceId: sess._id, studentId, status, markedBy,
      })
      setStudents(prev => prev.map(s => s._id === studentId ? { ...s, status } : s))

      // Lock this student from being marked again via face recognition
      if (markedBy === 'face_recognition' && status === 'present') {
        recognizedSet.current.add(studentId)
      }
    } catch {}
    finally { setMarkingId(null) }
  }, [])

  const startCamera = async () => {
    setCameraError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setCameraActive(true)
    } catch (err) { setCameraError(`Camera error: ${err.message}`) }
  }

  const stopCamera = () => {
    cancelAnimationFrame(loopRef.current)
    loopRef.current = null
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null }
    setCameraActive(false)
    setDetectionStatus('idle')
    setLastMatch(null)
    if (overlayRef.current) {
      const ctx = overlayRef.current.getContext('2d')
      ctx.clearRect(0, 0, overlayRef.current.width, overlayRef.current.height)
    }
  }

  const buildLabeledDescriptors = useCallback(() => {
    const labeled = []
    for (const s of studentsRef.current) {
      const desc = loadFaceDescriptor(s._id)
      if (desc) labeled.push(new faceapi.LabeledFaceDescriptors(s._id, [desc]))
    }
    return labeled
  }, [])

  const runDetection = useCallback(async () => {
    const video = videoRef.current
    const canvas = overlayRef.current
    if (!video || !canvas || video.readyState < 2 || !modelsLoaded) {
      loopRef.current = requestAnimationFrame(runDetection)
      return
    }

    const opts = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 })
    const detections = await faceapi
      .detectAllFaces(video, opts)
      .withFaceLandmarks()
      .withFaceDescriptors()

    const { width, height } = video.getBoundingClientRect()
    canvas.width = width
    canvas.height = height
    const resized = faceapi.resizeResults(detections, { width, height })

    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, width, height)

    const labeled = buildLabeledDescriptors()
    // 0.42 distance threshold → only matches with ≥87% similarity pass — prevents false positives
    const matcher = labeled.length > 0 ? new faceapi.FaceMatcher(labeled, 0.42) : null

    setDetectionStatus(detections.length > 0 ? 'detecting' : 'idle')

    let frameMatch = null

    for (const det of resized) {
      const { x, y, width: bw, height: bh } = det.detection.box
      const mx = width - x - bw   // mirror x for CSS-mirrored video
      let label = 'Unknown'
      let color = '#facc15'
      let matched = null

      if (matcher) {
        const best = matcher.findBestMatch(det.descriptor)
        if (best.label !== 'unknown') {
          const student = studentsRef.current.find(s => s._id === best.label)
          if (student) {
            const confidence = Math.round((1 - best.distance) * 100)
            label = student.name
            // Already recognized this session → dimmed green; freshly matched → bright green
            color = recognizedSet.current.has(student._id) ? '#86efac' : '#4ade80'
            matched = { name: student.name, id: student._id, confidence }
          }
        }
      }

      // Draw bounding box
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.strokeRect(mx, y, bw, bh)

      // Corner accents
      const cs = 14
      ctx.lineWidth = 3
      ;[[mx, y, 1, 1], [mx + bw, y, -1, 1], [mx, y + bh, 1, -1], [mx + bw, y + bh, -1, -1]].forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath(); ctx.moveTo(cx + dx * cs, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * cs)
        ctx.strokeStyle = color; ctx.stroke()
      })

      // Name label
      const labelText = matched ? `${label} (${matched.confidence}%)` : label
      ctx.font = 'bold 13px sans-serif'
      const textW = ctx.measureText(labelText).width
      ctx.fillStyle = color; ctx.fillRect(mx, y - 26, textW + 14, 22)
      ctx.fillStyle = '#000'; ctx.fillText(labelText, mx + 7, y - 10)

      // Only mark present if: matched, session active, not already in recognizedSet, student not already present
      if (matched && sessionRef.current && !recognizedSet.current.has(matched.id)) {
        const student = studentsRef.current.find(s => s._id === matched.id)
        if (student && student.status !== 'present') {
          frameMatch = matched
          markAttendance(matched.id, 'present', 'face_recognition')
        }
      }
    }

    if (detections.length === 0) setLastMatch(null)

    if (frameMatch) {
      setLastMatch(frameMatch)
      setDetectionStatus('match')
      // Add to banner queue (deduplicated by student ID)
      setBanners(prev => [
        ...prev.filter(b => b.id !== frameMatch.id),
        { ...frameMatch, key: Date.now() },
      ])
    }

    loopRef.current = requestAnimationFrame(runDetection)
  }, [modelsLoaded, buildLabeledDescriptors, markAttendance])

  useEffect(() => {
    if (cameraActive && modelsLoaded) { loopRef.current = requestAnimationFrame(runDetection) }
    else { cancelAnimationFrame(loopRef.current) }
    return () => cancelAnimationFrame(loopRef.current)
  }, [cameraActive, modelsLoaded, runDetection])

  const enrollFace = async (studentId) => {
    const video = videoRef.current
    if (!video || !modelsLoaded) { setEnrollStatus('Camera or models not ready'); return }
    setEnrollStatus('Scanning...')
    try {
      const opts = new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.5 })
      const det = await faceapi.detectSingleFace(video, opts).withFaceLandmarks().withFaceDescriptor()
      if (!det) { setEnrollStatus('No face detected — look at the camera'); return }
      saveFaceDescriptor(studentId, det.descriptor)
      setEnrolledIds(prev => new Set([...prev, studentId]))
      setEnrollMode(null)
      setEnrollStatus('Face enrolled successfully!')
      setTimeout(() => setEnrollStatus(''), 3000)
    } catch (e) { setEnrollStatus(`Error: ${e.message}`) }
  }

  const removeEnrolledFace = (studentId) => {
    localStorage.removeItem(STORAGE_KEY(studentId))
    setEnrolledIds(prev => { const n = new Set(prev); n.delete(studentId); return n })
  }

  const stats = {
    total: students.length,
    present: students.filter(s => s.status === 'present').length,
    absent: students.filter(s => s.status === 'absent').length,
    late: students.filter(s => s.status === 'late').length,
    unmarked: students.filter(s => !s.status).length,
  }
  const pct = stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0

  return (
    <div className="space-y-6">
      {/* Inject keyframe CSS */}
      <style>{BANNER_CSS}</style>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-200 border border-ink/30 shadow-[2px_2px_0_0_rgba(31,41,55,0.25)] flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-ink" />
          </div>
          <div>
            <h1 className="text-2xl font-display text-ink">Take Attendance</h1>
            <p className="text-sm text-ink/60 mt-0.5">Manual marking · Real-time face recognition</p>
          </div>
        </div>
        {session && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-green-100 border border-green-400 rounded-lg shadow-[2px_2px_0_0_rgba(22,163,74,0.3)]">
            <Radio className="w-4 h-4 text-green-700 animate-pulse" />
            <span className="text-sm font-semibold text-green-800">Live · {selectedClass} · {session.subject}</span>
          </div>
        )}
      </div>

      {!modelsLoaded && (
        <div className="flex items-center gap-3 px-4 py-3 bg-yellow-50 border-2 border-yellow-400 rounded-xl text-yellow-800">
          <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />
          <span className="text-sm font-medium">Loading face recognition AI models (one-time)…</span>
        </div>
      )}

      {modelsLoaded && seeding && (
        <div className="flex items-center gap-3 px-4 py-3 bg-blue-50 border-2 border-blue-300 rounded-xl text-blue-800">
          <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />
          <span className="text-sm font-medium">Reading registered face photos… recognition will activate shortly.</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 px-4 py-3 bg-red-50 border-2 border-red-400 rounded-xl text-red-700">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm font-medium flex-1">{error}</span>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      <div className="card p-5">
        <div className="flex flex-col md:flex-row md:items-end gap-4">
          <div className="flex-1">
            <label className="label">Select Class</label>
            <select value={selectedClass} onChange={e => setSelectedClass(e.target.value)} disabled={!!session} className="input disabled:opacity-50">
              <option value="">— Choose a class —</option>
              {assignedClasses.map(cls => <option key={cls} value={cls}>{cls}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <label className="label">Subject</label>
            <input type="text" value={subject} onChange={e => setSubject(e.target.value)} disabled={!!session} placeholder="e.g. Data Structures" className="input disabled:opacity-50" />
          </div>
          <div className="flex gap-3">
            {!session ? (
              <button onClick={startSession} disabled={!selectedClass || !subject.trim()} className="btn btn-success gap-2 disabled:opacity-40">
                <Play className="w-4 h-4" /> Start Session
              </button>
            ) : (
              <button onClick={endSession} disabled={endingSession} className="btn btn-danger gap-2 disabled:opacity-60">
                {endingSession ? <Loader2 className="w-4 h-4 animate-spin" /> : <Square className="w-4 h-4" />}
                {endingSession ? 'Saving…' : 'End & Save'}
              </button>
            )}
          </div>
        </div>
      </div>

      {session && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Total',    value: stats.total,    color: 'bg-paper',     text: 'text-ink',        border: 'border-ink/30',     icon: '👥' },
              { label: 'Present',  value: stats.present,  color: 'bg-green-50',  text: 'text-green-700',  border: 'border-green-400',  icon: '✅' },
              { label: 'Absent',   value: stats.absent,   color: 'bg-red-50',    text: 'text-red-700',    border: 'border-red-400',    icon: '❌' },
              { label: 'Late',     value: stats.late,     color: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-400', icon: '⏰' },
              { label: 'Unmarked', value: stats.unmarked, color: 'bg-gray-50',   text: 'text-gray-600',   border: 'border-gray-300',   icon: '⬜' },
            ].map(s => (
              <div key={s.label} className={`${s.color} border-2 ${s.border} rounded-xl p-3 text-center shadow-[2px_2px_0_0_rgba(31,41,55,0.15)]`}>
                <div className="text-lg mb-0.5">{s.icon}</div>
                <p className={`text-2xl font-display ${s.text}`}>{s.value}</p>
                <p className={`text-xs font-medium ${s.text} opacity-80`}>{s.label}</p>
              </div>
            ))}
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-ink">Attendance Progress</span>
              <span className="text-sm font-bold text-primary-700">{pct}% Present</span>
            </div>
            <div className="h-3 bg-ink/10 rounded-full overflow-hidden border border-ink/20">
              <div className="h-full bg-gradient-to-r from-green-500 to-green-400 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
            <p className="text-xs text-ink/50 mt-1.5">{stats.present} of {stats.total} students marked present</p>
          </div>

          {/* Face Recognition Panel */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg text-ink flex items-center gap-2">
                <ScanFace className="w-5 h-5" /> Face Recognition
                {modelsLoaded && (
                  <span className="text-xs px-2 py-0.5 bg-green-100 border border-green-400 text-green-700 rounded-full font-sans font-medium">AI Ready</span>
                )}
              </h2>
              {!cameraActive ? (
                <button onClick={startCamera} disabled={!modelsLoaded} className="btn btn-primary gap-2 text-sm disabled:opacity-40">
                  <Camera className="w-4 h-4" /> Start Camera
                </button>
              ) : (
                <button onClick={stopCamera} className="btn gap-2 text-sm">
                  <Square className="w-3 h-3" /> Stop Camera
                </button>
              )}
            </div>

            {cameraError && (
              <div className="mb-3 flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-300 rounded-lg px-3 py-2">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />{cameraError}
              </div>
            )}

            {/* Video container — always in DOM so the stream always has a target */}
            <div
              className="relative w-full max-w-2xl mx-auto rounded-xl overflow-hidden border-2 border-ink/40 shadow-[4px_4px_0_0_rgba(31,41,55,0.35)] bg-black"
              style={{ aspectRatio: '16/9' }}
            >
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{
                  position: 'absolute', inset: 0,
                  width: '100%', height: '100%',
                  objectFit: 'cover',
                  display: cameraActive ? 'block' : 'none',
                  transform: 'scaleX(-1)',
                }}
              />
              <canvas
                ref={overlayRef}
                style={{
                  position: 'absolute', inset: 0,
                  width: '100%', height: '100%',
                  pointerEvents: 'none',
                  display: cameraActive ? 'block' : 'none',
                }}
              />
              {!cameraActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/50">
                  <Camera className="w-16 h-16" />
                  <p className="text-sm font-medium">Camera is off</p>
                  <p className="text-xs">{modelsLoaded ? 'Click Start Camera above' : 'Loading AI models…'}</p>
                </div>
              )}
              {cameraActive && (
                <div className="absolute top-3 left-3 z-10 pointer-events-none">
                  {detectionStatus === 'match' && lastMatch ? (
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-green-600/90 border border-green-300 rounded-lg text-white text-xs font-semibold shadow-lg">
                      <Zap className="w-3.5 h-3.5" />
                      {lastMatch.name} · {lastMatch.confidence}% · Marked Present
                    </div>
                  ) : detectionStatus === 'detecting' ? (
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-yellow-500/90 border border-yellow-300 rounded-lg text-white text-xs font-semibold shadow-lg">
                      <ScanFace className="w-3.5 h-3.5 animate-pulse" />
                      Face detected — matching…
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-black/60 border border-white/20 rounded-lg text-white/70 text-xs">
                      <Radio className="w-3 h-3 animate-pulse text-green-400" /> Live
                    </div>
                  )}
                </div>
              )}
              {/* Animated "Present" banners appear at bottom-center of video */}
              {banners.map(banner => (
                <PresentBanner
                  key={banner.key}
                  match={banner}
                  onDone={() => setBanners(prev => prev.filter(b => b.key !== banner.key))}
                />
              ))}
            </div>

            {cameraActive && (
              <p className="mt-3 text-center text-xs text-ink/50">
                Each student is marked <strong>Present</strong> only once per session upon verified face match.
                Unrecognized or unknown faces are ignored.
              </p>
            )}
            {enrollStatus && <p className="mt-2 text-center text-sm font-medium text-ink/80">{enrollStatus}</p>}
          </div>

          {/* Student List */}
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-ink/15 flex items-center justify-between bg-primary-50/50">
              <h2 className="font-display text-ink flex items-center gap-2">
                <Users className="w-5 h-5" /> Student Roll
                <span className="ml-1 px-2 py-0.5 text-xs bg-primary-200 border border-ink/20 rounded-full">{students.length}</span>
              </h2>
              <button onClick={fetchStudents} className="p-2 rounded-lg border border-ink/20 hover:bg-primary-100 transition text-ink/60" title="Refresh">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-16 gap-3 text-ink/50">
                <Loader2 className="w-7 h-7 animate-spin" /><span className="text-sm">Loading students…</span>
              </div>
            ) : students.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-ink/40">
                <Users className="w-12 h-12" /><p className="text-sm">No students found in this class</p>
              </div>
            ) : (
              <div className="divide-y divide-ink/10">
                {students.map(student => {
                  const isEnrolled = enrolledIds.has(student._id)
                  const isEnrolling = enrollMode === student._id
                  const rowBg =
                    student.status === 'present' ? 'bg-green-50 border-l-4 border-l-green-500' :
                    student.status === 'absent'  ? 'bg-red-50 border-l-4 border-l-red-500' :
                    student.status === 'late'    ? 'bg-yellow-50 border-l-4 border-l-yellow-500' :
                    'hover:bg-primary-50/40'

                  return (
                    <div key={student._id} className={`flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4 transition-colors ${rowBg}`}>
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-primary-200 border border-ink/30 flex items-center justify-center font-display text-ink flex-shrink-0">
                          {student.name?.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-ink truncate">{student.name}</p>
                          <p className="text-xs text-ink/50">Roll: {student.rollNumber} · {student.studentId}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isEnrolling ? (
                          <div className="flex items-center gap-2">
                            <button onClick={() => enrollFace(student._id)} className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border bg-blue-600 text-white border-blue-700">
                              <ScanFace className="w-3 h-3" /> Capture Face
                            </button>
                            <button onClick={() => setEnrollMode(null)} className="px-2 py-1.5 text-xs rounded-lg border border-ink/30 text-ink/60 hover:bg-paper">
                              Cancel
                            </button>
                          </div>
                        ) : isEnrolled ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs px-2 py-0.5 bg-blue-100 border border-blue-400 text-blue-700 rounded-full flex items-center gap-1">
                              <ScanFace className="w-3 h-3" /> Enrolled
                            </span>
                            <button onClick={() => removeEnrolledFace(student._id)} title="Remove face" className="p-1 rounded border border-red-300 text-red-500 hover:bg-red-50">
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              if (!cameraActive) { setCameraError('Start the camera first to enroll faces'); return }
                              setEnrollMode(student._id)
                              setEnrollStatus('')
                            }}
                            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-blue-400 text-blue-700 hover:bg-blue-50 transition"
                          >
                            <UserPlus className="w-3 h-3" /> Enroll Face
                          </button>
                        )}
                      </div>

                      <div className="sm:w-24">
                        {student.status === 'present' && <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-green-600 text-white text-xs font-semibold rounded-lg"><CheckCircle className="w-3 h-3" /> Present</span>}
                        {student.status === 'absent'  && <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-600 text-white text-xs font-semibold rounded-lg"><XCircle className="w-3 h-3" /> Absent</span>}
                        {student.status === 'late'    && <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-yellow-500 text-white text-xs font-semibold rounded-lg"><Clock className="w-3 h-3" /> Late</span>}
                        {!student.status && <span className="text-xs text-ink/35 italic">unmarked</span>}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {[
                          { s: 'present', label: 'P', icon: <CheckCircle className="w-3 h-3" />, active: 'bg-green-600 text-white border-green-700', inactive: 'bg-paper text-green-700 border-green-400 hover:bg-green-50' },
                          { s: 'late',    label: 'L', icon: <Clock className="w-3 h-3" />,        active: 'bg-yellow-500 text-white border-yellow-600', inactive: 'bg-paper text-yellow-700 border-yellow-400 hover:bg-yellow-50' },
                          { s: 'absent',  label: 'A', icon: <XCircle className="w-3 h-3" />,      active: 'bg-red-600 text-white border-red-700',        inactive: 'bg-paper text-red-700 border-red-400 hover:bg-red-50' },
                        ].map(btn => (
                          <button key={btn.s} onClick={() => markAttendance(student._id, btn.s)} disabled={markingId === student._id} title={`Mark ${btn.s}`}
                            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border transition shadow-[1px_1px_0_0_rgba(31,41,55,0.2)] disabled:opacity-50 ${student.status === btn.s ? btn.active : btn.inactive}`}>
                            {markingId === student._id ? <Loader2 className="w-3 h-3 animate-spin" /> : btn.icon}
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {students.length > 0 && !loading && (
              <div className="px-5 py-3 bg-primary-50/60 border-t border-ink/10 flex items-center gap-2 text-xs text-ink/60">
                <UserCheck className="w-4 h-4" />
                <span>{stats.present} present · {stats.absent} absent · {stats.late} late · {stats.unmarked} unmarked</span>
              </div>
            )}
          </div>
        </>
      )}

      {!session && (
        <div className="card flex flex-col items-center justify-center py-16 gap-3 text-ink/40">
          <ScanFace className="w-14 h-14" />
          <p className="text-sm">Select a class and subject, then click <strong className="text-ink/60">Start Session</strong></p>
        </div>
      )}
    </div>
  )
}
