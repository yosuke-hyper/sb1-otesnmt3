import { useState, useEffect } from 'react';
import { ArrowLeft, Image } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Database } from '../lib/database.types';

type ConsultationRequest = Database['public']['Tables']['consultation_requests']['Row'];
type RequestPhoto = Database['public']['Tables']['request_photos']['Row'];

interface SendOfferPageProps {
  requestId: string;
  onNavigate: (page: string) => void;
}

export function SendOfferPage({ requestId, onNavigate }: SendOfferPageProps) {
  const { profile } = useAuth();
  const [request, setRequest] = useState<ConsultationRequest | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [estimatedMin, setEstimatedMin] = useState<number>(0);
  const [estimatedMax, setEstimatedMax] = useState<number>(0);
  const [estimatedNotes, setEstimatedNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [doctorProfile, setDoctorProfile] = useState<any>(null);

  useEffect(() => {
    loadRequest();
    loadPhotos();
    loadDoctorProfile();
  }, [requestId]);

  const loadRequest = async () => {
    try {
      const { data, error } = await supabase
        .from('consultation_requests')
        .select('*')
        .eq('id', requestId)
        .single();

      if (error) throw error;
      setRequest(data);
    } catch (error) {
      console.error('Error loading request:', error);
    }
  };

  const loadPhotos = async () => {
    try {
      const { data: photoRecords, error } = await supabase
        .from('request_photos')
        .select('*')
        .eq('request_id', requestId);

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

  const loadDoctorProfile = async () => {
    if (!profile) return;

    try {
      const { data, error } = await supabase
        .from('doctor_profiles')
        .select('*, clinic:clinics(*)')
        .eq('user_id', profile.id)
        .maybeSingle();

      if (error) throw error;
      setDoctorProfile(data);
    } catch (error) {
      console.error('Error loading doctor profile:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !request || !doctorProfile) return;

    setLoading(true);
    try {
      const { error } = await supabase.from('offers').insert({
        request_id: requestId,
        doctor_id: profile.id,
        clinic_id: doctorProfile.clinic_id,
        message,
        estimated_min: estimatedMin * 10000,
        estimated_max: estimatedMax * 10000,
        estimated_notes: estimatedNotes,
        status: 'PENDING',
      });

      if (error) throw error;

      alert('オファーを送信しました！');
      onNavigate('doctor-triage');
    } catch (error: any) {
      console.error('Error sending offer:', error);
      alert('エラーが発生しました: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!request) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!doctorProfile) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto p-4">
          <button
            onClick={() => onNavigate('doctor-triage')}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 mb-6"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>トリアージに戻る</span>
          </button>

          <div className="bg-white rounded-lg p-8 shadow-sm text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              医師プロフィールが必要です
            </h2>
            <p className="text-gray-600 mb-6">
              オファーを送信するには、まず医師プロフィールとクリニック情報を登録してください。
            </p>
            <button
              onClick={() => onNavigate('doctor-dashboard')}
              className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              プロフィールを作成
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-4">
        <button
          onClick={() => onNavigate('doctor-triage')}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>トリアージに戻る</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">患者情報</h2>
            <div className="bg-white rounded-lg p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs px-2 py-1 rounded-full font-medium ${
                    request.system_tag?.includes('優良')
                      ? 'bg-green-100 text-green-800'
                      : request.system_tag?.includes('高難易度')
                      ? 'bg-red-100 text-red-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {request.system_tag || '標準'}
                </span>
                <span className="text-xs text-gray-500">ID: #{request.id.slice(0, 8)}</span>
              </div>

              <dl className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-gray-500">部位</dt>
                  <dd className="text-base text-gray-900">{request.concern_area}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">希望施術</dt>
                  <dd className="text-base text-gray-900">{request.desired_procedure}</dd>
                </div>
                {request.description && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">詳細な悩み</dt>
                    <dd className="text-base text-gray-900">{request.description}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-sm font-medium text-gray-500">予算</dt>
                  <dd className="text-base text-gray-900">
                    ¥{(request.budget_min || 0).toLocaleString()} 〜 ¥
                    {(request.budget_max || 0).toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">予算の優先度</dt>
                  <dd className="text-base text-gray-900">
                    {request.budget_priority === 'price'
                      ? '費用重視'
                      : request.budget_priority === 'skill'
                      ? '技術重視'
                      : 'バランス'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">ダウンタイム許容</dt>
                  <dd className="text-base text-gray-900">{request.downtime_pref}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">過去の施術回数</dt>
                  <dd className="text-base text-gray-900">{request.past_revision_count}回</dd>
                </div>
              </dl>

              {photos.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center space-x-2">
                    <Image className="w-4 h-4" />
                    <span>患者の写真</span>
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {photos.map((photoUrl, index) => (
                      <div key={index} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100">
                        <img
                          src={photoUrl}
                          alt={`患者写真 ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">オファー内容</h2>
            <form onSubmit={handleSubmit} className="bg-white rounded-lg p-6 shadow-sm space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  患者へのメッセージ <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={6}
                  placeholder="患者の悩みに対する具体的な提案や、あなたの強みを伝えましょう"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    概算見積（最小・万円）
                  </label>
                  <input
                    type="number"
                    value={estimatedMin || ''}
                    onChange={(e) => setEstimatedMin(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="例: 30"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    概算見積（最大・万円）
                  </label>
                  <input
                    type="number"
                    value={estimatedMax || ''}
                    onChange={(e) => setEstimatedMax(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="例: 50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  費用についての補足
                </label>
                <textarea
                  value={estimatedNotes}
                  onChange={(e) => setEstimatedNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="費用に含まれる内容や、追加オプションについてなど"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !message}
                className="w-full py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? '送信中...' : 'オファーを送信'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
