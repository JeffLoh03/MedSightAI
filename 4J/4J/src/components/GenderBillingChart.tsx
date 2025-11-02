import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { EMRRecord } from '../types';

interface GenderBillingChartProps {
  data: EMRRecord[];
}

export function GenderBillingChart({ data }: GenderBillingChartProps) {
  // Group by gender and calculate metrics
  const genderStats = data.reduce((acc, record) => {
    const gender = record.gender || 'Unknown';
    if (!acc[gender]) {
      acc[gender] = {
        totalBilling: 0,
        count: 0,
      };
    }
    acc[gender].totalBilling += record.billing;
    acc[gender].count += 1;
    return acc;
  }, {} as Record<string, { totalBilling: number; count: number }>);

  // Convert to chart data
  const chartData = Object.entries(genderStats).map(([gender, stats]) => ({
    gender,
    avgBilling: Math.round(stats.totalBilling / stats.count),
    totalBilling: stats.totalBilling,
    patients: stats.count,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-gray-900">Billing Analysis by Gender</CardTitle>
        <p className="text-gray-600">Average and total billing amounts by patient gender</p>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="gender" 
              stroke="#6b7280"
              style={{ fontSize: '12px' }}
            />
            <YAxis 
              stroke="#6b7280"
              style={{ fontSize: '12px' }}
              tickFormatter={(value) => `$${value.toLocaleString()}`}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#fff', 
                border: '1px solid #e5e7eb',
                borderRadius: '8px'
              }}
              formatter={(value: number, name: string) => {
                if (name === 'patients') return [value, 'Patient Count'];
                return [`$${value.toLocaleString()}`, name === 'avgBilling' ? 'Average Billing' : 'Total Billing'];
              }}
            />
            <Legend 
              formatter={(value) => {
                if (value === 'avgBilling') return 'Average Billing';
                if (value === 'totalBilling') return 'Total Billing';
                return 'Patients';
              }}
            />
            <Bar dataKey="avgBilling" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            <Bar dataKey="totalBilling" fill="#10b981" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
