import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ApiError, vocabApi } from '../services/api';
import type { CEFRLevel, VocabCard } from '../types/api';

const RATINGS = [
  { quality: 1, label: '1 - Quên', variant: 'destructive' as const },
  { quality: 3, label: '3 - Khó nhớ', variant: 'secondary' as const },
  { quality: 4, label: '4 - Nhớ ổn', variant: 'secondary' as const },
  { quality: 5, label: '5 - Thuộc kỹ', variant: 'primary' as const },
];

export function VocabPage() {
  const [cards, setCards] = useState<VocabCard[]>([]);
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

  const handleReview = async (quality: number) => {
    if (!currentCard) return;
    setReviewing(true);
    setError('');
    setInfo('');
    try {
      const res = await vocabApi.reviewCard(currentCard.id, quality);
      setInfo(`Đã lưu "${currentCard.word}" — hẹn ôn lại sau ${res.interval_days} ngày.`);
      setCards((prev) => prev.slice(1));
      setFlipped(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không lưu được kết quả ôn tập');
    } finally {
      setReviewing(false);
    }
  };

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
      <div className="el-row-wrap">
        <Spinner />
        <Text>Đang tải thẻ từ vựng SRS...</Text>
      </div>
    );
  }

  return (
    <div className="el-stack-lg">
      <div className="el-row-between">
        <div className="el-stack-sm">
          <Text type="display-3" weight="bold" as="h1">
            Từ vựng ôn tập ngắt quãng (SRS)
          </Text>
          <Text type="supporting">Còn {cards.length} thẻ đến hạn ôn tập hôm nay.</Text>
        </div>
        <Button label="Tải lại hàng đợi" variant="secondary" size="sm" onClick={loadDue} />
      </div>

      {error && <Banner status="error" title={error} />}
      {info && <Banner status="success" title={info} />}

      <div className="el-grid-two">
        <Card padding={5}>
          <div className="el-stack-md">
            <Text type="large" weight="semibold" as="h2">
              Thêm từ vựng cá nhân
            </Text>
            <form className="el-stack-sm" onSubmit={handleCreate}>
              <TextInput label="Từ tiếng Anh" value={word} onChange={setWord} isRequired width="100%" />
              <div className="el-row-wrap">
                <div style={{ flex: 1 }}>
                  <TextInput label="Phiên âm IPA" value={ipa} onChange={setIpa} placeholder="/fəˈnet.ɪk/" width="100%" />
                </div>
                <div style={{ flex: 1 }}>
                  <TextInput label="Loại từ" value={pos} onChange={setPos} placeholder="noun / verb" width="100%" />
                </div>
              </div>
              <TextInput label="Nghĩa tiếng Việt" value={meaningVi} onChange={setMeaningVi} isRequired width="100%" />
              <TextInput label="Ví dụ tiếng Anh" value={exampleEn} onChange={setExampleEn} width="100%" />
              <TextInput label="Dịch ví dụ" value={exampleVi} onChange={setExampleVi} width="100%" />
              <div className="el-field">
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
              </div>
              <Button type="submit" label="Lưu thẻ mới" variant="primary" isLoading={creating} width="100%" />
            </form>
          </div>
        </Card>

        <div>
          {!currentCard ? (
            <Card padding={6}>
              <div className="el-stack-md">
                <Text type="large" weight="semibold">
                  Bạn đã ôn hết thẻ đến hạn hôm nay!
                </Text>
                <Text type="supporting">
                  Bạn có thể thêm từ vựng mới ở cột bên trái hoặc chuyển sang luyện giao tiếp AI.
                </Text>
              </div>
            </Card>
          ) : (
            <Card padding={5}>
              <div className="el-stack-md">
                <div className="el-row-between">
                  <div className="el-row-wrap">
                    <Badge variant="info" label={currentCard.level} />
                    <Badge variant="neutral" label={currentCard.part_of_speech} />
                    <Badge variant="neutral" label={currentCard.topic_tag} />
                  </div>
                  <Button label="Nghe phát âm" size="sm" variant="secondary" onClick={() => speakWord(currentCard.word)} />
                </div>

                <div
                  className="el-flashcard"
                  role="button"
                  tabIndex={0}
                  onClick={() => setFlipped((f) => !f)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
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
                    <Text type="supporting">Bấm vào thẻ để xem nghĩa và câu ví dụ</Text>
                  ) : (
                    <div className="el-stack-sm" style={{ marginTop: 8 }}>
                      <Text type="large" weight="semibold">
                        {currentCard.meaning_vi}
                      </Text>
                      {currentCard.example_en && <Text>{currentCard.example_en}</Text>}
                      {currentCard.example_vi && <Text type="supporting">{currentCard.example_vi}</Text>}
                    </div>
                  )}
                </div>

                <div className="el-row-wrap">
                  {RATINGS.map((r) => (
                    <Button
                      key={r.quality}
                      label={r.label}
                      variant={r.variant}
                      size="sm"
                      isDisabled={!flipped}
                      isLoading={reviewing}
                      onClick={() => handleReview(r.quality)}
                    />
                  ))}
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
