import axios from 'axios';

const API = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const isProfileCheck = error.config?.url?.endsWith('/auth/profile');
      if (isProfileCheck && localStorage.getItem('token')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (data) => API.post('/auth/login', data),
  register: (data) => API.post('/auth/register', data),
  verifyAdmin: (data) => API.post('/auth/verify-admin', data),
  resendVerification: (data) => API.post('/auth/resend-verification', data),
  getVerificationStatus: () => API.get('/auth/verification-status'),
  submitVerificationDocuments: (data) => API.post('/auth/submit-verification-documents', data),
  getVerificationDetails: () => API.get('/auth/verification-details'),
  getProfile: () => API.get('/auth/profile'),
  updateProfile: (data) => API.put('/auth/profile', data),
};

export const apartmentAPI = {
  create: (data) => API.post('/apartments', data),
  getAll: () => API.get('/apartments'),
  getById: (id) => API.get(`/apartments/${id}`),
};

export const householdAPI = {
  create: (apartmentId, data) => API.post(`/apartments/${apartmentId}/households`, data),
  getByApartment: (apartmentId) => API.get(`/apartments/${apartmentId}/households`),
  getById: (id) => API.get(`/households/${id}`),
  assignResident: (id, username) => API.post(`/households/${id}/assign-resident`, { residentUsername: username }),
  configureMeter: (id, data) => API.put(`/households/${id}/meter-config`, data),
};

export const readingsAPI = {
  addManual: (householdId, data) => API.post(`/households/${householdId}/readings`, data),
  getHistory: (householdId) => API.get(`/households/${householdId}/readings`),
  uploadCsv: (apartmentId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return API.post(`/apartments/${apartmentId}/readings/bulk`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

export const billingAPI = {
  generate: (data) => API.post('/billing/generate', data),
  getApartmentBills: (apartmentId, params) => API.get(`/billing/apartment/${apartmentId}`, { params }),
  updateStatus: (billId, data) => API.put(`/billing/${billId}/status`, data),
  payRazorpay: (billId, data) => API.post(`/billing/${billId}/pay-razorpay`, data),
  verifyPayment: (billId) => API.post(`/billing/${billId}/verify`),
  getResidentBills: () => API.get('/billing/resident'),
  getBillById: (billId) => API.get(`/billing/${billId}`),
  downloadInvoicePdf: async (billId, invoiceNumber) => {
    const response = await API.get(`/billing/${billId}/invoice-pdf`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Invoice-${invoiceNumber || billId}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export const tariffAPI = {
  get: (apartmentId) => API.get(`/tariffs/apartment/${apartmentId}`),
  save: (data) => API.post('/tariffs', data),
};

export const purchasesAPI = {
  getAll: (apartmentId, cycleId) => API.get(`/purchases/apartment/${apartmentId}`, { params: { cycleId } }),
  getSummary: (apartmentId, cycleId) => API.get(`/purchases/apartment/${apartmentId}/summary`, { params: { cycleId } }),
  create: (data) => API.post('/purchases', data),
  update: (id, data) => API.put(`/purchases/${id}`, data),
  delete: (id) => API.delete(`/purchases/${id}`),
};

export const cycleAPI = {
  getByApartment: (apartmentId) => API.get(`/billing/cycles/apartment/${apartmentId}`),
  open: (data) => API.post('/billing/cycles/open', data),
  finalize: (cycleId) => API.post(`/billing/cycles/${cycleId}/finalize`),
  archive: (cycleId) => API.post(`/billing/cycles/${cycleId}/archive`),
};

export const alertAPI = {
  getApartmentAlerts: (apartmentId) => API.get(`/alerts/apartment/${apartmentId}`),
  getHouseholdAlerts: (householdId) => API.get(`/alerts/household/${householdId}`),
  acknowledge: (alertId) => API.post(`/alerts/${alertId}/acknowledge`),
  resolve: (alertId) => API.post(`/alerts/${alertId}/resolve`),
  triggerAudit: (apartmentId) => API.post(`/alerts/apartment/${apartmentId}/trigger-audit`),
  getSettings: (apartmentId) => API.get(`/alerts/apartment/${apartmentId}/settings`),
  updateSettings: (apartmentId, data) => API.put(`/alerts/apartment/${apartmentId}/settings`, data),
};

export const platformAdminAPI = {
  getDashboardStats: () => API.get('/platform-admin/dashboard-stats'),
  getCommunityAdmins: () => API.get('/platform-admin/community-admins'),
  createCommunityAdmin: (data) => API.post('/platform-admin/community-admins', data),
  updateCommunityAdmin: (id, data) => API.put(`/platform-admin/community-admins/${id}`, data),
  updateStatus: (id, status) => API.patch(`/platform-admin/community-admins/${id}/status`, { status }),
  approveCommunityAdmin: (id) => API.post(`/platform-admin/community-admins/${id}/approve`),
  reviewVerification: (id, data) => API.post(`/platform-admin/community-admins/${id}/review`, data),
  deleteCommunityAdmin: (id) => API.delete(`/platform-admin/community-admins/${id}`),
};

export const notificationAPI = {
  sendTestEmail: (data) => API.post('/notifications/test-email', data),
  getEmailLogs: () => API.get('/notifications/email-logs'),
  getEmailConfig: () => API.get('/notifications/email-config'),
  sendBillNotification: (billId) => API.post(`/notifications/bill/${billId}`),
  sendCycleBillNotifications: (cycleId) => API.post(`/notifications/bill/cycle/${cycleId}`),
  sendAlertNotification: (alertId) => API.post(`/notifications/alert/${alertId}`),
  sendAdminAnomalyReport: (apartmentId) => API.post(`/notifications/admin-anomaly-report?apartmentId=${apartmentId}`),
};

export default API;
