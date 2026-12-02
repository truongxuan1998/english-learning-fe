import { useEffect, useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { List, ListItem } from '@astryxdesign/core/List';
import { Markdown } from '@astryxdesign/core/Markdown';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { useSearchParams } from 'react-router-dom';
import { ApiError, grammarApi } from '../services/api';
import type { GrammarTopic, GrammarTopicDetail, SubmitExerciseResponse } from '../types/api';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function GrammarPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [levelFilter, setLevelFilter] = useState('');
  const [topics, setTopics] = useState<GrammarTopic[]>([]);
  const [selectedSlug, setSelectedSlug] = useState(searchParams.get('slug') ?? '');
  const [detail, setDetail] = useState<GrammarTopicDetail | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, SubmitExerciseResponse>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const isNarrow = useMediaQuery('(max-width: 900px)');

  useEffect(() => {
    let active = true;
    setLoading(true);
    grammarApi
      .listTopics(levelFilter)
      .then((list) => {
        if (!active) return;
        setTopics(list);
        const requested = searchParams.get('slug') ?? '';
        const hasRequested = requested && list.some((t) => t.slug === requested);
        setSelectedSlug((prev) => {
          if (hasRequested) return requested;
          if (prev && list.some((t) => t.slug === prev)) return prev;
          return list[0]?.slug ?? '';
        });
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
  }, [levelFilter, searchParams]);

  useEffect(() => {
    if (!selectedSlug) {
      setDetail(null);
      return;
    }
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

  const answeredCount = Object.keys(results).length;
  const correctCount = Object.values(results).filter((r) => r.is_correct).length;

  return (
    <VStack gap={6}>
      <HStack justify="between" align="center" wrap="wrap" gap={3}>
        <VStack gap={1}>
          <Text type="display-3" weight="bold" as="h1">
            Ngữ pháp & Bài tập thực hành
          </Text>
          <Text type="supporting">Lọc theo trình độ, đọc lý thuyết ngắn gọn và kiểm tra đáp án ngay.</Text>
        </VStack>

        <SegmentedControl
          label="Lọc theo cấp độ CEFR"
          size="sm"
          value={levelFilter}
          onChange={setLevelFilter}
        >
          <SegmentedControlItem value="" label="Tất cả" />
          <SegmentedControlItem value="A1" label="A1" />
          <SegmentedControlItem value="A2" label="A2" />
          <SegmentedControlItem value="B1" label="B1" />
          <SegmentedControlItem value="B2" label="B2" />
        </SegmentedControl>
      </HStack>

      {error && <Banner status="error" title={error} />}

      {loading ? (
        <HStack gap={2} align="center">
          <Spinner />
          <Text>Đang tải bài học ngữ pháp...</Text>
        </HStack>
      ) : topics.length === 0 ? (
        <Banner status="info" title="Chưa có bài học nào ở cấp độ này" />
      ) : (
        <VStack className="el-grid-two" gap={5}>
          {isNarrow ? (
            <Selector
              label="Chủ đề ngữ pháp"
              options={topics.map((t) => ({ value: t.slug, label: `${t.level} • ${t.title}` }))}
              value={selectedSlug}
              onChange={(val) => val && handleSelectTopic(val)}
              width="100%"
            />
          ) : (
            <Card padding={2}>
              <List hasDividers>
                {topics.map((t) => (
                  <ListItem
                    key={t.id}
                    isSelected={t.slug === selectedSlug}
                    onClick={() => handleSelectTopic(t.slug)}
                    startContent={<Badge variant="info" label={t.level} />}
                    label={t.title}
                    description={
                      <Text type="supporting" maxLines={1}>
                        {t.summary}
                      </Text>
                    }
                  />
                ))}
              </List>
            </Card>
          )}

          <VStack gap={4}>
            {detail && (
              <>
                <Card padding={5}>
                  <VStack gap={4}>
                    <HStack justify="between" align="center" wrap="wrap">
                      <Text type="display-3" weight="bold" as="h2">
                        {detail.topic.title}
                      </Text>
                      <Badge variant="info" label={detail.topic.level} />
                    </HStack>
                    <Markdown>{detail.topic.content_md || detail.topic.summary}</Markdown>
                  </VStack>
                </Card>

                <Card padding={5}>
                  <VStack gap={4}>
                    <HStack justify="between" align="center" wrap="wrap">
                      <Text type="large" weight="semibold" as="h3">
                        Bài tập củng cố ({detail.exercises.length})
                      </Text>
                      {answeredCount > 0 && (
                        <Badge
                          variant={correctCount === detail.exercises.length ? 'success' : 'info'}
                          label={`Đúng ${correctCount}/${answeredCount} câu đã làm`}
                        />
                      )}
                    </HStack>

                    {detail.exercises.map((ex, idx) => {
                      const currentAnswer = answers[ex.id] ?? '';
                      const result = results[ex.id];
                      return (
                        <Card key={ex.id} padding={4} variant="muted">
                          <VStack gap={3}>
                            <Text weight="semibold">
                              Câu {idx + 1}: {ex.prompt}
                            </Text>

                            {ex.question_type === 'multiple_choice' &&
                            Array.isArray(ex.options) &&
                            ex.options.length > 0 ? (
                              <VStack gap={2}>
                                {ex.options.map((opt, optIdx) => (
                                  <button
                                    key={opt}
                                    type="button"
                                    className={`el-quiz-option${currentAnswer === opt ? ' is-selected' : ''}`}
                                    onClick={() => setAnswers((prev) => ({ ...prev, [ex.id]: opt }))}
                                  >
                                    <span className="el-quiz-key">{OPTION_LETTERS[optIdx] ?? optIdx + 1}</span>
                                    <span>{opt}</span>
                                  </button>
                                ))}
                              </VStack>
                            ) : (
                              <TextInput
                                label="Nhập đáp án"
                                value={currentAnswer}
                                onChange={(val) => setAnswers((prev) => ({ ...prev, [ex.id]: val }))}
                                onEnter={() => void handleSubmit(ex.id)}
                                placeholder="Điền từ còn thiếu và bấm Enter..."
                                width="100%"
                              />
                            )}

                            <HStack gap={2}>
                              <Button
                                label="Kiểm tra đáp án"
                                variant="primary"
                                size="sm"
                                isDisabled={!currentAnswer.trim()}
                                isLoading={submittingId === ex.id}
                                onClick={() => handleSubmit(ex.id)}
                              />
                            </HStack>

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
                          </VStack>
                        </Card>
                      );
                    })}
                  </VStack>
                </Card>
              </>
            )}
          </VStack>
        </VStack>
      )}
    </VStack>
  );
}
