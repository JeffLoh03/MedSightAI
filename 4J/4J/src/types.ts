export interface EMRRecord {
  patientId: string;
  admissionDate: string;
  dischargeDate: string;
  department: string;
  condition: string;
  gender: string;
  age: number;
  billing: number;
  los: number; // length of stay
}

export interface FilterState {
  startDate: string;
  endDate: string;
  department: string;
  condition: string;
}

export interface PatientRisk {
  patientId: string;
  name: string;
  age: number;
  condition: string;
  riskLevel: 'high' | 'medium' | 'low';
  lastVisit: string;
  nextAppointment?: string;
  notes: string;
  lungScanData?: LungSegmentationData;
}

export interface LungSegmentationData {
  patientId: string;
  patientName: string;
  scanDate: string;
  originalImage: string;
  segmentedImage: string;
  overlayImage: string;
  stats: {
    lungArea: number;
    affectedArea: number;
    leftLungVolume: number;
    rightLungVolume: number;
    totalPixels: number;
    lungPixels: number;
    diceCoefficient?: number;
    lungAreaCm2?: number;
    processingTime?: number;
  };
  riskLevel: 'high' | 'medium' | 'low';
}

export interface BrainTumorSegmentationData {
  patientId: string;
  patientName: string;
  scanDate: string;
  originalImage: string;
  segmentedImage: string;
  overlayImage: string;
  stats: {
    tumorArea: number;
    affectedArea: number;
    highConfidenceArea: number;
    totalPixels: number;
    tumorPixels: number;
    highConfidencePixels: number;
    diceCoefficient?: number;
    tumorAreaCm2?: number;
    tumorVolumeCm3?: number;
    processingTime?: number;
    tumorDetected: boolean;
    riskLevel: 'high' | 'medium' | 'low';
  };
  riskLevel: 'high' | 'medium' | 'low';
  scanType: 'brain';
}
