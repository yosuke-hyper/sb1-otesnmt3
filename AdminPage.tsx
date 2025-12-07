import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, Clock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface Clinic {
  id: string;
  clinic_name: string;
  address: string | null;
  phone: string | null;
  verified_badge: boolean;
  owner: { name: string | null; email: string };
}

interface AdminPageProps {
  onNavigate: (page: string) => void;
}

export function AdminPage({ onNavigate }: AdminPageProps) {
  const { profile } = useAuth();
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'verified'>('all');

  useEffect(() => {
    loadClinics();
  }, [filter]);

  const loadClinics = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('clinics')
        .select(`
          *,
          owner:users!clinics_owner_user_id_fkey(name, email)
        `)
        .order('created_at', { ascending: false });

      if (filter === 'pending') {
        query = query.eq('verified_badge', false);
      } else if (filter === 'verified') {
        query = query.eq('verified_badge', true);
      }

      const { data, error } = await query;

      if (error) throw error;
      setClinics(data || []);
    } catch (error) {
      console.error('Error loading clinics:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (clinicId: string, approve: boolean) => {
    if (!profile) return;

    const action = approve ? '承認' : '却下';
    const confirmed = window.confirm(`このクリニックを${action}しますか？`);
    if (!confirmed) return;

    try {
      if (approve) {
        const { error: updateError } = await supabase
          .from('clinics')
          .update({ verified_badge: true })
          .eq('id', clinicId);

        if (updateError) throw updateError;
      }

      const { error: verificationError } = await supabase
        .from('clinic_verifications')
        .insert({
          clinic_id: clinicId,
          admin_id: profile.id,
          status: approve ? 'approved' : 'rejected',
        });

      if (verificationError) throw verificationError;

      alert(`クリニックを${action}しました`);
      loadClinics();
    } catch (error: any) {
      console.error('Error verifying clinic:', error);
      alert('エラーが発生しました: ' + error.message);
    }
  };

  if (profile?.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">アクセス制限</h2>
          <p className="text-gray-600">管理者権限が必要です</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-4">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">クリニック審査管理</h1>
          <p className="text-gray-600">クリニックの登録申請を審査・承認します</p>
        </div>

        <div className="flex space-x-2 mb-6">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg ${
              filter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300'
            }`}
          >
            全て
          </button>
          <button
            onClick={() => setFilter('pending')}
            className={`px-4 py-2 rounded-lg ${
              filter === 'pending'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300'
            }`}
          >
            審査待ち
          </button>
          <button
            onClick={() => setFilter('verified')}
            className={`px-4 py-2 rounded-lg ${
              filter === 'verified'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300'
            }`}
          >
            承認済み
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent"></div>
          </div>
        ) : clinics.length === 0 ? (
          <div className="bg-white rounded-lg p-12 text-center">
            <p className="text-gray-500">該当するクリニックがありません</p>
          </div>
        ) : (
          <div className="space-y-4">
            {clinics.map((clinic) => (
              <ClinicCard
                key={clinic.id}
                clinic={clinic}
                onVerify={handleVerify}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ClinicCard({
  clinic,
  onVerify,
}: {
  clinic: Clinic;
  onVerify: (clinicId: string, approve: boolean) => void;
}) {
  return (
    <div className="bg-white rounded-lg p-6 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">{clinic.clinic_name}</h3>
          <p className="text-sm text-gray-600">{clinic.owner.email}</p>
          {clinic.owner.name && (
            <p className="text-sm text-gray-600">担当者: {clinic.owner.name}</p>
          )}
        </div>
        {clinic.verified_badge ? (
          <span className="flex items-center space-x-1 text-green-600 text-sm font-medium">
            <CheckCircle className="w-4 h-4" />
            <span>承認済み</span>
          </span>
        ) : (
          <span className="flex items-center space-x-1 text-yellow-600 text-sm font-medium">
            <Clock className="w-4 h-4" />
            <span>審査待ち</span>
          </span>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <dt className="text-sm font-medium text-gray-500">住所</dt>
          <dd className="text-sm text-gray-900">{clinic.address || '未登録'}</dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-gray-500">電話番号</dt>
          <dd className="text-sm text-gray-900">{clinic.phone || '未登録'}</dd>
        </div>
      </dl>

      {!clinic.verified_badge && (
        <div className="flex space-x-3">
          <button
            onClick={() => onVerify(clinic.id, true)}
            className="flex-1 flex items-center justify-center space-x-2 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            <CheckCircle className="w-5 h-5" />
            <span>承認</span>
          </button>
          <button
            onClick={() => onVerify(clinic.id, false)}
            className="flex-1 flex items-center justify-center space-x-2 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            <XCircle className="w-5 h-5" />
            <span>却下</span>
          </button>
        </div>
      )}
    </div>
  );
}
