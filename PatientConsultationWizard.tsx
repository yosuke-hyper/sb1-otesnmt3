import { useState } from 'react';
import { ChevronLeft, ChevronRight, Upload } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface ConsultationFormData {
  concernArea: string;
  desiredProcedure: string;
  description: string;
  budgetMin: number;
  budgetMax: number;
  budgetPriority: string;
  downtimePref: string;
  pastRevisionCount: number;
  photos: File[];
}

const steps = [
  { id: 'concern', label: '気になる部位' },
  { id: 'procedure', label: '希望施術' },
  { id: 'budget', label: '予算' },
  { id: 'downtime', label: 'ダウンタイム' },
  { id: 'history', label: '施術歴' },
  { id: 'photos', label: '写真' },
  { id: 'review', label: '確認' },
];

interface PatientConsultationWizardProps {
  onNavigate: (page: string) => void;
}

export function PatientConsultationWizard({ onNavigate }: PatientConsultationWizardProps) {
  const { profile } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<ConsultationFormData>({
    concernArea: '',
    desiredProcedure: '',
    description: '',
    budgetMin: 0,
    budgetMax: 0,
    budgetPriority: 'balance',
    downtimePref: '',
    pastRevisionCount: 0,
    photos: [],
  });

  const canProceed = () => {
    switch (steps[currentStep].id) {
      case 'concern':
        return formData.concernArea !== '';
      case 'procedure':
        return formData.desiredProcedure !== '';
      case 'budget':
        return formData.budgetMin > 0 && formData.budgetMax > 0 && formData.budgetMax >= formData.budgetMin;
      case 'downtime':
        return formData.downtimePref !== '';
      case 'history':
        return true;
      case 'photos':
        return true;
      case 'review':
        return true;
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleSubmit();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const calculateTriageScore = () => {
    let score = 100;
    if (formData.pastRevisionCount > 0) score -= formData.pastRevisionCount * 10;
    if (formData.budgetMin < 100000) score -= 20;
    if (formData.budgetMax > 500000) score += 20;
    return Math.max(0, Math.min(100, score));
  };

  const generateSystemTag = () => {
    const isFirstTime = formData.pastRevisionCount === 0;
    const hasGoodBudget = formData.budgetMax > 300000;
    const hasHighRevision = formData.pastRevisionCount >= 3;

    if (isFirstTime && hasGoodBudget) return '初回・予算潤沢（優良）';
    if (hasHighRevision) return `修正${formData.pastRevisionCount}回目（高難易度）`;
    if (isFirstTime) return '初回（標準）';
    return '再施術希望（標準）';
  };

  const handleSubmit = async () => {
    if (!profile) return;

    setLoading(true);
    try {
      const { data: request, error: requestError } = await supabase
        .from('consultation_requests')
        .insert({
          patient_id: profile.id,
          status: 'OPEN',
          concern_area: formData.concernArea,
          desired_procedure: formData.desiredProcedure,
          description: formData.description,
          budget_min: formData.budgetMin,
          budget_max: formData.budgetMax,
          budget_priority: formData.budgetPriority,
          downtime_pref: formData.downtimePref,
          past_revision_count: formData.pastRevisionCount,
          triage_score: calculateTriageScore(),
          system_tag: generateSystemTag(),
          is_anonymized: true,
        })
        .select()
        .single();

      if (requestError) throw requestError;

      if (formData.photos.length > 0) {
        for (let i = 0; i < formData.photos.length; i++) {
          const file = formData.photos[i];
          const fileExt = file.name.split('.').pop();
          const fileName = `${request.id}/${Date.now()}-${i}.${fileExt}`;

          const { error: uploadError } = await supabase.storage
            .from('consultation-photos')
            .upload(fileName, file);

          if (uploadError) {
            console.error('Error uploading photo:', uploadError);
            continue;
          }

          const { error: photoError } = await supabase
            .from('request_photos')
            .insert({
              request_id: request.id,
              view_type: i === 0 ? 'front' : `view-${i}`,
              storage_path: fileName,
            });

          if (photoError) {
            console.error('Error saving photo record:', photoError);
          }
        }
      }

      alert('相談を投稿しました！医師からのオファーをお待ちください。');
      onNavigate('patient-dashboard');
    } catch (error: any) {
      console.error('Error submitting consultation:', error);
      alert('エラーが発生しました: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (steps[currentStep].id) {
      case 'concern':
        return (
          <ConcernStep
            value={formData.concernArea}
            onChange={(value) => setFormData({ ...formData, concernArea: value })}
          />
        );
      case 'procedure':
        return (
          <ProcedureStep
            concernArea={formData.concernArea}
            value={formData.desiredProcedure}
            description={formData.description}
            onChange={(value, description) =>
              setFormData({ ...formData, desiredProcedure: value, description })
            }
          />
        );
      case 'budget':
        return (
          <BudgetStep
            min={formData.budgetMin}
            max={formData.budgetMax}
            priority={formData.budgetPriority}
            onChange={(min, max, priority) =>
              setFormData({ ...formData, budgetMin: min, budgetMax: max, budgetPriority: priority })
            }
          />
        );
      case 'downtime':
        return (
          <DowntimeStep
            value={formData.downtimePref}
            onChange={(value) => setFormData({ ...formData, downtimePref: value })}
          />
        );
      case 'history':
        return (
          <HistoryStep
            value={formData.pastRevisionCount}
            onChange={(value) => setFormData({ ...formData, pastRevisionCount: value })}
          />
        );
      case 'photos':
        return (
          <PhotosStep
            files={formData.photos}
            onChange={(files) => setFormData({ ...formData, photos: files })}
          />
        );
      case 'review':
        return <ReviewStep formData={formData} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-white border-b p-4">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">新規相談</h2>
            <span className="text-sm text-gray-500">
              {currentStep + 1} / {steps.length}
            </span>
          </div>
          <div className="flex space-x-2">
            {steps.map((step, index) => (
              <div
                key={step.id}
                className={`flex-1 h-2 rounded-full ${
                  index <= currentStep ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="p-4">
        <div className="max-w-3xl mx-auto">{renderStep()}</div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 shadow-lg">
        <div className="max-w-3xl mx-auto flex justify-between">
          <button
            onClick={handlePrev}
            disabled={currentStep === 0}
            className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>前へ</span>
          </button>
          <button
            onClick={handleNext}
            disabled={loading || !canProceed()}
            className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span>{currentStep === steps.length - 1 ? '送信' : '次へ'}</span>
            {currentStep !== steps.length - 1 && <ChevronRight className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}

function ConcernStep({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const options = ['目元', '鼻', 'フェイスライン', '肌', '胸', 'ボディ', 'その他'];

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          気になっている部位を教えてください
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {options.map((option) => (
            <button
              key={option}
              onClick={() => onChange(option)}
              className={`p-4 rounded-lg border-2 text-sm font-medium transition-colors ${
                value === option
                  ? 'border-blue-600 bg-blue-50 text-blue-900'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProcedureStep({
  concernArea,
  value,
  description,
  onChange,
}: {
  concernArea: string;
  value: string;
  description: string;
  onChange: (v: string, d: string) => void;
}) {
  const getProcedureOptions = () => {
    const procedures: Record<string, string[]> = {
      目元: ['二重整形', '眼瞼下垂', '目頭切開', '涙袋形成'],
      鼻: ['隆鼻術', '鼻尖形成', '小鼻縮小', '鼻中隔延長'],
      フェイスライン: ['輪郭形成', '脂肪吸引', 'エラボトックス', 'リフトアップ'],
      肌: ['レーザー治療', 'ヒアルロン酸注入', 'ボトックス', 'ピーリング'],
    };
    return procedures[concernArea] || ['未定'];
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          希望する施術を教えてください
        </h3>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {getProcedureOptions().map((option) => (
              <button
                key={option}
                onClick={() => onChange(option, description)}
                className={`p-4 rounded-lg border-2 text-sm font-medium transition-colors ${
                  value === option
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                {option}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              詳しい悩みや希望（任意）
            </label>
            <textarea
              value={description}
              onChange={(e) => onChange(value, e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={4}
              placeholder="具体的な悩みや理想のイメージを教えてください"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function BudgetStep({
  min,
  max,
  priority,
  onChange,
}: {
  min: number;
  max: number;
  priority: string;
  onChange: (min: number, max: number, priority: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-medium text-gray-900 mb-4">予算について</h3>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                最小予算（万円）
              </label>
              <input
                type="number"
                value={min || ''}
                onChange={(e) => onChange(Number(e.target.value) * 10000, max, priority)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="例: 30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                最大予算（万円）
              </label>
              <input
                type="number"
                value={max || ''}
                onChange={(e) => onChange(min, Number(e.target.value) * 10000, priority)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="例: 50"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              重視するポイント
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: 'price', label: '費用重視' },
                { key: 'balance', label: 'バランス' },
                { key: 'skill', label: '技術重視' },
              ].map((option) => (
                <button
                  key={option.key}
                  onClick={() => onChange(min, max, option.key)}
                  className={`p-3 rounded-lg border-2 text-sm font-medium transition-colors ${
                    priority === option.key
                      ? 'border-blue-600 bg-blue-50 text-blue-900'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DowntimeStep({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const options = ['3日以内', '1週間以内', '2週間以内', '特に制限なし'];

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          ダウンタイムの許容期間
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {options.map((option) => (
            <button
              key={option}
              onClick={() => onChange(option)}
              className={`p-4 rounded-lg border-2 text-sm font-medium transition-colors ${
                value === option
                  ? 'border-blue-600 bg-blue-50 text-blue-900'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function HistoryStep({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-medium text-gray-900 mb-4">過去の施術歴</h3>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            過去に同じ部位の施術を受けた回数
          </label>
          <input
            type="number"
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            min="0"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="0"
          />
          <p className="mt-2 text-sm text-gray-500">
            初めての場合は「0」を入力してください
          </p>
        </div>
      </div>
    </div>
  );
}

function PhotosStep({ files, onChange }: { files: File[]; onChange: (f: File[]) => void }) {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      onChange([...files, ...Array.from(e.target.files)]);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          現在の写真（任意）
        </h3>
        <p className="text-sm text-gray-600 mb-4">
          正面・横・斜めなど複数の角度から撮影した写真があると、より適切な提案が受けられます
        </p>

        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-gray-400 transition-colors">
          <Upload className="w-8 h-8 text-gray-400 mb-2" />
          <span className="text-sm text-gray-600">写真をアップロード</span>
          <input type="file" className="hidden" accept="image/*" multiple onChange={handleFileChange} />
        </label>

        {files.length > 0 && (
          <div className="mt-4 space-y-2">
            {files.map((file, index) => (
              <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <span className="text-sm text-gray-700">{file.name}</span>
                <button
                  onClick={() => onChange(files.filter((_, i) => i !== index))}
                  className="text-sm text-red-600 hover:text-red-800"
                >
                  削除
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ReviewStep({ formData }: { formData: ConsultationFormData }) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-medium text-gray-900 mb-4">内容確認</h3>
        <dl className="space-y-3">
          <div>
            <dt className="text-sm font-medium text-gray-500">気になる部位</dt>
            <dd className="text-base text-gray-900">{formData.concernArea}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">希望施術</dt>
            <dd className="text-base text-gray-900">{formData.desiredProcedure}</dd>
          </div>
          {formData.description && (
            <div>
              <dt className="text-sm font-medium text-gray-500">詳細</dt>
              <dd className="text-base text-gray-900">{formData.description}</dd>
            </div>
          )}
          <div>
            <dt className="text-sm font-medium text-gray-500">予算</dt>
            <dd className="text-base text-gray-900">
              ¥{formData.budgetMin.toLocaleString()} 〜 ¥{formData.budgetMax.toLocaleString()}
              （{formData.budgetPriority === 'price' ? '費用重視' : formData.budgetPriority === 'skill' ? '技術重視' : 'バランス'}）
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">ダウンタイム</dt>
            <dd className="text-base text-gray-900">{formData.downtimePref}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">過去の施術回数</dt>
            <dd className="text-base text-gray-900">{formData.pastRevisionCount}回</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">写真</dt>
            <dd className="text-base text-gray-900">{formData.photos.length}枚</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
