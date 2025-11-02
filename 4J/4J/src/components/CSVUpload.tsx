import { useRef, useState } from 'react';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Alert, AlertDescription } from './ui/alert';
import Papa from 'papaparse';
import { EMRRecord } from '../types';
import { toast } from 'sonner';

interface CSVUploadProps {
  onDataUpload: (data: EMRRecord[]) => void;
}

export function CSVUpload({ onDataUpload }: CSVUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      setError('Please upload a CSV file');
      return;
    }

    setFileName(file.name);
    setError('');
    setIsLoading(true);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const records: EMRRecord[] = results.data.map((row: any, index: number) => {
            // Calculate LOS if not provided
            const admissionDate = new Date(row.admissionDate || row.AdmissionDate);
            const dischargeDate = new Date(row.dischargeDate || row.DischargeDate);
            const los = row.los || row.LOS || Math.ceil((dischargeDate.getTime() - admissionDate.getTime()) / (1000 * 60 * 60 * 24));

            return {
              patientId: row.patientId || row.PatientID || `P${index + 1}`,
              admissionDate: row.admissionDate || row.AdmissionDate || '',
              dischargeDate: row.dischargeDate || row.DischargeDate || '',
              department: row.department || row.Department || '',
              condition: row.condition || row.Condition || row.diagnosis || row.Diagnosis || '',
              gender: row.gender || row.Gender || '',
              age: parseInt(row.age || row.Age) || 0,
              billing: parseFloat(row.billing || row.Billing || row.cost || row.Cost) || 0,
              los: los,
            };
          });

          // Save to MongoDB via API
          try {
            const response = await fetch('http://127.0.0.1:5000/api/emr/upload', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ records }),
            });

            if (!response.ok) {
              throw new Error('Failed to save to database');
            }

            const result = await response.json();
            console.log('Saved to MongoDB:', result);
            
            // Also save to local state (for immediate display)
            onDataUpload(records);
            setIsLoading(false);
            
            // Show success message with info about Doctor's Insight
            const patientsMsg = result.patients_created ? ` Created ${result.patients_created} patient record(s) for Doctor's Insight.` : '';
            toast.success(`Successfully uploaded ${result.created || records.length} EMR record(s)!${patientsMsg}`, {
              duration: 5000,
            });
          } catch (error) {
            console.error('Error saving to MongoDB:', error);
            // Still update local state even if API fails
            onDataUpload(records);
            setIsLoading(false);
            setError('Data loaded but failed to save to database. Please check backend connection.');
          }
        } catch (err) {
          setError('Error parsing CSV file. Please check the format.');
          setIsLoading(false);
        }
      },
      error: () => {
        setError('Failed to parse CSV file');
        setIsLoading(false);
      },
    });
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-gray-900 mb-2">Upload EMR Data</h2>
          <p className="text-gray-600">
            Upload a CSV file containing patient records with columns: PatientID, AdmissionDate, DischargeDate, Department, Condition, Gender, Age, Billing
          </p>
        </div>
      </div>

      {error && (
        <Alert className="mb-4 border-red-200 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex items-center gap-4">
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          className="hidden"
        />
        <Button
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading}
          className="bg-blue-600 hover:bg-bold-700 text-white"
        >
          <Upload className="w-4 h-4 mr-2" />
          {isLoading ? 'Processing...' : 'Select CSV File'}
        </Button>
        
        {fileName && (
          <div className="flex items-center gap-2 text-gray-700">
            <FileText className="w-4 h-4" />
            <span>{fileName}</span>
          </div>
        )}
      </div>
    </div>
  );
}
