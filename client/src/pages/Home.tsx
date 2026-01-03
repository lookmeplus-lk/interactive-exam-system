import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CheckCircle2, XCircle, ChevronRight, ChevronLeft, RotateCcw } from 'lucide-react';

interface Question {
  id: number;
  type: string;
  title: string;
  options: string[];
  correct: number;
  explanation: string;
}

interface Subject {
  id: string;
  name: string;
  icon: string;
  color: string;
  questions: Question[];
}

interface ExamData {
  subjects: Subject[];
}

export default function Home() {
  const [examData, setExamData] = useState<ExamData | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<{ [key: string]: number | null }>({});
  const [showExplanation, setShowExplanation] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/exam_data.json')
      .then(res => res.json())
      .then(data => {
        setExamData(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load exam data:', err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-foreground font-medium">加载试卷中...</p>
        </div>
      </div>
    );
  }

  if (!examData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-destructive font-medium">无法加载试卷数据</p>
        </div>
      </div>
    );
  }

  const subject = selectedSubject 
    ? examData.subjects.find(s => s.id === selectedSubject)
    : null;

  const currentQuestion = subject ? subject.questions[currentQuestionIndex] : null;
  const userAnswer = currentQuestion ? userAnswers[`${subject?.id}-${currentQuestion.id}`] : null;
  const isAnswered = userAnswer !== null && userAnswer !== undefined;
  const isCorrect = isAnswered && userAnswer === currentQuestion?.correct;

  const handleSelectAnswer = (optionIndex: number) => {
    if (!subject || !currentQuestion) return;
    const key = `${subject.id}-${currentQuestion.id}`;
    setUserAnswers(prev => ({
      ...prev,
      [key]: optionIndex
    }));
    setShowExplanation(true);
  };

  const handleNextQuestion = () => {
    if (subject && currentQuestionIndex < subject.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setShowExplanation(false);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
      setShowExplanation(false);
    }
  };

  const handleReset = () => {
    setSelectedSubject(null);
    setCurrentQuestionIndex(0);
    setUserAnswers({});
    setShowExplanation(false);
  };

  const calculateScore = () => {
    if (!subject) return 0;
    let correct = 0;
    subject.questions.forEach(q => {
      const key = `${subject.id}-${q.id}`;
      if (userAnswers[key] === q.correct) {
        correct++;
      }
    });
    return Math.round((correct / subject.questions.length) * 100);
  };

  const allQuestionsAnswered = subject && subject.questions.every(q => {
    const key = `${subject.id}-${q.id}`;
    return userAnswers[key] !== null && userAnswers[key] !== undefined;
  });

  // 科目选择界面
  if (!selectedSubject) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50">
        <div className="container py-12">
          {/* 页面标题 */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-foreground mb-4">
              📚 八年级全科目试卷系统
            </h1>
            <p className="text-lg text-muted-foreground">
              选择科目开始答题，实时反馈和详细解析
            </p>
          </div>

          {/* 科目网格 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {examData.subjects.map(subject => {
              const answeredCount = subject.questions.filter(q => {
                const key = `${subject.id}-${q.id}`;
                return userAnswers[key] !== null && userAnswers[key] !== undefined;
              }).length;

              return (
                <Card
                  key={subject.id}
                  className="exam-card cursor-pointer hover:scale-105 transition-transform p-6"
                  onClick={() => setSelectedSubject(subject.id)}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="text-5xl">{subject.icon}</div>
                    <div className="text-sm font-medium text-muted-foreground">
                      {answeredCount}/{subject.questions.length}
                    </div>
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">
                    {subject.name}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    {subject.questions.length} 道题目
                  </p>
                  <div className="progress-bar mb-4">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${(answeredCount / subject.questions.length) * 100}%`
                      }}
                    ></div>
                  </div>
                  <Button
                    className="w-full bg-primary hover:bg-primary/90 text-white"
                    onClick={() => setSelectedSubject(subject.id)}
                  >
                    开始答题 <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 答题界面
  if (!currentQuestion) {
    return <div>加载中...</div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container py-8">
        {/* 顶部导航 */}
        <div className="flex items-center justify-between mb-8">
          <Button
            variant="outline"
            onClick={handleReset}
            className="gap-2"
          >
            <ChevronLeft className="h-4 w-4" />
            返回科目
          </Button>
          <h2 className="text-2xl font-semibold text-foreground">
            {subject?.name}
          </h2>
          <div className="text-sm text-muted-foreground">
            {currentQuestionIndex + 1} / {subject?.questions.length}
          </div>
        </div>

        {/* 进度条 */}
        <div className="mb-8">
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{
                width: `${((currentQuestionIndex + 1) / (subject?.questions.length || 1)) * 100}%`
              }}
            ></div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 题目列表侧边栏 */}
          <div className="lg:col-span-1">
            <Card className="exam-card p-4 sticky top-8">
              <h3 className="font-semibold text-foreground mb-4">题目列表</h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {subject?.questions.map((q, idx) => {
                  const key = `${subject.id}-${q.id}`;
                  const answered = userAnswers[key] !== null && userAnswers[key] !== undefined;
                  const correct = answered && userAnswers[key] === q.correct;

                  return (
                    <button
                      key={q.id}
                      onClick={() => {
                        setCurrentQuestionIndex(idx);
                        setShowExplanation(false);
                      }}
                      className={`w-full p-3 rounded-lg text-sm font-medium transition-all text-left flex items-center gap-2 ${
                        idx === currentQuestionIndex
                          ? 'bg-primary text-white'
                          : answered
                          ? correct
                            ? 'bg-accent/20 text-accent'
                            : 'bg-destructive/20 text-destructive'
                          : 'bg-secondary text-foreground hover:bg-muted'
                      }`}
                    >
                      {answered && (
                        correct ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )
                      )}
                      <span>第 {idx + 1} 题</span>
                    </button>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* 主要答题区域 */}
          <div className="lg:col-span-2">
            <Card className="exam-card p-8">
              {/* 题目 */}
              <div className="mb-8">
                <h3 className="text-xl font-semibold text-foreground mb-4">
                  {currentQuestion.title}
                </h3>
              </div>

              {/* 选项 */}
              <div className="space-y-3 mb-8">
                {currentQuestion.options.map((option, idx) => {
                  const isSelected = userAnswer === idx;
                  const isCorrectOption = idx === currentQuestion.correct;
                  let buttonClass = 'option-button';

                  if (isAnswered) {
                    if (isCorrectOption) {
                      buttonClass += ' correct';
                    } else if (isSelected && !isCorrect) {
                      buttonClass += ' incorrect';
                    }
                  } else if (isSelected) {
                    buttonClass += ' selected';
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectAnswer(idx)}
                      disabled={isAnswered}
                      className={buttonClass}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-current font-semibold">
                          {String.fromCharCode(65 + idx)}
                        </div>
                        <span>{option}</span>
                        {isAnswered && isCorrectOption && (
                          <CheckCircle2 className="ml-auto h-5 w-5 text-accent" />
                        )}
                        {isAnswered && isSelected && !isCorrect && (
                          <XCircle className="ml-auto h-5 w-5 text-destructive" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 解析 */}
              {showExplanation && isAnswered && (
                <div className={`p-4 rounded-lg mb-8 border-l-4 ${
                  isCorrect
                    ? 'bg-accent/10 border-accent'
                    : 'bg-destructive/10 border-destructive'
                }`}>
                  <div className="flex gap-3">
                    {isCorrect ? (
                      <CheckCircle2 className="h-5 w-5 text-accent flex-shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold mb-2">
                        {isCorrect ? '✓ 回答正确' : '✗ 回答错误'}
                      </p>
                      <p className="text-sm text-foreground">
                        {currentQuestion.explanation}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* 导航按钮 */}
              <div className="flex gap-4 justify-between">
                <Button
                  variant="outline"
                  onClick={handlePreviousQuestion}
                  disabled={currentQuestionIndex === 0}
                  className="gap-2"
                >
                  <ChevronLeft className="h-4 w-4" />
                  上一题
                </Button>

                {allQuestionsAnswered && currentQuestionIndex === (subject?.questions.length || 0) - 1 ? (
                  <Button
                    className="bg-accent hover:bg-accent/90 text-white gap-2"
                    onClick={() => {
                      const score = calculateScore();
                      alert(`恭喜！您的得分是 ${score}%`);
                    }}
                  >
                    <RotateCcw className="h-4 w-4" />
                    查看成绩
                  </Button>
                ) : (
                  <Button
                    onClick={handleNextQuestion}
                    disabled={currentQuestionIndex === (subject?.questions.length || 0) - 1}
                    className="bg-primary hover:bg-primary/90 text-white gap-2"
                  >
                    下一题
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
