import React, { useState } from 'react';
import API from '../services/api';

const RegisterResident = () => {
  const [formData, setFormData] = useState({
    name: '',
    apartmentName: '',
    flatNumber: '',
    meterNumber: '',
    password: '',
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');

    try {
      const response = await API.post('/admin/onboard-resident', formData);
      setSuccess(`Resident "${response.data.fullName}" registered successfully! Default login details are active.`);
      setFormData({
        name: '',
        apartmentName: '',
        flatNumber: '',
        meterNumber: '',
        password: '',
      });
    } catch (err) {
      setError(
        err.response?.data?.message || 
        'Failed to onboard resident. Verify details and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto rounded-3xl bg-white border border-slate-100 p-8 shadow-sm">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900">Register Resident</h1>
        <p className="text-xs text-slate-500 mt-1">
          Directly onboard a resident and register their associated apartment, flat number, and water meter connection.
        </p>
      </div>

      {success && (
        <div className="mb-5 p-4 bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs font-semibold rounded-2xl">
          ✅ {success}
        </div>
      )}

      {error && (
        <div className="mb-5 p-4 bg-rose-50 border border-rose-100 text-rose-800 text-xs font-semibold rounded-2xl">
          ❌ {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name */}
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">
            Resident Full Name
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            className="w-full text-xs font-bold text-slate-700 px-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-slate-50/50"
            placeholder="e.g. John Doe"
          />
        </div>

        {/* Apartment Name */}
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">
            Community / Apartment Name
          </label>
          <input
            type="text"
            name="apartmentName"
            value={formData.apartmentName}
            onChange={handleChange}
            required
            className="w-full text-xs font-bold text-slate-700 px-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-slate-50/50"
            placeholder="e.g. Green Acres"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Flat Number */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">
              House / Flat Number
            </label>
            <input
              type="text"
              name="flatNumber"
              value={formData.flatNumber}
              onChange={handleChange}
              required
              className="w-full text-xs font-bold text-slate-700 px-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-slate-50/50"
              placeholder="e.g. B-302"
            />
          </div>

          {/* Meter Number */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">
              Water Meter Number
            </label>
            <input
              type="text"
              name="meterNumber"
              value={formData.meterNumber}
              onChange={handleChange}
              required
              className="w-full text-xs font-bold text-slate-700 px-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-slate-50/50"
              placeholder="e.g. MTR-4455"
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">
            Password Set by Admin
          </label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            required
            className="w-full text-xs font-bold text-slate-700 px-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-slate-50/50"
            placeholder="Min 6 characters"
          />
        </div>

        {/* Submit */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold py-2.5 px-6 rounded-full text-xs transition-all shadow-sm"
          >
            {loading ? 'Registering...' : 'Register Resident'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default RegisterResident;
