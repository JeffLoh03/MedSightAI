import { Activity, Airplay, BarChart3, Users, ArrowRight, Brain, Shield, Zap, ScanLine } from 'lucide-react';
import { Page } from '../../App';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

interface HomePageProps {
  onNavigate: (page: Page) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const features = [
    {
      icon: Airplay,
      title: 'Lung Segmentation',
      description: 'Advanced AI-powered lung imaging analysis with automated segmentation',
      page: 'lung-segmentation' as Page,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      icon: ScanLine,
      title: 'Brain Tumor Detection',
      description: 'AI-driven brain tumor detection and segmentation from CT scans and MRIs',
      page: 'brain-tumor-segmentation' as Page,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
    {
      icon: BarChart3,
      title: 'EMR Analytics',
      description: 'Comprehensive visualization and analysis of electronic medical records',
      page: 'emr-analytics' as Page,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      icon: Users,
      title: "Doctor's Insight",
      description: 'Patient risk assessment and appointment scheduling for follow-ups',
      page: 'doctor-insight' as Page,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-100',
    },
  ];

  const benefits = [
    {
      icon: Brain,
      title: 'AI-Driven Insights',
      description: 'Leverage cutting-edge machine learning for clinical decision support',
    },
    {
      icon: Shield,
      title: 'Data Security',
      description: 'Enterprise-grade security to protect sensitive patient information',
    },
    {
      icon: Zap,
      title: 'Real-Time Analysis',
      description: 'Get instant results and actionable insights from your medical data',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Activity className="w-8 h-8 text-blue-600" />
              <span className="text-gray-900">MedSight AI</span>
            </div>
            <Button
              variant="ghost"
              onClick={() => onNavigate('about')}
              className="text-gray-600 hover:text-gray-900"
            >
              About
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-blue-600 mb-6">
            <Activity className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-gray-900 mb-6">
            AI-Driven Clinical Insights Platform
          </h1>
          <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
            Transform your medical data into actionable insights with advanced AI-powered analysis. 
            From lung imaging and brain tumor detection to comprehensive EMR analytics, we help healthcare professionals 
            make better decisions faster.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              variant="default"
              onClick={() => onNavigate('lung-segmentation')}
              className="!bg-blue-600 hover:!bg-blue-700 !text-white font-medium border-0"
              style={{ backgroundColor: '#2563eb', color: '#ffffff' }}
            >
              <Airplay className="w-5 h-5 mr-2" />
              Lung Segmentation
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button
              size="lg"
              variant="default"
              onClick={() => onNavigate('brain-tumor-segmentation')}
              className="!bg-purple-600 hover:!bg-purple-700 !text-white font-medium border-0"
              style={{ backgroundColor: '#9333ea', color: '#ffffff' }}
            >
              <ScanLine className="w-5 h-5 mr-2" />
              Brain Tumor Detection
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => onNavigate('emr-analytics')}
              className="border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              <BarChart3 className="w-5 h-5 mr-2" />
              EMR Analytics
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h2 className="text-gray-900 mb-4">Core Features</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Comprehensive tools designed to enhance clinical workflows and patient care
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Card
                key={index}
                className="border-gray-200 hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => onNavigate(feature.page)}
              >
                <CardHeader>
                  <div className={`inline-flex p-3 rounded-lg ${feature.bgColor} mb-4`}>
                    <Icon className={`w-6 h-6 ${feature.color}`} />
                  </div>
                  <CardTitle className="text-gray-900">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-4">{feature.description}</p>
                  <Button
                    variant="ghost"
                    className="text-blue-600 hover:text-blue-700 p-0 h-auto"
                  >
                    Learn more
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Benefits Section */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-gray-900 mb-4">Why Choose MedSight AI</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Built with the latest technology to deliver reliable, secure, and efficient clinical insights
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <div key={index} className="text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 mb-4">
                    <Icon className="w-8 h-8 text-blue-600" />
                  </div>
                  <h3 className="text-gray-900 mb-2">{benefit.title}</h3>
                  <p className="text-gray-600">{benefit.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-3">
              <Activity className="w-6 h-6 text-blue-400" />
              <span>MedSight AI</span>
            </div>
            <div className="text-gray-400">
              <p>© 2025 MedSight AI. Built for TechTrove.</p>
            </div>
            <div className="flex gap-6">
              <button
                onClick={() => onNavigate('about')}
                className="text-gray-400 hover:text-white transition-colors"
              >
                About
              </button>
              <button className="text-gray-400 hover:text-white transition-colors">
                Contact
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
