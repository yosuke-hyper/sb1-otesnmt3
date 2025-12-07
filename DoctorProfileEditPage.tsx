import { useState, useEffect } from 'react';
import { Save, Upload, X, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

const DAYS = ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'];

interface OperatingHours {
  day_of_week: number;
  open_time: string;
  close_time: string;
  is_closed: boolean;
}

export default function DoctorProfileEditPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [clinicId, setClinicId] = useState<string | null>(null);

  const [clinicName, setClinicName] = useState('');
  const [prefecture, setPrefecture] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [description, setDescription] = useState('');

  const [hours, setHours] = useState<OperatingHours[]>(
    Array.from({ length: 7 }, (_, i) => ({
      day_of_week: i,
      open_time: '09:00',
      close_time: '18:00',
      is_closed: i === 0
    }))
  );

  const [biography, setBiography] = useState('');
  const [yearsExperience, setYearsExperience] = useState<number | ''>('');

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    fetchClinicData();
  }, [user]);

  const fetchClinicData = async () => {
    if (!user) return;

    try {
      const { data: doctorProfile } = await supabase
        .from('doctor_profiles')
        .select('clinic_id, biography, years_experience')
        .eq('user_id', user.id)
        .single();

      if (doctorProfile?.clinic_id) {
        setClinicId(doctorProfile.clinic_id);
        setBiography(doctorProfile.biography || '');
        setYearsExperience(doctorProfile.years_experience || '');

        const { data: clinic } = await supabase
          .from('clinics')
          .select('*')
          .eq('id', doctorProfile.clinic_id)
          .single();

        if (clinic) {
          setClinicName(clinic.clinic_name || '');
          setPrefecture(clinic.prefecture || '');
          setCity(clinic.city || '');
          setAddress(clinic.address || '');
          setPhone(clinic.phone || '');
          setWebsiteUrl(clinic.website_url || '');
          setDescription(clinic.description || '');
        }

        const { data: operatingHours } = await supabase
          .from('clinic_operating_hours')
          .select('*')
          .eq('clinic_id', doctorProfile.clinic_id)
          .order('day_of_week');

        if (operatingHours && operatingHours.length > 0) {
          setHours(
            operatingHours.map((h) => ({
              day_of_week: h.day_of_week,
              open_time: h.open_time || '09:00',
              close_time: h.close_time || '18:00',
              is_closed: h.is_closed
            }))
          );
        }
      }
    } catch (error) {
      console.error('Error fetching clinic data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBasicInfo = async () => {
    if (!clinicId) return;

    setSaving(true);
    setMessage(null);

    try {
      const { error } = await supabase
        .from('clinics')
        .update({
          clinic_name: clinicName,
          prefecture,
          city,
          address,
          phone,
          website_url: websiteUrl,
          description,
          updated_at: new Date().toISOString()
        })
        .eq('id', clinicId);

      if (error) throw error;

      setMessage({ type: 'success', text: '基本情報を保存しました' });
    } catch (error: any) {
      console.error('Error saving basic info:', error);
      setMessage({ type: 'error', text: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOperatingHours = async () => {
    if (!clinicId) return;

    setSaving(true);
    setMessage(null);

    try {
      await supabase.from('clinic_operating_hours').delete().eq('clinic_id', clinicId);

      const { error } = await supabase.from('clinic_operating_hours').insert(
        hours.map((h) => ({
          clinic_id: clinicId,
          day_of_week: h.day_of_week,
          open_time: h.is_closed ? null : h.open_time,
          close_time: h.is_closed ? null : h.close_time,
          is_closed: h.is_closed
        }))
      );

      if (error) throw error;

      setMessage({ type: 'success', text: '営業時間を保存しました' });
    } catch (error: any) {
      console.error('Error saving operating hours:', error);
      setMessage({ type: 'error', text: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;

    setSaving(true);
    setMessage(null);

    try {
      const { error } = await supabase
        .from('doctor_profiles')
        .update({
          biography,
          years_experience: yearsExperience === '' ? null : yearsExperience,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (error) throw error;

      setMessage({ type: 'success', text: 'プロフィールを保存しました' });
    } catch (error: any) {
      console.error('Error saving profile:', error);
      setMessage({ type: 'error', text: error.message });
    } finally {
      setSaving(false);
    }
  };

  const updateHour = (index: number, field: keyof OperatingHours, value: any) => {
    const newHours = [...hours];
    newHours[index] = { ...newHours[index], [field]: value };
    setHours(newHours);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!clinicId) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
          <p className="text-yellow-800">
            クリニック情報が見つかりませんでした。管理者にお問い合わせください。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          クリニック情報管理
        </h1>

        {message && (
          <div
            className={`mb-6 p-4 rounded-lg ${
              message.type === 'success'
                ? 'bg-green-50 text-green-800 border border-green-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="space-y-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">基本情報</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  クリニック名 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={clinicName}
                  onChange={(e) => setClinicName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    都道府県
                  </label>
                  <input
                    type="text"
                    value={prefecture}
                    onChange={(e) => setPrefecture(e.target.value)}
                    placeholder="例: 東京都"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    市区町村
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="例: 渋谷区"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    電話番号
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03-1234-5678"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  住所
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="例: 神宮前1-2-3"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ウェブサイトURL
                </label>
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  クリニック説明
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={5}
                  placeholder="クリニックの特徴や強みを記載してください"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <button
                onClick={handleSaveBasicInfo}
                disabled={saving}
                className="w-full md:w-auto px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 flex items-center justify-center gap-2"
              >
                <Save size={20} />
                {saving ? '保存中...' : '基本情報を保存'}
              </button>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">営業時間</h2>
            <div className="space-y-3">
              {hours.map((hour, index) => (
                <div
                  key={hour.day_of_week}
                  className="flex items-center gap-4 py-3 border-b border-gray-100"
                >
                  <span className="w-20 text-sm font-medium text-gray-700">
                    {DAYS[hour.day_of_week]}
                  </span>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={hour.is_closed}
                      onChange={(e) => updateHour(index, 'is_closed', e.target.checked)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-600">定休日</span>
                  </label>
                  {!hour.is_closed && (
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        value={hour.open_time}
                        onChange={(e) => updateHour(index, 'open_time', e.target.value)}
                        className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      <span className="text-gray-500">〜</span>
                      <input
                        type="time"
                        value={hour.close_time}
                        onChange={(e) => updateHour(index, 'close_time', e.target.value)}
                        className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
            <button
              onClick={handleSaveOperatingHours}
              disabled={saving}
              className="mt-6 w-full md:w-auto px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 flex items-center justify-center gap-2"
            >
              <Save size={20} />
              {saving ? '保存中...' : '営業時間を保存'}
            </button>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">
              医師個人プロフィール
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  経験年数
                </label>
                <input
                  type="number"
                  value={yearsExperience}
                  onChange={(e) =>
                    setYearsExperience(e.target.value === '' ? '' : parseInt(e.target.value))
                  }
                  min="0"
                  placeholder="例: 10"
                  className="w-full md:w-48 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  経歴・専門分野
                </label>
                <textarea
                  value={biography}
                  onChange={(e) => setBiography(e.target.value)}
                  rows={6}
                  placeholder="経歴、専門分野、資格などを記載してください"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <button
                onClick={handleSaveProfile}
                disabled={saving}
                className="w-full md:w-auto px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 flex items-center justify-center gap-2"
              >
                <Save size={20} />
                {saving ? '保存中...' : 'プロフィールを保存'}
              </button>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">写真管理</h2>
            <p className="text-gray-600 mb-4">
              写真のアップロード機能は近日追加予定です。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
