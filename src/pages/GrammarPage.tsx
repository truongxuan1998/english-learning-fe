import { useEffect, useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Markdown } from '@astryxdesign/core/Markdown';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useSearchParams } from 'react-router-dom';
import { ApiError, grammarApi } from '../services/api';
import type { GrammarTopic, GrammarTopicDetail, SubmitExerciseResponse } from '../types/api';

export function GrammarPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [topics, setTopics] = useState<GrammarTopic[]>([]);
  const [selectedSlug, setSelectedSlug] = useState(searchParams.get('slug') ?? '');
  const [detail, setDetail] = useState<GrammarTopicDetail | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, SubmitExerciseResponse>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    grammarApi
      .listTopics()
      .then((list) => {
        if (!active) return;
        setTopics(list);
        const slug = searchParams.get('slug') || list[0]?.slug || '';
        setSelectedSlug(slug);
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Không tải được danh sách ngữ pháp');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams]);

  useEffect(() => {
    if (!selectedSlug) return;
    let active = true;
    setError('');
    grammarApi
      .getTopic(selectedSlug)
      .then((d) => {
        if (!active) return;
        setDetail(d);
        setAnswers({});
        setResults({});
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Không tải được bài học ngữ pháp');
      });
    return () => {
      active = false;
    };
  }, [selectedSlug]);

  const handleSelectTopic = (slug: string) => {
    setSelectedSlug(slug);
    setSearchParams({ slug });
  };

  const handleSubmit = async (exerciseId: string) => {
    const answer = (answers[exerciseId] ?? '').trim();
    if (!answer) return;
    setSubmittingId(exerciseId);
    setError('');
    try {
      const res = await grammarApi.submitExercise(exerciseId, answer);
      setResults((prev) => ({ ...prev, [exerciseId]: res }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không nộp được đáp án');
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading) {
    return (
      <div className="el-row-wrap">
        <Spinner />
        <Text>Đang tải bài học ngữ pháp...</Text>
      </div>
    );
  }

  return (
    <div className="el-stack-lg">
      <div className="el-stack-sm">
        <Text type="display-3" weight="bold" as="h1">
          Ngữ pháp & Bài tập thực hành
        </Text>
        <Text type="supporting">Đọc lý thuyết ngắn gọn, làm bài tập và xem giải thích ngay lập tức.</Text>
      </div>

      {error && <Banner status="error" title={error} />}

      <div className="el-grid-two">
        <div className="el-stack-sm">
          {topics.map((t) => (
            <Card key={t.id} padding={3} variant={t.slug === selectedSlug ? 'muted' : 'default'}>
              <div className="el-stack-sm">
                <div className="el-row-between">
                  <Badge variant="info" label={t.level} />
                </div>
                <Text weight="semibold">{t.title}</Text>
                <Text type="supporting">{t.summary}</Text>
                <Button
                  label={t.slug === selectedSlug ? 'Đang học' : 'Mở bài'}
                  size="sm"
                  variant={t.slug === selectedSlug ? 'primary' : 'secondary'}
                  onClick={() => handleSelectTopic(t.slug)}
                />
              </div>
            </Card>
          ))}
        </div>

        <div className="el-stack-md">
          {detail && (
            <>
              <Card padding={5}>
                <div className="el-stack-md">
                  <div className="el-row-between">
                    <Text type="display-3" weight="bold" as="h2">
                      {detail.topic.title}
                    </Text>
                    <Badge variant="info" label={detail.topic.level} />
                  </div>
                  <Markdown>{detail.topic.content_md || detail.topic.summary}</Markdown>
                </div>
              </Card>

              <Card padding={5}>
                <div className="el-stack-md">
                  <Text type="large" weight="semibold" as="h3">
                    Bài tập củng cố ({detail.exercises.length})
                  </Text>

                  {detail.exercises.map((ex, idx) => {
                    const currentAnswer = answers[ex.id] ?? '';
                    const result = results[ex.id];
                    return (
                      <Card key={ex.id} padding={4} variant="muted">
                        <div className="el-stack-sm">
                          <Text weight="semibold">
                            Câu {idx + 1}: {ex.prompt}
                          </Text>

                          {ex.question_type === 'multiple_choice' && Array.isArray(ex.options) && ex.options.length > 0 ? (
                            <div className="el-stack-sm">
                              {ex.options.map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  className={`el-quiz-option${currentAnswer === opt ? ' is-selected' : ''}`}
                                  onClick={() => setAnswers((prev) => ({ ...prev, [ex.id]: opt }))}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <TextInput
                              label="Nhập đáp án"
                              value={currentAnswer}
                              onChange={(val) => setAnswers((prev) => ({ ...prev, [ex.id]: val }))}
                              placeholder="Điền từ còn thiếu..."
                              width="100%"
                            />
                          )}

                          <div className="el-row-wrap">
                            <Button
                              label="Kiểm tra đáp án"
                              variant="primary"
                              size="sm"
                              isDisabled={!currentAnswer.trim()}
                              isLoading={submittingId === ex.id}
                              onClick={() => handleSubmit(ex.id)}
                            />
                          </div>

                          {result && (
                            <Banner
                              status={result.is_correct ? 'success' : 'warning'}
                              title={
                                result.is_correct
                                  ? 'Chính xác!'
                                  : `Chưa đúng — Đáp án: ${result.correct_answer}`
                              }
                              description={result.explanation}
                            />
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
