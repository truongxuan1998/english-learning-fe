import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { ApiError, vocabApi } from '../services/api';
import type { CEFRLevel, VocabCard } from '../types/api';

const RATINGS = [
  { quality: 1, keyHint: '1', label: 'Quên', variant: 'destructive' as const },
  { quality: 3, keyHint: '2', label: 'Khó nhớ', variant: 'secondary' as const },
  { quality: 4, keyHint: '3', label: 'Nhớ ổn', variant: 'secondary' as const },
  { quality: 5, keyHint: '4', label: 'Thuộc kỹ', variant: 'primary' as const },
];

export function VocabPage() {
  const [cards, setCards] = useState<VocabCard[]>([]);
  const [sessionTotal, setSessionTotal] = useState(0);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Form them tu vung ca nhan
  const [word, setWord] = useState('');
  const [ipa, setIpa] = useState('');
  const [pos, setPos] = useState('noun');
  const [meaningVi, setMeaningVi] = useState('');
  const [exampleEn, setExampleEn] = useState('');
  const [exampleVi, setExampleVi] = useState('');
  const [level, setLevel] = useState<CEFRLevel>('B1');
  const [creating, setCreating] = useState(false);

  const loadDue = useCallback(async () => {
    setError('');
    try {
      const due = await vocabApi.listDue(20);
      setCards(due);
      setSessionTotal(due.length);
      setReviewedCount(0);
      setFlipped(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không tải được từ vựng cần ôn');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDue();
  }, [loadDue]);

  const currentCard = cards[0];

  const speakWord = (text: string) => {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = 0.92;
    window.speechSynthesis.speak(utter);
  };

  const handleReview = useCallback(
    async (quality: number) => {
      if (!currentCard || reviewing) return;
      setReviewing(true);
      setError('');
      setInfo('');
      try {
        const res = await vocabApi.reviewCard(currentCard.id, quality);
        setInfo(`Đã lưu "${currentCard.word}" — hẹn ôn lại sau ${res.interval_days} ngày.`);
        setCards((prev) => prev.slice(1));
        setReviewedCount((c) => c + 1);
        setFlipped(false);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Không lưu được kết quả ôn tập');
      } finally {
        setReviewing(false);
      }
    },
    [currentCard, reviewing],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (!currentCard) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
        return;
      }
      if (!flipped) return;

      const matched = RATINGS.find((r) => r.keyHint === e.key);
      if (matched) {
        e.preventDefault();
        void handleReview(matched.quality);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentCard, flipped, handleReview]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    setInfo('');
    try {
      const created = await vocabApi.createCard({
        word,
        ipa,
        part_of_speech: pos,
        meaning_vi: meaningVi,
        example_en: exampleEn,
        example_vi: exampleVi,
        level,
        topic_tag: 'personal',
      });
      setInfo(`Đã thêm thẻ "${created.word}" vào bộ từ vựng cá nhân.`);
      setWord('');
      setIpa('');
      setMeaningVi('');
      setExampleEn('');
      setExampleVi('');
      await loadDue();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thêm được từ vựng');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <HStack gap={2} align="center">
        <Spinner />
        <Text>Đang tải thẻ từ vựng SRS...</Text>
      </HStack>
    );
  }

  const sessionPercent = sessionTotal > 0 ? Math.min(100, Math.round((reviewedCount * 100) / sessionTotal)) : 100;

  return (
    <VStack gap={6}>
      <HStack justify="between" align="center" wrap="wrap" gap={3}>
        <VStack gap={1}>
          <Text type="display-3" weight="bold" as="h1">
            Từ vựng ôn tập ngắt quãng (SRS)
          </Text>
          <Text type="supporting">
            Còn {cards.length} thẻ đến hạn • Phím tắt: Space để lật thẻ, 1–4 để chấm điểm.
          </Text>
        </VStack>
        <Button label="Tải lại hàng đợi" variant="secondary" size="sm" onClick={loadDue} />
      </HStack>

      {error && <Banner status="error" title={error} />}
      {info && <Banner status="success" title={info} />}

      <div className="el-grid-main-aside">
        <div>
          {!currentCard ? (
            <Card padding={6}>
              <VStack gap={3}>
                <Badge variant="success" label="Hoàn thành phiên ôn" />
                <Text type="large" weight="semibold">
                  Bạn đã ôn hết thẻ đến hạn hôm nay!
                </Text>
                <Text type="supporting">
                  Bạn có thể thêm từ vựng mới ở khung bên cạnh hoặc chuyển sang luyện giao tiếp AI.
                </Text>
              </VStack>
            </Card>
          ) : (
            <Card padding={5}>
              <VStack gap={4}>
                <VStack gap={2}>
                  <HStack justify="between" align="center" wrap="wrap">
                    <HStack gap={2} align="center" wrap="wrap">
                      <Badge variant="info" label={currentCard.level} />
                      <Badge variant="neutral" label={currentCard.part_of_speech} />
                      <Badge variant="neutral" label={currentCard.topic_tag} />
                    </HStack>
                    <Text type="supporting" hasTabularNumbers>
                      Đã ôn {reviewedCount}/{sessionTotal}
                    </Text>
                  </HStack>
                  <ProgressBar label="Tiến độ phiên ôn" isLabelHidden value={sessionPercent} max={100} variant="accent" />
                </VStack>

                <div
                  className="el-flashcard"
                  role="button"
                  tabIndex={0}
                  onClick={() => setFlipped((f) => !f)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      setFlipped((f) => !f);
                    }
                  }}
                >
                  <Text type="display-2" weight="bold">
                    {currentCard.word}
                  </Text>
                  {currentCard.ipa && <Text type="supporting">{currentCard.ipa}</Text>}

                  {!flipped ? (
                    <Text type="supporting">Bấm vào thẻ hoặc nhấn Space để xem nghĩa</Text>
                  ) : (
                    <VStack gap={2} hAlign="center">
                      <Text type="large" weight="semibold">
                        {currentCard.meaning_vi}
                      </Text>
                      {currentCard.example_en && <Text>{currentCard.example_en}</Text>}
                      {currentCard.example_vi && <Text type="supporting">{currentCard.example_vi}</Text>}
                    </VStack>
                  )}
                </div>

                <HStack justify="between" align="center" wrap="wrap" gap={2}>
                  <Button
                    label="Nghe phát âm"
                    size="sm"
                    variant="secondary"
                    onClick={() => speakWord(currentCard.word)}
                  />
                  <HStack gap={2} wrap="wrap">
                    {RATINGS.map((r) => (
                      <Button
                        key={r.quality}
                        label={`[${r.keyHint}] ${r.label}`}
                        variant={r.variant}
                        size="sm"
                        isDisabled={!flipped}
                        isLoading={reviewing}
                        onClick={() => handleReview(r.quality)}
                      />
                    ))}
                  </HStack>
                </HStack>
              </VStack>
            </Card>
          )}
        </div>

        <Card padding={5}>
          <VStack gap={3}>
            <Text type="large" weight="semibold" as="h2">
              Thêm từ vựng cá nhân
            </Text>
            <form onSubmit={handleCreate}>
              <VStack gap={3}>
                <TextInput label="Từ tiếng Anh" value={word} onChange={setWord} isRequired width="100%" />
                <HStack gap={2} wrap="wrap">
                  <div style={{ flex: 1, minWidth: 110 }}>
                    <TextInput label="Phiên âm IPA" value={ipa} onChange={setIpa} placeholder="/fəˈnet.ɪk/" width="100%" />
                  </div>
                  <div style={{ flex: 1, minWidth: 110 }}>
                    <TextInput label="Loại từ" value={pos} onChange={setPos} placeholder="noun / verb" width="100%" />
                  </div>
                </HStack>
                <TextInput label="Nghĩa tiếng Việt" value={meaningVi} onChange={setMeaningVi} isRequired width="100%" />
                <TextInput label="Ví dụ tiếng Anh" value={exampleEn} onChange={setExampleEn} width="100%" />
                <TextInput label="Dịch ví dụ" value={exampleVi} onChange={setExampleVi} width="100%" />
                <VStack gap={1}>
                  <Text type="label" as="label" weight="medium">
                    Cấp độ CEFR
                  </Text>
                  <select className="el-select" value={level} onChange={(e) => setLevel(e.target.value as CEFRLevel)}>
                    {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CEFRLevel[]).map((lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    ))}
                  </select>
                </VStack>
                <Button type="submit" label="Lưu thẻ mới" variant="primary" isLoading={creating} width="100%" />
              </VStack>
            </form>
          </VStack>
        </Card>
      </div>
    </VStack>
  );
}
