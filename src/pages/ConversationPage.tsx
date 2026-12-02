import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { TextArea } from '@astryxdesign/core/TextArea';
import { useSearchParams } from 'react-router-dom';
import { ApiError, conversationApi } from '../services/api';
import type { ConversationMessage, ConversationScenario, ConversationSession } from '../types/api';

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function ConversationPage() {
  const [searchParams] = useSearchParams();
  const [scenarios, setScenarios] = useState<ConversationScenario[]>([]);
  const [session, setSession] = useState<ConversationSession | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [input, setInput] = useState('');
  const [streamingReply, setStreamingReply] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');

  const startScenario = useCallback(async (slug?: string) => {
    setError('');
    try {
      const res = await conversationApi.createSession({
        scenario_slug: slug,
        title: slug ? undefined : 'Free Conversation',
      });
      setSession(res.session);
      setMessages(res.messages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không tạo được phiên hội thoại');
    }
  }, []);

  useEffect(() => {
    let active = true;
    conversationApi
      .listScenarios()
      .then(async (list) => {
        if (!active) return;
        setScenarios(list);
        const requested = searchParams.get('scenario') || list[0]?.slug;
        if (requested) {
          await startScenario(requested);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Không tải được kịch bản giao tiếp');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams, startScenario]);

  const speak = (text: string) => {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  };

  const handleVoiceInput = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError('Trình duyệt hiện tại chưa hỗ trợ Web Speech Recognition (hãy dùng Chrome/Edge hoặc nhập trực tiếp).');
      return;
    }
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setListening(true);
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!session || !text || sending) return;

    setSending(true);
    setError('');
    setStreamingReply('');

    const optimisticUser: ConversationMessage = {
      id: `temp-${Date.now()}`,
      session_id: session.id,
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setInput('');

    try {
      const res = await conversationApi.streamMessage(session.id, text, (delta) => {
        setStreamingReply((prev) => prev + delta);
      });
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        res.user_message,
        res.assistant_message,
      ]);
      setStreamingReply('');
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
      setInput(text);
      setStreamingReply('');
      setError(err instanceof ApiError ? err.message : 'Gửi tin nhắn thất bại');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="el-row-wrap">
        <Spinner />
        <Text>Đang chuẩn bị phòng luyện giao tiếp...</Text>
      </div>
    );
  }

  return (
    <div className="el-stack-lg">
      <div className="el-stack-sm">
        <Text type="display-3" weight="bold" as="h1">
          Luyện giao tiếp AI & Sửa ngữ pháp
        </Text>
        <Text type="supporting">
          Chọn tình huống thực tế, trả lời bằng tiếng Anh (gõ hoặc nói) để nhận phản hồi và chỉnh sửa câu.
        </Text>
      </div>

      {error && <Banner status="error" title={error} />}

      <div className="el-grid-two">
        <div className="el-stack-sm">
          {scenarios.map((sc) => (
            <Card key={sc.id} padding={3}>
              <div className="el-stack-sm">
                <div className="el-row-between">
                  <Badge variant="info" label={sc.level} />
                </div>
                <Text weight="semibold">{sc.title}</Text>
                <Text type="supporting">{sc.description}</Text>
                <Button
                  label="Bắt đầu hội thoại mới"
                  size="sm"
                  variant="secondary"
                  onClick={() => startScenario(sc.slug)}
                />
              </div>
            </Card>
          ))}
          <Button label="Hội thoại tự do" variant="ghost" size="sm" onClick={() => startScenario(undefined)} />
        </div>

        <Card padding={5}>
          <div className="el-stack-md">
            <div className="el-row-between">
              <Text type="large" weight="semibold" as="h2">
                {session?.title || 'Phiên luyện tập'}
              </Text>
              <Badge variant="neutral" label="SSE Stream" />
            </div>

            <div className="el-chat-box">
              {messages.map((msg) => (
                <div key={msg.id} className={`el-chat-turn ${msg.role === 'user' ? 'is-user' : 'is-assistant'}`}>
                  <div className="el-chat-bubble">{msg.content}</div>
                  {msg.role === 'assistant' && (
                    <Button label="Nghe AI đọc" size="sm" variant="ghost" onClick={() => speak(msg.content)} />
                  )}
                  {msg.grammar_feedback && (
                    <div className="el-feedback-box">
                      {msg.grammar_feedback.corrected_sentence && (
                        <div>
                          <strong>Gợi ý sửa câu:</strong> {msg.grammar_feedback.corrected_sentence}
                        </div>
                      )}
                      {msg.grammar_feedback.suggestions && msg.grammar_feedback.suggestions.length > 0 && (
                        <ul style={{ margin: '4px 0 0 18px' }}>
                          {msg.grammar_feedback.suggestions.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      )}
                      {msg.grammar_feedback.naturalness_note && (
                        <div style={{ marginTop: 4 }}>{msg.grammar_feedback.naturalness_note}</div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {streamingReply && (
                <div className="el-chat-turn is-assistant">
                  <div className="el-chat-bubble">{streamingReply}</div>
                </div>
              )}
            </div>

            <form className="el-stack-sm" onSubmit={handleSend}>
              <TextArea
                label="Câu trả lời của bạn (tiếng Anh)"
                value={input}
                onChange={setInput}
                rows={3}
                maxLength={2000}
                placeholder="Ví dụ: Hi, I would like an iced latte with oat milk, please."
                width="100%"
              />
              <div className="el-row-between">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  label={listening ? 'Đang nghe giọng nói...' : 'Nói bằng micro'}
                  isDisabled={listening || sending}
                  onClick={handleVoiceInput}
                />
                <Button
                  type="submit"
                  variant="primary"
                  label="Gửi câu thoại"
                  isLoading={sending}
                  isDisabled={!session || !input.trim()}
                />
              </div>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}
