/* eslint-disable react/react-in-jsx-scope */
import { Page } from '../../App';
import { Navigation } from '../Navigation';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Brain, Database, BarChart3, Shield, Users, Target, Zap, Globe } from 'lucide-react';

interface AboutPageProps {
  onNavigate: (page: Page) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  const technologies = [
    { name: 'React', category: 'Frontend' },
    { name: 'TypeScript', category: 'Language' },
    { name: 'Tailwind CSS', category: 'Styling' },
    { name: 'Recharts', category: 'Visualization' },
    { name: 'PyTorch', category: 'AI/ML' },
    { name: 'Python', category: 'Backend' },
    { name: 'Flask', category: 'API' },
  ];

  const team = [
    {
      role: 'Full-Stack Developer',
      responsibilities: 'Frontend development, UI/UX design, API integration',
    },
    {
      role: 'ML Engineer',
      responsibilities: 'Lung segmentation model, data preprocessing, model optimization',
    },
    {
      role: 'Data Analyst',
      responsibilities: 'EMR analytics, visualization design, statistical analysis',
    },
    {
      role: 'Product Manager',
      responsibilities: 'Feature planning, user research, project coordination',
    },
  ];

  const features = [
    {
      icon: Brain,
      title: 'AI-Powered Analysis',
      description: 'Deep learning models for accurate lung segmentation and disease detection',
    },
    {
      icon: BarChart3,
      title: 'Data Visualization',
      description: 'Interactive charts and dashboards for comprehensive EMR insights',
    },
    {
      icon: Shield,
      title: 'HIPAA Compliance',
      description: 'Enterprise-grade security ensuring patient data protection',
    },
    {
      icon: Zap,
      title: 'Real-Time Processing',
      description: 'Fast analysis and instant results for clinical decision support',
    },
  ];

  const futurePlans = [
    'Integration with PACS systems for direct medical imaging access',
    'Multi-organ segmentation support (heart, liver, kidneys)',
    'Predictive analytics for patient readmission risk',
    'Mobile application for on-the-go access',
    'Natural language processing for clinical notes analysis',
    'Telemedicine integration for remote consultations',
    'API access for third-party healthcare systems',
    'Advanced reporting and export capabilities',
  ];

  return (
    <div>
      <Navigation currentPage="about" onNavigate={onNavigate} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero */}
        <div className="text-center mb-12">
          <h1 className="text-gray-900 mb-4">About MedSight AI</h1>
          <p className="text-gray-600 max-w-3xl mx-auto">
            An AI-driven clinical insights platform built for TechTrove, designed to transform 
            medical data analysis and improve patient care through advanced technology.
          </p>
        </div>

        {/* Problem & Solution */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-gray-900 flex items-center gap-2">
              <Target className="w-6 h-6 text-blue-600" />
              Problem & Solution
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="text-gray-900 mb-2">The Challenge</h3>
              <p className="text-gray-600">
                Healthcare professionals face overwhelming amounts of medical data—from imaging studies 
                to electronic medical records—making it difficult to quickly identify high-risk patients 
                and derive actionable insights. Manual analysis is time-consuming and prone to oversight.
              </p>
            </div>
            <div>
              <h3 className="text-gray-900 mb-2">Our Solution</h3>
              <p className="text-gray-600">
                MedSight AI leverages artificial intelligence and advanced data visualization to 
                automate medical image analysis, provide comprehensive EMR analytics, and flag high-risk 
                patients for follow-up. This enables healthcare providers to make faster, more informed 
                decisions and improve patient outcomes.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Features */}
        <div className="mb-8">
          <h2 className="text-gray-900 mb-6 text-center">Core Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card key={index}>
                  <CardContent className="pt-6 text-center">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-100 mb-4">
                      <Icon className="w-6 h-6 text-blue-600" />
                    </div>
                    <h3 className="text-gray-900 mb-2">{feature.title}</h3>
                    <p className="text-gray-600">{feature.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Technologies */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-gray-900 flex items-center gap-2">
              <Database className="w-6 h-6 text-blue-600" />
              Technologies Used
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {technologies.map((tech, index) => (
                <Badge
                  key={index}
                  variant="outline"
                  className="px-3 py-1 border-blue-300 text-blue-700"
                >
                  {tech.name}
                  <span className="ml-2 text-gray-500">• {tech.category}</span>
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Team */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-gray-900 flex items-center gap-2">
              <Users className="w-6 h-6 text-blue-600" />
              Team Structure
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {team.map((member, index) => (
                <div key={index} className="p-4 border border-gray-200 rounded-lg">
                  <h3 className="text-gray-900 mb-2">{member.role}</h3>
                  <p className="text-gray-600">{member.responsibilities}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Future Plans */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-gray-900 flex items-center gap-2">
              <Globe className="w-6 h-6 text-blue-600" />
              Future Plans & Scalability
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {futurePlans.map((plan, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-blue-600 mt-2"></div>
                  <p className="text-gray-600 flex-1">{plan}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Technical Architecture */}
        <Card>
          <CardHeader>
            <CardTitle className="text-gray-900">Technical Architecture</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="text-gray-900 mb-2">Frontend</h3>
              <p className="text-gray-600">
                Built with React and TypeScript for type-safe, maintainable code. Tailwind CSS 
                provides responsive, modern styling. Recharts enables interactive data visualization.
              </p>
            </div>
            <div>
              <h3 className="text-gray-900 mb-2">AI/ML Pipeline</h3>
              <p className="text-gray-600">
                Lung segmentation uses U-Net architecture trained on medical imaging datasets. 
                Models are deployed using FastAPI for efficient inference. Future integration 
                with TensorFlow.js for client-side predictions.
              </p>
            </div>
            <div>
              <h3 className="text-gray-900 mb-2">Data Management</h3>
              <p className="text-gray-600">
                PostgreSQL for structured EMR data storage. CSV parsing for flexible data import. 
                Client-side filtering and analysis for responsive user experience.
              </p>
            </div>
            <div>
              <h3 className="text-gray-900 mb-2">Security & Compliance</h3>
              <p className="text-gray-600">
                HIPAA-compliant data handling with encryption at rest and in transit. Role-based 
                access control. Audit logging for all data access and modifications.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="mt-12 text-center text-gray-600">
          <p>Built for TechTrove 2025</p>
          <p className="mt-2">
            Empowering healthcare professionals with AI-driven insights
          </p>
        </div>
      </main>
    </div>
  );
}
