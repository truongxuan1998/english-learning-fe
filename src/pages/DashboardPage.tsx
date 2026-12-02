import { useEffect, useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { useNavigate } from 'react-router-dom';
import { ApiError, progressApi } from '../services/api';
import type { ProgressOverview } from '../types/api';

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
      <div className="el-row-wrap">
        <Spinner />
        <Text>Đang tải tổng quan học tập...</Text>
      </div>
    );
  }

  if (error || !data) {
    return <Banner status="error" title={error || 'Chưa có dữ liệu tiến độ'} />;
  }

  const dailyGoal = Math.max(1, data.profile.daily_goal_minutes);
  const todayPercent = Math.min(100, Math.round((data.today.minutes_spent * 100) / dailyGoal));

  return (
    <div className="el-stack-lg">
      <div className="el-row-between">
        <div className="el-stack-sm">
          <Text type="display-3" weight="bold" as="h1">
            Xin chào, {data.profile.display_name}
          </Text>
          <Text type="supporting">
            Trình độ mục tiêu: {data.profile.current_level} • Mục tiêu {data.profile.daily_goal_minutes} phút/ngày
          </Text>
        </div>
        <div className="el-row-wrap">
          <Button label="Học theo lộ trình" variant="primary" onClick={() => navigate('/roadmap')} />
          <Button label="Luyện giao tiếp AI" variant="secondary" onClick={() => navigate('/speak')} />
        </div>
      </div>

      <div className="el-grid-stats">
        <Card padding={4}>
          <div className="el-stack-sm">
            <Text type="supporting">Chuỗi ngày học (Streak)</Text>
            <Text type="display-2" weight="bold">
              {data.current_streak_days} ngày
            </Text>
            <Badge
              variant={data.current_streak_days > 0 ? 'success' : 'neutral'}
              label={data.current_streak_days > 0 ? 'Đang giữ nhịp tốt' : 'Học 1 bài hôm nay để mở streak'}
            />
          </div>
        </Card>

        <Card padding={4}>
          <div className="el-stack-sm">
            <Text type="supporting">Hôm nay ({data.today.study_date})</Text>
            <Text type="display-2" weight="bold">
              {data.today.minutes_spent} / {dailyGoal} phút
            </Text>
            <ProgressBar label="Mục tiêu hôm nay" isLabelHidden value={todayPercent} max={100} variant="accent" />
            <Text type="supporting">
              {data.today.exercises_done} bài tập • {data.today.vocab_reviewed} từ • {data.today.speaking_turns} lượt nói
            </Text>
          </div>
        </Card>

        <Card padding={4}>
          <div className="el-stack-sm">
            <Text type="supporting">Lộ trình tổng thể</Text>
            <Text type="display-2" weight="bold">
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
          </div>
        </Card>

        <Card padding={4}>
          <div className="el-stack-sm">
            <Text type="supporting">Ngữ pháp & Từ vựng SRS</Text>
            <Text type="display-2" weight="bold">
              {data.grammar.accuracy_percent}% đúng
            </Text>
            <Text type="supporting">
              {data.vocab.due_today} từ cần ôn hôm nay • {data.vocab.mastered_words}/{data.vocab.total_words} từ đã thuộc
            </Text>
          </div>
        </Card>
      </div>

      <Card padding={5}>
        <div className="el-stack-md">
          <div className="el-row-between">
            <Text type="large" weight="semibold" as="h2">
              Nhật ký học tập 14 ngày gần nhất
            </Text>
            <Button label="Ôn từ vựng ngay" size="sm" onClick={() => navigate('/vocab')} />
          </div>

          {data.recent_days.length === 0 ? (
            <Text type="supporting">
              Chưa có hoạt động nào được ghi nhận. Hãy bắt đầu từ một bài Ngữ pháp hoặc Từ vựng SRS!
            </Text>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="el-table">
                <thead>
                  <tr>
                    <th>Ngày</th>
                    <th>Phút học</th>
                    <th>Bài tập ngữ pháp</th>
                    <th>Từ vựng ôn</th>
                    <th>Lượt giao tiếp AI</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_days.map((day) => (
                    <tr key={day.study_date}>
                      <td>{day.study_date}</td>
                      <td>{day.minutes_spent}</td>
                      <td>{day.exercises_done}</td>
                      <td>{day.vocab_reviewed}</td>
                      <td>{day.speaking_turns}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
