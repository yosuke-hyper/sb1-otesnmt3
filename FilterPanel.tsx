import { X, Filter } from 'lucide-react';
import { useState } from 'react';

interface FilterPanelProps {
  onFilterChange: (filters: {
    minRating: number;
    verifiedOnly: boolean;
    specialties: string[];
  }) => void;
  availableSpecialties?: string[];
}

export default function FilterPanel({
  onFilterChange,
  availableSpecialties = []
}: FilterPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);

  const handleApply = () => {
    onFilterChange({
      minRating,
      verifiedOnly,
      specialties: selectedSpecialties
    });
    setIsOpen(false);
  };

  const handleReset = () => {
    setMinRating(0);
    setVerifiedOnly(false);
    setSelectedSpecialties([]);
    onFilterChange({
      minRating: 0,
      verifiedOnly: false,
      specialties: []
    });
  };

  const toggleSpecialty = (specialty: string) => {
    setSelectedSpecialties((prev) =>
      prev.includes(specialty)
        ? prev.filter((s) => s !== specialty)
        : [...prev, specialty]
    );
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden fixed bottom-6 right-6 z-10 bg-green-600 text-white p-4 rounded-full shadow-xl hover:bg-green-700 hover:shadow-2xl transition-all duration-300 transform hover:scale-110"
      >
        <Filter size={24} />
      </button>

      <div
        className={`fixed md:relative inset-0 md:inset-auto z-20 bg-black transition-opacity duration-300 ${
          isOpen ? 'bg-opacity-50 block' : 'bg-opacity-0 hidden'
        } md:bg-transparent md:block`}
        onClick={() => setIsOpen(false)}
      >
        <div
          className={`fixed md:relative right-0 top-0 h-full w-80 bg-white shadow-2xl md:shadow-none md:w-full overflow-y-auto transition-transform duration-300 transform ${
            isOpen ? 'translate-x-0' : 'translate-x-full'
          } md:translate-x-0`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-green-50 to-emerald-50">
            <h3 className="text-base font-bold text-gray-900">絞り込み条件</h3>
            <button
              onClick={() => setIsOpen(false)}
              className="md:hidden text-gray-500 hover:text-gray-700 transition-colors p-1 hover:bg-white rounded-full"
            >
              <X size={24} />
            </button>
          </div>

          <div className="p-5 space-y-6">
            <div className="animate-fade-in">
              <label className="block text-sm font-bold text-gray-900 mb-3">
                評価
              </label>
              <div className="space-y-2.5">
                {[0, 3, 4].map((rating) => (
                  <label key={rating} className="flex items-center cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition-colors">
                    <input
                      type="radio"
                      name="rating"
                      checked={minRating === rating}
                      onChange={() => setMinRating(rating)}
                      className="w-4 h-4 text-green-600 border-gray-300 focus:ring-green-500 cursor-pointer"
                    />
                    <span className="ml-3 text-sm text-gray-700 font-medium">
                      {rating === 0 ? 'すべて' : `★${rating}.0以上`}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6 animate-fade-in" style={{ animationDelay: '0.1s' }}>
              <label className="flex items-center cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition-colors">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => setVerifiedOnly(e.target.checked)}
                  className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500 cursor-pointer"
                />
                <span className="ml-3 text-sm text-gray-700 font-medium">
                  認証済みのみ
                </span>
              </label>
            </div>

            {availableSpecialties.length > 0 && (
              <div className="border-t border-gray-200 pt-6 animate-fade-in" style={{ animationDelay: '0.2s' }}>
                <label className="block text-sm font-bold text-gray-900 mb-3">
                  専門分野
                </label>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                  {availableSpecialties.map((specialty) => (
                    <label key={specialty} className="flex items-center cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition-colors">
                      <input
                        type="checkbox"
                        checked={selectedSpecialties.includes(specialty)}
                        onChange={() => toggleSpecialty(specialty)}
                        className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500 cursor-pointer"
                      />
                      <span className="ml-3 text-sm text-gray-700 font-medium">
                        {specialty}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-gray-200 space-y-3">
              <button
                onClick={handleApply}
                className="w-full px-4 py-2.5 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 hover:shadow-lg transition-all duration-300 transform hover:scale-[1.02]"
              >
                この条件で検索
              </button>
              <button
                onClick={handleReset}
                className="w-full px-4 py-2.5 bg-white text-gray-700 font-semibold rounded-lg border border-gray-300 hover:bg-gray-50 hover:border-gray-400 transition-all duration-300"
              >
                条件をクリア
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
