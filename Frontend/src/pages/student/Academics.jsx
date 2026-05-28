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
      const [recordsRes, summaryRes] = await Promise.all([
        api.get('/student/academics'),
        api.get('/student/academics/summary')
      ])
      setRecords(recordsRes.data.data)
      setSummary(summaryRes.data.data)
    } catch (error) {
      console.error('Failed to fetch records:', error)
    } finally {
      setLoading(false)
    }
  }

  const getGradeColor = (grade) => {
    const gradeColors = {
      'A+': 'text-green-600 dark:text-green-400',
      'A': 'text-green-600 dark:text-green-400',
      'B+': 'text-blue-600 dark:text-blue-400',
      'B': 'text-blue-600 dark:text-blue-400',
      'C+': 'text-yellow-600 dark:text-yellow-400',
      'C': 'text-yellow-600 dark:text-yellow-400',
      'D': 'text-orange-600 dark:text-orange-400',
      'F': 'text-red-600 dark:text-red-400'
    }
    return gradeColors[grade] || 'text-gray-600 dark:text-gray-400'
  }

  const getPercentageColor = (percentage) => {
    if (percentage >= 90) return 'bg-green-500'
    if (percentage >= 75) return 'bg-blue-500'
    if (percentage >= 60) return 'bg-yellow-500'
    if (percentage >= 40) return 'bg-orange-500'
    return 'bg-red-500'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Academic Records</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">View your grades and academic progress</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {summary?.overallPercentage || 0}%
              </p>
              <p className="text-sm text-gray-500">Overall Score</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
              <Award className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className={`text-2xl font-bold ${getGradeColor(summary?.overallGrade)}`}>
                {summary?.overallGrade || 'N/A'}
              </p>
              <p className="text-sm text-gray-500">Grade</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {summary?.totalSubjects || 0}
              </p>
              <p className="text-sm text-gray-500">Subjects</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {summary?.rank || '-'}
              </p>
              <p className="text-sm text-gray-500">Class Rank</p>
            </div>
          </div>
        </div>
      </div>

      {/* Subject-wise Performance */}
      <div className="bg-white dark:bg-dark-200 rounded-xl shadow-sm border border-gray-100 dark:border-dark-100 overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-dark-100">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Subject-wise Performance</h2>
        </div>

        <div className="divide-y divide-gray-200 dark:divide-dark-100">
          {records.map((subject) => (
            <div key={subject.subject}>
              <button
                onClick={() => setExpandedSubject(expandedSubject === subject.subject ? null : subject.subject)}
                className="w-full p-6 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-dark-100/50 transition"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                    <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-gray-900 dark:text-white">{subject.subject}</p>
                    <p className="text-sm text-gray-500">{subject.teacher}</p>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900 dark:text-white">
                      {subject.percentage}%
                    </p>
                    <p className={`text-sm font-medium ${getGradeColor(subject.grade)}`}>
                      Grade: {subject.grade}
                    </p>
                  </div>
                  <div className="w-24 h-2 bg-gray-200 dark:bg-dark-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${getPercentageColor(subject.percentage)}`}
                      style={{ width: `${subject.percentage}%` }}
                    />
                  </div>
                  {expandedSubject === subject.subject ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </div>
              </button>

              {expandedSubject === subject.subject && subject.exams && (
                <div className="px-6 pb-6">
                  <div className="bg-gray-50 dark:bg-dark-100 rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-dark-200">
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Exam</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Date</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Score</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Max</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Percentage</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-dark-200">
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
                              <span className={`px-2 py-1 rounded text-sm ${
                                exam.percentage >= 75 ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400' :
                                exam.percentage >= 50 ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400' :
                                'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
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
          <div className="text-center py-12">
            <BookOpen className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500 dark:text-gray-400">No academic records found</p>
          </div>
        )}
      </div>

      {/* Performance Chart Placeholder */}
      <div className="bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Performance Trend</h2>
        <div className="h-64 flex items-center justify-center border-2 border-dashed border-gray-200 dark:border-dark-100 rounded-lg">
          <div className="text-center text-gray-500 dark:text-gray-400">
            <TrendingUp className="w-12 h-12 mx-auto mb-2" />
            <p>Performance chart will render here</p>
            <p className="text-sm">Install recharts for visualization</p>
          </div>
        </div>
      </div>
    </div>
  )
}
