import React from 'react';

const Placeholder = ({ title }) => {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">
      <div className="text-4xl">📭</div>
      <h2 className="mt-4 text-xl font-bold text-slate-800">{title}</h2>
      <p className="mt-2 text-sm text-slate-500">
        No records available at the moment.
      </p>
    </div>
  );
};

export default Placeholder;
