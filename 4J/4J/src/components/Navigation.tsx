import { Activity, Home, Airplay, BarChart3, Users, Info, ScanLine } from 'lucide-react';
import { Page } from '../App';
import { Button } from './ui/button';

interface NavigationProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
}

export function Navigation({ currentPage, onNavigate }: NavigationProps) {
  const navItems = [
    { page: 'home' as Page, label: 'Home', icon: Home },
    { page: 'lung-segmentation' as Page, label: 'Lung Segmentation', icon: Airplay },
    { page: 'brain-tumor-segmentation' as Page, label: 'Brain Tumor Detection', icon: ScanLine },
    { page: 'emr-analytics' as Page, label: 'EMR Analytics', icon: BarChart3 },
    { page: 'doctor-insight' as Page, label: "Doctor's Insight", icon: Users },
    { page: 'about' as Page, label: 'About', icon: Info },
  ];

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <button
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <Activity className="w-7 h-7 text-blue-600" />
            <span className="text-gray-900">MedSight AI</span>
          </button>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.page;
              return (
                <Button
                  key={item.page}
                  variant={isActive ? 'default' : 'ghost'}
                  onClick={() => onNavigate(item.page)}
                  className={isActive ? 'bg-blue-600 text-white hover:bg-blue-700' : 'text-gray-600 hover:text-gray-900'}
                >
                  <Icon className="w-4 h-4 mr-2" />
                  {item.label}
                </Button>
              );
            })}
          </nav>

          {/* Mobile menu - simplified */}
          <div className="md:hidden">
            <select
              value={currentPage}
              onChange={(e) => onNavigate(e.target.value as Page)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-gray-700"
            >
              {navItems.map((item) => (
                <option key={item.page} value={item.page}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  );
}
