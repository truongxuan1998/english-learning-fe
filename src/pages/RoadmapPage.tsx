import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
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

      <div className="el-grid-two">
        <VStack gap={3}>
          {paths.map((p) => (
            <Card key={p.id} padding={4} variant={p.slug === selectedSlug ? 'muted' : 'default'}>
              <VStack gap={2}>
                <HStack justify="between" align="center">
                  <Badge variant="info" label={p.level} />
                  <Text type="supporting">
                    {p.completed_items}/{p.total_items} bước
                  </Text>
                </HStack>
                <Text type="large" weight="semibold">
                  {p.title}
                </Text>
                <Text type="supporting">{p.description}</Text>
                <ProgressBar label={p.title} isLabelHidden value={p.progress_percent} max={100} variant="success" />
                <Button
                  label={p.slug === selectedSlug ? 'Đang xem chặng này' : 'Mở chặng học'}
                  variant={p.slug === selectedSlug ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => handleSelectPath(p.slug)}
                />
              </VStack>
            </Card>
          ))}
        </VStack>

        <div>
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

                <VStack gap={3}>
                  {detail.items.map((item, idx) => (
                    <Card key={item.id} padding={4} variant="muted">
                      <VStack gap={2}>
                        <HStack justify="between" align="center" wrap="wrap" gap={2}>
                          <HStack gap={2} align="center" wrap="wrap">
                            <Badge variant="neutral" label={`Bước ${idx + 1}`} />
                            <Badge variant="neutral" label={TYPE_LABELS[item.item_type]} />
                            <Text type="supporting">~{item.estimated_minutes} phút</Text>
                          </HStack>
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
                        </HStack>

                        <Text type="large" weight="semibold">
                          {item.title}
                        </Text>
                        <Text type="supporting">{item.description}</Text>

                        <HStack gap={2} wrap="wrap">
                          <Button label="Vào học" variant="primary" size="sm" onClick={() => handleOpenItem(item)} />
                          {item.status !== 'completed' && (
                            <Button
                              label="Đánh dấu hoàn thành"
                              variant="secondary"
                              size="sm"
                              isLoading={updatingId === item.id}
                              onClick={() => handleToggleStatus(item, 'completed')}
                            />
                          )}
                          {item.status === 'not_started' && (
                            <Button
                              label="Đang học"
                              variant="ghost"
                              size="sm"
                              isLoading={updatingId === item.id}
                              onClick={() => handleToggleStatus(item, 'in_progress')}
                            />
                          )}
                        </HStack>
                      </VStack>
                    </Card>
                  ))}
                </VStack>
              </VStack>
            </Card>
          )}
        </div>
      </div>
    </VStack>
  );
}
