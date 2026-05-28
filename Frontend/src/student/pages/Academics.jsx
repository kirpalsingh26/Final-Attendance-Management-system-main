import { useState, useEffect } from 'react'
import api from '../../services/api'
import {
  BookOpen,
  TrendingUp,
  Award,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText
} from 'lucide-react'

export default function Academics() {
  const [records, setRecords] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [expandedSubject, setExpandedSubject] = useState(null)

  useEffect(() => {
    fetchRecords()
  }, [])

  const fetchRecords = async () => {
    try {
      const recordsRes = await api.get('/student/academic-records')
      const rawRecords = recordsRes.data.data?.records || []
      // Flatten subjects across all semesters for display
      const subjects = rawRecords.flatMap(r =>
        (r.subjects || []).map(s => ({
          subject: s.name,
          teacher: s.teacher?.name || 'N/A',
          percentage: s.maxMarks > 0 ? Math.round((s.totalMarks / s.maxMarks) * 100) : 0,
          grade: s.grade || 'N/A',
          exams: [
            ...(s.internalMarks != null ? [{ name: 'Internal', score: s.internalMarks, maxScore: 30, date: r.updatedAt, percentage: Math.round((s.internalMarks/30)*100) }] : []),
            ...(s.midtermMarks != null ? [{ name: 'Midterm', score: s.midtermMarks, maxScore: 30, date: r.updatedAt, percentage: Math.round((s.midtermMarks/30)*100) }] : []),
            ...(s.finalMarks != null ? [{ name: 'Final', score: s.finalMarks, maxScore: 100, date: r.updatedAt, percentage: Math.round((s.finalMarks/100)*100) }] : [])
          ]
        }))
      )
      setRecords(subjects)
      // Compute summary
      if (subjects.length > 0) {
        const avg = Math.round(subjects.reduce((acc, s) => acc + s.percentage, 0) / subjects.length)
        const gradeMap = { 90: 'A+', 80: 'A', 70: 'B+', 60: 'B', 50: 'C+', 40: 'C', 33: 'D' }
        const grade = Object.entries(gradeMap).reverse().find(([min]) => avg >= Number(min))?.[1] || 'F'
        setSummary({ overallPercentage: avg, overallGrade: grade, totalSubjects: subjects.length, rank: '—' })
      }
    } catch (error) {
      console.error('Failed to fetch records:', error)
    } finally {
      setLoading(false)
    }
  }

  const getGradeColor = (grade) => {
    const gradeColors = {
      'A+': 'text-green-700',
      'A': 'text-green-700',
      'B+': 'text-blue-700',
      'B': 'text-blue-700',
      'C+': 'text-yellow-700',
      'C': 'text-yellow-700',
      'D': 'text-orange-700',
      'F': 'text-red-700'
    }
    return gradeColors[grade] || 'text-ink/60'
  }

  const getPercentageColor = (percentage) => {
    if (percentage >= 90) return 'bg-green-500 border-green-600'
    if (percentage >= 75) return 'bg-blue-500 border-blue-600'
    if (percentage >= 60) return 'bg-yellow-500 border-yellow-600'
    if (percentage >= 40) return 'bg-orange-500 border-orange-600'
    return 'bg-red-500 border-red-600'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner w-8 h-8" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Academic Records</h1>
          <p className="page-subtitle">View your grades and academic performance</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="stat-icon bg-purple-100 text-purple-600"><TrendingUp className="w-5 h-5" /></div>
          <p className="text-2xl font-display text-ink">{summary?.overallPercentage || 0}%</p>
          <p className="text-xs text-ink/50 mt-0.5">Overall Score</p>
        </div>
        <div className="stat-card">
          <div className="stat-icon bg-green-100 text-green-600"><Award className="w-5 h-5" /></div>
          <p className={`text-2xl font-display ${getGradeColor(summary?.overallGrade)}`}>{summary?.overallGrade || 'N/A'}</p>
          <p className="text-xs text-ink/50 mt-0.5">Overall Grade</p>
        </div>
        <div className="stat-card">
          <div className="stat-icon bg-blue-100 text-blue-600"><BookOpen className="w-5 h-5" /></div>
          <p className="text-2xl font-display text-ink">{summary?.totalSubjects || 0}</p>
          <p className="text-xs text-ink/50 mt-0.5">Subjects</p>
        </div>
        <div className="stat-card">
          <div className="stat-icon bg-orange-100 text-orange-600"><FileText className="w-5 h-5" /></div>
          <p className="text-2xl font-display text-ink">{summary?.rank || '—'}</p>
          <p className="text-xs text-ink/50 mt-0.5">Class Rank</p>
        </div>
      </div>

      {/* Subject-wise Performance */}
      <div className="card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-ink/15 bg-primary-50/50">
          <h2 className="text-sm font-display text-ink">Subject-wise Performance</h2>
        </div>

        <div className="divide-y divide-ink/10">
          {records.map((subject) => (
            <div key={subject.subject}>
              <button
                onClick={() => setExpandedSubject(expandedSubject === subject.subject ? null : subject.subject)}
                className="w-full px-5 py-4 flex items-center justify-between hover:bg-primary-50/50 transition text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-blue-100 rounded-xl border border-ink/10 flex items-center justify-center">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-ink">{subject.subject}</p>
                    <p className="text-xs text-ink/50">{subject.teacher}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-base font-display text-ink">{subject.percentage}%</p>
                    <p className={`text-xs font-semibold ${getGradeColor(subject.grade)}`}>Grade {subject.grade}</p>
                  </div>
                  <div className="w-20 progress-track">
                    <div className={`progress-bar ${getPercentageColor(subject.percentage)}`} style={{ width: `${subject.percentage}%` }} />
                  </div>
                  {expandedSubject === subject.subject
                    ? <ChevronUp className="w-4 h-4 text-ink/40" />
                    : <ChevronDown className="w-4 h-4 text-ink/40" />}
                </div>
              </button>

              {expandedSubject === subject.subject && subject.exams && (
                <div className="px-6 pb-6">
                  <div className="bg-primary-50 rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-ink/10">
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Exam</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Date</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Score</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Max</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Percentage</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink/10">
                        {subject.exams.map((exam, index) => (
                          <tr key={index}>
                            <td className="px-4 py-3 text-gray-900 dark:text-white">{exam.name}</td>
                            <td className="px-4 py-3 text-center text-gray-600 dark:text-gray-400">
                              {new Date(exam.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                            </td>
                            <td className="px-4 py-3 text-center font-medium text-gray-900 dark:text-white">
                              {exam.score}
                            </td>
                            <td className="px-4 py-3 text-center text-gray-600 dark:text-gray-400">
                              {exam.maxScore}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`badge ${
                                exam.percentage >= 75 ? 'badge-green' :
                                exam.percentage >= 50 ? 'badge-yellow' : 'badge-red'
                              }`}>
                                {exam.percentage}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {records.length === 0 && (
          <div className="empty-state">
            <BookOpen className="w-10 h-10 text-ink/30 mb-3" />
            <p className="font-semibold text-ink/60">No academic records yet</p>
            <p className="text-sm text-ink/40 mt-1">Records will appear once entered by your teacher</p>
          </div>
        )}
      </div>

      {/* Performance Chart Placeholder */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-ink mb-4">Performance Trend</h2>
        <div className="h-64 flex items-center justify-center border-2 border-dashed border-ink/20 rounded-lg">
          <div className="text-center text-ink/60">
            <TrendingUp className="w-12 h-12 mx-auto mb-2" />
            <p>Performance chart will render here</p>
            <p className="text-sm">Install recharts for visualization</p>
          </div>
        </div>
      </div>
    </div>
  )
}
