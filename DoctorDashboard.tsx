import { useEffect, useState } from 'react';
import {
  TrendingUp,
  MessageSquare,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  Users,
  FileText,
  Building2,
  User
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Database } from '../lib/database.types';

type Offer = Database['public']['Tables']['offers']['Row'];
type Match = Database['public']['Tables']['matches']['Row'];
type ConsultationRequest = Database['public']['Tables']['consultation_requests']['Row'];
type Clinic = Database['public']['Tables']['clinics']['Row'];
type DoctorProfile = Database['public']['Tables']['doctor_profiles']['Row'];

interface DoctorDashboardProps {
  onNavigate: (page: string, data?: any) => void;
}

interface OfferWithRequest extends Offer {
  consultation_request?: ConsultationRequest;
}

interface MatchWithDetails extends Match {
  consultation_request?: ConsultationRequest;
  unread_count?: number;
}

interface DashboardStats {
  totalOffers: number;
  pendingOffers: number;
  acceptedOffers: number;
  activeMatches: number;
}

export function DoctorDashboard({ onNavigate }: DoctorDashboardProps) {
  const { profile } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalOffers: 0,
    pendingOffers: 0,
    acceptedOffers: 0,
    activeMatches: 0,
  });
  const [recentOffers, setRecentOffers] = useState<OfferWithRequest[]>([]);
  const [activeMatches, setActiveMatches] = useState<MatchWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile | null>(null);
  const [showProfileSetup, setShowProfileSetup] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, [profile?.id]);

  const loadDashboardData = async () => {
    if (!profile?.id) return;

    try {
      setLoading(true);

      const [offersResult, matchesResult, clinicResult, doctorProfileResult] = await Promise.all([
        supabase
          .from('offers')
          .select('*, consultation_request:request_id(*)')
          .eq('doctor_id', profile.id)
          .order('created_at', { ascending: false })
          .limit(10),

        supabase
          .from('matches')
          .select('*, consultation_request:request_id(*)')
          .eq('doctor_id', profile.id)
          .eq('status', 'ACTIVE')
          .order('created_at', { ascending: false }),

        supabase
          .from('clinics')
          .select('*')
          .eq('owner_user_id', profile.id)
          .maybeSingle(),

        supabase
          .from('doctor_profiles')
          .select('*')
          .eq('user_id', profile.id)
          .maybeSingle(),
      ]);

      if (offersResult.error) throw offersResult.error;
      if (matchesResult.error) throw matchesResult.error;
      if (clinicResult.error) throw clinicResult.error;
      if (doctorProfileResult.error) throw doctorProfileResult.error;

      const offers = offersResult.data || [];
      const matches = matchesResult.data || [];

      setStats({
        totalOffers: offers.length,
        pendingOffers: offers.filter(o => o.status === 'PENDING').length,
        acceptedOffers: offers.filter(o => o.status === 'ACCEPTED').length,
        activeMatches: matches.length,
      });

      setRecentOffers(offers);
      setActiveMatches(matches);
      setClinic(clinicResult.data);
      setDoctorProfile(doctorProfileResult.data);

      if (!clinicResult.data || !doctorProfileResult.data) {
        setShowProfileSetup(true);
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (showProfileSetup) {
    return (
      <ProfileSetupForm
        profile={profile}
        clinic={clinic}
        doctorProfile={doctorProfile}
        onComplete={() => {
          setShowProfileSetup(false);
          loadDashboardData();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-4 md:p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">医院ダッシュボード</h1>
          <p className="text-gray-600">あなたのアクティビティと統計情報</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            icon={<FileText className="w-6 h-6" />}
            label="送信オファー"
            value={stats.totalOffers}
            color="blue"
          />
          <StatCard
            icon={<Clock className="w-6 h-6" />}
            label="保留中"
            value={stats.pendingOffers}
            color="yellow"
          />
          <StatCard
            icon={<CheckCircle className="w-6 h-6" />}
            label="承認済み"
            value={stats.acceptedOffers}
            color="green"
          />
          <StatCard
            icon={<Users className="w-6 h-6" />}
            label="マッチング中"
            value={stats.activeMatches}
            color="purple"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">最近のオファー</h2>
              <button
                onClick={() => onNavigate('doctor-triage')}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                新しいオファーを送る
              </button>
            </div>

            <div className="space-y-3">
              {recentOffers.length === 0 ? (
                <p className="text-gray-500 text-center py-8">まだオファーがありません</p>
              ) : (
                recentOffers.map((offer) => (
                  <OfferCard key={offer.id} offer={offer} />
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">アクティブなマッチング</h2>
            </div>

            <div className="space-y-3">
              {activeMatches.length === 0 ? (
                <p className="text-gray-500 text-center py-8">アクティブなマッチングがありません</p>
              ) : (
                activeMatches.map((match) => (
                  <MatchCard
                    key={match.id}
                    match={match}
                    onNavigate={onNavigate}
                  />
                ))
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">クイックアクション</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <QuickActionButton
              icon={<TrendingUp className="w-6 h-6" />}
              label="患者を探す"
              description="新しい相談リクエストを確認"
              onClick={() => onNavigate('doctor-triage')}
              color="blue"
            />
            <QuickActionButton
              icon={<MessageSquare className="w-6 h-6" />}
              label="メッセージ"
              description="患者とのチャットを確認"
              onClick={() => onNavigate('doctor-matches')}
              color="green"
            />
            <QuickActionButton
              icon={<Calendar className="w-6 h-6" />}
              label="予約管理"
              description="診療予約を管理"
              onClick={() => onNavigate('doctor-appointments')}
              color="purple"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
  }[color];

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className={`w-12 h-12 ${colorClasses} rounded-lg flex items-center justify-center mb-3`}>
        {icon}
      </div>
      <p className="text-gray-600 text-sm mb-1">{label}</p>
      <p className="text-3xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

function OfferCard({ offer }: { offer: OfferWithRequest }) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'ACCEPTED':
        return 'bg-green-100 text-green-800';
      case 'REJECTED':
        return 'bg-red-100 text-red-800';
      case 'EXPIRED':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'PENDING':
        return '保留中';
      case 'ACCEPTED':
        return '承認済み';
      case 'REJECTED':
        return '拒否';
      case 'EXPIRED':
        return '期限切れ';
      default:
        return status;
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ja-JP', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <p className="font-medium text-gray-900">
            {offer.consultation_request?.concern_area} - {offer.consultation_request?.desired_procedure}
          </p>
          <p className="text-sm text-gray-500">{formatDate(offer.created_at)}</p>
        </div>
        <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(offer.status)}`}>
          {getStatusLabel(offer.status)}
        </span>
      </div>
      {offer.estimated_min && offer.estimated_max && (
        <p className="text-sm text-gray-600">
          見積: ¥{offer.estimated_min.toLocaleString()} 〜 ¥{offer.estimated_max.toLocaleString()}
        </p>
      )}
    </div>
  );
}

function MatchCard({
  match,
  onNavigate
}: {
  match: MatchWithDetails;
  onNavigate: (page: string, data?: any) => void;
}) {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ja-JP', {
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <p className="font-medium text-gray-900">
            {match.consultation_request?.concern_area}
          </p>
          <p className="text-sm text-gray-500">マッチング日: {formatDate(match.created_at)}</p>
        </div>
        {match.unread_count && match.unread_count > 0 && (
          <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
            {match.unread_count}
          </span>
        )}
      </div>
      <button
        onClick={() => onNavigate('chat', { matchId: match.id })}
        className="w-full mt-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium flex items-center justify-center space-x-2"
      >
        <MessageSquare className="w-4 h-4" />
        <span>チャットを開く</span>
      </button>
    </div>
  );
}

function QuickActionButton({
  icon,
  label,
  description,
  onClick,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  onClick: () => void;
  color: string;
}) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600 hover:bg-blue-100',
    green: 'bg-green-50 text-green-600 hover:bg-green-100',
    purple: 'bg-purple-50 text-purple-600 hover:bg-purple-100',
  }[color];

  return (
    <button
      onClick={onClick}
      className="text-left p-4 rounded-lg border-2 border-gray-200 hover:border-gray-300 transition-colors"
    >
      <div className={`w-12 h-12 ${colorClasses} rounded-lg flex items-center justify-center mb-3 transition-colors`}>
        {icon}
      </div>
      <h3 className="font-semibold text-gray-900 mb-1">{label}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </button>
  );
}

function ProfileSetupForm({
  profile,
  clinic,
  doctorProfile,
  onComplete,
}: {
  profile: any;
  clinic: Clinic | null;
  doctorProfile: DoctorProfile | null;
  onComplete: () => void;
}) {
  const [step, setStep] = useState(clinic ? 2 : 1);
  const [loading, setLoading] = useState(false);
  const [clinicData, setClinicData] = useState({
    clinic_name: clinic?.clinic_name || '',
    address: clinic?.address || '',
    phone: clinic?.phone || '',
    website_url: clinic?.website_url || '',
  });
  const [doctorData, setDoctorData] = useState({
    title: doctorProfile?.title || '',
    biography: doctorProfile?.biography || '',
    years_experience: doctorProfile?.years_experience || 0,
  });
  const [createdClinicId, setCreatedClinicId] = useState<string | null>(clinic?.id || null);

  const handleClinicSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setLoading(true);
    try {
      if (clinic) {
        const { error } = await supabase
          .from('clinics')
          .update(clinicData)
          .eq('id', clinic.id);

        if (error) throw error;
        setCreatedClinicId(clinic.id);
      } else {
        const { data, error } = await supabase
          .from('clinics')
          .insert({
            owner_user_id: profile.id,
            ...clinicData,
          })
          .select()
          .single();

        if (error) throw error;
        setCreatedClinicId(data.id);
      }

      setStep(2);
    } catch (error: any) {
      console.error('Error saving clinic:', error);
      alert('エラーが発生しました: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDoctorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !createdClinicId) return;

    setLoading(true);
    try {
      if (doctorProfile) {
        const { error } = await supabase
          .from('doctor_profiles')
          .update({
            ...doctorData,
            clinic_id: createdClinicId,
          })
          .eq('user_id', profile.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('doctor_profiles')
          .insert({
            user_id: profile.id,
            clinic_id: createdClinicId,
            ...doctorData,
          });

        if (error) throw error;
      }

      alert('プロフィールを保存しました！');
      onComplete();
    } catch (error: any) {
      console.error('Error saving doctor profile:', error);
      alert('エラーが発生しました: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">プロフィール設定</h1>
          <p className="text-gray-600">オファーを送信するには、まずプロフィールを完成させてください</p>
        </div>

        <div className="mb-8 flex items-center justify-center space-x-4">
          <div className={`flex items-center space-x-2 ${step >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-600'}`}>
              <Building2 className="w-4 h-4" />
            </div>
            <span className="font-medium">クリニック情報</span>
          </div>
          <div className={`h-0.5 w-16 ${step >= 2 ? 'bg-blue-600' : 'bg-gray-300'}`}></div>
          <div className={`flex items-center space-x-2 ${step >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-600'}`}>
              <User className="w-4 h-4" />
            </div>
            <span className="font-medium">医師プロフィール</span>
          </div>
        </div>

        {step === 1 && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">クリニック情報</h2>
            <form onSubmit={handleClinicSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  クリニック名 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={clinicData.clinic_name}
                  onChange={(e) => setClinicData({ ...clinicData, clinic_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="例: 美容クリニック東京"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  住所
                </label>
                <input
                  type="text"
                  value={clinicData.address}
                  onChange={(e) => setClinicData({ ...clinicData, address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="例: 東京都渋谷区..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  電話番号
                </label>
                <input
                  type="tel"
                  value={clinicData.phone}
                  onChange={(e) => setClinicData({ ...clinicData, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="例: 03-1234-5678"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ウェブサイトURL
                </label>
                <input
                  type="url"
                  value={clinicData.website_url}
                  onChange={(e) => setClinicData({ ...clinicData, website_url: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="例: https://example.com"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? '保存中...' : '次へ'}
              </button>
            </form>
          </div>
        )}

        {step === 2 && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">医師プロフィール</h2>
            <form onSubmit={handleDoctorSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  役職・肩書き <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={doctorData.title}
                  onChange={(e) => setDoctorData({ ...doctorData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="例: 院長、形成外科医"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  経験年数
                </label>
                <input
                  type="number"
                  value={doctorData.years_experience || ''}
                  onChange={(e) => setDoctorData({ ...doctorData, years_experience: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="例: 10"
                  min="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  自己紹介・経歴
                </label>
                <textarea
                  value={doctorData.biography}
                  onChange={(e) => setDoctorData({ ...doctorData, biography: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={6}
                  placeholder="あなたの専門分野、経歴、強みなどを記入してください"
                />
              </div>

              <div className="flex space-x-3">
                {!clinic && (
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex-1 py-3 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    戻る
                  </button>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? '保存中...' : '完了'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
