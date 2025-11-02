import { useState, useEffect } from 'react';
import { HomePage } from './components/pages/HomePage';
import { LungSegmentationPage } from './components/pages/LungSegmentationPage';
import { BrainTumorSegmentationPage } from './components/pages/BrainTumorSegmentationPage';
import { EMRAnalyticsPage } from './components/pages/EMRAnalyticsPage';
import { DoctorInsightPage } from './components/pages/DoctorInsightPage';
import { AboutPage } from './components/pages/AboutPage';
import { EMRRecord, LungSegmentationData, BrainTumorSegmentationData } from './types';

export type Page = 'home' | 'lung-segmentation' | 'brain-tumor-segmentation' | 'emr-analytics' | 'doctor-insight' | 'about';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [emrData, setEmrData] = useState<EMRRecord[]>([]);
  const [lungScans, setLungScans] = useState<LungSegmentationData[]>([]);
  const [brainTumorScans, setBrainTumorScans] = useState<BrainTumorSegmentationData[]>([]);

  // Load data from MongoDB when component mounts or page changes to doctor-insight
  useEffect(() => {
    const loadDataFromMongoDB = async () => {
      try {
        // Load patients from new scheduling API
        const patientsResponse = await fetch('http://127.0.0.1:5000/api/patients');
        if (patientsResponse.ok) {
          const patientsResult = await patientsResponse.json();
          // Separate lung scans and brain tumor scans
          const lungScansData = (patientsResult.patients || [])
            .filter((p: any) => !p.scanType || p.scanType === 'lung')
            .map((p: any) => ({
              patientId: p.patientId,
              patientName: p.patientName,
              scanDate: p.scanDate,
              originalImage: p.originalImage || '',
              segmentedImage: p.segmentedImage || '',
              overlayImage: p.overlayImage || '',
              stats: p.stats || {},
              riskLevel: p.riskLevel || 'low'
            }));
          
          const brainScansData = (patientsResult.patients || [])
            .filter((p: any) => p.scanType === 'brain')
            .map((p: any) => ({
              patientId: p.patientId,
              patientName: p.patientName,
              scanDate: p.scanDate,
              originalImage: p.originalImage || '',
              segmentedImage: p.segmentedImage || '',
              overlayImage: p.overlayImage || '',
              stats: p.stats || {},
              riskLevel: p.riskLevel || 'low',
              scanType: 'brain' as const
            }));
          
          setLungScans(lungScansData);
          setBrainTumorScans(brainScansData);
        }
      } catch (error) {
        console.error('Error loading data from MongoDB:', error);
      }
    };

    // Load data when page changes to doctor-insight or on initial mount
    if (currentPage === 'doctor-insight') {
      loadDataFromMongoDB();
    }
  }, [currentPage]);

  const handleDataUpload = async (records: EMRRecord[]) => {
    setEmrData(records);
    
    // Reload patients from MongoDB if on doctor-insight page (after CSV upload creates patients)
    if (currentPage === 'doctor-insight') {
      try {
        const patientsResponse = await fetch('http://127.0.0.1:5000/api/patients');
        if (patientsResponse.ok) {
          const patientsResult = await patientsResponse.json();
          const scans = (patientsResult.patients || []).map((p: any) => ({
            patientId: p.patientId,
            patientName: p.patientName,
            scanDate: p.scanDate,
            originalImage: p.originalImage || '',
            segmentedImage: p.segmentedImage || '',
            overlayImage: p.overlayImage || '',
            stats: p.stats || {},
            riskLevel: p.riskLevel || 'low'
          }));
          setLungScans(scans);
        }
      } catch (error) {
        console.error('Error reloading patients after CSV upload:', error);
      }
    }
  };

  const handleLungScanSave = async (scanData: LungSegmentationData) => {
    // Add to local state immediately for UI update (keep images in local state)
    setLungScans((prev) => {
      // Check if this scan already exists (by patientId and scanDate)
      const exists = prev.find(
        s => s.patientId === scanData.patientId && 
        new Date(s.scanDate).getTime() === new Date(scanData.scanDate).getTime()
      );
      if (exists) {
        // Update existing scan
        return prev.map(s => 
          (s.patientId === scanData.patientId && 
           new Date(s.scanDate).getTime() === new Date(scanData.scanDate).getTime()) 
            ? scanData 
            : s
        );
      }
      return [...prev, scanData];
    });
    
    // Reload patients from MongoDB if on doctor-insight page
    if (currentPage === 'doctor-insight') {
      try {
        const patientsResponse = await fetch('http://127.0.0.1:5000/api/patients');
        if (patientsResponse.ok) {
          const patientsResult = await patientsResponse.json();
          const scans = (patientsResult.patients || []).map((p: any) => ({
            patientId: p.patientId,
            patientName: p.patientName,
            scanDate: p.scanDate,
            originalImage: p.originalImage || '',
            segmentedImage: p.segmentedImage || '',
            overlayImage: p.overlayImage || '',
            stats: p.stats || {},
            riskLevel: p.riskLevel || 'low'
          }));
          setLungScans(scans);
        }
      } catch (error) {
        console.error('Error reloading patients:', error);
      }
    }
  };

  const handleBrainTumorScanSave = async (scanData: BrainTumorSegmentationData) => {
    // Add to local state immediately for UI update (keep images in local state)
    setBrainTumorScans((prev) => {
      // Check if this scan already exists (by patientId and scanDate)
      const exists = prev.find(
        s => s.patientId === scanData.patientId && 
        new Date(s.scanDate).getTime() === new Date(scanData.scanDate).getTime()
      );
      if (exists) {
        // Update existing scan
        return prev.map(s => 
          (s.patientId === scanData.patientId && 
           new Date(s.scanDate).getTime() === new Date(scanData.scanDate).getTime()) 
            ? scanData 
            : s
        );
      }
      return [...prev, scanData];
    });
    
    // Reload patients from MongoDB if on doctor-insight page
    if (currentPage === 'doctor-insight') {
      try {
        const patientsResponse = await fetch('http://127.0.0.1:5000/api/patients');
        if (patientsResponse.ok) {
          const patientsResult = await patientsResponse.json();
          // Separate brain tumor scans
          const brainScans = (patientsResult.patients || [])
            .filter((p: any) => p.scanType === 'brain')
            .map((p: any) => ({
              patientId: p.patientId,
              patientName: p.patientName,
              scanDate: p.scanDate,
              originalImage: p.originalImage || '',
              segmentedImage: p.segmentedImage || '',
              overlayImage: p.overlayImage || '',
              stats: p.stats || {},
              riskLevel: p.riskLevel || 'low',
              scanType: 'brain' as const
            }));
          setBrainTumorScans(brainScans);
        }
      } catch (error) {
        console.error('Error reloading patients:', error);
      }
    }
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage onNavigate={setCurrentPage} />;
      case 'lung-segmentation':
        return <LungSegmentationPage onNavigate={setCurrentPage} onSaveScan={handleLungScanSave} />;
      case 'brain-tumor-segmentation':
        return <BrainTumorSegmentationPage onNavigate={setCurrentPage} onSaveScan={handleBrainTumorScanSave} />;
      case 'emr-analytics':
        return <EMRAnalyticsPage onNavigate={setCurrentPage} data={emrData} onDataUpload={handleDataUpload} />;
      case 'doctor-insight':
        return <DoctorInsightPage onNavigate={setCurrentPage} data={emrData} lungScans={lungScans} brainTumorScans={brainTumorScans} />;
      case 'about':
        return <AboutPage onNavigate={setCurrentPage} />;
      default:
        return <HomePage onNavigate={setCurrentPage} />;
    }
  };

  return <div className="min-h-screen bg-gray-50">{renderPage()}</div>;
}
