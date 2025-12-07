import { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { supabase } from '../lib/supabase';
import SearchBar from '../components/SearchBar';
import ClinicCard from '../components/ClinicCard';
import FilterPanel from '../components/FilterPanel';

interface ClinicWithPhoto {
  id: string;
  clinic_name: string;
  prefecture: string | null;
  city: string | null;
  address: string | null;
  verified_badge: boolean;
  rating_avg: number | null;
  rating_count: number;
  description: string | null;
  phone: string | null;
  primary_photo: string | null;
}

type SortOption = 'rating_count' | 'rating_avg' | 'created_at';

export default function ClinicSearchPage({ onClinicClick }: { onClinicClick: (clinicId: string) => void }) {
  const [clinics, setClinics] = useState<ClinicWithPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<SortOption>('rating_count');
  const [searchFilters, setSearchFilters] = useState({
    keyword: '',
    prefecture: '',
    procedureType: ''
  });
  const [filters, setFilters] = useState({
    minRating: 0,
    verifiedOnly: false,
    specialties: [] as string[]
  });
  const [availableSpecialties, setAvailableSpecialties] = useState<string[]>([]);

  useEffect(() => {
    fetchSpecialties();
    fetchClinics();
  }, [sortBy, searchFilters, filters]);

  const fetchSpecialties = async () => {
    const { data, error } = await supabase
      .from('specialty_tags')
      .select('label_ja');

    if (!error && data) {
      setAvailableSpecialties(data.map((s) => s.label_ja));
    }
  };

  const fetchClinics = async () => {
    setLoading(true);

    let query = supabase
      .from('clinics')
      .select(`
        id,
        clinic_name,
        prefecture,
        city,
        address,
        phone,
        verified_badge,
        rating_avg,
        rating_count,
        description,
        clinic_photos!clinic_photos_clinic_id_fkey(storage_path, is_primary)
      `);

    if (searchFilters.keyword) {
      query = query.or(
        `clinic_name.ilike.%${searchFilters.keyword}%,description.ilike.%${searchFilters.keyword}%`
      );
    }

    if (searchFilters.prefecture) {
      query = query.eq('prefecture', searchFilters.prefecture);
    }

    if (filters.minRating > 0) {
      query = query.gte('rating_avg', filters.minRating);
    }

    if (filters.verifiedOnly) {
      query = query.eq('verified_badge', true);
    }

    if (sortBy === 'rating_count') {
      query = query.order('rating_count', { ascending: false });
    } else if (sortBy === 'rating_avg') {
      query = query.order('rating_avg', { ascending: false, nullsFirst: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const { data, error } = await query;

    if (!error && data) {
      const clinicsWithPhotos = data.map((clinic: any) => {
        const primaryPhoto = clinic.clinic_photos?.find((p: any) => p.is_primary)?.storage_path;
        const firstPhoto = clinic.clinic_photos?.[0]?.storage_path;
        const photoPath = primaryPhoto || firstPhoto;

        return {
          id: clinic.id,
          clinic_name: clinic.clinic_name,
          prefecture: clinic.prefecture,
          city: clinic.city,
          address: clinic.address,
          phone: clinic.phone,
          verified_badge: clinic.verified_badge,
          rating_avg: clinic.rating_avg,
          rating_count: clinic.rating_count,
          description: clinic.description,
          primary_photo: photoPath
            ? (photoPath.startsWith('http')
                ? photoPath
                : `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/clinic-photos/${photoPath}`)
            : null
        };
      });

      setClinics(clinicsWithPhotos);
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="bg-white border-b border-gray-200 shadow-sm py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-fade-in-up">
          <h1 className="text-4xl font-bold mb-6 text-gray-900 tracking-tight">
            美容クリニック検索
          </h1>
          <SearchBar onSearch={setSearchFilters} />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          <aside className="w-full md:w-72 flex-shrink-0 animate-slide-in">
            <div className="bg-white border border-gray-200 rounded-lg p-4 sticky top-4 shadow-md">
              <FilterPanel
                onFilterChange={setFilters}
                availableSpecialties={availableSpecialties}
              />
            </div>
          </aside>

          <main className="flex-1 animate-fade-in">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-300 bg-white p-4 rounded-lg shadow-sm">
              <p className="text-base text-gray-900 font-bold">
                {loading ? '検索中...' : `検索結果: ${clinics.length}件`}
              </p>
              <div className="flex items-center gap-3">
                <label className="text-sm text-gray-700 font-semibold">並び替え:</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all hover:border-green-400"
                >
                  <option value="rating_count">レビュー数順</option>
                  <option value="rating_avg">評価順</option>
                  <option value="created_at">新着順</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-32 bg-white rounded-lg border border-gray-200 shadow-sm">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-14 w-14 border-b-3 border-green-600 mx-auto mb-4"></div>
                  <p className="text-gray-600 font-medium">検索中...</p>
                </div>
              </div>
            ) : clinics.length === 0 ? (
              <div className="text-center py-32 bg-white border border-gray-200 rounded-lg shadow-sm animate-fade-in">
                <Search size={72} className="mx-auto text-gray-300 mb-5" />
                <p className="text-gray-900 text-xl font-bold mb-2">
                  クリニックが見つかりませんでした
                </p>
                <p className="text-gray-600 text-base">
                  検索条件を変更してお試しください
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {clinics.map((clinic, index) => (
                  <div
                    key={clinic.id}
                    className="animate-fade-in"
                    style={{ animationDelay: `${index * 0.05}s` }}
                  >
                    <ClinicCard
                      clinic={clinic}
                      onClick={onClinicClick}
                    />
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
