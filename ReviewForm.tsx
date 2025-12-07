import { useState } from 'react';
import { Star } from 'lucide-react';
import { supabase } from '../lib/supabase';
import RatingStars from './RatingStars';

interface ReviewFormProps {
  matchId: string;
  clinicId: string;
  patientId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function ReviewForm({
  matchId,
  clinicId,
  patientId,
  onSuccess,
  onCancel
}: ReviewFormProps) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [procedureType, setProcedureType] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const { error: insertError } = await supabase.from('reviews').insert({
        clinic_id: clinicId,
        match_id: matchId,
        patient_id: patientId,
        rating,
        comment: comment.trim() || null,
        procedure_type: procedureType.trim() || null,
        is_anonymous: isAnonymous,
        is_verified: true
      });

      if (insertError) throw insertError;

      onSuccess();
    } catch (err: any) {
      console.error('Error submitting review:', err);
      setError(err.message || 'レビューの投稿に失敗しました');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-2xl mx-auto">
      <h3 className="text-2xl font-bold text-gray-900 mb-6">レビューを投稿</h3>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            評価 <span className="text-red-500">*</span>
          </label>
          <div className="flex items-center gap-4">
            <RatingStars
              rating={rating}
              size={32}
              interactive={true}
              onRatingChange={setRating}
            />
            <span className="text-lg font-medium text-gray-700">{rating}.0</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            施術内容
          </label>
          <input
            type="text"
            value={procedureType}
            onChange={(e) => setProcedureType(e.target.value)}
            placeholder="例: 二重整形、ヒアルロン酸注入"
            maxLength={100}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            コメント
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={6}
            maxLength={500}
            placeholder="施術の感想、クリニックの雰囲気、スタッフの対応などをお書きください"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <p className="text-sm text-gray-500 mt-1 text-right">
            {comment.length} / 500文字
          </p>
        </div>

        <div>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="ml-2 text-sm text-gray-700">匿名で投稿する</span>
          </label>
          <p className="text-xs text-gray-500 mt-1 ml-6">
            チェックを入れると、レビューに名前が表示されません
          </p>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300 transition-colors"
          >
            キャンセル
          </button>
          <button
            type="submit"
            disabled={submitting || rating === 0}
            className="flex-1 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400"
          >
            {submitting ? '投稿中...' : 'レビューを投稿'}
          </button>
        </div>
      </form>
    </div>
  );
}
