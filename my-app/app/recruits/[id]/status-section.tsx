
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type {
  RecruitStatus,
  StaffOption,
  VisitType,
} from '@/lib/status/types';
import type {
  Recruit,
  PipelineStage,
} from '@/lib/recruits/fields';
import { STAGES } from '@/lib/status/stages';
import { StageBadge } from '@/components/stage-badge';

import {
  changeRecruitStage,
  saveUsnaOffer,
  createOutsideOffer,
  createRecruitVisit,
} from '../recruiting-actions';

function when(dateString: string | null) {
  if (!dateString) return '';

  return new Date(dateString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatDateOnly(dateString: string | null) {
  if (!dateString) return '';

  const d = new Date(dateString);

  return new Date(
    d.getTime() + d.getTimezoneOffset() * 60000
  ).toLocaleDateString();
}

const VISIT_LABELS: Record<VisitType, string> = {
  official: 'Official visit',
  unofficial: 'Unofficial visit',
  campus_tour: 'Campus tour',
  home: 'Home visit',
  school: 'School visit',
  other: 'Other',
};

const inputClass =
  'block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500';

const saveClass =
  'rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50';

const cancelClass =
  'rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50';

const linkClass =
  'text-sm font-medium text-blue-600 hover:text-blue-700';

interface StatusSectionProps {
  r: Recruit;
  status: RecruitStatus;
  staff: StaffOption[];
}

type SaveResult =
  | { success: true }
  | { success: false; error: string };

function StaffSelect({
  value,
  onChange,
  staff,
}: {
  value: string;
  onChange: (value: string) => void;
  staff: StaffOption[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={inputClass}
    >
      <option value="" disabled>
        Select staff member...
      </option>

      {staff.map((s) => (
        <option key={s.id} value={s.id}>
          {s.display_name}
        </option>
      ))}
    </select>
  );
}

export function StatusSection({
  r,
  status,
  staff,
}: StatusSectionProps) {
  const router = useRouter();

  const [saving, setSaving] = useState(false);

  // Pipeline stage state
  const [isEditingStage, setIsEditingStage] =
    useState(false);

  const [selectedStage, setSelectedStage] =
    useState<PipelineStage>(
      r.pipeline_stage || 'to_be_confirmed'
    );

  const [stageStaffId, setStageStaffId] =
    useState('');

  // USNA offer state
  const [isAddingUsnaOffer, setIsAddingUsnaOffer] =
    useState(false);

  const [usnaDate, setUsnaDate] = useState('');
  const [usnaStaffId, setUsnaStaffId] = useState('');

  // Other offers state
  const [isAddingOtherOffer, setIsAddingOtherOffer] =
    useState(false);

  const [otherSchool, setOtherSchool] = useState('');
  const [otherDate, setOtherDate] = useState('');
  const [otherSource, setOtherSource] = useState('');
  const [otherStaffId, setOtherStaffId] = useState('');

  // Visits state
  const [isAddingVisit, setIsAddingVisit] =
    useState(false);

  const [visitType, setVisitType] =
    useState<VisitType | ''>('');

  const [visitDate, setVisitDate] = useState('');

  const [visitStatus, setVisitStatus] =
    useState<'planned' | 'completed'>('planned');

  const [visitStaffId, setVisitStaffId] =
    useState('');

  const offeredByStaff = staff.find(
    (s) => s.id === status.usna_offered_by_staff_id
  );

  const latestHistory = status.pipeline_history?.[0];

  // Shared save handler
  async function handleSave(
    action: () => Promise<SaveResult>,
    onSuccess: () => void
  ) {
    if (saving) return;

    setSaving(true);

    try {
      const result = await action();

      if (!result.success) {
        alert(result.error);
        return;
      }

      onSuccess();

      // Reload the recruit's data from the server.
      router.refresh();
    } catch (error) {
      console.error('Error saving status:', error);

      alert(
        'Could not save changes. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  // Save pipeline stage
  async function handleStageSave() {
    await handleSave(
      () =>
        changeRecruitStage(
          r.id,
          selectedStage,
          stageStaffId
        ),
      () => {
        setIsEditingStage(false);
        setStageStaffId('');
      }
    );
  }

  // Save USNA offer
  async function handleUsnaOfferSave() {
    await handleSave(
      () =>
        saveUsnaOffer({
          recruitId: r.id,
          staffId: usnaStaffId,
          offerDate: usnaDate,
        }),
      () => {
        setIsAddingUsnaOffer(false);
        setUsnaDate('');
        setUsnaStaffId('');
      }
    );
  }

  // Save other school offer
  async function handleOtherOfferSave() {
    await handleSave(
      () =>
        createOutsideOffer({
          recruitId: r.id,
          staffId: otherStaffId,
          schoolName: otherSchool,
          dateLearned: otherDate,
          source: otherSource,
        }),
      () => {
        setIsAddingOtherOffer(false);
        setOtherSchool('');
        setOtherDate('');
        setOtherSource('');
        setOtherStaffId('');
      }
    );
  }

  // Save visit
  async function handleVisitSave() {
    await handleSave(
      () =>
        createRecruitVisit({
          recruitId: r.id,
          staffId: visitStaffId,
          visitType,
          visitDate,
          status: visitStatus,
        }),
      () => {
        setIsAddingVisit(false);
        setVisitType('');
        setVisitDate('');
        setVisitStatus('planned');
        setVisitStaffId('');
      }
    );
  }

  return (
    <div className="space-y-6">

      {/* Pipeline Stage */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Pipeline Stage
        </h2>

        {!isEditingStage ? (
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="mb-2 origin-left scale-110">
                <StageBadge stage={r.pipeline_stage} />
              </div>

              {latestHistory && (
                <p className="text-sm text-gray-500">
                  {latestHistory.staff_name_at_change &&
                    `Changed by ${latestHistory.staff_name_at_change}`}

                  <br />

                  {when(latestHistory.changed_at)}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedStage(
                  r.pipeline_stage || 'to_be_confirmed'
                );
                setStageStaffId('');
                setIsEditingStage(true);
              }}
              className={linkClass}
            >
              Change stage
            </button>
          </div>
        ) : (
          <div className="space-y-3 rounded-md bg-gray-50 p-4">
            <select
              value={selectedStage}
              onChange={(e) =>
                setSelectedStage(
                  e.target.value as PipelineStage
                )
              }
              className={inputClass}
            >
              {STAGES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>

            <StaffSelect
              value={stageStaffId}
              onChange={setStageStaffId}
              staff={staff}
            />

            <div className="flex gap-2">
              <button
                type="button"
                disabled={
                  saving ||
                  !selectedStage ||
                  !stageStaffId
                }
                onClick={handleStageSave}
                className={saveClass}
              >
                {saving ? 'Saving...' : 'Save'}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => setIsEditingStage(false)}
                className={cancelClass}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* USNA Offer */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          USNA Offer
        </h2>

        {!isAddingUsnaOffer ? (
          <div className="flex items-center justify-between gap-4">
            {status.usna_offer_date ? (
              <div>
                <span className="font-medium">
                  Offered on{' '}
                  {formatDateOnly(
                    status.usna_offer_date
                  )}
                </span>

                {offeredByStaff && (
                  <span className="text-gray-500">
                    {' '}by {offeredByStaff.display_name}
                  </span>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-500">
                No USNA offer yet
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                setUsnaDate(
                  status.usna_offer_date || ''
                );

                setUsnaStaffId(
                  status.usna_offered_by_staff_id || ''
                );

                setIsAddingUsnaOffer(true);
              }}
              className={linkClass}
            >
              {status.usna_offer_date
                ? 'Edit'
                : '+ Add USNA offer'}
            </button>
          </div>
        ) : (
          <div className="space-y-3 rounded-md bg-gray-50 p-4">
            <label className="block text-sm font-medium text-gray-700">
              Offer date
            </label>

            <input
              type="date"
              value={usnaDate}
              onChange={(e) =>
                setUsnaDate(e.target.value)
              }
              className={inputClass}
            />

            <StaffSelect
              value={usnaStaffId}
              onChange={setUsnaStaffId}
              staff={staff}
            />

            <div className="flex gap-2">
              <button
                type="button"
                disabled={
                  saving ||
                  !usnaDate ||
                  !usnaStaffId
                }
                onClick={handleUsnaOfferSave}
                className={saveClass}
              >
                {saving ? 'Saving...' : 'Save'}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  setIsAddingUsnaOffer(false)
                }
                className={cancelClass}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Other School Offers */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            Other Offers
          </h2>

          <button
            type="button"
            onClick={() => setIsAddingOtherOffer(true)}
            className={linkClass}
          >
            + Add offer
          </button>
        </div>

        {status.other_offers.length > 0 ? (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full divide-y divide-gray-200 border border-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium uppercase text-gray-500">
                      School
                    </th>

                    <th className="px-4 py-2 text-left text-xs font-medium uppercase text-gray-500">
                      Date Learned
                    </th>

                    <th className="px-4 py-2 text-left text-xs font-medium uppercase text-gray-500">
                      Source
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200">
                  {status.other_offers.map((offer) => (
                    <tr key={offer.id}>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {offer.school}
                      </td>

                      <td className="px-4 py-3 text-sm text-gray-500">
                        {formatDateOnly(
                          offer.date_learned
                        )}
                      </td>

                      <td className="px-4 py-3 text-sm text-gray-500">
                        {offer.source || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="flex flex-col gap-3 sm:hidden">
              {status.other_offers.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-md border border-gray-200 p-3"
                >
                  <div className="mb-1 font-medium text-gray-900">
                    {offer.school}
                  </div>

                  <div className="text-sm text-gray-500">
                    {formatDateOnly(offer.date_learned)}
                  </div>

                  <div className="text-sm text-gray-500">
                    Source: {offer.source || '—'}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm italic text-gray-500">
            No other offers recorded
          </p>
        )}
      </div>

      {/* Visits */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            Visits
          </h2>

          <button
            type="button"
            onClick={() => setIsAddingVisit(true)}
            className={linkClass}
          >
            + Add visit
          </button>
        </div>

        {status.visits.length > 0 ? (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full divide-y divide-gray-200 border border-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium uppercase text-gray-500">
                      Type
                    </th>

                    <th className="px-4 py-2 text-left text-xs font-medium uppercase text-gray-500">
                      Date
                    </th>

                    <th className="px-4 py-2 text-left text-xs font-medium uppercase text-gray-500">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200">
                  {status.visits.map((visit) => (
                    <tr key={visit.id}>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {VISIT_LABELS[visit.visit_type]}
                      </td>

                      <td className="px-4 py-3 text-sm text-gray-500">
                        {formatDateOnly(visit.visit_date)}
                      </td>

                      <td className="px-4 py-3 text-sm">
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-medium ${
                            visit.status === 'completed'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {visit.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="flex flex-col gap-3 sm:hidden">
              {status.visits.map((visit) => (
                <div
                  key={visit.id}
                  className="flex items-center justify-between rounded-md border border-gray-200 p-3"
                >
                  <div>
                    <div className="font-medium text-gray-900">
                      {VISIT_LABELS[visit.visit_type]}
                    </div>

                    <div className="text-sm text-gray-500">
                      {formatDateOnly(visit.visit_date)}
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${
                      visit.status === 'completed'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {visit.status}
                  </span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm italic text-gray-500">
            No visits recorded
          </p>
        )}
      </div>

      {/* Add Other Offer Dialog */}
      {isAddingOtherOffer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold">
              Add Other School Offer
            </h3>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  School
                </label>

                <input
                  type="text"
                  value={otherSchool}
                  onChange={(e) =>
                    setOtherSchool(e.target.value)
                  }
                  placeholder="e.g. University of Connecticut"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Date Learned
                </label>

                <input
                  type="date"
                  value={otherDate}
                  onChange={(e) =>
                    setOtherDate(e.target.value)
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Source
                </label>

                <input
                  type="text"
                  value={otherSource}
                  onChange={(e) =>
                    setOtherSource(e.target.value)
                  }
                  placeholder="e.g. Twitter, AAU coach"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Added by
                </label>

                <StaffSelect
                  value={otherStaffId}
                  onChange={setOtherStaffId}
                  staff={staff}
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  setIsAddingOtherOffer(false)
                }
                className={cancelClass}
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  saving ||
                  !otherSchool.trim() ||
                  !otherDate ||
                  !otherSource.trim() ||
                  !otherStaffId
                }
                onClick={handleOtherOfferSave}
                className={saveClass}
              >
                {saving ? 'Saving...' : 'Save Offer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Visit Dialog */}
      {isAddingVisit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold">
              Add Visit
            </h3>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Type
                </label>

                <select
                  value={visitType}
                  onChange={(e) =>
                    setVisitType(
                      e.target.value as VisitType
                    )
                  }
                  className={inputClass}
                >
                  <option value="" disabled>
                    Select visit type...
                  </option>

                  {(Object.keys(VISIT_LABELS) as VisitType[]).map(
                    (key) => (
                      <option key={key} value={key}>
                        {VISIT_LABELS[key]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Date
                </label>

                <input
                  type="date"
                  value={visitDate}
                  onChange={(e) =>
                    setVisitDate(e.target.value)
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Status
                </label>

                <select
                  value={visitStatus}
                  onChange={(e) =>
                    setVisitStatus(
                      e.target.value as
                        | 'planned'
                        | 'completed'
                    )
                  }
                  className={inputClass}
                >
                  <option value="planned">
                    Planned
                  </option>

                  <option value="completed">
                    Completed
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Added by
                </label>

                <StaffSelect
                  value={visitStaffId}
                  onChange={setVisitStaffId}
                  staff={staff}
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => setIsAddingVisit(false)}
                className={cancelClass}
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  saving ||
                  !visitType ||
                  !visitDate ||
                  !visitStaffId
                }
                onClick={handleVisitSave}
                className={saveClass}
              >
                {saving ? 'Saving...' : 'Save Visit'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
