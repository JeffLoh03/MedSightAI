import { useState, useRef, useEffect } from 'react';
import { Page } from '../../App';
import { BrainTumorSegmentationData } from '../../types';
import { Navigation } from '../Navigation';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Upload, Download, Loader2, CheckCircle2, Info, Save, UserPlus, Eye, ArrowRight, AlertTriangle, RefreshCw, ScanLine } from 'lucide-react';
import { Progress } from '../ui/progress';
import { Alert, AlertDescription } from '../ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { toast } from 'sonner@2.0.3';

interface BrainTumorSegmentationPageProps {
  onNavigate: (page: Page) => void;
  onSaveScan: (scanData: BrainTumorSegmentationData) => void;
}

interface SegmentationResult {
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
}

export function BrainTumorSegmentationPage({ onNavigate, onSaveScan }: BrainTumorSegmentationPageProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<SegmentationResult | null>(null);
  const [patientId, setPatientId] = useState('');
  const [patientName, setPatientName] = useState('');
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Debug: Log when selectedFile changes
  useEffect(() => {
    console.log('selectedFile state changed:', selectedFile ? selectedFile.name : 'null');
  }, [selectedFile]);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      console.log('No file selected');
      return;
    }

    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

    console.log('File selected:', file.name);
    setSelectedFile(file);
    setResult(null);

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (!file) {
      console.log('No file in drop event');
      return;
    }

    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

    console.log('File dropped:', file.name);
    setSelectedFile(file);
    setResult(null);

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
  };

  const performSegmentation = async (file: File): Promise<SegmentationResult> => {
    const formData = new FormData();
    formData.append("image", file);

    const res = await fetch("http://127.0.0.1:5000/segment-brain", {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      let errorMessage = `Server error: ${res.status}`;
      try {
        const errorData = await res.json();
        errorMessage = errorData.error || errorMessage;
      } catch {
        // If response is not JSON, use status text
        errorMessage = res.status === 503 
          ? 'Brain tumor model not available' 
          : `Server error: ${res.status}`;
      }
      throw new Error(errorMessage);
    }

    const data = await res.json();

    // Decode base64 into displayable image
    const maskUrl = `data:image/png;base64,${data.mask}`;
    const overlayUrl = `data:image/png;base64,${data.overlay}`;

    return {
      originalImage: previewUrl,
      segmentedImage: maskUrl,
      overlayImage: overlayUrl,
      stats: {
        tumorArea: data.stats.tumorArea,
        affectedArea: data.stats.affectedArea,
        highConfidenceArea: data.stats.highConfidenceArea,
        totalPixels: data.stats.totalPixels,
        tumorPixels: data.stats.tumorPixels,
        highConfidencePixels: data.stats.highConfidencePixels,
        diceCoefficient: data.stats.diceCoefficient,
        tumorAreaCm2: data.stats.tumorAreaCm2,
        tumorVolumeCm3: data.stats.tumorVolumeCm3,
        processingTime: data.stats.processingTime,
        tumorDetected: data.stats.tumorDetected,
        riskLevel: data.stats.riskLevel,
      },
    };
  };

  const handleAnalyze = async () => {
    if (!selectedFile || !previewUrl) {
      console.log('handleAnalyze: Missing file or preview', { 
        hasSelectedFile: !!selectedFile, 
        hasPreviewUrl: !!previewUrl 
      });
      toast.error('Please select an image file first');
      return;
    }
    console.log('handleAnalyze: Starting analysis for file:', selectedFile.name);

    setIsProcessing(true);
    setProgress(0);

    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 10;
      });
    }, 200);

    try {
      const segmentationResult = await performSegmentation(selectedFile);
      clearInterval(progressInterval);
      setProgress(100);
      setTimeout(() => {
        setResult(segmentationResult);
        setIsProcessing(false);
      }, 500);
    } catch (error) {
      clearInterval(progressInterval);
      setIsProcessing(false);
      setProgress(0); // Reset progress on error
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      // Show user-friendly error message
      if (errorMessage.includes('Brain tumor model not available') || errorMessage.includes('503')) {
        toast.error('Brain Tumor Model Not Available', {
          description: 'The brain tumor detection model is not loaded. Please check the backend logs for details.',
          duration: 5000,
        });
      } else {
        toast.error('Segmentation Failed', {
          description: 'Unable to process the image. Please check if the backend server is running.',
          duration: 5000,
        });
      }
      console.error('Segmentation error:', error);
      // Don't clear selectedFile or result on error - allow user to retry
    }
  };

  const handleDownload = () => {
    if (!result) return;
    
    const link = document.createElement('a');
    link.href = result.segmentedImage;
    link.download = 'brain_tumor_segmentation_mask.png';
    link.click();
  };

  const handleSaveToRecord = async () => {
    if (!result) return;
    if (!patientId.trim() || !patientName.trim()) {
      toast.error('Please enter patient ID and name');
      return;
    }

    // Use risk level from stats (backend determines it)
    const riskLevel = result.stats.riskLevel;

    const scanData: BrainTumorSegmentationData = {
      patientId: patientId.trim(),
      patientName: patientName.trim(),
      scanDate: new Date().toISOString(),
      originalImage: result.originalImage,
      segmentedImage: result.segmentedImage,
      overlayImage: result.overlayImage,
      stats: result.stats,
      riskLevel,
      scanType: 'brain',
    };

    try {
      // Save to MongoDB via API (saves patient record with images)
      const response = await fetch('http://127.0.0.1:5000/api/patients/from-scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...scanData,
          scanType: 'brain', // Explicitly set scan type
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save to database');
      }

      const responseData = await response.json();
      
      // Save to local state for immediate display
      await onSaveScan(scanData);
      setIsSaveDialogOpen(false);
      
      // Show success toast with option to go to Doctor Insight
      toast.success('Patient record saved successfully!', {
        description: `Patient: ${patientName} (${patientId}) - ${result.stats.tumorDetected ? 'Tumor DETECTED - HIGH RISK' : 'No tumor detected'}`,
        action: {
          label: 'View in Doctor Insight',
          onClick: () => onNavigate('doctor-insight'),
        },
        duration: 5000,
      });
      
      // Reset patient info
      setPatientId('');
      setPatientName('');
    } catch (error) {
      console.error('Error saving to MongoDB:', error);
      toast.error('Failed to save to database', {
        description: 'Please check if the backend server is running',
      });
    }
  };

  return (
    <div>
      <Navigation currentPage="brain-tumor-segmentation" onNavigate={onNavigate} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-gray-900 mb-2">Brain Tumor Detection & Segmentation</h1>
          <p className="text-gray-600">
            Upload brain CT scan or MRI images for automated tumor detection and segmentation analysis
          </p>
        </div>

        <Alert className={`mb-6 ${result?.stats.tumorDetected ? 'border-red-200 bg-red-50' : 'border-blue-200 bg-blue-50'}`}>
          {result?.stats.tumorDetected ? (
            <AlertTriangle className="h-4 w-4 text-red-600" />
          ) : (
            <Info className="h-4 w-4 text-blue-600" />
          )}
          <AlertDescription className="text-gray-700">
            {result?.stats.tumorDetected ? (
              <>
                <strong className="text-red-700">TUMOR DETECTED</strong> - This patient requires immediate medical attention. 
                Please save to patient record and schedule urgent consultation.
              </>
            ) : (
              <>
                This tool uses AI-powered segmentation to detect and analyze brain tumors from medical images. 
                Results can be saved to patient records and viewed in Doctor's Insight for risk assessment.
              </>
            )}
          </AlertDescription>
        </Alert>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upload Section */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-gray-900">Upload Brain Scan Image</CardTitle>
                <p className="text-gray-600">
                  Supported formats: JPEG, PNG, DICOM
                </p>
              </CardHeader>
              <CardContent>
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-purple-400 transition-colors cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-700 mb-2">
                    Drag and drop your image here, or click to browse
                  </p>
                  <p className="text-gray-500">
                    Maximum file size: 10MB
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </div>

                {selectedFile && (
                  <div className="mt-4 p-4 bg-purple-50 rounded-lg border border-purple-200">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-900">{selectedFile.name}</p>
                        <p className="text-gray-600">
                          {(selectedFile.size / 1024).toFixed(2)} KB
                        </p>
                      </div>
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                    </div>
                  </div>
                )}

                {/* Analyze Button - Always show when file is selected */}
                {selectedFile && (
                  <Button
                    onClick={handleAnalyze}
                    disabled={isProcessing}
                    variant="default"
                    className="w-full mt-4 !bg-purple-600 hover:!bg-purple-700 !text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed border-0"
                    style={{ 
                      backgroundColor: '#9333ea', 
                      color: '#ffffff',
                      opacity: isProcessing ? 0.5 : 1
                    }}
                    type="button"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Analyzing...
                      </>
                    ) : result ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Re-analyze Image
                      </>
                    ) : (
                      <>
                        <ScanLine className="w-4 h-4 mr-2" />
                        Analyze Image
                      </>
                    )}
                  </Button>
                )}

                {isProcessing && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-gray-700">Processing...</span>
                      <span className="text-gray-700">{progress}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <p className="text-gray-600 mt-2">
                      {progress < 30 && 'Loading image...'}
                      {progress >= 30 && progress < 60 && 'Detecting brain regions...'}
                      {progress >= 60 && progress < 90 && 'Analyzing for tumors...'}
                      {progress >= 90 && 'Finalizing results...'}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Original Preview */}
            {previewUrl && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-gray-900">Original Image</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="aspect-square bg-gray-900 rounded-lg overflow-hidden">
                    <img
                      src={previewUrl}
                      alt="Original brain scan"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Results Section */}
          <div className="space-y-6">
            {result ? (
              <>
                {/* Segmented Mask */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-gray-900">Tumor Segmentation Mask</CardTitle>
                    <p className="text-gray-600">
                      Binary mask showing detected tumor regions
                    </p>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-black rounded-lg overflow-hidden mb-4">
                      <img
                        src={result.segmentedImage}
                        alt="Tumor segmentation mask"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={handleDownload}
                        variant="outline"
                        className="flex-1"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </Button>
                      <Dialog open={isSaveDialogOpen} onOpenChange={setIsSaveDialogOpen}>
                        <DialogTrigger asChild>
                          <Button 
                            variant="default"
                            className={
                              result?.stats?.tumorDetected 
                                ? 'flex-1 !bg-red-600 hover:!bg-red-700 !text-white font-medium border-0' 
                                : 'flex-1 !bg-green-600 hover:!bg-green-700 !text-white font-medium border-0'
                            }
                            style={{
                              backgroundColor: result?.stats?.tumorDetected ? '#dc2626' : '#16a34a',
                              color: '#ffffff',
                              border: 'none'
                            }}
                          >
                            <Save className="w-4 h-4 mr-2" />
                            Save to Record
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Save Brain Scan to Patient Record</DialogTitle>
                            <DialogDescription>
                              Save the brain tumor detection results to a patient record for tracking and scheduling.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            <div className="space-y-2">
                              <Label htmlFor="patientId">Patient ID</Label>
                              <Input
                                id="patientId"
                                placeholder="e.g., P001"
                                value={patientId}
                                onChange={(e) => setPatientId(e.target.value)}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="patientName">Patient Name</Label>
                              <Input
                                id="patientName"
                                placeholder="e.g., John Doe"
                                value={patientName}
                                onChange={(e) => setPatientName(e.target.value)}
                              />
                            </div>
                            <div className={`p-4 rounded-lg border ${result.stats.tumorDetected ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'}`}>
                              <h4 className={`font-medium mb-2 ${result.stats.tumorDetected ? 'text-red-900' : 'text-gray-900'}`}>
                                Scan Summary
                              </h4>
                              <div className={`space-y-1 ${result.stats.tumorDetected ? 'text-red-700' : 'text-gray-600'}`}>
                                <p>Tumor Detected: <strong>{result.stats.tumorDetected ? 'YES' : 'NO'}</strong></p>
                                <p>Tumor Area: {result.stats.affectedArea.toFixed(2)}%</p>
                                <p>High Confidence Area: {result.stats.highConfidenceArea.toFixed(2)}%</p>
                                <p>
                                  Risk Level: {' '}
                                  <span className={
                                    result.stats.tumorDetected
                                      ? 'text-red-600 font-bold'
                                      : 'text-green-600 font-medium'
                                  }>
                                    {result.stats.riskLevel.toUpperCase()}
                                  </span>
                                </p>
                              </div>
                            </div>
                            <div className="space-y-2">
                              <Button
                                onClick={handleSaveToRecord}
                                variant="default"
                                className={`w-full font-medium border-0 ${
                                  result.stats.tumorDetected 
                                    ? '!bg-red-600 hover:!bg-red-700' 
                                    : '!bg-blue-600 hover:!bg-blue-700'
                                } !text-white`}
                                style={{
                                  backgroundColor: result.stats.tumorDetected ? '#dc2626' : '#2563eb',
                                  color: '#ffffff',
                                  border: 'none'
                                }}
                              >
                                <UserPlus className="w-4 h-4 mr-2" />
                                Save to Patient Record
                              </Button>
                              <Button
                                onClick={() => {
                                  if (!patientId.trim() || !patientName.trim()) {
                                    toast.error('Please enter patient ID and name');
                                    return;
                                  }
                                  handleSaveToRecord();
                                  // Navigate after a short delay to ensure save completes
                                  setTimeout(() => {
                                    onNavigate('doctor-insight');
                                  }, 300);
                                }}
                                variant="outline"
                                className="w-full !border-blue-500 !text-blue-700 hover:!bg-blue-50 font-medium"
                                style={{
                                  borderColor: '#3b82f6',
                                  borderWidth: '2px',
                                  color: '#1d4ed8',
                                  backgroundColor: 'transparent'
                                }}
                              >
                                <Eye className="w-4 h-4 mr-2" />
                                Save & View in Doctor Insight
                                <ArrowRight className="w-4 h-4 ml-2" />
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </CardContent>
                </Card>

                {/* Overlay View */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-gray-900">Overlay View</CardTitle>
                    <p className="text-gray-600">
                      Original image with tumor segmentation overlay
                    </p>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-gray-900 rounded-lg overflow-hidden">
                      <img
                        src={result.overlayImage}
                        alt="Tumor overlay"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Statistics */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-gray-900">Analysis Statistics</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {result.stats.tumorDetected && (
                      <Alert className="border-red-200 bg-red-50">
                        <AlertTriangle className="h-4 w-4 text-red-600" />
                        <AlertDescription className="text-red-700 font-medium">
                          <strong>TUMOR DETECTED</strong> - Immediate medical attention required
                        </AlertDescription>
                      </Alert>
                    )}

                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-gray-600">Tumor Area</span>
                        <span className="text-gray-900">{result.stats.tumorArea.toFixed(2)}%</span>
                      </div>
                      <Progress value={result.stats.tumorArea} className="h-2" />
                    </div>

                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-gray-600">Affected Area (Tumor Regions)</span>
                        <span className="text-gray-900">{result.stats.affectedArea.toFixed(2)}%</span>
                      </div>
                      <Progress value={result.stats.affectedArea} className="h-2 bg-red-100" />
                    </div>

                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-gray-600">High Confidence Tumor Area</span>
                        <span className="text-gray-900">{result.stats.highConfidenceArea.toFixed(2)}%</span>
                      </div>
                      <Progress value={result.stats.highConfidenceArea} className="h-2 bg-orange-100" />
                    </div>

                    <div className="pt-4 border-t border-gray-200 space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Pixels Analyzed</span>
                        <span className="text-gray-900">{result.stats.totalPixels.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Tumor Pixels Detected</span>
                        <span className="text-gray-900">{result.stats.tumorPixels.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">High Confidence Pixels</span>
                        <span className="text-gray-900">{result.stats.highConfidencePixels.toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-200 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Tumor Area</span>
                        <span className="text-gray-900">{result.stats.tumorAreaCm2?.toFixed(2) || 'N/A'} cm²</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Estimated Tumor Volume</span>
                        <span className="text-gray-900">{result.stats.tumorVolumeCm3?.toFixed(2) || 'N/A'} cm³</span>
                      </div>
                    </div>

                    {/* Additional Metrics */}
                    <div className="pt-4 border-t border-gray-200 space-y-2">
                      {result.stats.diceCoefficient !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Dice Coefficient</span>
                          <span className="text-gray-900">{result.stats.diceCoefficient.toFixed(2)}%</span>
                        </div>
                      )}
                      {result.stats.processingTime !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Processing Time</span>
                          <span className="text-gray-900">{result.stats.processingTime.toFixed(3)} s</span>
                        </div>
                      )}
                      <div className="flex justify-between pt-2 border-t border-gray-200">
                        <span className="text-gray-700 font-medium">Risk Level</span>
                        <span className={`font-bold ${
                          result.stats.tumorDetected 
                            ? 'text-red-600' 
                            : 'text-green-600'
                        }`}>
                          {result.stats.riskLevel.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Recommendations */}
                <Alert className={
                  result.stats.tumorDetected 
                    ? 'border-red-200 bg-red-50' 
                    : 'border-green-200 bg-green-50'
                }>
                  <AlertDescription className={result.stats.tumorDetected ? 'text-red-700' : 'text-green-700'}>
                    {result.stats.tumorDetected ? (
                      <>
                        <strong>HIGH RISK - TUMOR DETECTED ({result.stats.affectedArea.toFixed(2)}%)</strong>
                        <br />
                        <span className="mt-2 block">
                          This patient requires immediate medical attention. 
                          Estimated tumor volume: {result.stats.tumorVolumeCm3?.toFixed(2) || 'N/A'} cm³
                        </span>
                        <br />
                        <span className="mt-2 block">
                          Please save to patient record and schedule urgent consultation immediately.
                        </span>
                      </>
                    ) : (
                      <>
                        <strong>No tumor detected</strong>
                        <br />
                        <span className="mt-2 block">
                          Analysis complete! No significant tumor regions detected in the scan. 
                          Save to patient record for tracking and follow-up.
                        </span>
                      </>
                    )}
                    <div className="mt-3 pt-3 border-t border-current/20">
                      <Button
                        onClick={() => onNavigate('doctor-insight')}
                        variant="outline"
                        size="sm"
                        className={`${
                          result.stats.tumorDetected 
                            ? 'text-red-700 border-red-300 hover:bg-red-100' 
                            : 'text-blue-700 border-blue-300 hover:bg-blue-100'
                        }`}
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        View in Doctor Insight
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </AlertDescription>
                </Alert>
              </>
            ) : (
              <Card>
                <CardContent className="py-16 text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                    <Upload className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-gray-900 mb-2">No Results Yet</h3>
                  <p className="text-gray-600 mb-4">
                    Upload and analyze a brain scan to see tumor detection results
                  </p>
                  <p className="text-gray-500 text-sm">
                    White regions in the mask indicate detected tumor areas
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Hidden canvas for processing */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </main>
    </div>
  );
}

