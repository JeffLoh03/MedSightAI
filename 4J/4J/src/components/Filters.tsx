import { FilterState, EMRRecord } from '../types';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Button } from './ui/button';
import { X } from 'lucide-react';

interface FiltersProps {
  data: EMRRecord[];
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
}

export function Filters({ data, filters, onFilterChange }: FiltersProps) {
  // Get unique departments and conditions
  const departments = Array.from(new Set(data.map((r) => r.department))).filter(Boolean).sort();
  const conditions = Array.from(new Set(data.map((r) => r.condition))).filter(Boolean).sort();

  const handleReset = () => {
    onFilterChange({
      startDate: '',
      endDate: '',
      department: '',
      condition: '',
    });
  };

  const hasActiveFilters = filters.startDate || filters.endDate || filters.department || filters.condition;

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-gray-900">Filters</h2>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-gray-600 hover:text-gray-900"
          >
            <X className="w-4 h-4 mr-2" />
            Clear All
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="space-y-2">
          <Label htmlFor="startDate">Start Date</Label>
          <Input
            id="startDate"
            type="date"
            value={filters.startDate}
            onChange={(e) => onFilterChange({ ...filters, startDate: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="endDate">End Date</Label>
          <Input
            id="endDate"
            type="date"
            value={filters.endDate}
            onChange={(e) => onFilterChange({ ...filters, endDate: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="department">Department</Label>
          <Select
            value={filters.department}
            onValueChange={(value) => onFilterChange({ ...filters, department: value === 'all' ? '' : value })}
          >
            <SelectTrigger id="department">
              <SelectValue placeholder="All Departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {departments.map((dept) => (
                <SelectItem key={dept} value={dept}>
                  {dept}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="condition">Condition</Label>
          <Select
            value={filters.condition}
            onValueChange={(value) => onFilterChange({ ...filters, condition: value === 'all' ? '' : value })}
          >
            <SelectTrigger id="condition">
              <SelectValue placeholder="All Conditions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Conditions</SelectItem>
              {conditions.map((condition) => (
                <SelectItem key={condition} value={condition}>
                  {condition}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
