import React, { useState, useRef } from 'react';
import {
  Search,
  UserPlus,
  FileSpreadsheet,
  FileDown,
  Upload,
  X,
  Pencil,
  Trash2,
} from 'lucide-react';
import { PersonnelProfile, CustomFieldDefinition } from '../types';
import * as XLSX from 'xlsx';
import { downloadBlankPersonnelTemplate, parsePersonnelExcelFile } from '../utils/excelHelper';

interface PersonnelManagementViewProps {
  personnel: PersonnelProfile[];
  onAddPersonnel: (person: Omit<PersonnelProfile, 'id' | 'currentBookLoansCount'>) => void;
  onUpdatePersonnel: (person: PersonnelProfile) => void;
  onDeletePersonnel: (personId: string) => void;
  onBulkAddPersonnel: (people: Omit<PersonnelProfile, 'id' | 'currentBookLoansCount'>[]) => void;
  customFields: CustomFieldDefinition[];
  onShowToast: (msg: string) => void;
}

export const PersonnelManagementView: React.FC<PersonnelManagementViewProps> = ({
  personnel,
  onAddPersonnel,
  onUpdatePersonnel,
  onDeletePersonnel,
  onBulkAddPersonnel,
  customFields,
  onShowToast,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editingPerson, setEditingPerson] = useState<PersonnelProfile | null>(null);
  const [fullName, setFullName] = useState('');
  const [personnelId, setPersonnelId] = useState('');
  const [department, setDepartment] = useState('فناوری اطلاعات و نرم‌افزار');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  const departments = Array.from(new Set(personnel.map((p) => p.department)));

  const filtered = personnel.filter((p) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.fullName.toLowerCase().includes(q) ||
      p.personnelId.toLowerCase().includes(q) ||
      p.phone.includes(q);
    const matchesDept = departmentFilter === 'ALL' || p.department === departmentFilter;
    return matchesSearch && matchesDept;
  });

  const openNewModal = () => {
    setEditingPerson(null);
    setFullName('');
    setPersonnelId('');
    setDepartment('فناوری اطلاعات و نرم‌افزار');
    setPhone('');
    setEmail('');
    setShowAddModal(true);
  };

  const openEditModal = (person: PersonnelProfile) => {
    setEditingPerson(person);
    setFullName(person.fullName);
    setPersonnelId(person.personnelId);
    setDepartment(person.department);
    setPhone(person.phone === '—' ? '' : person.phone);
    setEmail(person.email || '');
    setShowAddModal(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !personnelId.trim()) return;
    if (editingPerson) {
      onUpdatePersonnel({
        ...editingPerson,
        personnelId: personnelId.trim(),
        fullName: fullName.trim(),
        department: department.trim() || 'عمومی',
        phone: phone.trim() || '—',
        email: email.trim(),
      });
    } else {
      onAddPersonnel({
        personnelId: personnelId.trim(),
        fullName: fullName.trim(),
        department: department.trim() || 'عمومی',
        phone: phone.trim() || '—',
        email: email.trim(),
        status: 'active',
        currentPamphletLoan: '',
      });
    }
    setShowAddModal(false);
    setEditingPerson(null);
    setFullName('');
    setPersonnelId('');
    setPhone('');
    setEmail('');
  };

  const exportPersonnelList = () => {
    const data = [
      ['شماره پرسنلی', 'نام و نام خانوادگی', 'واحد سازمانی', 'تلفن تماس', 'ایمیل', 'جزوه امانتی', 'تعداد کتاب امانتی'],
      ...personnel.map((p) => [
        p.personnelId,
        p.fullName,
        p.department,
        p.phone,
        p.email || '',
        p.currentPamphletLoan || 'ندارد',
        p.currentBookLoansCount,
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(data);
    ws['!cols'] = [{ wch: 15 }, { wch: 24 }, { wch: 24 }, { wch: 15 }, { wch: 24 }, { wch: 28 }, { wch: 16 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'بانک پرسنل');
    XLSX.writeFile(wb, 'فهرست_پرسنل.xlsx');
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const result = parsePersonnelExcelFile(buffer);
      if (result.personnel.length > 0) {
        onBulkAddPersonnel(result.personnel);
        onShowToast(`${result.personnel.length.toLocaleString('fa-IR')} پرسنل با موفقیت وارد شد.`);
      } else {
        onShowToast(result.errors[0] || 'هیچ رکوردی در فایل اکسل یافت نشد.');
      }
    } catch {
      onShowToast('خطا در خواندن فایل اکسل پرسنل.');
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <input type="file" ref={fileInputRef} accept=".xlsx,.xls" onChange={handleImportExcel} className="hidden" />

      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="جستجو در نام، کد پرسنلی یا تلفن..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full min-h-[42px] pl-3 pr-9 py-2 text-xs bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-lg border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => downloadBlankPersonnelTemplate(customFields)}
              className="min-h-[40px] flex items-center gap-1.5 text-xs bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 font-medium whitespace-nowrap cursor-pointer"
            >
              <FileDown size={14} />
              <span>قالب اکسل</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[40px] flex items-center gap-1.5 text-xs bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 font-medium whitespace-nowrap cursor-pointer"
            >
              <Upload size={14} />
              <span>ورود اکسل</span>
            </button>

            <button
              type="button"
              onClick={exportPersonnelList}
              className="min-h-[40px] flex items-center gap-1.5 text-xs bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 font-medium whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet size={14} />
              <span>خروجی</span>
            </button>

            <button
              type="button"
              onClick={openNewModal}
              className="min-h-[40px] flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-4 py-2 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <UserPlus size={15} />
              <span>افزودن پرسنل</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            <option value="ALL">تمام واحدهای سازمانی ({personnel.length.toLocaleString('fa-IR')})</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Personnel List / Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs">هیچ پرسنلی یافت نشد.</div>
        ) : (
          <>
            {/* Mobile List */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((p) => (
                <div key={p.id} className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{p.fullName}</div>
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">{p.personnelId}</span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                    <span>{p.department}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{p.phone}</span>
                  </div>
                  {(p.currentBookLoansCount > 0 || p.currentPamphletLoan) && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 pt-1 flex flex-wrap items-center gap-2">
                      {p.currentBookLoansCount > 0 && (
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                          {p.currentBookLoansCount.toLocaleString('fa-IR')} جلد کتاب
                        </span>
                      )}
                      {p.currentBookLoansCount > 0 && p.currentPamphletLoan && <span aria-hidden="true">·</span>}
                      {p.currentPamphletLoan && <span className="text-blue-600">{p.currentPamphletLoan}</span>}
                    </div>
                  )}
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil size={13} />
                      <span>ویرایش</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePersonnel(p.id)}
                      className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-semibold">
                    <th className="py-3 px-4 w-28">کد پرسنلی</th>
                    <th className="py-3 px-4">نام و نام خانوادگی</th>
                    <th className="py-3 px-4">واحد سازمانی</th>
                    <th className="py-3 px-4 w-32">تلفن</th>
                    <th className="py-3 px-4">جزوه امانتی</th>
                    <th className="py-3 px-4 w-28">کتاب امانتی</th>
                    <th className="py-3 px-4 w-24 text-left">اقدام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                        {p.personnelId}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">{p.fullName}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{p.department}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">{p.phone}</td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                        {p.currentPamphletLoan ? (
                          <span className="text-blue-600 font-medium">{p.currentPamphletLoan}</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        {p.currentBookLoansCount > 0 ? (
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            {p.currentBookLoansCount.toLocaleString('fa-IR')} جلد
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-left whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            title="ویرایش مشخصات پرسنل"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePersonnel(p.id)}
                            title="حذف پرسنل"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Add Personnel Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-5 pb-safe">
            <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                {editingPerson ? 'ویرایش مشخصات پرسنل' : 'ثبت پرسنل جدید'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">شماره پرسنلی</label>
                <input
                  type="text"
                  required
                  placeholder="1460"
                  value={personnelId}
                  onChange={(e) => setPersonnelId(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">نام و نام خانوادگی</label>
                <input
                  type="text"
                  required
                  placeholder="حمیدرضا شمس"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">واحد سازمانی</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">تلفن تماس</label>
                  <input
                    type="text"
                    placeholder="0912..."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">ایمیل</label>
                  <input
                    type="email"
                    placeholder="user@company.ir"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono text-xs"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer"
                >
                  {editingPerson ? 'ذخیره تغییرات' : 'ثبت پرسنل'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
