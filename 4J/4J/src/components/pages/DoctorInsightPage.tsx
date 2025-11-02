import { useState, useEffect, useCallback } from 'react';
import { Page } from '../../App';
import { LungSegmentationData, BrainTumorSegmentationData } from '../../types';
import { Navigation } from '../Navigation';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Calendar } from '../ui/calendar';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { AlertCircle, Calendar as CalendarIcon, Users, CheckCircle2, Scan, Image as ImageIcon, RefreshCw, Brain, ScanLine } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface DoctorInsightPageProps {
  onNavigate: (page: Page) => void;
  data: any[]; // Not used anymore
  lungScans: LungSegmentationData[];
  brainTumorScans: BrainTumorSegmentationData[];
}

interface Patient {
  id: string;
  patientId: string;
  patientName: string;
  scanDate: string;
  scanType?: 'lung' | 'brain';
  stats: any;
  riskLevel: 'high' | 'medium' | 'low';
  condition?: string;
  age?: number;
  originalImage?: string;
  segmentedImage?: string;
  overlayImage?: string;
}

interface Appointment {
  id: string;
  patientId: string;
  appointmentDate: string;
  notes: string;
  status: string;
}

export function DoctorInsightPage({ onNavigate, data, lungScans, brainTumorScans }: DoctorInsightPageProps) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [meetingNotes, setMeetingNotes] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [selectedScan, setSelectedScan] = useState<LungSegmentationData | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [openAppointmentDialogPatientId, setOpenAppointmentDialogPatientId] = useState<string | null>(null);
  
  // Load patients and appointments from MongoDB
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      // Load patients
      const patientsResponse = await fetch('http://127.0.0.1:5000/api/patients');
      if (patientsResponse.ok) {
        const patientsResult = await patientsResponse.json();
        console.log('Loaded patients:', patientsResult.patients);
        setPatients(patientsResult.patients || []);
      } else {
        console.error('Failed to load patients:', patientsResponse.status);
      }

      // Load appointments
      const appointmentsResponse = await fetch('http://127.0.0.1:5000/api/appointments');
      if (appointmentsResponse.ok) {
        const appointmentsResult = await appointmentsResponse.json();
        setAppointments(appointmentsResult.appointments || []);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load patient data. Please check backend connection.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Get scheduled patient IDs
  const scheduledPatientIds = new Set(appointments.map(apt => apt.patientId));

  // Get appointment date for a patient
  const getAppointmentDate = (patientId: string): string | null => {
    const appointment = appointments.find(apt => apt.patientId === patientId && apt.status === 'scheduled');
    return appointment ? appointment.appointmentDate : null;
  };

  const handleScheduleMeeting = async (patient: Patient) => {
    if (!selectedDate) {
      toast.error('Please select a date for the appointment');
      return;
    }

    try {
      const response = await fetch('http://127.0.0.1:5000/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          patientId: patient.patientId,
          appointmentDate: selectedDate.toISOString(),
          notes: meetingNotes,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save appointment');
      }

      // Format the selected date for display
      const formattedDate = selectedDate.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      // Show success message
      toast.success(`Appointment successfully made at ${formattedDate}`, {
        duration: 4000,
      });

      // Reload appointments and patients
      const appointmentsResponse = await fetch('http://127.0.0.1:5000/api/appointments');
      if (appointmentsResponse.ok) {
        const appointmentsResult = await appointmentsResponse.json();
        setAppointments(appointmentsResult.appointments || []);
      }

      // Reload patients to update scheduled status
      await loadData();

      // Close the dialog and reset form
      setOpenAppointmentDialogPatientId(null);
      setSelectedDate(undefined);
      setMeetingNotes('');
      setSelectedPatient(null);
    } catch (error) {
      console.error('Error scheduling appointment:', error);
      toast.error('Failed to schedule appointment');
    }
  };

  const getRiskBadgeColor = (risk: 'high' | 'medium' | 'low') => {
    switch (risk) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'medium':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'low':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    }
  };

  // Sort patients: scheduled first, then by risk level
  const sortedPatients = [...patients].sort((a, b) => {
    const aScheduled = scheduledPatientIds.has(a.patientId);
    const bScheduled = scheduledPatientIds.has(b.patientId);
    if (aScheduled !== bScheduled) {
      return aScheduled ? -1 : 1;
    }
    const riskOrder = { high: 0, medium: 1, low: 2 };
    return riskOrder[a.riskLevel] - riskOrder[b.riskLevel];
  });

  const stats = {
    totalPatients: patients.length,
    highRisk: patients.filter((p) => p.riskLevel === 'high').length,
    withLungScans: patients.length,
    scheduled: appointments.filter(apt => apt.status === 'scheduled').length,
    pending: patients.length - scheduledPatientIds.size,
  };

  return (
    <div>
      <Navigation currentPage="doctor-insight" onNavigate={onNavigate} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-2">Doctor's Insight & Follow-Up</h1>
            <p className="text-gray-600">
              Manage patients and schedule follow-up appointments
            </p>
          </div>
          <Button
            onClick={loadData}
            disabled={isLoading}
            variant="outline"
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Stats Cards */}
        {patients.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600">Total Patients</p>
                    <p className="text-gray-900 mt-1">{stats.totalPatients}</p>
                  </div>
                  <Users className="w-8 h-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600">High Risk</p>
                    <p className="text-gray-900 mt-1">{stats.highRisk}</p>
                  </div>
                  <AlertCircle className="w-8 h-8 text-red-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600">With Lung Scans</p>
                    <p className="text-gray-900 mt-1">{stats.withLungScans}</p>
                  </div>
                  <Scan className="w-8 h-8 text-purple-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600">Scheduled</p>
                    <p className="text-gray-900 mt-1">{stats.scheduled}</p>
                  </div>
                  <CheckCircle2 className="w-8 h-8 text-green-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600">Pending</p>
                    <p className="text-gray-900 mt-1">{stats.pending}</p>
                  </div>
                  <CalendarIcon className="w-8 h-8 text-orange-600" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Patient List */}
        {sortedPatients.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-gray-900">Patient Records</CardTitle>
              <p className="text-gray-600">
                All patients with lung scans - schedule follow-up appointments as needed
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {sortedPatients.map((patient) => {
                  const isScheduled = scheduledPatientIds.has(patient.patientId);
                  const appointmentDate = getAppointmentDate(patient.patientId);
                  
                  return (
                    <div
                      key={patient.id}
                      className={`p-4 border rounded-lg ${
                        isScheduled ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2 flex-wrap">
                            <h3 className="text-gray-900">{patient.patientName}</h3>
                            <Badge className={getRiskBadgeColor(patient.riskLevel)}>
                              {patient.riskLevel.toUpperCase()} RISK
                            </Badge>
                            <Badge className={
                              patient.scanType === 'brain' 
                                ? 'bg-purple-100 text-purple-800 border-purple-200' 
                                : 'bg-blue-100 text-blue-800 border-blue-200'
                            }>
                              {patient.scanType === 'brain' ? (
                                <>
                                  <Brain className="w-3 h-3 mr-1" />
                                  BRAIN TUMOR SCAN
                                </>
                              ) : (
                                <>
                                  <Scan className="w-3 h-3 mr-1" />
                                  LUNG SCAN
                                </>
                              )}
                            </Badge>
                            {isScheduled && appointmentDate && (
                              <Badge className="bg-green-100 text-green-800 border-green-200">
                                <CalendarIcon className="w-3 h-3 mr-1" />
                                SCHEDULED: {new Date(appointmentDate).toLocaleDateString()}
                              </Badge>
                            )}
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-gray-600 mb-2">
                            <p>Patient ID: {patient.patientId}</p>
                            {patient.age && patient.age > 0 && <p>Age: {patient.age} years</p>}
                            <p>Condition: {patient.condition || (patient.scanType === 'brain' ? 'Brain Scan' : 'Lung Abnormality Detected')}</p>
                            <p>Scan Date: {new Date(patient.scanDate).toLocaleDateString()}</p>
                          </div>
                          <div className="text-gray-600 text-sm mb-2">
                            {patient.scanType === 'brain' ? (
                              <p>
                                Tumor Area: {patient.stats?.tumorArea?.toFixed(2) || 'N/A'}% | 
                                Affected Area: {patient.stats?.affectedArea?.toFixed(2) || 'N/A'}% | 
                                {patient.stats?.tumorDetected && (
                                  <span className="text-red-600 font-medium"> TUMOR DETECTED</span>
                                )}
                                {patient.stats?.tumorVolumeCm3 && (
                                  ` | Volume: ${patient.stats.tumorVolumeCm3.toFixed(2)} cm³`
                                )}
                              </p>
                            ) : (
                              <p>
                                Affected Area: {patient.stats?.affectedArea?.toFixed(1) || 'N/A'}% | 
                                Lung Coverage: {patient.stats?.lungArea?.toFixed(1) || 'N/A'}% | 
                                Total Volume: {patient.stats && 
                                  ((patient.stats.leftLungVolume || 0) + (patient.stats.rightLungVolume || 0)).toFixed(1)} cm³
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          {/* View Scan Button */}
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedPatient(patient);
                                  // Convert patient to scan format for display
                                  const scanData: LungSegmentationData = {
                                    patientId: patient.patientId,
                                    patientName: patient.patientName,
                                    scanDate: patient.scanDate,
                                    originalImage: patient.originalImage || '',
                                    segmentedImage: patient.segmentedImage || '',
                                    overlayImage: patient.overlayImage || '',
                                    stats: patient.stats || {},
                                    riskLevel: patient.riskLevel,
                                  };
                                  setSelectedScan(scanData);
                                }}
                                className="border-purple-300 text-purple-700 hover:bg-purple-50"
                              >
                                <ImageIcon className="w-4 h-4 mr-2" />
                                View Scan
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>
                                  {patient.scanType === 'brain' ? 'Brain Tumor Detection' : 'Lung Segmentation'} Results - {patient.patientName}
                                </DialogTitle>
                                <DialogDescription>
                                  View the original scan, segmentation overlay, and detailed statistics.
                                </DialogDescription>
                              </DialogHeader>
                              {selectedScan && (
                                <div>
                                  {selectedScan.originalImage && 
                                   selectedScan.originalImage !== "Image data not stored" &&
                                   selectedScan.originalImage.startsWith('data:image') ? (
                                    <Tabs defaultValue="overlay" className="w-full">
                                      <TabsList className="grid w-full grid-cols-3">
                                        <TabsTrigger value="original">Original</TabsTrigger>
                                        <TabsTrigger value="overlay">Overlay</TabsTrigger>
                                        <TabsTrigger value="mask">Mask</TabsTrigger>
                                      </TabsList>
                                      <TabsContent value="original" className="mt-4">
                                        <img
                                          src={selectedScan.originalImage}
                                          alt="Original scan"
                                          className="w-full rounded-lg bg-gray-900"
                                        />
                                      </TabsContent>
                                      <TabsContent value="overlay" className="mt-4">
                                        <img
                                          src={selectedScan.overlayImage}
                                          alt="Overlay scan"
                                          className="w-full rounded-lg bg-gray-900"
                                        />
                                      </TabsContent>
                                      <TabsContent value="mask" className="mt-4">
                                        <img
                                          src={selectedScan.segmentedImage}
                                          alt="Segmented mask"
                                          className="w-full rounded-lg bg-black"
                                        />
                                      </TabsContent>
                                    </Tabs>
                                  ) : (
                                    <div className="mt-4 p-8 text-center bg-gray-50 rounded-lg border border-gray-200">
                                      <ImageIcon className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                                      <p className="text-gray-600">Loading image...</p>
                                    </div>
                                  )}
                                </div>
                              )}
                              {selectedScan && (
                                <div className="grid grid-cols-2 gap-4 mt-4">
                                  <div className="p-3 bg-gray-50 rounded-lg">
                                    <p className="text-gray-600">Affected Area</p>
                                    <p className="text-gray-900">
                                      {selectedScan.stats?.affectedArea?.toFixed(1)}%
                                    </p>
                                  </div>
                                  <div className="p-3 bg-gray-50 rounded-lg">
                                    <p className="text-gray-600">Lung Coverage</p>
                                    <p className="text-gray-900">
                                      {selectedScan.stats?.lungArea?.toFixed(1)}%
                                    </p>
                                  </div>
                                  <div className="p-3 bg-gray-50 rounded-lg">
                                    <p className="text-gray-600">Total Volume</p>
                                    <p className="text-gray-900">
                                      {selectedScan.stats && 
                                        ((selectedScan.stats.leftLungVolume || 0) + 
                                         (selectedScan.stats.rightLungVolume || 0)).toLocaleString()} cm³
                                    </p>
                                  </div>
                                  <div className="p-3 bg-gray-50 rounded-lg">
                                    <p className="text-gray-600">Scan Date</p>
                                    <p className="text-gray-900">
                                      {new Date(selectedScan.scanDate).toLocaleDateString()}
                                    </p>
                                  </div>
                                  {selectedScan.stats?.diceCoefficient !== undefined && (
                                    <div className="p-3 bg-gray-50 rounded-lg">
                                      <p className="text-gray-600">Dice Coefficient</p>
                                      <p className="text-gray-900">
                                        {selectedScan.stats.diceCoefficient.toFixed(1)}%
                                      </p>
                                    </div>
                                  )}
                                  {selectedScan.stats?.lungAreaCm2 !== undefined && (
                                    <div className="p-3 bg-gray-50 rounded-lg">
                                      <p className="text-gray-600">Lung Area</p>
                                      <p className="text-gray-900">
                                        {selectedScan.stats.lungAreaCm2.toFixed(1)} cm²
                                      </p>
                                    </div>
                                  )}
                                  {selectedScan.stats?.processingTime !== undefined && (
                                    <div className="p-3 bg-gray-50 rounded-lg">
                                      <p className="text-gray-600">Processing Time</p>
                                      <p className="text-gray-900">
                                        {selectedScan.stats.processingTime.toFixed(2)} s
                                      </p>
                                    </div>
                                  )}
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>

                          {/* Schedule Button */}
                          <Dialog open={openAppointmentDialogPatientId === patient.patientId} onOpenChange={(open) => {
                            if (!open) {
                              setOpenAppointmentDialogPatientId(null);
                              setSelectedPatient(null);
                              setSelectedDate(undefined);
                              setMeetingNotes('');
                            }
                          }}>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isScheduled}
                                onClick={() => {
                                  setSelectedPatient(patient);
                                  setOpenAppointmentDialogPatientId(patient.patientId);
                                }}
                                className={
                                  isScheduled
                                    ? 'opacity-50 cursor-not-allowed'
                                    : 'border-blue-300 text-blue-700 hover:bg-blue-50'
                                }
                              >
                                <CalendarIcon className="w-4 h-4 mr-2" />
                                {isScheduled ? 'Scheduled' : 'Schedule'}
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Schedule Follow-Up Appointment</DialogTitle>
                                <DialogDescription>
                                  Schedule a follow-up appointment for this patient based on their lung segmentation results.
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4 py-4">
                                <div>
                                  <p className="text-gray-700 mb-2">
                                    Patient: {patient.patientName} ({patient.patientId})
                                  </p>
                                  <p className="text-gray-600">
                                    Risk Level: {patient.riskLevel.toUpperCase()} - 
                                    {' '}{patient.stats?.affectedArea?.toFixed(1)}% affected area
                                  </p>
                                </div>

                                <div>
                                  <Label>Select Date</Label>
                                  <div className="mt-2">
                                    <Calendar
                                      mode="single"
                                      selected={selectedDate}
                                      onSelect={setSelectedDate}
                                      disabled={(date) => date < new Date()}
                                      className="rounded-md border"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <Label htmlFor="notes">Appointment Notes</Label>
                                  <Textarea
                                    id="notes"
                                    placeholder="Add any notes for the appointment..."
                                    value={meetingNotes}
                                    onChange={(e) => setMeetingNotes(e.target.value)}
                                    className="mt-2"
                                  />
                                </div>

                                <Button
                                  onClick={() => {
                                    if (selectedPatient) {
                                      handleScheduleMeeting(selectedPatient);
                                    }
                                  }}
                                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                                >
                                  Confirm Appointment
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 mb-4">
              <Users className="w-8 h-8 text-blue-600" />
            </div>
            <h3 className="text-gray-900 mb-2">No Patient Records Available</h3>
            <p className="text-gray-600 mb-6">
              Perform lung segmentation to create patient records
            </p>
            <Button
              onClick={() => onNavigate('lung-segmentation')}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              Go to Lung Segmentation
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
