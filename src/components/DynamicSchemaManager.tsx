import React, { useState } from 'react';
import { Sliders, Plus, Trash2, Upload, Check, Archive, X } from 'lucide-react';
import { CustomFieldDefinition, FieldTargetEntity, FieldDataType } from '../types';
import * as XLSX from 'xlsx';
import { downloadAllTemplatesZip } from '../utils/excelHelper';

interface DynamicSchemaManagerProps {
  customFields: CustomFieldDefinition[];
  onAddField: (field: CustomFieldDefinition) => void;
  onRemoveField: (fieldId: string) => void;
  onBulkAddFields: (fields: CustomFieldDefinition[]) => void;
  onShowToast: (msg: string) => void;
}

export const DynamicSchemaManager: React.FC<DynamicSchemaManagerProps> = ({
  customFields,
  onAddField,
  onRemoveField,
  onBulkAddFields,
  onShowToast,
}) => {
  const [selectedEntity, setSelectedEntity] = useState<FieldTargetEntity>('BOOK');
  const [showAddForm, setShowAddForm] = useState(false);

  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldType, setFieldType] = useState<FieldDataType>('text');
  const [isRequired, setIsRequired] = useState(false);
  const [defaultValue, setDefaultValue] = useState('');

  const [extractedHeaders, setExtractedHeaders] = useState<string[]>([]);
  const [detectedEntity, setDetectedEntity] = useState<FieldTargetEntity>('BOOK');

  const filteredFields = customFields.filter((f) => f.targetEntity === selectedEntity);

  const handleCreateField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fieldLabel.trim()) return;
    onAddField({
      id: `cf-${Date.now()}`,
      key: `field_${Date.now()}`,
      label: fieldLabel.trim(),
      type: fieldType,
      targetEntity: selectedEntity,
      isRequired,
      defaultValue: defaultValue.trim(),
      isSystem: false,
    });
    onShowToast(`ستون «${fieldLabel}» اضافه شد.`);
    setFieldLabel('');
    setDefaultValue('');
    setIsRequired(false);
    setShowAddForm(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });
        if (data.length > 0) {
          const rawHeaders = (data[0] || []).map((h) => String(h || '').trim()).filter(Boolean);
          setExtractedHeaders(rawHeaders);
          const headerString = rawHeaders.join(' ');
          if (headerString.includes('جزوه')) setDetectedEntity('PAMPHLET');
          else if (headerString.includes('پرسنل')) setDetectedEntity('PERSONNEL');
          else setDetectedEntity('BOOK');
          onShowToast(`${rawHeaders.length.toLocaleString('fa-IR')} ستون از فایل اکسل خوانده شد.`);
        }
      } catch {
        onShowToast('خطا در خواندن فایل اکسل.');
      }
    };
    reader.readAsBinaryString(file);
    e.target.value = '';
  };

  const handleImportExtractedHeaders = () => {
    const existingLabels = new Set(customFields.map((f) => f.label.toLowerCase()));
    const baseNames = ['ردیف', 'کد', 'کد پرسنلی', 'نام و نام خانوادگی', 'عنوان کتاب', 'عنوان جزوه', 'تاریخ امانت'];
    const newDefs: CustomFieldDefinition[] = [];

    extractedHeaders.forEach((header, index) => {
      if (baseNames.includes(header) || existingLabels.has(header.toLowerCase())) return;
      newDefs.push({
        id: `cf-imp-${Date.now()}-${index}`,
        key: `dyn_${Date.now()}_${index}`,
        label: header,
        type: header.includes('تاریخ') ? 'date' : header.includes('تعداد') || header.includes('سال') ? 'number' : 'text',
        targetEntity: detectedEntity,
        isRequired: false,
        defaultValue: '',
        isSystem: false,
      });
    });

    if (newDefs.length > 0) {
      onBulkAddFields(newDefs);
      onShowToast(`${newDefs.length.toLocaleString('fa-IR')} ستون جدید اضافه شد.`);
    } else {
      onShowToast('تمام ستون‌های فایل از قبل تعریف شده‌اند.');
    }
    setExtractedHeaders([]);
  };

  return (
    <div className="space-y-4">
      {/* Top Actions */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Sliders size={18} className="text-blue-600 shrink-0" />
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">مدیریت ستون‌های سفارشی و قالب‌های اکسل</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">تطبیق ستون‌های کاتالوگ با فایل اکسل سازمان</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => downloadAllTemplatesZip(customFields)}
            className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Archive size={14} />
            <span>پکیج قالب‌های اکسل</span>
          </button>

          <label className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer">
            <Upload size={14} />
            <span>خواندن ستون از اکسل</span>
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileUpload} className="hidden" />
          </label>

          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={14} />
            <span>افزودن ستون</span>
          </button>
        </div>
      </div>

      {/* Extracted Excel Headers Review */}
      {extractedHeaders.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              ستون‌های استخراج‌شده ({extractedHeaders.length.toLocaleString('fa-IR')})
            </span>
            <select
              value={detectedEntity}
              onChange={(e) => setDetectedEntity(e.target.value as FieldTargetEntity)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              <option value="BOOK">اعمال به کتاب‌ها</option>
              <option value="PAMPHLET">اعمال به جزوات</option>
              <option value="PERSONNEL">اعمال به پرسنل</option>
            </select>
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {extractedHeaders.join(' · ')}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setExtractedHeaders([])}
              className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={handleImportExtractedHeaders}
              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <Check size={14} />
              <span>افزودن به فرم‌ها</span>
            </button>
          </div>
        </div>
      )}

      {/* Fields List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(
              [
                { id: 'BOOK', label: 'کتاب‌ها' },
                { id: 'PAMPHLET', label: 'جزوات' },
                { id: 'PERSONNEL', label: 'پرسنل' },
              ] as const
            ).map((ent) => (
              <button
                key={ent.id}
                type="button"
                onClick={() => setSelectedEntity(ent.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  selectedEntity === ent.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {ent.label} ({customFields.filter((f) => f.targetEntity === ent.id).length.toLocaleString('fa-IR')})
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filteredFields.map((field) => (
            <div key={field.id} className="p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{field.label}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {field.type === 'text' ? 'متنی' : field.type === 'number' ? 'عددی' : field.type === 'date' ? 'تاریخ' : 'انتخابی'}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{field.isRequired ? 'اجباری' : 'اختیاری'}</span>
                  {field.defaultValue && (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>پیش‌فرض: {field.defaultValue}</span>
                    </>
                  )}
                </div>
              </div>

              {!field.isSystem && (
                <button
                  type="button"
                  onClick={() => {
                    onRemoveField(field.id);
                    onShowToast(`ستون «${field.label}» حذف شد.`);
                  }}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                  aria-label="حذف ستون"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Add Field Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-5 pb-safe">
            <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">افزودن ستون سفارشی</h3>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateField} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">عنوان ستون</label>
                <input
                  type="text"
                  required
                  placeholder="مثلاً: سال چاپ"
                  value={fieldLabel}
                  onChange={(e) => setFieldLabel(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">نوع داده</label>
                  <select
                    value={fieldType}
                    onChange={(e) => setFieldType(e.target.value as FieldDataType)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs"
                  >
                    <option value="text">متنی</option>
                    <option value="number">عددی</option>
                    <option value="date">تاریخ</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">مقدار پیش‌فرض</label>
                  <input
                    type="text"
                    value={defaultValue}
                    onChange={(e) => setDefaultValue(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRequired}
                  onChange={(e) => setIsRequired(e.target.checked)}
                  className="rounded"
                />
                <span>تکمیل این فیلد اجباری باشد</span>
              </label>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer"
                >
                  افزودن ستون
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
