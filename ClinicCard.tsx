import { MapPin, CheckCircle, Phone } from 'lucide-react';
import RatingStars from './RatingStars';

interface ClinicCardProps {
  clinic: {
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
    primary_photo?: string | null;
  };
  onClick: (clinicId: string) => void;
}

export default function ClinicCard({ clinic, onClick }: ClinicCardProps) {
  return (
    <div
      onClick={() => onClick(clinic.id)}
      className="bg-white border border-gray-200 rounded-lg cursor-pointer hover:shadow-xl hover:border-green-300 transition-all duration-300 transform hover:scale-[1.02] animate-fade-in overflow-hidden"
    >
      <div className="flex">
        <div className="w-48 h-40 flex-shrink-0 bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden relative">
          {clinic.primary_photo ? (
            <img
              src={clinic.primary_photo}
              alt={clinic.clinic_name}
              className="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400 text-4xl font-light">
              {clinic.clinic_name.charAt(0)}
            </div>
          )}
        </div>

        <div className="flex-1 p-4">
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                {clinic.verified_badge && (
                  <span className="inline-flex items-center px-2.5 py-1 bg-green-100 text-green-800 text-xs font-bold rounded-full animate-scale-in">
                    <CheckCircle size={12} className="mr-1" />
                    認証済
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-1 line-clamp-1">
                {clinic.clinic_name}
              </h3>
            </div>
          </div>

          <div className="space-y-1 mb-3">
            {(clinic.prefecture || clinic.city) && (
              <div className="flex items-center gap-1 text-sm text-gray-700">
                <MapPin size={14} className="flex-shrink-0 text-gray-500" />
                <span className="line-clamp-1">
                  {clinic.prefecture && clinic.city
                    ? `${clinic.prefecture} ${clinic.city}`
                    : clinic.prefecture || clinic.city}
                </span>
              </div>
            )}
            {clinic.phone && (
              <div className="flex items-center gap-1 text-sm text-gray-700">
                <Phone size={14} className="flex-shrink-0 text-gray-500" />
                <span>{clinic.phone}</span>
              </div>
            )}
          </div>

          {clinic.description && (
            <p className="text-sm text-gray-600 mb-3 line-clamp-2">
              {clinic.description}
            </p>
          )}

          <div className="flex items-center gap-3 pt-3 mt-2 border-t border-gray-100">
            <div className="flex items-center gap-1">
              <RatingStars rating={clinic.rating_avg || 0} size={16} />
              {clinic.rating_avg !== null && (
                <span className="text-sm font-bold text-gray-900 ml-1">
                  {clinic.rating_avg.toFixed(1)}
                </span>
              )}
            </div>
            <span className="text-xs text-gray-600 font-medium">
              ({clinic.rating_count}件のレビュー)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
