import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useNavigate } from 'react-router-dom';
import { ApiError, roadmapApi } from '../services/api';
import type { LearningPath, LearningPathDetail, LearningPathItem } from '../types/api';

const TYPE_LABELS: Record<LearningPathItem['item_type'], string> = {
  grammar: 'Ngữ pháp',
  vocab_topic: 'Từ vựng SRS',
  conversation: 'Giao tiếp AI',
};

const STATUS_LABELS: Record<LearningPathItem['status'], string> = {
  not_started: 'Chưa học',
  in_progress: 'Đang học',
  completed: 'Hoàn thành',
};

export function RoadmapPage() {
  const navigate = useNavigate();
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const [detail, setDetail] = useState<LearningPathDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadPaths = useCallback(
    async (preferredSlug?: string) => {
      try {
        const list = await roadmapApi.listPaths();
        setPaths(list);
        const target = preferredSlug || selectedSlug || list[0]?.slug || '';
        if (target) {
          setSelectedSlug(target);
          const d = await roadmapApi.getPath(target);
          setDetail(d);
        }
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Không tải được lộ trình học');
      } finally {
        setLoading(false);
      }
    },
    [selectedSlug],
  );

  useEffect(() => {
    void loadPaths();
  }, [loadPaths]);

  const handleSelectPath = async (slug: string) => {
    setSelectedSlug(slug);
    setError('');
    try {
      const d = await roadmapApi.getPath(slug);
      setDetail(d);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không tải được chi tiết chặng');
    }
  };

  const handleOpenItem = (item: LearningPathItem) => {
    if (item.item_type === 'grammar') {
      navigate(`/grammar?slug=${encodeURIComponent(item.ref_slug)}`);
    } else if (item.item_type === 'vocab_topic') {
      navigate('/vocab');
    } else {
      navigate(`/speak?scenario=${encodeURIComponent(item.ref_slug)}`);
    }
  };

  const handleToggleStatus = async (item: LearningPathItem, status: 'in_progress' | 'completed') => {
    setUpdatingId(item.id);
    setError('');
    try {
      await roadmapApi.updateItemProgress(item.id, {
        status,
        score: status === 'completed' ? 100 : item.score,
        minutes_spent: 0,
      });
      await loadPaths(selectedSlug);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Cập nhật tiến độ thất bại');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStartItem = async (item: LearningPathItem) => {
    await handleToggleStatus(item, 'in_progress');
    handleOpenItem(item);
  };

  if (loading) {
    return (
      <HStack gap={2} align="center">
        <Spinner />
        <Text>Đang tải lộ trình học...</Text>
      </HStack>
    );
  }

  const nextRecommended = detail?.items.find((i) => i.status !== 'completed') ?? null;

  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Text type="display-3" weight="bold" as="h1">
          Lộ trình Ngữ pháp → Giao tiếp
        </Text>
        <Text type="supporting">
          Học tuần tự từng chặng để nắm chắc cấu trúc câu trước khi thực hành hội thoại.
        </Text>
      </VStack>

      {error && <Banner status="error" title={error} />}

      <VStack className="el-grid-two" gap={5}>
        <Card padding={2}>
          <List hasDividers>
            {paths.map((p) => (
              <ListItem
                key={p.id}
                isSelected={p.slug === selectedSlug}
                onClick={() => handleSelectPath(p.slug)}
                startContent={<Badge variant="info" label={p.level} />}
                label={p.title}
                endContent={
                  <Text type="supporting" hasTabularNumbers>
                    {p.completed_items}/{p.total_items}
                  </Text>
                }
                description={
                  <VStack gap={1}>
                    <Text type="supporting" maxLines={1}>
                      {p.description}
                    </Text>
                    <ProgressBar label={p.title} isLabelHidden value={p.progress_percent} max={100} variant="success" />
                  </VStack>
                }
              />
            ))}
          </List>
        </Card>

        <VStack gap={0}>
          {detail && (
            <Card padding={5}>
              <VStack gap={4}>
                <VStack gap={2}>
                  <HStack justify="between" align="center" wrap="wrap">
                    <Badge variant="info" label={`CEFR ${detail.path.level}`} />
                    <Badge variant="success" label={`${detail.path.progress_percent}% hoàn thành`} />
                  </HStack>
                  <Text type="display-3" weight="bold" as="h2">
                    {detail.path.title}
                  </Text>
                  <Text type="supporting">Mục tiêu đầu ra: {detail.path.target_outcome}</Text>
                </VStack>

                {nextRecommended && (
                  <Banner
                    status="info"
                    title={`Gợi ý bước tiếp theo: ${nextRecommended.title}`}
                    description={nextRecommended.description}
                    endContent={
                      <Button label="Học ngay" size="sm" variant="primary" onClick={() => handleOpenItem(nextRecommended)} />
                    }
                  />
                )}

                <List hasDividers>
                  {detail.items.map((item, idx) => (
                    <ListItem
                      key={item.id}
                      align="first-line"
                      label={item.title}
                      endContent={
                        <Badge
                          variant={
                            item.status === 'completed'
                              ? 'success'
                              : item.status === 'in_progress'
                                ? 'warning'
                                : 'neutral'
                          }
                          label={STATUS_LABELS[item.status]}
                        />
                      }
                      description={
                        <VStack gap={2}>
                          <Text type="supporting">
                            Bước {idx + 1} • {TYPE_LABELS[item.item_type]} • ~{item.estimated_minutes} phút
                          </Text>
                          <Text type="supporting">{item.description}</Text>
                          <HStack gap={2} wrap="wrap">
                            {item.status === 'not_started' && (
                              <Button
                                label="Bắt đầu"
                                variant="primary"
                                size="sm"
                                isLoading={updatingId === item.id}
                                onClick={() => handleStartItem(item)}
                              />
                            )}
                            {item.status === 'in_progress' && (
                              <>
                                <Button label="Tiếp tục" variant="primary" size="sm" onClick={() => handleOpenItem(item)} />
                                <Button
                                  label="Đánh dấu hoàn thành"
                                  variant="secondary"
                                  size="sm"
                                  isLoading={updatingId === item.id}
                                  onClick={() => handleToggleStatus(item, 'completed')}
                                />
                              </>
                            )}
                            {item.status === 'completed' && (
                              <Button label="Ôn lại" variant="secondary" size="sm" onClick={() => handleOpenItem(item)} />
                            )}
                          </HStack>
                        </VStack>
                      }
                    />
                  ))}
                </List>
              </VStack>
            </Card>
          )}
        </VStack>
      </VStack>
    </VStack>
  );
}
