import React, { useState, useEffect } from 'react';
import { apartmentAPI, householdAPI, readingsAPI } from '../services/api';

const Readings = () => {
  const [apartments, setApartments] = useState([]);
  const [selectedApartment, setSelectedApartment] = useState(null);
  const [households, setHouseholds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Manual Reading log form states
  const [loggingHousehold, setLoggingHousehold] = useState(null);
  const [readingDate, setReadingDate] = useState(new Date().toISOString().split('T')[0]);
  const [meterReading, setMeterReading] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // History states
  const [historyHousehold, setHistoryHousehold] = useState(null);
  const [readingHistory, setReadingHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // CSV upload state
  const [csvFile, setCsvFile] = useState(null);
  const [csvUploadResult, setCsvUploadResult] = useState(null);

  useEffect(() => {
    fetchApartments();
  }, []);

  useEffect(() => {
    if (selectedApartment) {
      fetchHouseholds(selectedApartment.id);
    }
  }, [selectedApartment]);

  const fetchApartments = async () => {
    try {
      const res = await apartmentAPI.getAll();
      setApartments(res.data);
      if (res.data.length > 0 && !selectedApartment) {
        setSelectedApartment(res.data[0]);
      }
    } catch (err) {
      setError('Failed to load apartments.');
    }
  };

  const fetchHouseholds = async (aptId) => {
    setLoading(true);
    setError('');
    try {
      const res = await householdAPI.getByApartment(aptId);
      setHouseholds(res.data);
    } catch (err) {
      setError('Failed to load households.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenLogModal = (hh) => {
    setLoggingHousehold(hh);
    setMeterReading('');
    setReadingDate(new Date().toISOString().split('T')[0]);
    setSuccess('');
    setError('');
  };

  const handleCloseLogModal = () => {
    setLoggingHousehold(null);
  };

  const handleAddReadingSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      await readingsAPI.addManual(loggingHousehold.id, {
        readingDate,
        meterReading: parseFloat(meterReading),
      });
      setSuccess(`Meter reading recorded successfully for Flat ${loggingHousehold.flatNumber}!`);
      handleCloseLogModal();
      // Refresh list
      fetchHouseholds(selectedApartment.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to log meter reading.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenHistoryModal = async (hh) => {
    setHistoryHousehold(hh);
    setReadingHistory([]);
    setHistoryLoading(true);
    setError('');

    try {
      const res = await readingsAPI.getHistory(hh.id);
      setReadingHistory(res.data);
    } catch (err) {
      setError('Failed to load reading history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleCloseHistoryModal = () => {
    setHistoryHousehold(null);
  };

  const handleCsvUploadSubmit = async (e) => {
    e.preventDefault();
    if (!csvFile || !selectedApartment) return;

    setSubmitting(true);
    setError('');
    setSuccess('');
    setCsvUploadResult(null);

    try {
      const res = await readingsAPI.uploadCsv(selectedApartment.id, csvFile);
      setCsvUploadResult(res.data);
      setSuccess('CSV file parsed and import processed.');
      setCsvFile(null);
      // Reset input element
      document.getElementById('csvFileInput').value = '';
      // Refresh list
      fetchHouseholds(selectedApartment.id);
    } catch (err) {
      setError(err.response?.data?.message || 'CSV upload failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Apartment Selector & CSV Upload Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-white border border-slate-100 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Manage Water Meter Readings</h1>
            <p className="text-xs text-slate-500 mt-1">Select an apartment complex to inspect water meters and input manual readings.</p>
          </div>

          <div className="mt-4">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">
              Select Apartment Community
            </label>
            <select
              value={selectedApartment?.id || ''}
              onChange={(e) => {
                const apt = apartments.find((a) => a.id === parseInt(e.target.value));
                setSelectedApartment(apt);
              }}
              className="w-full max-w-md text-xs font-bold text-slate-700 px-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-slate-50/50"
            >
              {apartments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.address})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* CSV Upload */}
        <div className="rounded-3xl bg-white border border-slate-100 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-800">Bulk CSV Upload</h2>
          <p className="text-[10px] text-slate-500 mt-0.5">Import readings using a CSV file. Format: flatNumber,readingDate,meterReading</p>

          <form onSubmit={handleCsvUploadSubmit} className="mt-3 space-y-3">
            <input
              id="csvFileInput"
              type="file"
              accept=".csv"
              onChange={(e) => setCsvFile(e.target.files[0])}
              required
              className="w-full text-xs font-semibold text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-[10px] file:font-bold file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100 cursor-pointer"
            />
            <button
              type="submit"
              disabled={submitting || !csvFile}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold py-2 rounded-full text-xs transition-colors shadow-sm"
            >
              {submitting ? 'Uploading...' : 'Process Import'}
            </button>
          </form>
        </div>
      </div>

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs font-semibold rounded-2xl">
          ✅ {success}
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-100 text-rose-800 text-xs font-semibold rounded-2xl">
          ❌ {error}
        </div>
      )}

      {/* CSV Result Summary Box */}
      {csvUploadResult && (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-3xl space-y-2">
          <h3 className="text-xs font-bold text-slate-800">CSV Parsing Results:</h3>
          <div className="flex gap-4 text-xs font-semibold">
            <span className="text-emerald-600">Imported Rows: {csvUploadResult.successCount}</span>
            <span className="text-rose-600">Failed/Skipped Rows: {csvUploadResult.failureCount}</span>
          </div>
          {csvUploadResult.errors && csvUploadResult.errors.length > 0 && (
            <div className="mt-2 text-[10px] bg-white p-3 border border-slate-100 rounded-xl max-h-32 overflow-y-auto space-y-1 custom-scrollbar text-slate-500 font-mono">
              {csvUploadResult.errors.map((err, idx) => (
                <div key={idx}>{err}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Households & Meters List */}
      <div className="rounded-3xl bg-white border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-sm font-bold text-slate-800">Households & Connected Water Meters</h2>
          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 text-xs">
                🔍
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search flat or resident name..."
                className="pl-8 pr-4 py-1.5 w-60 rounded-full border border-slate-200 text-xs font-semibold focus:outline-none focus:border-blue-600 bg-slate-50/50"
              />
            </div>
            {(() => {
              const q = searchQuery.toLowerCase();
              const filteredCount = households.filter(
                (hh) =>
                  (hh.flatNumber?.toLowerCase() || '').includes(q) ||
                  (hh.residentName?.toLowerCase() || '').includes(q)
              ).length;
              return (
                <span className="text-[10px] font-bold bg-slate-50 border border-slate-100 text-slate-505 px-2.5 py-1.5 rounded-full uppercase">
                  {filteredCount} / {households.length} Flats
                </span>
              );
            })()}
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 font-bold">Loading water meters...</div>
        ) : households.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 font-bold">No households registered in this apartment complex.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="px-6 py-3.5">Flat Number</th>
                  <th className="px-6 py-3.5">Meter Number</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Starting Reading</th>
                  <th className="px-6 py-3.5">Resident</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-semibold">
                {(() => {
                  const q = searchQuery.toLowerCase();
                  const filtered = households.filter(
                    (hh) =>
                      (hh.flatNumber?.toLowerCase() || '').includes(q) ||
                      (hh.residentName?.toLowerCase() || '').includes(q)
                  );

                  if (filtered.length === 0) {
                    return (
                      <tr>
                        <td colSpan="6" className="px-6 py-8 text-center text-slate-400 text-xs font-bold">
                          No flats or residents found matching "{searchQuery}".
                        </td>
                      </tr>
                    );
                  }

                  return filtered.map((hh) => (
                    <tr key={hh.id} className="hover:bg-slate-50/30 transition-colors">
                      <td className="px-6 py-4 text-slate-900 font-bold">{hh.flatNumber}</td>
                      <td className="px-6 py-4">
                        {hh.meterNumber ? (
                          <span className="font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200/50">
                            {hh.meterNumber}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Not Configured</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {hh.meterNumber ? (
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            hh.meterStatus === 'ACTIVE' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                          }`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${
                              hh.meterStatus === 'ACTIVE' ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}></span>
                            {hh.meterStatus}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4">{hh.initialMeterReading} kL</td>
                      <td className="px-6 py-4 font-bold text-slate-800">{hh.residentName || '-'}</td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => handleOpenHistoryModal(hh)}
                          className="text-blue-600 hover:text-blue-700 font-bold hover:underline transition-colors"
                        >
                          History
                        </button>
                        <button
                          onClick={() => handleOpenLogModal(hh)}
                          disabled={!hh.meterNumber}
                          className="text-slate-700 hover:text-slate-900 font-bold disabled:text-slate-300 hover:underline transition-colors disabled:no-underline"
                        >
                          Log Reading
                        </button>
                      </td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manual Reading Modal */}
      {loggingHousehold && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-xl max-w-md w-full p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Log Meter Reading</h3>
              <p className="text-xs text-slate-500 mt-0.5">Flat {loggingHousehold.flatNumber} (Meter: {loggingHousehold.meterNumber})</p>
            </div>

            <form onSubmit={handleAddReadingSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">
                  Reading Date
                </label>
                <input
                  type="date"
                  value={readingDate}
                  onChange={(e) => setReadingDate(e.target.value)}
                  required
                  className="w-full text-xs font-bold text-slate-700 px-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-slate-50/50"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">
                  New Meter Reading (kL)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={meterReading}
                  onChange={(e) => setMeterReading(e.target.value)}
                  required
                  className="w-full text-xs font-bold text-slate-700 px-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-slate-50/50"
                  placeholder="e.g. 154.6"
                />
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={handleCloseLogModal}
                  className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-full text-xs font-bold transition-colors shadow-sm"
                >
                  {submitting ? 'Saving...' : 'Save Reading'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reading History Modal */}
      {historyHousehold && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-xl max-w-xl w-full p-6 space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-base font-bold text-slate-900">Reading History</h3>
                <p className="text-xs text-slate-500 mt-0.5">Flat {historyHousehold.flatNumber} (Meter: {historyHousehold.meterNumber})</p>
              </div>
              <button
                onClick={handleCloseHistoryModal}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            {historyLoading ? (
              <div className="p-8 text-center text-xs text-slate-400 font-bold">Loading history...</div>
            ) : readingHistory.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 font-bold">No readings recorded yet for this household.</div>
            ) : (
              <div className="max-h-80 overflow-y-auto border border-slate-100 rounded-2xl custom-scrollbar">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky top-0">
                      <th className="px-4 py-3">Reading Date</th>
                      <th className="px-4 py-3">Meter Reading</th>
                      <th className="px-4 py-3">Consumption</th>
                      <th className="px-4 py-3">Logged By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 font-semibold">
                    {readingHistory.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3 text-slate-900 font-bold">{log.readingDate}</td>
                        <td className="px-4 py-3 font-mono">{log.meterReading} kL</td>
                        <td className="px-4 py-3 text-blue-600 font-bold font-mono">+{log.consumption} kL</td>
                        <td className="px-4 py-3 text-slate-400">{log.loggedBy?.fullName || log.loggedBy?.username}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Readings;
