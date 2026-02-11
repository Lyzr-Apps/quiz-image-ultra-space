'use client'

import { useState, useEffect } from 'react'
import { callAIAgent, type AIAgentResponse } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Loader2 } from 'lucide-react'
import { FaCheckCircle, FaTimesCircle, FaTrophy, FaBrain, FaPlay, FaRedo } from 'react-icons/fa'

// Agent Configuration
const AGENT_ID = '698c05d9119e6354c3ba6509'
const TOTAL_QUESTIONS = 5

// Theme Colors - Sunset palette
const THEME_VARS = {
  '--background': '30 40% 98%',
  '--foreground': '20 40% 10%',
  '--card': '30 40% 96%',
  '--card-foreground': '20 40% 10%',
  '--popover': '30 40% 94%',
  '--popover-foreground': '20 40% 10%',
  '--primary': '24 95% 53%',
  '--primary-foreground': '30 40% 98%',
  '--secondary': '30 35% 92%',
  '--secondary-foreground': '20 40% 15%',
  '--accent': '12 80% 50%',
  '--accent-foreground': '30 40% 98%',
  '--destructive': '0 84% 60%',
  '--destructive-foreground': '0 0% 98%',
  '--muted': '30 30% 90%',
  '--muted-foreground': '20 25% 45%',
  '--border': '30 35% 88%',
  '--input': '30 30% 80%',
  '--ring': '24 95% 53%',
  '--radius': '0.875rem',
} as React.CSSProperties

// TypeScript Interfaces
interface QuizOption {
  id: string
  text: string
}

interface QuizQuestion {
  question: string
  image_description: string
  options: QuizOption[]
  correct_answer: string
  explanation: string
  current_score: string
  question_number: number
  image_url: string
}

type Screen = 'welcome' | 'quiz' | 'results'

// Helper function to render markdown
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

// Welcome Screen Component
function WelcomeScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex items-center justify-center min-h-screen px-4">
      <Card className="w-full max-w-2xl bg-white/10 backdrop-blur-lg border border-white/20 shadow-xl">
        <CardHeader className="text-center space-y-4 pb-6">
          <div className="flex justify-center">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary via-accent to-destructive flex items-center justify-center shadow-lg shadow-primary/25">
              <FaBrain className="w-12 h-12 text-primary-foreground" />
            </div>
          </div>
          <CardTitle className="text-4xl font-bold tracking-tight bg-gradient-to-br from-primary via-accent to-destructive bg-clip-text text-transparent">
            Image-Based Quiz
          </CardTitle>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Test your visual recognition skills! Each question features a unique AI-generated image with multiple-choice answers.
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-secondary/50 rounded-[0.875rem] p-4 text-center">
              <div className="text-3xl font-bold text-primary mb-1">{TOTAL_QUESTIONS}</div>
              <div className="text-sm text-muted-foreground">Questions</div>
            </div>
            <div className="bg-secondary/50 rounded-[0.875rem] p-4 text-center">
              <div className="text-3xl font-bold text-accent mb-1">~5</div>
              <div className="text-sm text-muted-foreground">Minutes</div>
            </div>
          </div>
          <Button
            onClick={onStart}
            className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-primary to-accent hover:shadow-xl hover:shadow-primary/25 transition-all duration-300"
          >
            <FaPlay className="mr-2" />
            Start Quiz
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

// Quiz Screen Component
function QuizScreen({
  question,
  onAnswer,
  loading,
  selectedAnswer,
  isAnswered,
  onNext,
}: {
  question: QuizQuestion | null
  onAnswer: (answer: string) => void
  loading: boolean
  selectedAnswer: string | null
  isAnswered: boolean
  onNext: () => void
}) {
  const [imageError, setImageError] = useState(false)
  const [imageLoading, setImageLoading] = useState(true)

  useEffect(() => {
    setImageError(false)
    setImageLoading(true)
  }, [question?.image_url])

  if (loading && !question) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground">Generating your question...</p>
        </div>
      </div>
    )
  }

  if (!question) return null

  const isCorrect = selectedAnswer === question.correct_answer

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Progress and Score Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="text-sm text-muted-foreground font-medium">
              Question {question.question_number} of {TOTAL_QUESTIONS}
            </div>
            <div className="h-2 w-48 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-500"
                style={{ width: `${(question.question_number / TOTAL_QUESTIONS) * 100}%` }}
              />
            </div>
          </div>
          <Badge className="text-lg font-bold px-4 py-2 bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-lg">
            {question.current_score}
          </Badge>
        </div>

        {/* Image Display */}
        <Card className="overflow-hidden bg-white/10 backdrop-blur-lg border border-white/20 shadow-xl">
          <CardContent className="p-0">
            <div className="relative w-full" style={{ minHeight: '400px' }}>
              {imageLoading && !imageError && (
                <div className="absolute inset-0 flex items-center justify-center bg-muted/50 animate-pulse">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              )}
              {question.image_url && !imageError ? (
                <img
                  src={question.image_url}
                  alt={question.image_description || 'Quiz question image'}
                  className="w-full h-auto object-contain max-h-[500px]"
                  onLoad={() => setImageLoading(false)}
                  onError={() => {
                    setImageError(true)
                    setImageLoading(false)
                  }}
                />
              ) : imageError ? (
                <div className="flex items-center justify-center h-[400px] bg-muted/50">
                  <p className="text-sm text-muted-foreground">Image failed to load</p>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>

        {/* Question */}
        <Card className="bg-white/10 backdrop-blur-lg border border-white/20 shadow-xl">
          <CardContent className="p-6">
            <h2 className="text-2xl font-bold tracking-tight leading-relaxed">
              {question.question}
            </h2>
          </CardContent>
        </Card>

        {/* Options */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.isArray(question.options) &&
            question.options.map((option) => {
              const isSelected = selectedAnswer === option.id
              const showCorrect = isAnswered && option.id === question.correct_answer
              const showIncorrect = isAnswered && isSelected && !isCorrect

              return (
                <button
                  key={option.id}
                  onClick={() => !isAnswered && onAnswer(option.id)}
                  disabled={isAnswered}
                  className={`relative p-6 rounded-[0.875rem] text-left transition-all duration-300 border-2 ${!isAnswered ? isSelected ? 'bg-primary/20 border-primary shadow-lg shadow-primary/25 scale-[1.02]' : 'bg-white/10 backdrop-blur-lg border-white/20 hover:bg-white/20 hover:border-primary/50 hover:scale-[1.02] hover:shadow-lg' : showCorrect ? 'bg-green-500/20 border-green-500 shadow-lg shadow-green-500/25' : showIncorrect ? 'bg-destructive/20 border-destructive shadow-lg shadow-destructive/25' : 'bg-white/5 backdrop-blur-lg border-white/10'} ${isAnswered ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${!isAnswered ? isSelected ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground' : showCorrect ? 'bg-green-500 text-white' : showIncorrect ? 'bg-destructive text-destructive-foreground' : 'bg-muted text-muted-foreground'}`}
                    >
                      {option.id}
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="font-medium leading-relaxed">{option.text}</p>
                    </div>
                    {showCorrect && (
                      <FaCheckCircle className="flex-shrink-0 w-6 h-6 text-green-500" />
                    )}
                    {showIncorrect && (
                      <FaTimesCircle className="flex-shrink-0 w-6 h-6 text-destructive" />
                    )}
                  </div>
                </button>
              )
            })}
        </div>

        {/* Explanation */}
        {isAnswered && question.explanation && (
          <Card
            className={`bg-white/10 backdrop-blur-lg border shadow-xl ${isCorrect ? 'border-green-500/50 shadow-green-500/10' : 'border-destructive/50 shadow-destructive/10'}`}
          >
            <CardHeader>
              <div className="flex items-center gap-3">
                {isCorrect ? (
                  <FaCheckCircle className="w-6 h-6 text-green-500" />
                ) : (
                  <FaTimesCircle className="w-6 h-6 text-destructive" />
                )}
                <CardTitle className="text-xl">
                  {isCorrect ? 'Correct!' : 'Incorrect'}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-foreground/90 leading-relaxed">
                {renderMarkdown(question.explanation)}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Next Button */}
        {isAnswered && (
          <Button
            onClick={onNext}
            disabled={loading}
            className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-primary to-accent hover:shadow-xl hover:shadow-primary/25 transition-all duration-300"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 animate-spin" />
                Loading Next Question...
              </>
            ) : question.question_number >= TOTAL_QUESTIONS ? (
              'See Results'
            ) : (
              'Next Question'
            )}
          </Button>
        )}
      </div>
    </div>
  )
}

// Results Screen Component
function ResultsScreen({
  score,
  totalQuestions,
  onPlayAgain,
  onExit,
}: {
  score: number
  totalQuestions: number
  onPlayAgain: () => void
  onExit: () => void
}) {
  const percentage = (score / totalQuestions) * 100

  const getMessage = () => {
    if (score === totalQuestions) return 'Perfect! Outstanding work!'
    if (score >= 4) return 'Great job! Almost perfect!'
    if (score >= 3) return 'Good effort! Keep practicing!'
    return 'Keep trying! Practice makes perfect!'
  }

  const getColor = () => {
    if (score === totalQuestions) return 'from-green-500 to-emerald-500'
    if (score >= 4) return 'from-primary to-accent'
    if (score >= 3) return 'from-accent to-primary'
    return 'from-destructive to-orange-500'
  }

  return (
    <div className="flex items-center justify-center min-h-screen px-4">
      <Card className="w-full max-w-2xl bg-white/10 backdrop-blur-lg border border-white/20 shadow-xl">
        <CardHeader className="text-center space-y-4 pb-6">
          <div className="flex justify-center">
            <div
              className={`w-32 h-32 rounded-full bg-gradient-to-br ${getColor()} flex items-center justify-center shadow-2xl shadow-primary/25`}
            >
              <FaTrophy className="w-16 h-16 text-white" />
            </div>
          </div>
          <CardTitle className="text-4xl font-bold tracking-tight">Quiz Complete!</CardTitle>
          <p className="text-muted-foreground text-lg leading-relaxed">{getMessage()}</p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Score Display */}
          <div className="bg-gradient-to-br from-secondary/50 to-muted/50 rounded-[0.875rem] p-8 text-center">
            <div className="text-6xl font-bold bg-gradient-to-br from-primary via-accent to-destructive bg-clip-text text-transparent mb-2">
              {score}/{totalQuestions}
            </div>
            <div className="text-lg text-muted-foreground font-medium">Final Score</div>
            <div className="mt-4 h-3 bg-background/50 rounded-full overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r ${getColor()} transition-all duration-1000`}
                style={{ width: `${percentage}%` }}
              />
            </div>
            <div className="mt-2 text-sm text-muted-foreground font-semibold">
              {percentage.toFixed(0)}% Correct
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-4">
            <Button
              onClick={onPlayAgain}
              className="h-14 text-lg font-semibold bg-gradient-to-r from-primary to-accent hover:shadow-xl hover:shadow-primary/25 transition-all duration-300"
            >
              <FaRedo className="mr-2" />
              Play Again
            </Button>
            <Button
              onClick={onExit}
              variant="outline"
              className="h-14 text-lg font-semibold border-2 hover:bg-secondary/50 transition-all duration-300"
            >
              Exit
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// Main App Component
export default function Home() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('welcome')
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion | null>(null)
  const [questionNumber, setQuestionNumber] = useState(1)
  const [score, setScore] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [isAnswered, setIsAnswered] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sessionId] = useState(() => `quiz_${Date.now()}`)

  const parseQuizResponse = (result: AIAgentResponse): QuizQuestion | null => {
    if (!result.success) return null

    const data = result.response?.result
    const imageUrl =
      result.module_outputs?.artifact_files?.[0]?.file_url ??
      result.response?.result?.image_url ??
      ''

    return {
      question: data?.question ?? '',
      image_description: data?.image_description ?? '',
      options: Array.isArray(data?.options) ? data.options : [],
      correct_answer: data?.correct_answer ?? '',
      explanation: data?.explanation ?? '',
      current_score: data?.current_score ?? '0/0',
      question_number: data?.question_number ?? 1,
      image_url: imageUrl,
    }
  }

  const fetchQuestion = async (questionNum: number) => {
    setLoading(true)
    try {
      const topics = [
        'identifying an animal',
        'recognizing a famous landmark',
        'identifying a type of food',
        'recognizing a vehicle',
        'identifying a natural phenomenon',
      ]
      const topic = topics[questionNum - 1] || 'a general knowledge topic'

      const message = `Generate question ${questionNum} of ${TOTAL_QUESTIONS} with an image about ${topic}. Current score: ${score}/${questionNum - 1}`

      const result = await callAIAgent(message, AGENT_ID, { session_id: sessionId })
      const parsedQuestion = parseQuizResponse(result)

      if (parsedQuestion) {
        setCurrentQuestion(parsedQuestion)
      }
    } catch (error) {
      console.error('Error fetching question:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStartQuiz = async () => {
    setCurrentScreen('quiz')
    setQuestionNumber(1)
    setScore(0)
    setSelectedAnswer(null)
    setIsAnswered(false)
    await fetchQuestion(1)
  }

  const handleAnswer = (answer: string) => {
    if (isAnswered) return
    setSelectedAnswer(answer)
    setIsAnswered(true)

    if (answer === currentQuestion?.correct_answer) {
      setScore((prev) => prev + 1)
    }
  }

  const handleNext = async () => {
    if (questionNumber >= TOTAL_QUESTIONS) {
      setCurrentScreen('results')
      return
    }

    const nextQuestion = questionNumber + 1
    setQuestionNumber(nextQuestion)
    setSelectedAnswer(null)
    setIsAnswered(false)
    await fetchQuestion(nextQuestion)
  }

  const handlePlayAgain = () => {
    setCurrentScreen('welcome')
    setCurrentQuestion(null)
    setQuestionNumber(1)
    setScore(0)
    setSelectedAnswer(null)
    setIsAnswered(false)
  }

  const handleExit = () => {
    setCurrentScreen('welcome')
    setCurrentQuestion(null)
    setQuestionNumber(1)
    setScore(0)
    setSelectedAnswer(null)
    setIsAnswered(false)
  }

  return (
    <div
      style={THEME_VARS}
      className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background text-foreground"
    >
      {currentScreen === 'welcome' && <WelcomeScreen onStart={handleStartQuiz} />}

      {currentScreen === 'quiz' && (
        <QuizScreen
          question={currentQuestion}
          onAnswer={handleAnswer}
          loading={loading}
          selectedAnswer={selectedAnswer}
          isAnswered={isAnswered}
          onNext={handleNext}
        />
      )}

      {currentScreen === 'results' && (
        <ResultsScreen
          score={score}
          totalQuestions={TOTAL_QUESTIONS}
          onPlayAgain={handlePlayAgain}
          onExit={handleExit}
        />
      )}
    </div>
  )
}
