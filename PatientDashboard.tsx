import { useEffect, useState } from 'react';
import { FileText, MessageSquare, CheckCircle, Clock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Database } from '../lib/database.types';

type ConsultationRequest = Database['public']['Tables']['consultation_requests']['Row'];
type Offer = Database['public']['Tables']['offers']['Row'] & {
  clinic?: { clinic_name: string };
  doctor?: { name: string };
};

interface PatientDashboardProps {
  onNavigate: (page: string, data?: any) => void;
}

export function PatientDashboard({ onNavigate }: PatientDashboardProps) {
  const { profile } = useAuth();
  const [requests, setRequests] = useState<ConsultationRequest[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile) {
      loadData();
    }
  }, [profile]);

  const loadData = async () => {
    if (!profile) return;

    try {
      setLoading(true);

      const { data: requestsData, error: requestsError } = await supabase
        .from('consultation_requests')
        .select('*')
        .eq('patient_id', profile.id)
        .order('created_at', { ascending: false });

      if (requestsError) throw requestsError;
      setRequests(requestsData || []);

      if (requestsData && requestsData.length > 0) {
        const requestIds = requestsData.map((r) => r.id);
        const { data: offersData, error: offersError } = await supabase
          .from('offers')
          .select(`
            *,
            clinic:clinics(clinic_name),
            doctor:users(name)
          `)
          .in('request_id', requestIds)
          .order('created_at', { ascending: false });

        if (offersError) throw offersError;
        setOffers(offersData || []);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptOffer = async (offerId: string, requestId: string, doctorId: string, clinicId: string) => {
    if (!profile) return;

    const confirmed = window.confirm('このオファーを承認してマッチングを成立させますか？');
    if (!confirmed) return;

    try {
      const { error: matchError } = await supabase.from('matches').insert({
        offer_id: offerId,
        request_id: requestId,
        patient_id: profile.id,
        doctor_id: doctorId,
        clinic_id: clinicId,
        status: 'ACTIVE',
      });

      if (matchError) throw matchError;

      await supabase
        .from('offers')
        .update({ status: 'ACCEPTED' })
        .eq('id', offerId);

      await supabase
        .from('consultation_requests')
        .update({ status: 'MATCHED' })
        .eq('id', requestId);

      alert('マッチングが成立しました！チャットで医師と相談できます。');
      loadData();
    } catch (error: any) {
      console.error('Error accepting offer:', error);
      alert('エラーが発生しました: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  const pendingOffers = offers.filter((o) => o.status === 'PENDING');
  const activeRequests = requests.filter((r) => r.status === 'OPEN');
  const matchedRequests = requests.filter((r) => r.status === 'MATCHED');

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-4">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">ダッシュボード</h1>
            <p className="text-gray-600">あなたの相談とオファーの状況</p>
          </div>
          <button
            onClick={() => onNavigate('new-consultation')}
            className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <FileText className="w-5 h-5" />
            <span>新規相談を作成</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">受信オファー</p>
                <p className="text-3xl font-bold text-blue-600">{pendingOffers.length}</p>
              </div>
              <MessageSquare className="w-8 h-8 text-blue-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">募集中の相談</p>
                <p className="text-3xl font-bold text-gray-900">{activeRequests.length}</p>
              </div>
              <Clock className="w-8 h-8 text-gray-900" />
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">成立マッチング</p>
                <p className="text-3xl font-bold text-green-600">{matchedRequests.length}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </div>
        </div>

        {pendingOffers.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">新しいオファー</h2>
            <div className="space-y-4">
              {pendingOffers.map((offer) => {
                const request = requests.find((r) => r.id === offer.request_id);
                return (
                  <OfferCard
                    key={offer.id}
                    offer={offer}
                    request={request}
                    onAccept={handleAcceptOffer}
                  />
                );
              })}
            </div>
          </div>
        )}

        {activeRequests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">募集中の相談</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeRequests.map((request) => {
                const requestOffers = offers.filter((o) => o.request_id === request.id);
                return (
                  <RequestCard key={request.id} request={request} offersCount={requestOffers.length} />
                );
              })}
            </div>
          </div>
        )}

        {requests.length === 0 && (
          <div className="bg-white rounded-lg p-12 text-center">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">まだ相談がありません</h3>
            <p className="text-gray-600 mb-6">最初の相談を投稿して、医師からのオファーを受けましょう</p>
            <button
              onClick={() => onNavigate('new-consultation')}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              新規相談を作成
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function OfferCard({
  offer,
  request,
  onAccept,
}: {
  offer: Offer;
  request?: ConsultationRequest;
  onAccept: (offerId: string, requestId: string, doctorId: string, clinicId: string) => void;
}) {
  const clinicName = offer.clinic?.clinic_name || 'クリニック名非表示';
  const doctorName = offer.doctor?.name || '医師名非表示';

  return (
    <div className="bg-white rounded-lg p-6 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900 mb-1">{clinicName}</h3>
          <p className="text-sm text-gray-600">{doctorName}</p>
        </div>
        <span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded-full">
          新着オファー
        </span>
      </div>

      {request && (
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <p className="text-xs text-gray-500 mb-1">あなたの相談</p>
          <p className="text-sm text-gray-900">
            {request.concern_area} - {request.desired_procedure}
          </p>
        </div>
      )}

      <div className="mb-4">
        <p className="text-sm text-gray-700 whitespace-pre-wrap">{offer.message}</p>
      </div>

      {offer.estimated_min && offer.estimated_max && (
        <div className="mb-4 p-3 bg-blue-50 rounded-lg">
          <p className="text-xs text-gray-600 mb-1">概算見積</p>
          <p className="text-base font-semibold text-gray-900">
            ¥{offer.estimated_min.toLocaleString()} 〜 ¥{offer.estimated_max.toLocaleString()}
          </p>
          {offer.estimated_notes && (
            <p className="text-xs text-gray-600 mt-1">{offer.estimated_notes}</p>
          )}
        </div>
      )}

      <div className="flex space-x-3">
        <button
          onClick={() => onAccept(offer.id, offer.request_id, offer.doctor_id, offer.clinic_id)}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
        >
          承認する
        </button>
        <button className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium">
          後で確認
        </button>
      </div>
    </div>
  );
}

function RequestCard({
  request,
  offersCount,
}: {
  request: ConsultationRequest;
  offersCount: number;
}) {
  return (
    <div className="bg-white rounded-lg p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <span
          className={`text-xs px-2 py-1 rounded-full font-medium ${
            request.system_tag?.includes('優良')
              ? 'bg-green-100 text-green-800'
              : 'bg-blue-100 text-blue-800'
          }`}
        >
          {request.system_tag || '標準'}
        </span>
        {offersCount > 0 && (
          <span className="text-xs font-medium text-blue-600">{offersCount}件のオファー</span>
        )}
      </div>

      <h3 className="font-medium text-gray-900 mb-2">
        {request.concern_area} - {request.desired_procedure}
      </h3>

      <p className="text-sm text-gray-600 mb-3 line-clamp-2">{request.description}</p>

      <div className="text-xs text-gray-500">
        投稿日: {new Date(request.created_at).toLocaleDateString('ja-JP')}
      </div>
    </div>
  );
}
