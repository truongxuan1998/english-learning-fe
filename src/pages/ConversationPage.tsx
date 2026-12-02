import { useCallback, useEffect, useRef, useState, type SVGProps } from 'react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ChatComposer, ChatMessage, ChatMessageBubble, ChatMessageList } from '@astryxdesign/core/Chat';
import { Dialog } from '@astryxdesign/core/Dialog';
import { HStack } from '@astryxdesign/core/HStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { List, ListItem } from '@astryxdesign/core/List';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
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

function VolumeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}

function MicIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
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
  const [isScenarioOpen, setIsScenarioOpen] = useState(false);
  const isNarrow = useMediaQuery('(max-width: 900px)');
  const chatBoxRef = useRef<HTMLDivElement | null>(null);

  const startScenario = useCallback(async (slug?: string) => {
    setError('');
    setIsScenarioOpen(false);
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

  useEffect(() => {
    const box = chatBoxRef.current;
    if (box) {
      box.scrollTop = box.scrollHeight;
    }
  }, [messages, streamingReply]);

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

  const submitTurn = async (value?: string) => {
    const text = (value ?? input).trim();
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
      <HStack gap={2} align="center">
        <Spinner />
        <Text>Đang chuẩn bị phòng luyện giao tiếp...</Text>
      </HStack>
    );
  }

  const scenarioList = (
    <List hasDividers>
      {scenarios.map((sc) => (
        <ListItem
          key={sc.id}
          onClick={() => startScenario(sc.slug)}
          startContent={<Badge variant="info" label={sc.level} />}
          label={sc.title}
          description={sc.description}
        />
      ))}
      <ListItem label="Hội thoại tự do" description="Trò chuyện không theo tình huống cố định" onClick={() => startScenario(undefined)} />
    </List>
  );

  return (
    <VStack className="el-chat-page" gap={4}>
      <VStack gap={1}>
        <Text type="display-3" weight="bold" as="h1">
          Luyện giao tiếp AI & Sửa ngữ pháp
        </Text>
        <Text type="supporting">
          Gõ (nhấn Enter để gửi) hoặc nói bằng micro để nhận phản hồi và gợi ý chỉnh sửa câu tự nhiên hơn.
        </Text>
      </VStack>

      {error && <Banner status="error" title={error} />}

      <VStack className="el-grid-main-aside" gap={5}>
        <Card padding={4}>
          <VStack className="el-chat-panel" gap={3}>
            <HStack justify="between" align="center" gap={2}>
              <Text type="large" weight="semibold" as="h2" maxLines={1}>
                {session?.title || 'Phiên luyện tập'}
              </Text>
              {isNarrow && <Button label="Đổi tình huống" size="sm" variant="secondary" onClick={() => setIsScenarioOpen(true)} />}
            </HStack>

            <VStack className="el-chat-scroll" ref={chatBoxRef}>
              <ChatMessageList isStreaming={sending && !!streamingReply}>
                {messages.map((msg) => {
                  const fb = msg.grammar_feedback;
                  const hasFeedback = !!(fb && (fb.corrected_sentence || fb.suggestions?.length || fb.naturalness_note));
                  return (
                    <VStack key={msg.id} gap={2}>
                      <ChatMessage
                        sender={msg.role}
                        name={msg.role === 'assistant' ? 'AI Tutor' : 'Bạn'}
                        avatar={<Avatar name={msg.role === 'assistant' ? 'AI' : 'Ban'} size="xsm" tooltip={false} />}
                        metadata={
                          msg.role === 'assistant' ? (
                            <IconButton
                              label="Nghe AI đọc"
                              icon={<Icon icon={VolumeIcon} />}
                              size="sm"
                              variant="ghost"
                              onClick={() => speak(msg.content)}
                            />
                          ) : undefined
                        }
                      >
                        <ChatMessageBubble>{msg.content}</ChatMessageBubble>
                      </ChatMessage>

                      {hasFeedback && fb && (
                        <Card padding={3} variant="muted">
                          <VStack gap={2}>
                            <Text type="label" weight="semibold">
                              Gợi ý sửa câu
                            </Text>
                            {fb.corrected_sentence && <Text>{fb.corrected_sentence}</Text>}
                            {fb.suggestions && fb.suggestions.length > 0 && (
                              <List listStyle="disc" density="compact">
                                {fb.suggestions.map((sug, i) => (
                                  <ListItem key={i} label={sug} />
                                ))}
                              </List>
                            )}
                            {fb.naturalness_note && <Text type="supporting">{fb.naturalness_note}</Text>}
                          </VStack>
                        </Card>
                      )}
                    </VStack>
                  );
                })}

                {streamingReply && (
                  <ChatMessage
                    sender="assistant"
                    name="AI Tutor"
                    avatar={<Avatar name="AI" size="xsm" tooltip={false} />}
                  >
                    <ChatMessageBubble>{streamingReply}</ChatMessageBubble>
                  </ChatMessage>
                )}
              </ChatMessageList>
            </VStack>

            <ChatComposer
              value={input}
              onChange={setInput}
              onSubmit={(value) => void submitTurn(value)}
              isDisabled={!session || sending}
              placeholder="Ví dụ: Hi, I would like an iced latte with oat milk, please."
              elevation="none"
              sendActions={
                <IconButton
                  label={listening ? 'Đang nghe giọng nói...' : 'Nói bằng micro'}
                  icon={<Icon icon={MicIcon} />}
                  size="sm"
                  variant="ghost"
                  isDisabled={listening || sending}
                  onClick={handleVoiceInput}
                />
              }
            />
          </VStack>
        </Card>

        {!isNarrow && (
          <VStack gap={3}>
            <Text type="large" weight="semibold" as="h2">
              Chọn tình huống
            </Text>
            <Card padding={2}>{scenarioList}</Card>
          </VStack>
        )}
      </VStack>

      {isNarrow && (
        <Dialog isOpen={isScenarioOpen} onOpenChange={setIsScenarioOpen} width={420} padding={3}>
          <VStack gap={3}>
            <Text type="large" weight="semibold" as="h2">
              Chọn tình huống
            </Text>
            {scenarioList}
          </VStack>
        </Dialog>
      )}
    </VStack>
  );
}
