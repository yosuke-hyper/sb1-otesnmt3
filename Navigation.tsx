import { useState } from 'react';
import { Home, FileText, Users, MessageSquare, Settings, LogOut, Search, Star, Edit, LogIn } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { LoginModal } from './LoginModal';

interface NavigationProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

export function Navigation({ currentPage, onNavigate }: NavigationProps) {
  const { profile, signOut } = useAuth();
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
      onNavigate('landing');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const getMenuItems = () => {
    if (!profile) {
      return [
        { id: 'clinic-search', label: 'クリニック検索', icon: Search }
      ];
    }

    switch (profile.role) {
      case 'PATIENT':
        return [
          { id: 'patient-dashboard', label: 'ダッシュボード', icon: Home },
          { id: 'clinic-search', label: 'クリニック検索', icon: Search },
          { id: 'new-consultation', label: '新規相談', icon: FileText },
          { id: 'patient-offers', label: 'オファー一覧', icon: MessageSquare },
          { id: 'patient-reviews', label: 'レビュー管理', icon: Star },
        ];
      case 'DOCTOR':
        return [
          { id: 'doctor-dashboard', label: 'ダッシュボード', icon: Home },
          { id: 'clinic-search', label: 'クリニック検索', icon: Search },
          { id: 'doctor-triage', label: 'トリアージ', icon: Users },
          { id: 'doctor-matches', label: 'マッチング', icon: MessageSquare },
          { id: 'doctor-profile-edit', label: 'プロフィール管理', icon: Edit },
        ];
      case 'ADMIN':
        return [
          { id: 'admin-dashboard', label: '管理画面', icon: Home },
          { id: 'clinic-search', label: 'クリニック検索', icon: Search },
          { id: 'admin-verifications', label: 'クリニック審査', icon: Users },
        ];
      default:
        return [];
    }
  };

  const menuItems = getMenuItems();

  return (
    <nav className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-8">
            <button
              onClick={() => onNavigate('landing')}
              className="text-xl font-bold text-gray-900"
            >
              美容医療マッチング
            </button>

            <div className="flex space-x-4">
              {menuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium ${
                      currentPage === item.id
                        ? 'bg-gray-100 text-gray-900'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {profile ? (
              <>
                <button
                  onClick={() => {
                    const dashboardPage =
                      profile.role === 'PATIENT' ? 'patient-dashboard' :
                      profile.role === 'DOCTOR' ? 'doctor-dashboard' :
                      'admin-verifications';
                    onNavigate(dashboardPage);
                  }}
                  className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Home className="w-4 h-4" />
                  <span>ダッシュボード</span>
                </button>
                <span className="text-sm text-gray-600">
                  {profile.name || profile.email}
                </span>
                <button
                  onClick={handleSignOut}
                  className="flex items-center space-x-2 text-sm text-gray-600 hover:text-gray-900"
                >
                  <LogOut className="w-4 h-4" />
                  <span>ログアウト</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => setIsLoginModalOpen(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>ログイン</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />
    </nav>
  );
}
