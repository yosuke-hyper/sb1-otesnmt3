import { useEffect, useState, useRef } from 'react';
import { Send, Video, Calendar, Image, ChevronDown, ChevronUp } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Database } from '../lib/database.types';

type Match = Database['public']['Tables']['matches']['Row'] & {
  patient?: { name: string; email: string };
  doctor?: { name: string; email: string };
  clinic?: { clinic_name: string };
};

type Message = Database['public']['Tables']['messages']['Row'] & {
  sender?: { name: string };
};

interface ChatPageProps {
  matchId?: string;
  onNavigate: (page: string) => void;
}

export function ChatPage({ matchId, onNavigate }: ChatPageProps) {
  const { profile } = useAuth();
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [showPhotos, setShowPhotos] = useState(true);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (profile) {
      loadMatches();
    }
  }, [profile]);

  useEffect(() => {
    if (matchId) {
      const match = matches.find((m) => m.id === matchId);
      if (match) {
        setSelectedMatch(match);
      }
    }
  }, [matchId, matches]);

  useEffect(() => {
    if (selectedMatch) {
      loadMessages();
      loadPhotos();
      const subscription = subscribeToMessages();
      return () => {
        subscription?.unsubscribe();
      };
    }
  }, [selectedMatch]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadMatches = async () => {
    if (!profile) return;

    try {
      const { data, error } = await supabase
        .from('matches')
        .select(`
          *,
          patient:users!matches_patient_id_fkey(name, email),
          doctor:users!matches_doctor_id_fkey(name, email),
          clinic:clinics(clinic_name)
        `)
        .or(`patient_id.eq.${profile.id},doctor_id.eq.${profile.id}`)
        .eq('status', 'ACTIVE')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMatches(data || []);

      if (data && data.length > 0 && !selectedMatch) {
        setSelectedMatch(data[0]);
      }
    } catch (error) {
      console.error('Error loading matches:', error);
    }
  };

  const loadMessages = async () => {
    if (!selectedMatch) return;

    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:users(name)
        `)
        .eq('match_id', selectedMatch.id)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const loadPhotos = async () => {
    if (!selectedMatch) return;

    try {
      const { data: photoRecords, error } = await supabase
        .from('request_photos')
        .select('*')
        .eq('request_id', selectedMatch.request_id);

      if (error) throw error;

      if (photoRecords && photoRecords.length > 0) {
        const photoUrls = await Promise.all(
          photoRecords.map(async (photo) => {
            const { data } = await supabase.storage
              .from('consultation-photos')
              .createSignedUrl(photo.storage_path, 3600);
            return data?.signedUrl || '';
          })
        );
        setPhotos(photoUrls.filter(url => url !== ''));
      }
    } catch (error) {
      console.error('Error loading photos:', error);
    }
  };

  const subscribeToMessages = () => {
    if (!selectedMatch) return;

    return supabase
      .channel(`match:${selectedMatch.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `match_id=eq.${selectedMatch.id}`,
        },
        () => {
          loadMessages();
        }
      )
      .subscribe();
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !selectedMatch || !newMessage.trim()) return;

    setLoading(true);
    try {
      const { error } = await supabase.from('messages').insert({
        match_id: selectedMatch.id,
        sender_id: profile.id,
        content: newMessage.trim(),
        message_type: 'text',
      });

      if (error) throw error;
      setNewMessage('');
    } catch (error: any) {
      console.error('Error sending message:', error);
      alert('メッセージの送信に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  if (!profile) return null;

  const isPatient = profile.role === 'PATIENT';

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <div className="w-80 bg-white border-r flex flex-col">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">チャット</h2>
        </div>

        <div className="flex-1 overflow-y-auto">
          {matches.length === 0 ? (
            <div className="p-4 text-center text-sm text-gray-500">
              マッチングがありません
            </div>
          ) : (
            <div className="space-y-1 p-2">
              {matches.map((match) => {
                const otherPerson = isPatient ? match.doctor : match.patient;
                const clinicName = match.clinic?.clinic_name;

                return (
                  <button
                    key={match.id}
                    onClick={() => setSelectedMatch(match)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      selectedMatch?.id === match.id
                        ? 'bg-blue-50 border border-blue-200'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="font-medium text-gray-900 text-sm">
                      {isPatient ? clinicName : otherPerson?.name || '患者'}
                    </div>
                    <div className="text-xs text-gray-500 truncate">
                      {otherPerson?.name || '名前非表示'}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        {selectedMatch ? (
          <>
            <div className="bg-white border-b p-4 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">
                  {isPatient
                    ? selectedMatch.clinic?.clinic_name
                    : selectedMatch.patient?.name || '患者'}
                </h3>
                <p className="text-sm text-gray-600">
                  {isPatient
                    ? selectedMatch.doctor?.name
                    : selectedMatch.patient?.email}
                </p>
              </div>

              <div className="flex space-x-2">
                <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
                  <Video className="w-5 h-5" />
                </button>
                <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
                  <Calendar className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {photos.length > 0 && (
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <button
                    onClick={() => setShowPhotos(!showPhotos)}
                    className="flex items-center justify-between w-full text-left"
                  >
                    <div className="flex items-center space-x-2 text-blue-900 font-medium">
                      <Image className="w-5 h-5" />
                      <span>相談時の写真 ({photos.length}枚)</span>
                    </div>
                    {showPhotos ? (
                      <ChevronUp className="w-5 h-5 text-blue-600" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-blue-600" />
                    )}
                  </button>
                  {showPhotos && (
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {photos.map((photoUrl, index) => (
                        <div key={index} className="relative aspect-square rounded-lg overflow-hidden bg-white">
                          <img
                            src={photoUrl}
                            alt={`相談写真 ${index + 1}`}
                            className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                            onClick={() => window.open(photoUrl, '_blank')}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {messages.map((message) => {
                const isOwn = message.sender_id === profile.id;
                return (
                  <div
                    key={message.id}
                    className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-md px-4 py-2 rounded-lg ${
                        isOwn
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-gray-900 border border-gray-200'
                      }`}
                    >
                      {!isOwn && (
                        <div className="text-xs opacity-75 mb-1">
                          {message.sender?.name || '名前非表示'}
                        </div>
                      )}
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                      <div className={`text-xs mt-1 ${isOwn ? 'text-blue-100' : 'text-gray-500'}`}>
                        {new Date(message.created_at).toLocaleTimeString('ja-JP', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <div className="bg-white border-t p-4">
              <form onSubmit={handleSendMessage} className="flex space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="メッセージを入力..."
                />
                <button
                  type="submit"
                  disabled={loading || !newMessage.trim()}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                >
                  <Send className="w-5 h-5" />
                  <span>送信</span>
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            チャットを選択してください
          </div>
        )}
      </div>
    </div>
  );
}
