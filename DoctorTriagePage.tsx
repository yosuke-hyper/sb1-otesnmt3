import { useEffect, useState } from 'react';
import { Filter, TrendingUp, Calendar } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Database } from '../lib/database.types';

type ConsultationRequest = Database['public']['Tables']['consultation_requests']['Row'];

interface DoctorTriagePageProps {
  onNavigate: (page: string, data?: any) => void;
}

export function DoctorTriagePage({ onNavigate }: DoctorTriagePageProps) {
  const { profile } = useAuth();
  const [requests, setRequests] = useState<ConsultationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'triage' | 'new'>('triage');

  useEffect(() => {
    loadRequests();
  }, [filter, sortBy]);

  const loadRequests = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('consultation_requests')
        .select('*')
        .eq('status', 'OPEN');

      if (filter !== 'all') {
        query = query.eq('concern_area', filter);
      }

      if (sortBy === 'triage') {
        query = query.order('triage_score', { ascending: false });
      } else {
        query = query.order('created_at', { ascending: false });
      }

      const { data, error } = await query.limit(50);

      if (error) throw error;
      setRequests(data || []);
    } catch (error) {
      console.error('Error loading requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendOffer = (requestId: string) => {
    onNavigate('send-offer', { requestId });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-4">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">患者トリアージ</h1>
          <p className="text-gray-600">
            診察したい患者を選んでオファーを送信しましょう
          </p>
        </div>

        <div className="flex flex-wrap gap-4 mb-6">
          <div className="flex items-center space-x-2">
            <Filter className="w-5 h-5 text-gray-500" />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">全ての部位</option>
              <option value="目元">目元</option>
              <option value="鼻">鼻</option>
              <option value="フェイスライン">フェイスライン</option>
              <option value="肌">肌</option>
              <option value="胸">胸</option>
              <option value="ボディ">ボディ</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setSortBy('triage')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg ${
                sortBy === 'triage'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>優先度順</span>
            </button>
            <button
              onClick={() => setSortBy('new')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg ${
                sortBy === 'new'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>新着順</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent"></div>
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-white rounded-lg p-12 text-center">
            <p className="text-gray-500">現在表示できる相談はありません</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {requests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                onSendOffer={handleSendOffer}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RequestCard({
  request,
  onSendOffer,
}: {
  request: ConsultationRequest;
  onSendOffer: (id: string) => void;
}) {
  const getTagColor = (tag: string | null) => {
    if (!tag) return 'bg-gray-100 text-gray-800';
    if (tag.includes('優良')) return 'bg-green-100 text-green-800';
    if (tag.includes('高難易度')) return 'bg-red-100 text-red-800';
    return 'bg-blue-100 text-blue-800';
  };

  const formatBudget = (min: number | null, max: number | null) => {
    if (!min && !max) return '未設定';
    return `¥${(min || 0).toLocaleString()} 〜 ¥${(max || 0).toLocaleString()}`;
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffHours < 1) return '1時間以内';
    if (diffHours < 24) return `${diffHours}時間前`;
    return `${Math.floor(diffHours / 24)}日前`;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <span
          className={`text-xs px-2 py-1 rounded-full font-medium ${getTagColor(
            request.system_tag
          )}`}
        >
          {request.system_tag || '標準'}
        </span>
        <span className="text-xs text-gray-400">{formatDate(request.created_at)}</span>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">部位:</span>
          <span className="font-medium text-gray-900">{request.concern_area}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">施術:</span>
          <span className="font-medium text-gray-900">{request.desired_procedure}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">予算:</span>
          <span className="font-medium text-gray-900">
            {formatBudget(request.budget_min, request.budget_max)}
          </span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">修正歴:</span>
          <span className="font-medium text-gray-900">{request.past_revision_count}回</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">優先度:</span>
          <span className="font-medium text-gray-900">{request.triage_score}</span>
        </div>
      </div>

      {request.description && (
        <p className="text-sm text-gray-600 mb-4 line-clamp-2">{request.description}</p>
      )}

      <button
        onClick={() => onSendOffer(request.id)}
        className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
      >
        オファーを送る
      </button>
    </div>
  );
}
