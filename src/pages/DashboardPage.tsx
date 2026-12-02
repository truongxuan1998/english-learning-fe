import { useEffect, useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useNavigate } from 'react-router-dom';
import { ApiError, progressApi } from '../services/api';
import type { ProgressOverview } from '../types/api';
import { formatStudyDate } from '../utils/format';

export function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ProgressOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    progressApi
      .overview()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Không tải được tiến độ học');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <HStack gap={2} align="center">
        <Spinner />
        <Text>Đang tải tổng quan học tập...</Text>
      </HStack>
    );
  }

  if (error || !data) {
    return <Banner status="error" title={error || 'Chưa có dữ liệu tiến độ'} />;
  }

  const dailyGoal = Math.max(1, data.profile.daily_goal_minutes);
  const todayPercent = Math.min(100, Math.round((data.today.minutes_spent * 100) / dailyGoal));
  const goalReached = data.today.minutes_spent >= dailyGoal;
  const rows = [...data.recent_days].sort((a, b) => b.study_date.localeCompare(a.study_date));

  return (
    <VStack gap={6}>
      <HStack justify="between" align="center" wrap="wrap" gap={3}>
        <VStack gap={1}>
          <Text type="display-3" weight="bold" as="h1">
            Xin chào, {data.profile.display_name}
          </Text>
          <Text type="supporting">
            Trình độ {data.profile.current_level} • Mục tiêu {data.profile.daily_goal_minutes} phút/ngày
          </Text>
        </VStack>
        <HStack gap={2} wrap="wrap">
          <Button label="Học theo lộ trình" variant="primary" onClick={() => navigate('/roadmap')} />
          <Button label="Luyện giao tiếp AI" variant="secondary" onClick={() => navigate('/speak')} />
        </HStack>
      </HStack>

      <Grid columns={{ minWidth: 160, max: 4, repeat: 'fit' }} gap={4}>
        <Card padding={4}>
          <VStack gap={2}>
            <Text type="supporting">Chuỗi ngày học (Streak)</Text>
            <Text type="display-3" weight="bold" hasTabularNumbers>
              {data.current_streak_days} ngày
            </Text>
            <Badge
              variant={data.current_streak_days > 0 ? 'success' : 'neutral'}
              label={data.current_streak_days > 0 ? 'Đang giữ nhịp tốt' : 'Học 1 bài hôm nay để mở streak'}
            />
          </VStack>
        </Card>

        <Card padding={4}>
          <VStack gap={2}>
            <HStack justify="between" align="center">
              <Text type="supporting">Phút học hôm nay</Text>
              {goalReached && <Badge variant="success" label="Đạt mục tiêu" />}
            </HStack>
            <Text type="display-3" weight="bold" hasTabularNumbers>
              {data.today.minutes_spent} / {dailyGoal}
            </Text>
            <ProgressBar
              label="Mục tiêu hôm nay"
              isLabelHidden
              value={todayPercent}
              max={100}
              variant={goalReached ? 'success' : 'accent'}
            />
            <Text type="supporting">
              {data.today.exercises_done} bài tập • {data.today.vocab_reviewed} từ • {data.today.speaking_turns} lượt nói
            </Text>
          </VStack>
        </Card>

        <Card padding={4}>
          <VStack gap={2}>
            <Text type="supporting">Lộ trình tổng thể</Text>
            <Text type="display-3" weight="bold" hasTabularNumbers>
              {data.roadmap.progress_percent}%
            </Text>
            <ProgressBar
              label="Tiến độ lộ trình"
              isLabelHidden
              value={data.roadmap.progress_percent}
              max={100}
              variant="success"
            />
            <Text type="supporting">
              Hoàn thành {data.roadmap.completed_items}/{data.roadmap.total_items} bước
            </Text>
          </VStack>
        </Card>

        <Card padding={4}>
          <VStack gap={2}>
            <Text type="supporting">Độ chính xác ngữ pháp</Text>
            <Text type="display-3" weight="bold" hasTabularNumbers>
              {data.grammar.accuracy_percent}%
            </Text>
            <HStack justify="between" align="center" wrap="wrap" gap={2}>
              <Text type="supporting">{data.vocab.due_today} từ cần ôn hôm nay</Text>
              {data.vocab.due_today > 0 && (
                <Button label="Ôn ngay" size="sm" variant="secondary" onClick={() => navigate('/vocab')} />
              )}
            </HStack>
          </VStack>
        </Card>
      </Grid>

      <Card padding={5}>
        <VStack gap={3}>
          <Text type="large" weight="semibold" as="h2">
            Nhật ký học tập gần đây
          </Text>

          {rows.length === 0 ? (
            <Text type="supporting">
              Chưa có hoạt động nào được ghi nhận. Hãy bắt đầu từ một bài Ngữ pháp hoặc Từ vựng SRS!
            </Text>
          ) : (
            <List hasDividers>
              {rows.map((day) => {
                const reached = day.minutes_spent >= dailyGoal;
                return (
                  <ListItem
                    key={day.study_date}
                    label={
                      <HStack justify="between" align="center" gap={2}>
                        <Text weight="medium" color={day.minutes_spent === 0 ? 'secondary' : undefined}>
                          {formatStudyDate(day.study_date)}
                        </Text>
                        <Text hasTabularNumbers color={day.minutes_spent === 0 ? 'secondary' : undefined}>
                          {day.minutes_spent} phút
                        </Text>
                      </HStack>
                    }
                    description={
                      <VStack gap={1}>
                        <ProgressBar
                          label={`Phút học ngày ${formatStudyDate(day.study_date)}`}
                          isLabelHidden
                          value={Math.min(100, Math.round((day.minutes_spent * 100) / dailyGoal))}
                          max={100}
                          variant={reached ? 'success' : 'accent'}
                        />
                        <Text type="supporting">
                          {day.exercises_done} bài tập • {day.vocab_reviewed} từ • {day.speaking_turns} lượt nói
                        </Text>
                      </VStack>
                    }
                  />
                );
              })}
            </List>
          )}
        </VStack>
      </Card>
    </VStack>
  );
}
