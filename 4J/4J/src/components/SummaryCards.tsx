import { Users, Activity, Clock, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { EMRRecord } from '../types';

interface SummaryCardsProps {
  data: EMRRecord[];
}

export function SummaryCards({ data }: SummaryCardsProps) {
  const totalPatients = data.length;

  // Calculate top disease
  const diseaseCount = data.reduce((acc, record) => {
    acc[record.condition] = (acc[record.condition] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const topDisease = Object.entries(diseaseCount).sort((a, b) => b[1] - a[1])[0];

  // Calculate average LOS
  const avgLOS = data.length > 0
    ? (data.reduce((sum, record) => sum + record.los, 0) / data.length).toFixed(1)
    : '0';

  // Calculate total billing
  const totalBilling = data.reduce((sum, record) => sum + record.billing, 0);

  const cards = [
    {
      title: 'Total Patients',
      value: totalPatients.toLocaleString(),
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: 'Top Condition',
      value: topDisease ? topDisease[0] : 'N/A',
      subtitle: topDisease ? `${topDisease[1]} cases` : '',
      icon: Activity,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      title: 'Average LOS',
      value: `${avgLOS} days`,
      icon: Clock,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
    },
    {
      title: 'Total Billing',
      value: `$${totalBilling.toLocaleString()}`,
      icon: TrendingUp,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((card, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-gray-600">{card.title}</CardTitle>
            <div className={`p-2 rounded-lg ${card.bgColor}`}>
              <card.icon className={`w-5 h-5 ${card.color}`} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-gray-900">{card.value}</div>
            {card.subtitle && (
              <p className="text-gray-600 mt-1">{card.subtitle}</p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
