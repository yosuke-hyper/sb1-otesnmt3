import { useState, useEffect } from 'react';
import {
  MapPin,
  Phone,
  Globe,
  Clock,
  CheckCircle,
  ArrowLeft,
  Image as ImageIcon
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import RatingStars from '../components/RatingStars';

interface ClinicDetailPageProps {
  clinicId: string;
  onBack: () => void;
}

type TabType = 'info' | 'photos' | 'before-after' | 'doctors' | 'reviews';

interface ClinicDetail {
  id: string;
  clinic_name: string;
  prefecture: string | null;
  city: string | null;
  address: string | null;
  phone: string | null;
  website_url: string | null;
  description: string | null;
  verified_badge: boolean;
  rating_avg: number | null;
  rating_count: number;
}

interface OperatingHours {
  day_of_week: number;
  open_time: string | null;
  close_time: string | null;
  is_closed: boolean;
}

interface Photo {
  id: string;
  storage_path: string;
}

interface BeforeAfterPhoto {
  id: string;
  before_storage_path: string;
  after_storage_path: string;
  procedure_type: string;
  description: string | null;
}

interface Doctor {
  user_id: string;
  name: string | null;
  title: string | null;
  biography: string | null;
  years_experience: number | null;
  profile_photo_url: string | null;
}

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  procedure_type: string | null;
  is_anonymous: boolean;
  is_verified: boolean;
  created_at: string;
  patient_name: string | null;
}

const DAYS = ['日', '月', '火', '水', '木', '金', '土'];

export default function ClinicDetailPage({ clinicId, onBack }: ClinicDetailPageProps) {
  const [activeTab, setActiveTab] = useState<TabType>('info');
  const [clinic, setClinic] = useState<ClinicDetail | null>(null);
  const [hours, setHours] = useState<OperatingHours[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [beforeAfterPhotos, setBeforeAfterPhotos] = useState<BeforeAfterPhoto[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    fetchClinicDetails();
  }, [clinicId]);

  const fetchClinicDetails = async () => {
    setLoading(true);

    const [clinicRes, hoursRes, photosRes, beforeAfterRes, doctorsRes, reviewsRes] =
      await Promise.all([
        supabase.from('clinics').select('*').eq('id', clinicId).single(),
        supabase
          .from('clinic_operating_hours')
          .select('*')
          .eq('clinic_id', clinicId)
          .order('day_of_week'),
        supabase
          .from('clinic_photos')
          .select('*')
          .eq('clinic_id', clinicId)
          .order('display_order'),
        supabase
          .from('before_after_photos')
          .select('*')
          .eq('clinic_id', clinicId)
          .order('created_at', { ascending: false }),
        supabase
          .from('doctor_profiles')
          .select(`
            user_id,
            title,
            biography,
            years_experience,
            profile_photo_url,
            users!doctor_profiles_user_id_fkey(name)
          `)
          .eq('clinic_id', clinicId),
        supabase
          .from('reviews')
          .select(`
            id,
            rating,
            comment,
            procedure_type,
            is_anonymous,
            is_verified,
            created_at,
            users!reviews_patient_id_fkey(name)
          `)
          .eq('clinic_id', clinicId)
          .order('created_at', { ascending: false })
      ]);

    if (clinicRes.data) setClinic(clinicRes.data);
    if (hoursRes.data) setHours(hoursRes.data);
    if (photosRes.data) setPhotos(photosRes.data);
    if (beforeAfterRes.data) setBeforeAfterPhotos(beforeAfterRes.data);
    if (doctorsRes.data) {
      setDoctors(
        doctorsRes.data.map((d: any) => ({
          user_id: d.user_id,
          name: d.users?.name,
          title: d.title,
          biography: d.biography,
          years_experience: d.years_experience,
          profile_photo_url: d.profile_photo_url
        }))
      );
    }
    if (reviewsRes.data) {
      setReviews(
        reviewsRes.data.map((r: any) => ({
          id: r.id,
          rating: r.rating,
          comment: r.comment,
          procedure_type: r.procedure_type,
          is_anonymous: r.is_anonymous,
          is_verified: r.is_verified,
          created_at: r.created_at,
          patient_name: r.is_anonymous ? null : r.users?.name
        }))
      );
    }

    setLoading(false);
  };

  const getPhotoUrl = (path: string, bucket: string) => {
    if (path.startsWith('http')) {
      return path;
    }
    return `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
  };

  if (loading || !clinic) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-700 hover:text-green-600 transition-colors text-sm"
          >
            <ArrowLeft size={18} />
            検索結果に戻る
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="bg-white border border-gray-200 rounded mb-6">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  {clinic.verified_badge && (
                    <span className="inline-flex items-center px-2 py-0.5 bg-green-100 text-green-800 text-xs font-bold rounded">
                      <CheckCircle size={12} className="mr-1" />
                      認証済
                    </span>
                  )}
                </div>
                <h1 className="text-2xl font-bold text-gray-900 mb-3">
                  {clinic.clinic_name}
                </h1>
                <div className="flex items-center gap-3">
                  <RatingStars rating={clinic.rating_avg || 0} size={20} />
                  <span className="text-lg font-bold text-gray-900">
                    {clinic.rating_avg ? clinic.rating_avg.toFixed(1) : 'N/A'}
                  </span>
                  <span className="text-sm text-gray-500">
                    ({clinic.rating_count}件のレビュー)
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="border-b border-gray-200">
            <nav className="flex">
              {[
                { id: 'info', label: '基本情報' },
                { id: 'photos', label: '写真' },
                { id: 'before-after', label: '施術実績' },
                { id: 'doctors', label: '医師' },
                { id: 'reviews', label: 'レビュー' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`py-3 px-6 font-bold text-sm border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-green-600 text-green-600'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">

            {activeTab === 'info' && (
              <div className="space-y-6">
                {clinic.description && (
                  <div>
                    <h3 className="text-base font-bold text-gray-900 mb-3">
                      クリニックについて
                    </h3>
                    <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                      {clinic.description}
                    </p>
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-8 border-t border-gray-200 pt-6">
                  <div>
                    <h3 className="text-base font-bold text-gray-900 mb-4">
                      所在地・連絡先
                    </h3>
                  <div className="space-y-3">
                    {(clinic.prefecture || clinic.city || clinic.address) && (
                      <div className="flex items-start gap-3">
                        <MapPin size={20} className="text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-gray-700">
                            {[clinic.prefecture, clinic.city, clinic.address]
                              .filter(Boolean)
                              .join(' ')}
                          </p>
                        </div>
                      </div>
                    )}
                    {clinic.phone && (
                      <div className="flex items-start gap-3">
                        <Phone size={20} className="text-gray-400 mt-0.5" />
                        <p className="text-gray-700">{clinic.phone}</p>
                      </div>
                    )}
                    {clinic.website_url && (
                      <div className="flex items-start gap-3">
                        <Globe size={20} className="text-gray-400 mt-0.5" />
                        <a
                          href={clinic.website_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          {clinic.website_url}
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                  {hours.length > 0 && (
                    <div>
                      <h3 className="text-base font-bold text-gray-900 mb-4">
                        営業時間
                      </h3>
                    <div className="space-y-2">
                      {hours.map((hour) => (
                        <div
                          key={hour.day_of_week}
                          className="flex items-center justify-between py-2 border-b border-gray-100"
                        >
                          <span className="text-gray-700 font-medium">
                            {DAYS[hour.day_of_week]}曜日
                          </span>
                          <span className="text-gray-600">
                            {hour.is_closed
                              ? '定休日'
                              : `${hour.open_time?.slice(0, 5)} - ${hour.close_time?.slice(0, 5)}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'photos' && (
            <div>
              {photos.length === 0 ? (
                <div className="text-center py-12">
                  <ImageIcon size={64} className="mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500">写真がまだ登録されていません</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {photos.map((photo) => (
                    <div
                      key={photo.id}
                      onClick={() =>
                        setSelectedImage(getPhotoUrl(photo.storage_path, 'clinic-photos'))
                      }
                      className="aspect-square rounded-lg overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
                    >
                      <img
                        src={getPhotoUrl(photo.storage_path, 'clinic-photos')}
                        alt="クリニック写真"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'before-after' && (
            <div>
              {beforeAfterPhotos.length === 0 ? (
                <div className="text-center py-12">
                  <ImageIcon size={64} className="mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500">施術実績がまだ登録されていません</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {beforeAfterPhotos.map((photo) => (
                    <div
                      key={photo.id}
                      className="border border-gray-200 rounded-lg p-6"
                    >
                      <div className="mb-4">
                        <span className="inline-block px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm font-medium">
                          {photo.procedure_type}
                        </span>
                      </div>
                      <div className="grid md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">
                            ビフォー
                          </p>
                          <img
                            src={getPhotoUrl(
                              photo.before_storage_path,
                              'before-after-photos'
                            )}
                            alt="ビフォー"
                            className="w-full rounded-lg"
                          />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">
                            アフター
                          </p>
                          <img
                            src={getPhotoUrl(
                              photo.after_storage_path,
                              'before-after-photos'
                            )}
                            alt="アフター"
                            className="w-full rounded-lg"
                          />
                        </div>
                      </div>
                      {photo.description && (
                        <p className="text-gray-600">{photo.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'doctors' && (
            <div>
              {doctors.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-500">医師情報がまだ登録されていません</p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-6">
                  {doctors.map((doctor) => (
                    <div
                      key={doctor.user_id}
                      className="border border-gray-200 rounded-lg p-6"
                    >
                      <div className="flex items-start gap-4 mb-4">
                        {doctor.profile_photo_url ? (
                          <img
                            src={doctor.profile_photo_url}
                            alt={doctor.name || '医師'}
                            className="w-20 h-20 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-2xl font-bold">
                            {doctor.name?.charAt(0) || 'D'}
                          </div>
                        )}
                        <div>
                          <h4 className="text-lg font-bold text-gray-900">
                            {doctor.name || '医師'}
                          </h4>
                          {doctor.title && (
                            <p className="text-sm text-gray-600">{doctor.title}</p>
                          )}
                          {doctor.years_experience !== null && (
                            <p className="text-sm text-gray-500 mt-1">
                              経験年数: {doctor.years_experience}年
                            </p>
                          )}
                        </div>
                      </div>
                      {doctor.biography && (
                        <p className="text-gray-700 whitespace-pre-wrap">
                          {doctor.biography}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div>
              {reviews.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-500">レビューがまだありません</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {reviews.map((review) => (
                    <div
                      key={review.id}
                      className="border border-gray-200 rounded-lg p-6"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <RatingStars rating={review.rating} size={18} />
                          {review.is_verified && (
                            <span className="text-xs px-2 py-1 bg-green-50 text-green-700 rounded-full">
                              認証済み
                            </span>
                          )}
                        </div>
                        <span className="text-sm text-gray-500">
                          {new Date(review.created_at).toLocaleDateString('ja-JP')}
                        </span>
                      </div>
                      {review.procedure_type && (
                        <span className="inline-block px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm mb-3">
                          {review.procedure_type}
                        </span>
                      )}
                      {review.comment && (
                        <p className="text-gray-700 mb-3">{review.comment}</p>
                      )}
                      <p className="text-sm text-gray-500">
                        投稿者: {review.patient_name || '匿名'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          </div>
        </div>
      </div>

      {selectedImage && (
        <div
          className="fixed inset-0 z-50 bg-black bg-opacity-90 flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <img
            src={selectedImage}
            alt="拡大表示"
            className="max-w-full max-h-full object-contain"
          />
        </div>
      )}
    </div>
  );
}
