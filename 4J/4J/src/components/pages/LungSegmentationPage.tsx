import { useState, useRef } from 'react';
import { Page } from '../../App';
import { LungSegmentationData } from '../../types';
import { Navigation } from '../Navigation';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Upload, Download, Loader2, CheckCircle2, Info, Save, UserPlus, Eye, ArrowRight } from 'lucide-react';
import { Progress } from '../ui/progress';
import { Alert, AlertDescription } from '../ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { toast } from 'sonner@2.0.3';
import exampleSegmentation from 'figma:asset/e62977205abfb03d45e89ee1ac0fe3ff0ef15514.png';

interface LungSegmentationPageProps {
  onNavigate: (page: Page) => void;
  onSaveScan: (scanData: LungSegmentationData) => void;
}

interface SegmentationResult {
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
}

export function LungSegmentationPage({ onNavigate, onSaveScan }: LungSegmentationPageProps) {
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

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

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
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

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

    const res = await fetch("http://127.0.0.1:5000/segment", {
      method: "POST",
      body: formData,
    });

    if (!res.ok) throw new Error("Flask backend error");

    const data = await res.json();

    // Decode base64 into displayable image
    const maskUrl = `data:image/png;base64,${data.mask}`;
    const overlayUrl = `data:image/png;base64,${data.overlay}`;

    return {
      originalImage: previewUrl,
      segmentedImage: maskUrl,
      overlayImage: overlayUrl,
      stats: {
        lungArea: data.stats.lung_area,
        affectedArea: data.stats.affected_area,
        leftLungVolume: data.stats.left_lung_volume,
        rightLungVolume: data.stats.right_lung_volume,
        totalPixels: data.stats.total_pixels,
        lungPixels: data.stats.lung_pixels,
        diceCoefficient: data.stats.dice_coefficient,
        lungAreaCm2: data.stats.lung_area_cm2,
        processingTime: data.stats.processing_time,
      },
    };
  };

  const handleAnalyze = async () => {
    if (!selectedFile || !previewUrl) return;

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
      alert("Error: Unable to connect Flask backend. Please ensure it is running.");
      console.error(error);
    }
  };


  const handleDownload = () => {
    if (!result) return;
    
    const link = document.createElement('a');
    link.href = result.segmentedImage;
    link.download = 'lung_segmentation_mask.png';
    link.click();
  };

  const handleSaveToRecord = async () => {
    if (!result) return;
    if (!patientId.trim() || !patientName.trim()) {
      toast.error('Please enter patient ID and name');
      return;
    }

    // Determine risk level based on affected area
    let riskLevel: 'high' | 'medium' | 'low' = 'low';
    if (result.stats.affectedArea > 20) {
      riskLevel = 'high';
    } else if (result.stats.affectedArea > 10) {
      riskLevel = 'medium';
    }

    const scanData: LungSegmentationData = {
      patientId: patientId.trim(),
      patientName: patientName.trim(),
      scanDate: new Date().toISOString(),
      originalImage: result.originalImage,
      segmentedImage: result.segmentedImage,
      overlayImage: result.overlayImage,
      stats: result.stats,
      riskLevel,
    };

    try {
      // Save to MongoDB via API (saves patient record with images)
      const response = await fetch('http://127.0.0.1:5000/api/patients/from-scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(scanData),
      });

      if (!response.ok) {
        throw new Error('Failed to save to database');
      }

      const result = await response.json();
      
      // Save to local state for immediate display
      await onSaveScan(scanData);
      setIsSaveDialogOpen(false);
      
      // Show success toast with option to go to Doctor Insight
      toast.success('Patient record saved successfully!', {
        description: `Patient: ${patientName} (${patientId}) - Risk Level: ${riskLevel.toUpperCase()}`,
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
      <Navigation currentPage="lung-segmentation" onNavigate={onNavigate} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-gray-900 mb-2">Lung Segmentation Analysis</h1>
          <p className="text-gray-600">
            Upload chest X-ray or CT scan images for automated lung segmentation and analysis
          </p>
        </div>

        <Alert className="mb-6 border-blue-200 bg-blue-50">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-gray-700">
            This tool uses image processing algorithms to segment lung regions from medical images. 
            Results can be saved to patient records and viewed in Doctor's Insight for risk assessment.
          </AlertDescription>
        </Alert>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upload Section */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-gray-900">Upload Medical Image</CardTitle>
                <p className="text-gray-600">
                  Supported formats: JPEG, PNG, DICOM
                </p>
              </CardHeader>
              <CardContent>
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors cursor-pointer"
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
                  <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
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

                {selectedFile && !result && (
                  <Button
                    onClick={handleAnalyze}
                    disabled={isProcessing}
                    className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      'Analyze Image'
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
                      {progress >= 30 && progress < 60 && 'Detecting lung regions...'}
                      {progress >= 60 && progress < 90 && 'Applying segmentation...'}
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
                      alt="Original medical image"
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
                    <CardTitle className="text-gray-900">Segmented Mask</CardTitle>
                    <p className="text-gray-600">
                      Binary mask showing detected lung regions
                    </p>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-black rounded-lg overflow-hidden mb-4">
                      <img
                        src={result.segmentedImage}
                        alt="Segmented lung mask"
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
                          <Button className="flex-1 bg-green-600 hover:bg-green-700 text-white">
                            <Save className="w-4 h-4 mr-2" />
                            Save to Record
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Save Lung Scan to Patient Record</DialogTitle>
                            <DialogDescription>
                              Save the lung segmentation results to a patient record for tracking and scheduling.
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
                            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                              <h4 className="text-gray-900 mb-2">Scan Summary</h4>
                              <div className="space-y-1 text-gray-600">
                                <p>Affected Area: {result.stats.affectedArea.toFixed(1)}%</p>
                                <p>Lung Coverage: {result.stats.lungArea.toFixed(1)}%</p>
                                <p>
                                  Risk Level: {' '}
                                  <span className={
                                    result.stats.affectedArea > 20 
                                      ? 'text-red-600 font-medium'
                                      : result.stats.affectedArea > 10
                                      ? 'text-orange-600 font-medium'
                                      : 'text-green-600 font-medium'
                                  }>
                                    {result.stats.affectedArea > 20 ? 'HIGH' : result.stats.affectedArea > 10 ? 'MEDIUM' : 'LOW'}
                                  </span>
                                </p>
                              </div>
                            </div>
                            <div className="space-y-2">
                              <Button
                                onClick={handleSaveToRecord}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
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
                                className="w-full border-blue-300 text-blue-700 hover:bg-blue-50"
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
                      Original image with segmentation overlay
                    </p>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-gray-900 rounded-lg overflow-hidden">
                      <img
                        src={result.overlayImage}
                        alt="Segmentation overlay"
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
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-gray-600">Lung Area Coverage</span>
                        <span className="text-gray-900">{result.stats.lungArea.toFixed(1)}%</span>
                      </div>
                      <Progress value={result.stats.lungArea} className="h-2" />
                    </div>

                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-gray-600">Affected/Abnormal Zone</span>
                        <span className="text-gray-900">{result.stats.affectedArea.toFixed(1)}%</span>
                      </div>
                      <Progress value={result.stats.affectedArea} className="h-2 bg-red-100" />
                    </div>

                    <div className="pt-4 border-t border-gray-200 space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Pixels Analyzed</span>
                        <span className="text-gray-900">{result.stats.totalPixels.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Lung Pixels Detected</span>
                        <span className="text-gray-900">{result.stats.lungPixels.toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-200 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Left Lung Volume (est.)</span>
                        <span className="text-gray-900">{result.stats.leftLungVolume} cm³</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Right Lung Volume (est.)</span>
                        <span className="text-gray-900">{result.stats.rightLungVolume} cm³</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-gray-200">
                        <span className="text-gray-700 font-medium">Total Volume</span>
                        <span className="text-gray-900 font-medium">
                          {(result.stats.leftLungVolume + result.stats.rightLungVolume).toFixed(1)} cm³
                        </span>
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
                      {result.stats.lungAreaCm2 !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Lung Area</span>
                          <span className="text-gray-900">{result.stats.lungAreaCm2.toFixed(2)} cm²</span>
                        </div>
                      )}
                      {result.stats.processingTime !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Processing Time</span>
                          <span className="text-gray-900">{result.stats.processingTime.toFixed(3)} s</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Recommendations */}
                <Alert className={
                  result.stats.affectedArea > 15 
                    ? 'border-red-200 bg-red-50' 
                    : 'border-blue-200 bg-blue-50'
                }>
                  <AlertDescription className="text-gray-700">
                    {result.stats.affectedArea > 15 ? (
                      <>
                        <strong>High abnormality detected ({result.stats.affectedArea.toFixed(1)}%)</strong>
                        <br />
                        Recommend saving to patient record and scheduling immediate consultation.
                      </>
                    ) : (
                      <>
                        Analysis complete! Segmentation shows {result.stats.affectedArea.toFixed(1)}% potential affected area. 
                        Save to patient record for tracking and follow-up.
                      </>
                    )}
                    <div className="mt-3 pt-3 border-t border-current/20">
                      <Button
                        onClick={() => onNavigate('doctor-insight')}
                        variant="outline"
                        size="sm"
                        className="text-blue-700 border-blue-300 hover:bg-blue-100"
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
                    Upload and analyze an image to see segmentation results
                  </p>
                  
                  {/* Example Output */}
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <p className="text-gray-700 mb-3">Example Segmentation Output:</p>
                    <div className="max-w-xs mx-auto bg-black rounded-lg overflow-hidden">
                      <img
                        src={exampleSegmentation}
                        alt="Example lung segmentation"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <p className="text-gray-500 mt-2">
                      White regions indicate detected lung areas
                    </p>
                  </div>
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
