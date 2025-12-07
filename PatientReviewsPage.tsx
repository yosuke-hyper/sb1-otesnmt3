import { useState, useEffect } from 'react';
import { Star, MessageSquare, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import ReviewForm from '../components/ReviewForm';
import RatingStars from '../components/RatingStars';

interface CompletedMatch {
  id: string;
  clinic_id: string;
  clinic_name: string;
  completed_at: string;
  has_review: boolean;
}

interface PatientReview {
  id: string;
  clinic_name: string;
  rating: number;
  comment: string | null;
  procedure_type: string | null;
  created_at: string;
}

export default function PatientReviewsPage() {
  const { user } = useAuth();
  const [completedMatches, setCompletedMatches] = useState<CompletedMatch[]>([]);
  const [reviews, setReviews] = useState<PatientReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<CompletedMatch | null>(null);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    if (!user) return;

    setLoading(true);

    const [matchesRes, reviewsRes] = await Promise.all([
      supabase
        .from('matches')
        .select(
          `
          id,
          clinic_id,
          updated_at,
          clinics!matches_clinic_id_fkey(clinic_name)
        `
        )
        .eq('patient_id', user.id)
        .eq('status', 'COMPLETED')
        .order('updated_at', { ascending: false }),
      supabase
        .from('reviews')
        .select(
          `
          id,
          rating,
          comment,
          procedure_type,
          created_at,
          clinics!reviews_clinic_id_fkey(clinic_name)
        `
        )
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false })
    ]);

    if (matchesRes.data) {
      const reviewedMatchIds = new Set(
        (await supabase
          .from('reviews')
          .select('match_id')
          .eq('patient_id', user.id)).data?.map((r) => r.match_id) || []
      );

      setCompletedMatches(
        matchesRes.data.map((m: any) => ({
          id: m.id,
          clinic_id: m.clinic_id,
          clinic_name: m.clinics?.clinic_name || 'Unknown Clinic',
          completed_at: m.updated_at,
          has_review: reviewedMatchIds.has(m.id)
        }))
      );
    }

    if (reviewsRes.data) {
      setReviews(
        reviewsRes.data.map((r: any) => ({
          id: r.id,
          clinic_name: r.clinics?.clinic_name || 'Unknown Clinic',
          rating: r.rating,
          comment: r.comment,
          procedure_type: r.procedure_type,
          created_at: r.created_at
        }))
      );
    }

    setLoading(false);
  };

  const handleWriteReview = (match: CompletedMatch) => {
    setSelectedMatch(match);
    setShowReviewForm(true);
  };

  const handleReviewSuccess = () => {
    setShowReviewForm(false);
    setSelectedMatch(null);
    fetchData();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (showReviewForm && selectedMatch && user) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <ReviewForm
            matchId={selectedMatch.id}
            clinicId={selectedMatch.clinic_id}
            patientId={user.id}
            onSuccess={handleReviewSuccess}
            onCancel={() => {
              setShowReviewForm(false);
              setSelectedMatch(null);
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">レビュー管理</h1>

        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              レビュー可能な施術
            </h2>
            {completedMatches.filter((m) => !m.has_review).length === 0 ? (
              <div className="bg-white rounded-lg shadow-md p-8 text-center">
                <MessageSquare size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">
                  レビュー可能な施術はありません
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {completedMatches
                  .filter((m) => !m.has_review)
                  .map((match) => (
                    <div
                      key={match.id}
                      className="bg-white rounded-lg shadow-md p-6"
                    >
                      <h3 className="text-lg font-bold text-gray-900 mb-2">
                        {match.clinic_name}
                      </h3>
                      <p className="text-sm text-gray-500 mb-4">
                        施術完了日:{' '}
                        {new Date(match.completed_at).toLocaleDateString('ja-JP')}
                      </p>
                      <button
                        onClick={() => handleWriteReview(match)}
                        className="w-full px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                      >
                        <Plus size={20} />
                        レビューを書く
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              投稿したレビュー
            </h2>
            {reviews.length === 0 ? (
              <div className="bg-white rounded-lg shadow-md p-8 text-center">
                <Star size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">
                  まだレビューを投稿していません
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <div
                    key={review.id}
                    className="bg-white rounded-lg shadow-md p-6"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-bold text-gray-900">
                        {review.clinic_name}
                      </h3>
                      <RatingStars rating={review.rating} size={18} />
                    </div>
                    {review.procedure_type && (
                      <span className="inline-block px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm mb-3">
                        {review.procedure_type}
                      </span>
                    )}
                    {review.comment && (
                      <p className="text-gray-700 mb-3">{review.comment}</p>
                    )}
                    <p className="text-sm text-gray-500">
                      投稿日:{' '}
                      {new Date(review.created_at).toLocaleDateString('ja-JP')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
