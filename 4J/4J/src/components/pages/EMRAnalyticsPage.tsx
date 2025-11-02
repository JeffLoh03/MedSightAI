import { useState } from 'react';
import { Page } from '../../App';
import { EMRRecord, FilterState } from '../../types';
import { Navigation } from '../Navigation';
import { CSVUpload } from '../CSVUpload';
import { SummaryCards } from '../SummaryCards';
import { AdmissionTrendsChart } from '../AdmissionTrendsChart';
import { DiseaseDistributionChart } from '../DiseaseDistributionChart';
import { Filters } from '../Filters';
import { Activity } from 'lucide-react';

interface EMRAnalyticsPageProps {
  onNavigate: (page: Page) => void;
  data: EMRRecord[];
  onDataUpload: (records: EMRRecord[]) => void;
}

export function EMRAnalyticsPage({ onNavigate, data, onDataUpload }: EMRAnalyticsPageProps) {
  const [filters, setFilters] = useState<FilterState>({
    startDate: '',
    endDate: '',
    department: '',
    condition: '',
  });

  // Filter data based on current filters
  const filteredData = data.filter((record) => {
    if (filters.startDate && record.admissionDate < filters.startDate) return false;
    if (filters.endDate && record.admissionDate > filters.endDate) return false;
    if (filters.department && record.department !== filters.department) return false;
    if (filters.condition && record.condition !== filters.condition) return false;
    return true;
  });

  return (
    <div>
      <Navigation currentPage="emr-analytics" onNavigate={onNavigate} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-gray-900 mb-2">EMR Data Analytics Dashboard</h1>
          <p className="text-gray-600">Upload and analyze electronic medical records</p>
        </div>

        {/* Upload Section */}
        <div className="mb-8">
          <CSVUpload onDataUpload={onDataUpload} />
        </div>

        {/* Dashboard Content */}
        {data.length > 0 && (
          <div className="space-y-8">
            {/* Filters */}
            <Filters data={data} filters={filters} onFilterChange={setFilters} />

            {/* Summary Cards */}
            <SummaryCards data={filteredData} />

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <AdmissionTrendsChart data={filteredData} />
              <DiseaseDistributionChart data={filteredData} />
            </div>
          </div>
        )}

        {/* Empty State */}
        {data.length === 0 && (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 mb-4">
              <Activity className="w-8 h-8 text-blue-600" />
            </div>
            <h3 className="text-gray-900 mb-2">No Data Uploaded</h3>
            <p className="text-gray-600">Upload a CSV file to start analyzing EMR data</p>
          </div>
        )}
      </main>
    </div>
  );
}
